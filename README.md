# Reserva de Laboratórios

Sistema web para reservar laboratórios e salas de uma instituição de ensino. Alunos reservam horários e cancelam as próprias reservas; o coordenador cadastra salas e acompanha todas as reservas.

**Regra principal:** uma sala não pode ter duas reservas ativas no mesmo horário (o servidor recusa a segunda com 409).

## Atores e casos de uso

| Papel | O que faz |
|---|---|
| **Aluno** | Cadastra-se, faz login, vê as salas, cria reservas, vê e cancela as próprias reservas |
| **Coordenador** | Tudo que o aluno vê, mais: cadastra, edita e remove salas, vê todas as reservas e o resumo por sala |

## Como instalar e rodar

Requisito: Node.js 22.5 ou superior (usa o SQLite embutido, `node:sqlite`).

```bash
git clone https://github.com/JulioCesarRafaelMoraes/reserva-labs.git
cd reserva-labs
npm install
cp .env.example .env     # no Windows: copy .env.example .env
# edite o .env e preencha os valores (veja abaixo)
npm run seed
npm start
```

Abra http://localhost:3000. O Node pode mostrar um aviso "ExperimentalWarning: SQLite"; é esperado.

## Variáveis de ambiente (`.env.example`)

| Variável | Para que serve | Exemplo |
|---|---|---|
| `PORT` | porta do servidor | `3000` |
| `JWT_SECRET` | chave que assina o JWT (use uma frase longa e aleatória) | `uma-frase-longa-e-aleatoria` |
| `JWT_EXPIRES_IN` | validade do token | `2h` |
| `DB_FILE` | arquivo do banco SQLite | `./reserva.db` |
| `CORS_ORIGIN` | origem permitida pelo CORS | `http://localhost:3000` |

O `.env` e o arquivo `.db` não são versionados.

## Usuários de teste (criados pelo `npm run seed`)

| Papel | E-mail | Senha |
|---|---|---|
| Coordenador | coordenador@labs.com | Coord@123 |
| Aluno | aluno@labs.com | Aluno@123 |
| Aluno | bruno@labs.com | Aluno@123 |

`aluno@labs.com` já tem 2 reservas ativas: serve para ver a recusa por limite (409).

## Contrato da API

Rotas protegidas exigem o cabeçalho `Authorization: Bearer <token>`. Erros vêm como `{ "erro": "mensagem" }`.

| Método | Rota | Status possíveis | Papel exigido |
|---|---|---|---|
| POST | `/api/auth/cadastro` | 201, 400, 409 | público |
| POST | `/api/auth/login` | 200, 400, 401, 429 | público |
| GET | `/api/salas` | 200, 401 | aluno ou coordenador |
| GET | `/api/salas/:id` | 200, 400, 401, 404 | aluno ou coordenador |
| POST | `/api/salas` | 201, 400, 401, 403, 409 | coordenador |
| PUT | `/api/salas/:id` | 200, 400, 401, 403, 404, 409 | coordenador |
| DELETE | `/api/salas/:id` | 204, 400, 401, 403, 404, 409 | coordenador |
| GET | `/api/reservas` | 200, 401 | aluno (só as suas) ou coordenador (todas) |
| GET | `/api/reservas/resumo` | 200, 401, 403 | coordenador |
| POST | `/api/reservas` | 201, 400, 401, 404, 409 | aluno ou coordenador |
| PATCH | `/api/reservas/:id/cancelar` | 200, 400, 401, 403, 404, 409 | dono da reserva ou coordenador |

## Modelo de dados

- **usuarios** (`id` PK, `nome`, `email` UNIQUE, `senha_hash`, `papel` CHECK aluno/coordenador)
- **salas** (`id` PK, `nome` UNIQUE, `capacidade` CHECK > 0, `descricao`)
- **reservas** (`id` PK, `usuario_id` FK, `sala_id` FK, `data`, `hora_inicio`, `hora_fim`, `status` CHECK ativa/cancelada)

Relações: um usuário tem várias reservas; uma sala tem várias reservas.

