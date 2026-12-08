/**
 * Rotas de salas (camada HTTP). Leitura para qualquer logado; escrita só do coordenador.
 */
const express = require('express');
const salas = require('../servicos/salas.servico');
const { autenticar, exigirPapel } = require('../middlewares/autenticar');

const router = express.Router();
router.use(autenticar);

router.get('/', (req, res) => res.json(salas.listar()));                       // 200
router.get('/:id', (req, res) => res.json(salas.obter(req.params.id)));        // 200 | 404

// Segurança: criar, editar e remover exigem papel coordenador (403 para aluno).
router.post('/', exigirPapel('coordenador'), (req, res) => {
  res.status(201).json(salas.criar(req.body));                                 // 201 | 400 | 409
});
router.put('/:id', exigirPapel('coordenador'), (req, res) => {
  res.json(salas.atualizar(req.params.id, req.body));                          // 200 | 400 | 404 | 409
});
router.delete('/:id', exigirPapel('coordenador'), (req, res) => {
  salas.remover(req.params.id);
  res.status(204).end();                                                       // 204 | 404 | 409
});

module.exports = router;