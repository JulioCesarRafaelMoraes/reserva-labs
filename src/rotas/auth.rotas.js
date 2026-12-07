/**
 * Rotas de autenticação (camada HTTP): cadastro e login.
 * Rota fina: só traduz HTTP e chama o serviço.
 */
const express = require('express');
const rateLimit = require('express-rate-limit');
const auth = require('../servicos/auth.servico');
const { ErroDeRegra } = require('../erros');

const router = express.Router();

// Segurança: limita tentativas de login (força bruta). Só as falhas contam.
const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next) => next(new ErroDeRegra(429, 'Muitas tentativas. Tente de novo em 15 minutos.')),
});

// 201 criado | 400 inválido | 409 e-mail já cadastrado
router.post('/cadastro', (req, res) => {
  res.status(201).json(auth.cadastrar(req.body));
});

// 200 ok | 400 faltou campo | 401 credenciais inválidas | 429 muitas tentativas
router.post('/login', limiteLogin, (req, res) => {
  res.json(auth.login(req.body));
});

module.exports = router;