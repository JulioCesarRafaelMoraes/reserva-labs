-- Esquema do banco (camada de dados).
-- Cada restrição abaixo protege uma regra; o serviço também confere, mas o banco é a última barreira.

CREATE TABLE IF NOT EXISTS usuarios (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  nome       TEXT NOT NULL,
  email      TEXT NOT NULL UNIQUE,                       -- um e-mail, uma conta
  senha_hash TEXT NOT NULL,                              -- nunca texto puro
  papel      TEXT NOT NULL CHECK (papel IN ('aluno', 'coordenador')),
  criado_em  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS salas (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  nome       TEXT NOT NULL UNIQUE,
  capacidade INTEGER NOT NULL CHECK (capacidade > 0),
  descricao  TEXT
);

CREATE TABLE IF NOT EXISTS reservas (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id),
  sala_id     INTEGER NOT NULL REFERENCES salas(id),
  data        TEXT NOT NULL,                             -- AAAA-MM-DD
  hora_inicio TEXT NOT NULL,                             -- HH:MM
  hora_fim    TEXT NOT NULL,                             -- HH:MM
  status      TEXT NOT NULL DEFAULT 'ativa' CHECK (status IN ('ativa', 'cancelada')),
  criado_em   TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (hora_fim > hora_inicio)                         -- intervalo válido
);

-- REGRA 1 (conflito de horário): o banco recusa reserva ativa que se sobreponha
-- a outra na mesma sala. Garante a regra mesmo com duas requisições simultâneas.
CREATE TRIGGER IF NOT EXISTS trg_reservas_sem_conflito
BEFORE INSERT ON reservas
WHEN NEW.status = 'ativa'
BEGIN
  SELECT RAISE(ABORT, 'CONFLITO_HORARIO')
  WHERE EXISTS (
    SELECT 1 FROM reservas
    WHERE sala_id = NEW.sala_id
      AND data = NEW.data
      AND status = 'ativa'
      AND NEW.hora_inicio < hora_fim
      AND NEW.hora_fim > hora_inicio
  );
END;