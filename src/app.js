/**
 * Monta a aplicação Express (camada HTTP): segurança, rotas, front estático e erros.
 */
const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
require('dotenv').config();

const authRotas = require('./rotas/auth.rotas');
const salasRotas = require('./rotas/salas.rotas');
const reservasRotas = require('./rotas/reservas.rotas');
const { naoEncontrado, tratarErros } = require('./middlewares/erros');

const app = express();

app.use(helmet()); // Segurança: cabeçalhos HTTP protetores (CSP, nosniff etc.)
// Segurança: CORS restrito à origem do .env (sem valor, bloqueia outras origens).
app.use(cors({ origin: process.env.CORS_ORIGIN || false }));
app.use(express.json({ limit: '10kb' })); // limite evita corpos gigantes

app.use('/api/auth', authRotas);
app.use('/api/salas', salasRotas);
app.use('/api/reservas', reservasRotas);

app.use(express.static(path.join(__dirname, '..', 'public'))); // front servido pelo Express
app.use('/api', naoEncontrado);
app.use(tratarErros); // sempre por último

module.exports = app;