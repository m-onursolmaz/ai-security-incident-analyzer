import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import config from '../config/index.js';

const dataDir = path.dirname(config.dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(config.dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS analyses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    input_content TEXT NOT NULL,
    incident_summary TEXT NOT NULL,
    risk_level TEXT NOT NULL,
    primary_attack_type TEXT NOT NULL,
    result_json TEXT NOT NULL,
    feedback INTEGER,
    created_at TEXT NOT NULL
  );
`);

// Rapor (PDF/Markdown) indirme kayıtları. Yalnızca e-posta doğrulaması başarılı
// olup rapor gerçekten üretildiğinde bir satır eklenir (bkz. reportDownloadRepository.js).
db.exec(`
  CREATE TABLE IF NOT EXISTS report_downloads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    analysis_id INTEGER NOT NULL,
    email TEXT NOT NULL,
    format TEXT NOT NULL CHECK(format IN ('pdf', 'markdown')),
    downloaded_at TEXT NOT NULL,
    FOREIGN KEY (analysis_id) REFERENCES analyses(id)
  );
`);

export default db;
