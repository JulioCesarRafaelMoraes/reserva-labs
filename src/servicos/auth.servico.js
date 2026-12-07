/**
 * Serviço de autenticação (camada de serviços): cadastro, login e emissão do JWT.
 */
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const usuarios = require('../dados/usuarios.dados');
const { validarCadastro, validarLogin } = require('../validacao');
const { ErroDeRegra } = require('../erros');

/**
 * Cadastra um novo aluno.
 * Segurança: o papel é sempre 'aluno'; nunca vem do corpo (senão qualquer um se cadastraria como coordenador).
 * Segurança: a senha é guardada só como hash bcrypt.
 * @param {object} corpo {nome, email, senha}
 * @returns {{id: number, nome: string, email: string, papel: string}}
 * @throws {ErroDeRegra} 400 se inválido, 409 se o e-mail já existe
 */
function cadastrar(corpo) {
  const { nome, email, senha } = validarCadastro(corpo);
  if (usuarios.buscarPorEmail(email)) throw new ErroDeRegra(409, 'E-mail já cadastrado.');
  const id = usuarios.criar({ nome, email, senhaHash: bcrypt.hashSync(senha, 10), papel: 'aluno' });
  return { id, nome, email, papel: 'aluno' };
}

/**
 * Autentica e devolve um JWT.
 * Segurança: mesma mensagem para e-mail inexistente e senha errada, para não revelar quais e-mails existem.
 * @param {object} corpo {email, senha}
 * @returns {{token: string, usuario: object}}
 * @throws {ErroDeRegra} 400 se faltar campo, 401 se credenciais inválidas
 */
function login(corpo) {
  const { email, senha } = validarLogin(corpo);
  const u = usuarios.buscarPorEmail(email);
  if (!u || !bcrypt.compareSync(senha, u.senha_hash)) {
    throw new ErroDeRegra(401, 'E-mail ou senha inválidos.');
  }
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET não configurado no .env');
  // O id (sub) e o papel vão assinados no token: o servidor confia neles, não no corpo da requisição.
  const token = jwt.sign({ papel: u.papel }, process.env.JWT_SECRET, {
    subject: String(u.id),
    expiresIn: process.env.JWT_EXPIRES_IN || '2h',
  });
  return { token, usuario: { id: u.id, nome: u.nome, email: u.email, papel: u.papel } };
}

module.exports = { cadastrar, login };