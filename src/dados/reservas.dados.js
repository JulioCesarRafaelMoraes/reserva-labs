/**
 * Acesso a dados de reservas (camada de dados). Só SQL, sem regra de negócio.
 * Contém o JOIN (reserva + sala + usuário) e a agregação (COUNT + GROUP BY).
 */
const db = require('./conexao');

const SELECT_COM_JOIN = `
  SELECT r.id, r.data, r.hora_inicio, r.hora_fim, r.status,
         s.id AS sala_id, s.nome AS sala_nome,
         u.id AS usuario_id, u.nome AS usuario_nome
  FROM reservas r
  JOIN salas s ON s.id = r.sala_id
  JOIN usuarios u ON u.id = r.usuario_id`;

/** @param {number} id @returns {object|undefined} reserva com nomes da sala e do usuário */
function buscarPorId(id) {
  return db.prepare(`${SELECT_COM_JOIN} WHERE r.id = ?`).get(id);
}

/** @param {number} usuarioId @returns {object[]} reservas do usuário, mais novas primeiro */
function listarPorUsuario(usuarioId) {
  return db
    .prepare(`${SELECT_COM_JOIN} WHERE r.usuario_id = ? ORDER BY r.data DESC, r.hora_inicio DESC`)
    .all(usuarioId);
}

/** @returns {object[]} todas as reservas (uso do coordenador) */
function listarTodas() {
  return db.prepare(`${SELECT_COM_JOIN} ORDER BY r.data DESC, r.hora_inicio DESC`).all();
}

/**
 * @param {number} usuarioId
 * @param {string} hoje AAAA-MM-DD
 * @returns {number} reservas ativas de hoje em diante
 */
function contarAtivasFuturas(usuarioId, hoje) {
  return db
    .prepare("SELECT COUNT(*) AS total FROM reservas WHERE usuario_id = ? AND status = 'ativa' AND data >= ?")
    .get(usuarioId, hoje).total;
}

/** @returns {boolean} true se já existe reserva ativa sobreposta na sala */
function existeConflito(salaId, data, horaInicio, horaFim) {
  const linha = db
    .prepare(
      `SELECT 1 AS achou FROM reservas
       WHERE sala_id = ? AND data = ? AND status = 'ativa'
         AND ? < hora_fim AND ? > hora_inicio`
    )
    .get(salaId, data, horaInicio, horaFim);
  return Boolean(linha);
}

/**
 * @returns {number} id criado
 * @throws {Error} 'CONFLITO_HORARIO' (trigger) se houver sobreposição
 */
function criar({ usuarioId, salaId, data, horaInicio, horaFim }) {
  const r = db
    .prepare('INSERT INTO reservas (usuario_id, sala_id, data, hora_inicio, hora_fim) VALUES (?, ?, ?, ?, ?)')
    .run(usuarioId, salaId, data, horaInicio, horaFim);
  return Number(r.lastInsertRowid);
}

/** Marca como cancelada (preserva o histórico). @returns {number} linhas alteradas */
function cancelar(id) {
  return Number(db.prepare("UPDATE reservas SET status = 'cancelada' WHERE id = ?").run(id).changes);
}

/** Agregação: reservas ativas por sala. @returns {{sala: string, total: number}[]} */
function resumoPorSala() {
  return db
    .prepare(
      `SELECT s.nome AS sala, COUNT(r.id) AS total
       FROM salas s
       LEFT JOIN reservas r ON r.sala_id = s.id AND r.status = 'ativa'
       GROUP BY s.id
       ORDER BY total DESC, s.nome`
    )
    .all();
}

module.exports = {
  buscarPorId, listarPorUsuario, listarTodas, contarAtivasFuturas,
  existeConflito, criar, cancelar, resumoPorSala,
};