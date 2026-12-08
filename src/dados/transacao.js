/**
 * Transação SQL (camada de dados).
 */
const db = require('./conexao');

/**
 * Executa fn dentro de uma transação; desfaz tudo se fn lançar erro.
 * BEGIN IMMEDIATE trava a escrita desde o início: contar e gravar na mesma
 * transação impede que duas requisições simultâneas passem pelo mesmo limite.
 * @param {Function} fn função síncrona com as operações
 * @returns {*} o retorno de fn
 * @throws {Error} repassa o erro de fn depois do ROLLBACK
 */
function emTransacao(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const resultado = fn();
    db.exec('COMMIT');
    return resultado;
  } catch (erro) {
    db.exec('ROLLBACK');
    throw erro;
  }
}

module.exports = { emTransacao };