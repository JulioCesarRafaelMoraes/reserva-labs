/**
 * Rotas de reservas (camada HTTP). O id do usuário vem sempre do token (req.usuario).
 */
const express = require('express');
const reservas = require('../servicos/reservas.servico');
const { autenticar, exigirPapel } = require('../middlewares/autenticar');

const router = express.Router();
router.use(autenticar);

// 200: aluno vê as suas; coordenador vê todas.
router.get('/', (req, res) => {
  res.json(reservas.listar(req.usuario.id, req.usuario.papel));
});

// 200: agregação de reservas por sala (só coordenador).
router.get('/resumo', exigirPapel('coordenador'), (req, res) => {
  res.json(reservas.resumo());
});

// 201 criada | 400 inválida | 404 sala | 409 regra violada
router.post('/', (req, res) => {
  res.status(201).json(reservas.reservar(req.usuario.id, req.body));
});

// 200 | 403 reserva de outro (IDOR) | 404 | 409 já cancelada
router.patch('/:id/cancelar', (req, res) => {
  res.json(reservas.cancelar(req.usuario.id, req.usuario.papel, req.params.id));
});

module.exports = router;