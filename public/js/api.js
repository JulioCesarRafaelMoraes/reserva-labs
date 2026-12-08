/**
 * Cliente da API (front end): único arquivo que usa fetch.
 * Guarda o token na sessão da aba e transforma erros HTTP em exceções
 * com a mensagem que o servidor devolveu.
 */
const Api = (() => {
  // sessionStorage: some ao fechar a aba (menos tempo de exposição que localStorage).
  const guardar = (chave, valor) => sessionStorage.setItem(chave, valor);

  /** Chamada genérica. @throws {Error} com .status e a mensagem do servidor */
  async function req(metodo, url, corpo) {
    const headers = {};
    if (corpo !== undefined) headers['Content-Type'] = 'application/json';
    const token = sessionStorage.getItem('token');
    if (token) headers.Authorization = `Bearer ${token}`;

    let resp;
    try {
      resp = await fetch(url, {
        method: metodo,
        headers,
        body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
      });
    } catch {
      throw new Error('Não foi possível falar com o servidor.');
    }
    if (resp.status === 204) return null;

    let dados = null;
    try { dados = await resp.json(); } catch { /* resposta sem JSON */ }
    if (!resp.ok) {
      const erro = new Error((dados && dados.erro) || 'Erro inesperado.');
      erro.status = resp.status;
      throw erro;
    }
    return dados;
  }

  return {
    login: (email, senha) => req('POST', '/api/auth/login', { email, senha }),
    cadastrar: (nome, email, senha) => req('POST', '/api/auth/cadastro', { nome, email, senha }),
    salas: () => req('GET', '/api/salas'),
    criarSala: (sala) => req('POST', '/api/salas', sala),
    reservas: () => req('GET', '/api/reservas'),
    reservar: (dados) => req('POST', '/api/reservas', dados),
    cancelar: (id) => req('PATCH', `/api/reservas/${id}/cancelar`),
    resumo: () => req('GET', '/api/reservas/resumo'),

    salvarSessao(token, usuario) {
      guardar('token', token);
      guardar('usuario', JSON.stringify(usuario));
    },
    usuario() {
      try { return JSON.parse(sessionStorage.getItem('usuario')); } catch { return null; }
    },
    temSessao: () => Boolean(sessionStorage.getItem('token')),
    sair() { sessionStorage.clear(); },
  };
})();