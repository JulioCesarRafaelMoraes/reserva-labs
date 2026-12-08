/**
 * Validação de entrada (camada de serviços).
 * Toda entrada do usuário é validada no servidor (tipo, formato, faixa) antes de ser usada;
 * a validação do navegador é só conforto, quem garante é o servidor.
 */
const { ErroDeRegra } = require('./erros');

const REGEX_DATA = /^(\d{4})-(\d{2})-(\d{2})$/;
const REGEX_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Formata um Date como AAAA-MM-DD no fuso local. */
function dataLocal(d) {
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

/** Formata um Date como HH:MM no fuso local. */
function horaLocal(d) {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Confere se o texto AAAA-MM-DD é uma data real (rejeita 2026-02-31). */
function dataExiste(texto) {
  const m = REGEX_DATA.exec(texto);
  if (!m) return false;
  const [ano, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(ano, mes - 1, dia);
  return d.getFullYear() === ano && d.getMonth() === mes - 1 && d.getDate() === dia;
}

/**
 * Lança 400 com todos os problemas encontrados.
 * @param {Array<[boolean, string]>} checagens pares [passou?, mensagem]
 * @throws {ErroDeRegra} 400 se alguma checagem falhou
 */
function exigir(checagens) {
  const erros = checagens.filter(([ok]) => !ok).map(([, msg]) => msg);
  if (erros.length > 0) throw new ErroDeRegra(400, erros.join(' '));
}

/** Converte para inteiro positivo ou lança 400. Protege ids vindos da URL. */
function validarId(valor) {
  const n = Number(valor);
  exigir([[Number.isInteger(n) && n > 0, 'Id inválido.']]);
  return n;
}

/**
 * @param {object} c corpo da requisição
 * @returns {{nome: string, email: string, senha: string}} dados limpos
 * @throws {ErroDeRegra} 400 se inválido
 */
function validarCadastro(c = {}) {
  const nome = typeof c.nome === 'string' ? c.nome.trim() : '';
  const email = typeof c.email === 'string' ? c.email.trim().toLowerCase() : '';
  const senha = typeof c.senha === 'string' ? c.senha : '';
  exigir([
    [nome.length >= 2 && nome.length <= 100, 'Nome deve ter de 2 a 100 caracteres.'],
    [REGEX_EMAIL.test(email) && email.length <= 120, 'E-mail inválido.'],
    [senha.length >= 8 && senha.length <= 72, 'Senha deve ter de 8 a 72 caracteres.'],
    [/[A-Za-z]/.test(senha) && /\d/.test(senha), 'Senha deve ter letras e números.'],
  ]);
  return { nome, email, senha };
}

/** @returns {{email: string, senha: string}} @throws {ErroDeRegra} 400 */
function validarLogin(c = {}) {
  const email = typeof c.email === 'string' ? c.email.trim().toLowerCase() : '';
  const senha = typeof c.senha === 'string' ? c.senha : '';
  exigir([
    [email.length > 0, 'Informe o e-mail.'],
    [senha.length > 0, 'Informe a senha.'],
  ]);
  return { email, senha };
}

/** @returns {{nome: string, capacidade: number, descricao: string|null}} @throws {ErroDeRegra} 400 */
function validarSala(c = {}) {
  const nome = typeof c.nome === 'string' ? c.nome.trim() : '';
  const capacidade = Number(c.capacidade);
  const descricao = typeof c.descricao === 'string' ? c.descricao.trim() : '';
  exigir([
    [nome.length >= 2 && nome.length <= 60, 'Nome da sala deve ter de 2 a 60 caracteres.'],
    [Number.isInteger(capacidade) && capacidade >= 1 && capacidade <= 500, 'Capacidade deve ser um inteiro de 1 a 500.'],
    [descricao.length <= 200, 'Descrição deve ter até 200 caracteres.'],
  ]);
  return { nome, capacidade, descricao: descricao || null };
}

/**
 * @param {object} c corpo da requisição
 * @returns {{salaId: number, data: string, horaInicio: string, horaFim: string}}
 * @throws {ErroDeRegra} 400 se inválido ou no passado
 */
function validarReserva(c = {}, agora = new Date()) {
  const salaId = Number(c.sala_id);
  const { data, hora_inicio: horaInicio, hora_fim: horaFim } = c;
  const dataOk = typeof data === 'string' && dataExiste(data);
  const iniOk = typeof horaInicio === 'string' && REGEX_HORA.test(horaInicio);
  const fimOk = typeof horaFim === 'string' && REGEX_HORA.test(horaFim);
  exigir([
    [Number.isInteger(salaId) && salaId > 0, 'sala_id inválido.'],
    [dataOk, 'Data inválida (use AAAA-MM-DD).'],
    [iniOk, 'Hora de início inválida (use HH:MM).'],
    [fimOk, 'Hora de fim inválida (use HH:MM).'],
  ]);
  exigir([
    [horaFim > horaInicio, 'A hora de fim deve ser depois da hora de início.'],
    [data > dataLocal(agora) || (data === dataLocal(agora) && horaInicio > horaLocal(agora)),
      'Não é possível reservar no passado.'],
  ]);
  return { salaId, data, horaInicio, horaFim };
}

module.exports = { validarId, validarCadastro, validarLogin, validarSala, validarReserva, dataLocal };