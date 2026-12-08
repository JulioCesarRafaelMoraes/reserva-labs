/**
 * Seed: popula o banco com dados de demonstração (camada de dados).
 * Uso: npm run seed. Apaga os dados existentes e recria.
 */
const bcrypt = require('bcryptjs');
const db = require('./conexao');

/** Retorna a data de hoje + n dias no formato AAAA-MM-DD. */
function dataEmDias(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

// Ordem importa: filhos antes dos pais, por causa das chaves estrangeiras.
db.exec('DELETE FROM reservas; DELETE FROM salas; DELETE FROM usuarios;');
db.exec("DELETE FROM sqlite_sequence WHERE name IN ('reservas','salas','usuarios')");

// Custo 10: equilíbrio entre segurança e tempo de resposta no login.
const hash = (senha) => bcrypt.hashSync(senha, 10);

const inserirUsuario = db.prepare(
  'INSERT INTO usuarios (nome, email, senha_hash, papel) VALUES (?, ?, ?, ?)'
);
inserirUsuario.run('Coordenador Labs', 'coordenador@labs.com', hash('Coord@123'), 'coordenador');
inserirUsuario.run('Ana Aluna', 'aluno@labs.com', hash('Aluno@123'), 'aluno');
inserirUsuario.run('Bruno Aluno', 'bruno@labs.com', hash('Aluno@123'), 'aluno');

const inserirSala = db.prepare('INSERT INTO salas (nome, capacidade, descricao) VALUES (?, ?, ?)');
inserirSala.run('Lab 1 - Informática', 30, 'Computadores com Linux e Windows');
inserirSala.run('Lab 2 - Redes', 20, 'Bancada de roteadores e switches');
inserirSala.run('Sala 101', 40, 'Sala de aula com projetor');

const inserirReserva = db.prepare(
  'INSERT INTO reservas (usuario_id, sala_id, data, hora_inicio, hora_fim) VALUES (?, ?, ?, ?, ?)'
);
inserirReserva.run(2, 1, dataEmDias(1), '08:00', '10:00');
inserirReserva.run(3, 2, dataEmDias(1), '14:00', '16:00');
inserirReserva.run(2, 3, dataEmDias(2), '09:00', '11:00');

console.log('Seed concluído.');
console.log('coordenador@labs.com / Coord@123');
console.log('aluno@labs.com / Aluno@123');