/**
 * Acesso a dados de usuários (camada de dados). Só SQL, sem regra de negócio.
 * Todas as consultas usam parâmetros (?): nunca concatenar entrada do usuário no SQL (SQL injection).
 */
const db = require('./conexao');

/**
 * @param {string} email
 * @returns {object|undefined} usuário (inclui senha_hash) ou undefined
 */
function buscarPorEmail(email) {
  return db.prepare('SELECT * FROM usuarios WHERE email = ?').get(email);
}

/**
 * @param {number} id
 * @returns {object|undefined} usuário sem o hash da senha
 */
function buscarPorId(id) {
  return db.prepare('SELECT id, nome, email, papel FROM usuarios WHERE id = ?').get(id);
}

/**
 * @param {{nome: string, email: string, senhaHash: string, papel: string}} u
 * @returns {number} id criado
 * @throws {Error} se violar UNIQUE (e-mail) ou CHECK (papel)
 */
function criar({ nome, email, senhaHash, papel }) {
  const r = db
    .prepare('INSERT INTO usuarios (nome, email, senha_hash, papel) VALUES (?, ?, ?, ?)')
    .run(nome, email, senhaHash, papel);
  return Number(r.lastInsertRowid);
}

module.exports = { buscarPorEmail, buscarPorId, criar };