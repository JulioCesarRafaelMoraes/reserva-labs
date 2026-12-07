/**
 * Acesso a dados de salas (camada de dados). CRUD completo. Só SQL, sem regra de negócio.
 */
const db = require('./conexao');

/** @returns {object[]} todas as salas */
function listar() {
  return db.prepare('SELECT id, nome, capacidade, descricao FROM salas ORDER BY nome').all();
}

/** @param {number} id @returns {object|undefined} */
function buscarPorId(id) {
  return db.prepare('SELECT id, nome, capacidade, descricao FROM salas WHERE id = ?').get(id);
}

/**
 * @returns {number} id criado
 * @throws {Error} se o nome já existir (UNIQUE) ou capacidade <= 0 (CHECK)
 */
function criar({ nome, capacidade, descricao }) {
  const r = db
    .prepare('INSERT INTO salas (nome, capacidade, descricao) VALUES (?, ?, ?)')
    .run(nome, capacidade, descricao);
  return Number(r.lastInsertRowid);
}

/** @returns {number} linhas alteradas (0 se a sala não existe) */
function atualizar(id, { nome, capacidade, descricao }) {
  const r = db
    .prepare('UPDATE salas SET nome = ?, capacidade = ?, descricao = ? WHERE id = ?')
    .run(nome, capacidade, descricao, id);
  return Number(r.changes);
}

/** @returns {number} linhas removidas */
function remover(id) {
  return Number(db.prepare('DELETE FROM salas WHERE id = ?').run(id).changes);
}

/** @returns {number} quantas reservas (de qualquer status) a sala tem */
function contarReservas(id) {
  return db.prepare('SELECT COUNT(*) AS total FROM reservas WHERE sala_id = ?').get(id).total;
}

module.exports = { listar, buscarPorId, criar, atualizar, remover, contarReservas };