| Restrição | Regra que protege |
|---|---|
| `UNIQUE(usuarios.email)` | uma conta por e-mail |
| `UNIQUE(salas.nome)` | sem salas duplicadas |
| `CHECK(papel IN ...)` | só existem os dois papéis |
| `CHECK(hora_fim > hora_inicio)` | intervalo de horário válido |
| Trigger `trg_reservas_sem_conflito` | sala não tem duas reservas ativas sobrepostas, mesmo com requisições simultâneas |
| `FOREIGN KEY` + `PRAGMA foreign_keys = ON` | reserva sempre aponta para usuário e sala existentes |

Consultas com JOIN e agregação estão em `src/dados/reservas.dados.js` (`SELECT_COM_JOIN` e `resumoPorSala`, com COUNT + GROUP BY).

## Regras de negócio

| Regra | Onde |
|---|---|
| Sala com reserva ativa no horário recusa a segunda (409) | `src/servicos/reservas.servico.js` (+ trigger em `src/dados/schema.sql`) |
| Aluno tem no máximo 2 reservas ativas (409) | `src/servicos/reservas.servico.js` |
| Sala com reservas não pode ser removida (409) | `src/servicos/salas.servico.js` |
| Reserva no passado é recusada (400) | `src/validacao.js` |
| Só o dono (ou o coordenador) cancela a reserva (403) | `src/servicos/reservas.servico.js` |

## Arquitetura

`rotas (HTTP)` → `serviços (regras)` → `dados (SQL)`. Nenhum SQL nas rotas.

```
src/
├── rotas/         # Router por recurso, rotas finas
├── servicos/      # regras de negócio
├── dados/         # SQL parametrizado, schema, seed, transação
├── middlewares/   # autenticação, papéis, erros centralizados
├── validacao.js   # validação de entrada
└── erros.js       # ErroDeRegra (carrega o status HTTP)
public/            # front end (HTML, CSS, JS) servido pelo Express
```

## Medidas de segurança

| Medida | Arquivo |
|---|---|
| Senha com hash bcrypt (nunca em texto puro) | `src/servicos/auth.servico.js` |
| JWT assinado, algoritmo fixado, com expiração | `src/servicos/auth.servico.js`, `src/middlewares/autenticar.js` |
| Dois papéis com rotas protegidas por papel | `src/middlewares/autenticar.js`, `src/rotas/*.js` |
| Papel do cadastro é sempre `aluno` (nunca vem do corpo) | `src/servicos/auth.servico.js` |
| IDOR: dono da reserva conferido no serviço, id do usuário vem do token | `src/servicos/reservas.servico.js` |
| Consultas SQL parametrizadas (sem concatenação) | `src/dados/*.js` |
| Validação de toda entrada no servidor | `src/validacao.js` |
| Helmet (cabeçalhos HTTP seguros) | `src/app.js` |
| Limite de tentativas no login (429) | `src/rotas/auth.rotas.js` |
| CORS restrito à origem do `.env` | `src/app.js` |
| Limite de tamanho do corpo (10 kb) | `src/app.js` |
| Mensagem genérica no login (não revela e-mails existentes) | `src/servicos/auth.servico.js` |
| Erro inesperado vira 500 genérico (detalhe só no log) | `src/middlewares/erros.js` |
| Dados da API exibidos com `textContent` (sem XSS) | `public/js/app.js` |
| Proteção contra clique duplo nos formulários | `public/js/app.js` |
| Segredos fora do código (`.env` não versionado) | `.gitignore`, `.env.example` |

## Limitações conhecidas

- Não há testes automatizados.
- Reservas não podem ser editadas, só canceladas.
- O front não tem botões para editar ou remover salas (a API tem; coordenador só cadastra pela tela).
- Reserva dentro de um único dia; não atravessa a meia-noite.
- O token fica em `sessionStorage` e não há renovação (refresh token).
- Sem paginação nas listagens.
- `node:sqlite` ainda é marcado como experimental pelo Node.