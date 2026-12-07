/**
 * Erros de domínio da aplicação (usado por serviços e pelo tratador de erros).
 * Carrega o status HTTP, assim a regra violada vira resposta adequada sem a rota decidir nada.
 */
class ErroDeRegra extends Error {
  /**
   * @param {number} status   status HTTP (400, 401, 403, 404, 409...)
   * @param {string} mensagem texto seguro para o cliente
   */
  constructor(status, mensagem) {
    super(mensagem);
    this.name = 'ErroDeRegra';
    this.status = status;
  }
}

module.exports = { ErroDeRegra };