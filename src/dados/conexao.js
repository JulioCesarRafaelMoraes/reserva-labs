/**
 * Conexão com o SQLite (camada de dados).
 * Abre o banco, liga as chaves estrangeiras e aplica o schema.sql.
 */
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
require('dotenv').config();

// Caminho vem do .env: configuração fora do código.
const arquivoDb = path.resolve(process.env.DB_FILE || './reserva.db');
const db = new DatabaseSync(arquivoDb);

// SQLite não verifica FK por padrão; sem isto a chave estrangeira seria decorativa.
db.exec('PRAGMA foreign_keys = ON');
db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));

module.exports = db;