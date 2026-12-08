/**
 * Lógica da interface (front end): telas, eventos e os quatro estados
 * (carregando, vazio, erro, sucesso) de toda tela que busca dados.
 * Segurança: todo dado vindo da API entra na página com textContent,
 * nunca com innerHTML (evita XSS).
 */
const $ = (id) => document.getElementById(id);

/** Cria um elemento com texto seguro (textContent). */
function criarEl(tag, texto, classe) {
  const el = document.createElement(tag);
  if (texto !== undefined) el.textContent = texto;
  if (classe) el.className = classe;
  return el;
}

/** Mostra uma mensagem de feedback. tipo: 'ok' | 'erro' | '' */
function mensagem(el, texto, tipo) {
  el.textContent = texto;
  el.className = `msg ${tipo || ''}`;
}

/** Controla a caixa de estado: tipo 'carregando' | 'vazio' | 'erro' | null (sucesso: esconde). */
function estado(div, tipo, texto) {
  div.hidden = !tipo;
  div.className = `estado ${tipo || ''}`;
  div.textContent = texto || '';
}

/**
 * Proteção contra clique duplo: o botão fica desabilitado enquanto a tarefa roda,
 * assim um segundo clique não envia o formulário duas vezes.
 */
async function protegido(botao, tarefa) {
  if (botao.disabled) return;
  botao.disabled = true;
  try { await tarefa(); } finally { botao.disabled = false; }
}

/** Trata erro da API: 401 com sessão ativa = token expirou, volta ao login. */
function falhar(e, elMsg) {
  if (e.status === 401 && Api.temSessao()) {
    Api.sair();
    mostrarAuth();
    mensagem($('msg-login'), 'Sessão expirada. Entre novamente.', 'erro');
    return;
  }
  mensagem(elMsg, e.message, 'erro');
}

/** Liga um formulário: valida no navegador, protege o botão e mostra erros da API. */
function aoEnviar(form, elMsg, acao) {
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    mensagem(elMsg, '', '');
    await protegido(form.querySelector('button[type="submit"]'), async () => {
      try { await acao(); } catch (e) { falhar(e, elMsg); }
    });
  });
}

