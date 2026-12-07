/**
 * Serviço de reservas (camada de serviços): aqui moram as REGRAS DE NEGÓCIO.
 *  Regra 1: sala com reserva ativa no horário recusa a segunda (409).
 *  Regra 2: aluno tem no máximo 2 reservas ativas (409).
 */
const reservas = require('../dados/reservas.dados');
const salas = require('../dados/salas.dados');
const { emTransacao } = require('../dados/transacao');
const { validarId, validarReserva, dataLocal } = require('../validacao');
const { ErroDeRegra } = require('../erros');

const LIMITE_RESERVAS_ATIVAS = 2;

/**
 * Cria uma reserva para o usuário autenticado.
 * Contagem, conferência de conflito e gravação ficam na MESMA transação:
 * separados, deixariam passar duas requisições simultâneas.
 * @param {number} usuarioId id vindo do token (nunca do corpo)
 * @param {object} corpo {sala_id, data, hora_inicio, hora_fim}
 * @returns {object} a reserva criada
 * @throws {ErroDeRegra} 400 inválido, 404 sala inexistente, 409 limite atingido ou horário ocupado
 */
function reservar(usuarioId, corpo) {
  const { salaId, data, horaInicio, horaFim } = validarReserva(corpo);
  if (!salas.buscarPorId(salaId)) throw new ErroDeRegra(404, 'Sala não encontrada.');

  try {
    return emTransacao(() => {
      // REGRA 2: máximo de 2 reservas ativas por aluno.
      if (reservas.contarAtivasFuturas(usuarioId, dataLocal(new Date())) >= LIMITE_RESERVAS_ATIVAS) {
        throw new ErroDeRegra(409, `Limite de ${LIMITE_RESERVAS_ATIVAS} reservas ativas atingido.`);
      }
      // REGRA 1: sem sobreposição de horário na mesma sala.
      if (reservas.existeConflito(salaId, data, horaInicio, horaFim)) {
        throw new ErroDeRegra(409, 'A sala já está reservada nesse horário.');
      }
      const id = reservas.criar({ usuarioId, salaId, data, horaInicio, horaFim });
      return reservas.buscarPorId(id);
    });
  } catch (e) {
    // Rede de segurança: o trigger do banco também recusa a sobreposição.
    if (String(e.message).includes('CONFLITO_HORARIO')) {
      throw new ErroDeRegra(409, 'A sala já está reservada nesse horário.');
    }
    throw e;
  }
}

/**
 * Lista reservas: coordenador vê todas; aluno vê só as próprias.
 * @param {number} usuarioId id do token
 * @param {string} papel papel do token
 * @returns {object[]}
 */
function listar(usuarioId, papel) {
  return papel === 'coordenador' ? reservas.listarTodas() : reservas.listarPorUsuario(usuarioId);
}

/**
 * Cancela uma reserva.
 * Segurança (IDOR): o dono é conferido aqui; trocar o id na URL não dá acesso à reserva de outro.
 * @throws {ErroDeRegra} 404 não existe, 403 não é do usuário, 409 já cancelada
 */
function cancelar(usuarioId, papel, idBruto) {
  const reserva = reservas.buscarPorId(validarId(idBruto));
  if (!reserva) throw new ErroDeRegra(404, 'Reserva não encontrada.');
  if (papel !== 'coordenador' && reserva.usuario_id !== usuarioId) {
    throw new ErroDeRegra(403, 'Você não pode cancelar a reserva de outra pessoa.');
  }
  if (reserva.status === 'cancelada') throw new ErroDeRegra(409, 'Reserva já está cancelada.');
  reservas.cancelar(reserva.id);
  return reservas.buscarPorId(reserva.id);
}

/** @returns {{sala: string, total: number}[]} reservas ativas por sala (coordenador) */
function resumo() {
  return reservas.resumoPorSala();
}

module.exports = { reservar, listar, cancelar, resumo };