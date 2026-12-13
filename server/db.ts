import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const DB_PATH = path.resolve(process.cwd(), "edupulse.db");

export const db = new DatabaseSync(DB_PATH);
db.exec("PRAGMA foreign_keys = ON;");

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  department TEXT NOT NULL,
  academic_year TEXT NOT NULL,
  section TEXT NOT NULL,
  mentor_id TEXT NOT NULL,
  mentor_name TEXT NOT NULL,
  previous_attendance REAL,
  current_attendance REAL,
  previous_marks REAL,
  current_marks REAL,
  previous_assignments REAL,
  current_assignments REAL,
  previous_engagement REAL,
  current_engagement REAL,
  last_updated TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS student_observations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id TEXT NOT NULL,
  label TEXT NOT NULL,
  date TEXT NOT NULL,
  attendance REAL,
  marks REAL,
  assignments REAL,
  engagement REAL,
  note TEXT,
  is_simulated INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS mentors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  department TEXT NOT NULL,
  email TEXT NOT NULL,
  specialization TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  triggered_rules_json TEXT NOT NULL,
  missing_indicators_json TEXT NOT NULL,
  explanation TEXT NOT NULL,
  review_status TEXT NOT NULL,
  generated_at TEXT NOT NULL,
  reviewed_at TEXT,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS interventions (
  id TEXT PRIMARY KEY,
  alert_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  mentor_id TEXT NOT NULL,
  assigned_mentor TEXT NOT NULL,
  support_action TEXT NOT NULL,
  notes TEXT NOT NULL,
  status TEXT NOT NULL,
  date_created TEXT NOT NULL,
  follow_up_date TEXT NOT NULL,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS follow_up_records (
  id TEXT PRIMARY KEY,
  intervention_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  date TEXT NOT NULL,
  author TEXT NOT NULL,
  note TEXT NOT NULL,
  is_simulated INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (intervention_id) REFERENCES interventions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL
);
`;

export function initializeDatabaseSchema() {
  const schemaFile = path.resolve(process.cwd(), "server", "schema.sql");
  if (!fs.existsSync(schemaFile)) {
    fs.mkdirSync(path.dirname(schemaFile), { recursive: true });
    fs.writeFileSync(schemaFile, SCHEMA_SQL.trim() + "\n", "utf-8");
  }
  db.exec(SCHEMA_SQL);
}