function hoje() {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

function ehCoordenador() {
  const u = Api.usuario();
  return Boolean(u) && u.papel === 'coordenador';
}

/* ---------- Telas ---------- */

function mostrarAuth() {
  $('tela-auth').hidden = false;
  $('tela-app').hidden = true;
  $('barra-usuario').hidden = true;
}

function abrirApp() {
  const u = Api.usuario();
  $('tela-auth').hidden = true;
  $('tela-app').hidden = false;
  $('barra-usuario').hidden = false;
  $('nome-usuario').textContent = `${u.nome} (${u.papel})`;
  $('area-coord').hidden = !ehCoordenador();
  $('reserva-data').min = hoje();
  carregarSalas();
  carregarReservas();
  if (ehCoordenador()) carregarResumo();
}

/* ---------- Dados (cada um com os 4 estados) ---------- */

async function carregarSalas() {
  estado($('estado-salas'), 'carregando', 'Carregando salas...');
  try {
    const salas = await Api.salas();
    const lista = $('lista-salas');
    const select = $('reserva-sala');
    lista.replaceChildren();
    select.replaceChildren();
    if (salas.length === 0) {
      estado($('estado-salas'), 'vazio', 'Nenhuma sala cadastrada.');
      return;
    }
    for (const s of salas) {
      lista.append(criarEl('li', `${s.nome} (${s.capacidade} lugares)${s.descricao ? ' - ' + s.descricao : ''}`));
      const opt = criarEl('option', s.nome);
      opt.value = s.id;
      select.append(opt);
    }
    estado($('estado-salas'), null); // sucesso
  } catch (e) {
    if (e.status === 401 && Api.temSessao()) return falhar(e, $('msg-reserva'));
    estado($('estado-salas'), 'erro', e.message);
  }
}

async function carregarReservas() {
  estado($('estado-reservas'), 'carregando', 'Carregando reservas...');
  $('tabela-reservas').hidden = true;
  try {
    const reservas = await Api.reservas();
    const corpo = $('corpo-reservas');
    corpo.replaceChildren();
    if (reservas.length === 0) {
      estado($('estado-reservas'), 'vazio', 'Nenhuma reserva ainda.');
      return;
    }
    for (const r of reservas) {
      const tr = document.createElement('tr');
      tr.append(
        criarEl('td', r.sala_nome),
        criarEl('td', r.data),
        criarEl('td', `${r.hora_inicio} - ${r.hora_fim}`),
        criarEl('td', r.usuario_nome),
        criarEl('td', r.status, r.status === 'cancelada' ? 'status-cancelada' : ''),
      );
      const acao = document.createElement('td');
      if (r.status === 'ativa') {
        const btn = criarEl('button', 'Cancelar', 'perigo');
        btn.type = 'button';
        btn.addEventListener('click', () => protegido(btn, async () => {
          try {
            await Api.cancelar(r.id);
            mensagem($('msg-reserva'), 'Reserva cancelada.', 'ok');
            await carregarReservas();
            if (ehCoordenador()) carregarResumo();
          } catch (e) { falhar(e, $('msg-reserva')); }
        }));
        acao.append(btn);
      }
      tr.append(acao);
      corpo.append(tr);
    }
    $('tabela-reservas').hidden = false;
    estado($('estado-reservas'), null); // sucesso
  } catch (e) {
    if (e.status === 401 && Api.temSessao()) return falhar(e, $('msg-reserva'));
    estado($('estado-reservas'), 'erro', e.message);
  }
}

async function carregarResumo() {
  estado($('estado-resumo'), 'carregando', 'Carregando resumo...');
  try {
    const itens = await Api.resumo();
    const lista = $('lista-resumo');
    lista.replaceChildren();
    if (itens.length === 0) {
      estado($('estado-resumo'), 'vazio', 'Sem dados.');
      return;
    }
    for (const i of itens) lista.append(criarEl('li', `${i.sala}: ${i.total}`));
    estado($('estado-resumo'), null);
  } catch (e) {
    estado($('estado-resumo'), 'erro', e.message);
  }
}

/* ---------- Formulários ---------- */

aoEnviar($('form-login'), $('msg-login'), async () => {
  const r = await Api.login($('login-email').value, $('login-senha').value);
  Api.salvarSessao(r.token, r.usuario);
  $('form-login').reset();
  abrirApp();
});

aoEnviar($('form-cadastro'), $('msg-cadastro'), async () => {
  await Api.cadastrar($('cad-nome').value, $('cad-email').value, $('cad-senha').value);
  $('form-cadastro').reset();
  mensagem($('msg-cadastro'), 'Conta criada! Agora é só entrar.', 'ok');
});

aoEnviar($('form-reserva'), $('msg-reserva'), async () => {
  await Api.reservar({
    sala_id: Number($('reserva-sala').value),
    data: $('reserva-data').value,
    hora_inicio: $('reserva-inicio').value,
    hora_fim: $('reserva-fim').value,
  });
  mensagem($('msg-reserva'), 'Reserva criada!', 'ok');
  await carregarReservas();
  if (ehCoordenador()) carregarResumo();
});

aoEnviar($('form-sala'), $('msg-sala'), async () => {
  await Api.criarSala({
    nome: $('sala-nome').value,
    capacidade: Number($('sala-capacidade').value),
    descricao: $('sala-descricao').value,
  });
  $('form-sala').reset();
  mensagem($('msg-sala'), 'Sala cadastrada!', 'ok');
  await carregarSalas();
  carregarResumo();
});

$('btn-sair').addEventListener('click', () => {
  Api.sair();
  mostrarAuth();
});

/* ---------- Início ---------- */
if (Api.temSessao() && Api.usuario()) abrirApp(); else mostrarAuth();