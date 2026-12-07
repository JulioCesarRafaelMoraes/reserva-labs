/**
 * Ponto de entrada: sobe o servidor HTTP.
 */
require('dotenv').config();
const app = require('./app');

const porta = process.env.PORT || 3000;
app.listen(porta, () => console.log(`Servidor em http://localhost:${porta}`));