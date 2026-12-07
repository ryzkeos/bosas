export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS doctors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  specialty TEXT NOT NULL CHECK (specialty IN ('ear', 'nose', 'throat')),
  room TEXT,
  consult_fee_minor INTEGER NOT NULL DEFAULT 0 CHECK (consult_fee_minor >= 0),
  note TEXT,
  schedule_days TEXT NOT NULL DEFAULT 'mon,tue,wed,thu,fri',
  start_time TEXT NOT NULL DEFAULT '08:00',
  end_time TEXT NOT NULL DEFAULT '17:00',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'desk', 'cashier', 'doctor')),
  doctor_id INTEGER UNIQUE REFERENCES doctors (id) ON DELETE CASCADE,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS counters (
  name TEXT PRIMARY KEY,
  last_seq INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS patients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_date TEXT NOT NULL,
  ticket_seq INTEGER NOT NULL,
  patient_number TEXT NOT NULL,
  full_name TEXT NOT NULL,
  philhealth_number TEXT,
  contact_number TEXT NOT NULL,
  address TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'on_process', 'done', 'cancelled')),
  registered_by INTEGER REFERENCES users (id) ON DELETE SET NULL,
  registered_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  paid_at TEXT,
  done_at TEXT,
  UNIQUE (ticket_date, ticket_seq)
);
CREATE INDEX IF NOT EXISTS idx_patients_date_status ON patients (ticket_date, status);

CREATE TABLE IF NOT EXISTS consults (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES patients (id) ON DELETE CASCADE,
  doctor_id INTEGER NOT NULL REFERENCES doctors (id) ON DELETE RESTRICT,
  complaint TEXT NOT NULL,
  fee_minor INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'waiting', 'serving', 'done', 'cancelled')),
  queued_seq INTEGER,
  queued_at TEXT,
  called_at TEXT,
  done_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_consults_doctor_status ON consults (doctor_id, status, queued_seq);
CREATE INDEX IF NOT EXISTS idx_consults_patient ON consults (patient_id);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  receipt_number TEXT NOT NULL UNIQUE,
  patient_id INTEGER NOT NULL UNIQUE REFERENCES patients (id) ON DELETE CASCADE,
  cashier_id INTEGER REFERENCES users (id) ON DELETE SET NULL,
  total_minor INTEGER NOT NULL,
  method TEXT NOT NULL CHECK (method IN ('cash', 'gcash', 'card')),
  reference_number TEXT,
  tendered_minor INTEGER NOT NULL,
  change_minor INTEGER NOT NULL,
  paid_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS operation_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  action TEXT NOT NULL,
  text TEXT NOT NULL,
  user_id INTEGER REFERENCES users (id) ON DELETE SET NULL,
  doctor_id INTEGER REFERENCES doctors (id) ON DELETE CASCADE,
  patient_id INTEGER REFERENCES patients (id) ON DELETE CASCADE,
  consult_id INTEGER
);
CREATE INDEX IF NOT EXISTS idx_log_doctor ON operation_log (doctor_id, id);
`;
