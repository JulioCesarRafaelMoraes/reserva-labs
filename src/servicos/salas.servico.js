/**
 * Serviço de salas (camada de serviços): CRUD com validação e regras.
 */
const salas = require('../dados/salas.dados');
const { validarId, validarSala } = require('../validacao');
const { ErroDeRegra } = require('../erros');

/** @returns {object[]} todas as salas */
function listar() {
  return salas.listar();
}

/** @throws {ErroDeRegra} 400 id inválido, 404 não encontrada */
function obter(idBruto) {
  const sala = salas.buscarPorId(validarId(idBruto));
  if (!sala) throw new ErroDeRegra(404, 'Sala não encontrada.');
  return sala;
}

/** @throws {ErroDeRegra} 400 inválido, 409 nome já existe */
function criar(corpo) {
  const dados = validarSala(corpo);
  try {
    return salas.buscarPorId(salas.criar(dados));
  } catch (e) {
    // UNIQUE(nome) no banco garante a regra mesmo com requisições simultâneas.
    if (String(e.message).includes('UNIQUE')) throw new ErroDeRegra(409, 'Já existe sala com esse nome.');
    throw e;
  }
}

/** @throws {ErroDeRegra} 400 inválido, 404 não encontrada, 409 nome já existe */
function atualizar(idBruto, corpo) {
  const id = validarId(idBruto);
  const dados = validarSala(corpo);
  try {
    if (salas.atualizar(id, dados) === 0) throw new ErroDeRegra(404, 'Sala não encontrada.');
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) throw new ErroDeRegra(409, 'Já existe sala com esse nome.');
    throw e;
  }
  return salas.buscarPorId(id);
}

/**
 * Regra de negócio: sala com reservas não pode ser removida (preserva o histórico).
 * @throws {ErroDeRegra} 404 não encontrada, 409 se tem reservas
 */
function remover(idBruto) {
  const id = validarId(idBruto);
  if (!salas.buscarPorId(id)) throw new ErroDeRegra(404, 'Sala não encontrada.');
  if (salas.contarReservas(id) > 0) throw new ErroDeRegra(409, 'Sala possui reservas e não pode ser removida.');
  salas.remover(id);
}

module.exports = { listar, obter, criar, atualizar, remover };