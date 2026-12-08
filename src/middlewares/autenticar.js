/**
 * Middlewares de autenticação e autorização (camada HTTP).
 * autenticar: confere o JWT. exigirPapel: restringe a rota a certos papéis.
 */
const jwt = require('jsonwebtoken');
const { ErroDeRegra } = require('../erros');

/**
 * Valida o token "Authorization: Bearer <jwt>" e preenche req.usuario.
 * Segurança: id e papel vêm do token assinado, nunca do corpo ou da URL.
 * @throws {ErroDeRegra} 401 se faltar token ou se for inválido/expirado
 */
function autenticar(req, res, next) {
  const [tipo, token] = (req.headers.authorization || '').split(' ');
  if (tipo !== 'Bearer' || !token) throw new ErroDeRegra(401, 'Faça login para continuar.');

  let dados;
  try {
    // Fixar o algoritmo evita aceitar tokens assinados de outro jeito.
    dados = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw new ErroDeRegra(401, 'Sessão inválida ou expirada.');
  }
  req.usuario = { id: Number(dados.sub), papel: dados.papel };
  next();
}

/**
 * Autorização por papel: depois de autenticar, confere se o papel é permitido.
 * @param {...string} papeis papéis aceitos
 * @throws {ErroDeRegra} 403 se o papel não está na lista
 */
function exigirPapel(...papeis) {
  return (req, res, next) => {
    if (!papeis.includes(req.usuario.papel)) {
      throw new ErroDeRegra(403, 'Você não tem permissão para esta ação.');
    }
    next();
  };
}

module.exports = { autenticar, exigirPapel };