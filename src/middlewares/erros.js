/**
 * Tratamento centralizado de erros (camada HTTP).
 * Toda falha passa por aqui: as rotas não montam resposta de erro.
 */
const { ErroDeRegra } = require('../erros');

/** Responde 404 para rota inexistente. */
function naoEncontrado(req, res, next) {
  next(new ErroDeRegra(404, 'Rota não encontrada.'));
}

/**
 * Converte erros em respostas JSON.
 * Segurança: erro inesperado vira 500 genérico; detalhes ficam só no log do servidor.
 */
function tratarErros(err, req, res, next) {
  if (err instanceof ErroDeRegra) return res.status(err.status).json({ erro: err.message });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ erro: 'JSON inválido.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ erro: 'Corpo grande demais.' });
  console.error(err);
  return res.status(500).json({ erro: 'Erro interno do servidor.' });
}

module.exports = { naoEncontrado, tratarErros };