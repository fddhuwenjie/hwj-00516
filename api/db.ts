import Database from 'better-sqlite3'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const dbPath = path.join(__dirname, '..', 'data', 'volunteer.db')
const db = new Database(dbPath)

db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS volunteers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      skills TEXT DEFAULT '[]',
      available_time TEXT DEFAULT '[]',
      team TEXT DEFAULT '',
      total_hours REAL DEFAULT 0,
      star_level INTEGER DEFAULT 1,
      emergency_contact TEXT DEFAULT '',
      status TEXT DEFAULT 'pending',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      service_type TEXT NOT NULL,
      location TEXT NOT NULL,
      date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      needed_count INTEGER NOT NULL,
      required_skills TEXT DEFAULT '[]',
      manager_id INTEGER,
      description TEXT DEFAULT '',
      registration_deadline TEXT NOT NULL,
      status TEXT DEFAULT 'recruiting',
      sign_in_code TEXT,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      volunteer_id INTEGER NOT NULL,
      project_id INTEGER NOT NULL,
      status TEXT DEFAULT 'pending',
      skill_match_score REAL DEFAULT 0,
      group_name TEXT DEFAULT '',
      position TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (volunteer_id) REFERENCES volunteers(id),
      FOREIGN KEY (project_id) REFERENCES projects(id)
    );

    CREATE TABLE IF NOT EXISTS sign_ins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      volunteer_id INTEGER NOT NULL,
      project_id INTEGER NOT NULL,
      sign_in_time TEXT,
      sign_out_time TEXT,
      actual_hours REAL DEFAULT 0,
      is_late INTEGER DEFAULT 0,
      is_early_leave INTEGER DEFAULT 0,
      remark TEXT DEFAULT '',
      manager_remark TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (volunteer_id) REFERENCES volunteers(id),
      FOREIGN KEY (project_id) REFERENCES projects(id)
    );

    CREATE TABLE IF NOT EXISTS teams (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS certificates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      volunteer_id INTEGER NOT NULL,
      project_id INTEGER,
      certificate_no TEXT NOT NULL UNIQUE,
      hours REAL DEFAULT 0,
      issued_at TEXT DEFAULT (datetime('now', 'localtime')),
      content_html TEXT,
      FOREIGN KEY (volunteer_id) REFERENCES volunteers(id),
      FOREIGN KEY (project_id) REFERENCES projects(id)
    );
  `)
}

export default db
