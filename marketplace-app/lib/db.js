import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';

const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'app.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS time_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  work_date TEXT NOT NULL, -- YYYY-MM-DD
  clock_in TEXT NOT NULL,  -- HH:mm
  clock_out TEXT NOT NULL, -- HH:mm
  status TEXT NOT NULL DEFAULT 'completed',
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_time_records_user_date ON time_records(user_id, work_date);
`);

export function seedDemoDataIfEmpty() {
  const count = db.prepare('SELECT COUNT(1) as c FROM time_records').get().c;
  if (count > 0) return;

  const demoRows = [
    ['u1','2023-06-01','08:00','17:00','completed'],
    ['u1','2023-06-02','08:30','17:30','completed'],
    ['u1','2023-06-05','09:00','18:15','completed'],
    ['u1','2023-06-06','08:45','17:45','completed'],
    ['u1','2023-06-07','08:15','17:30','completed'],
    ['u1','2023-06-08','09:00','17:00','completed'],
    ['u1','2023-06-09','08:00','16:00','completed'],
    ['u1','2023-06-12','08:30','17:45','completed'],
    ['u1','2023-06-13','08:15','17:15','completed'],
    ['u1','2023-06-14','09:10','18:20','completed']
  ];
  const stmt = db.prepare(`INSERT INTO time_records (user_id, work_date, clock_in, clock_out, status) VALUES (?,?,?,?,?)`);
  const tx = db.transaction((rows) => {
    for (const r of rows) stmt.run(r);
  });
  tx(demoRows);
}

export default db;

