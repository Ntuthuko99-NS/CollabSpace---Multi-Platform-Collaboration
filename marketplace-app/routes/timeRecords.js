import express from 'express';
import db, { seedDemoDataIfEmpty } from '../lib/db.js';
import { authenticate } from '../lib/auth.js';

const router = express.Router();

seedDemoDataIfEmpty();

function parseMinutes(timeStr){
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

function computeHoursDecimal(clockIn, clockOut){
  const diffMin = Math.max(0, parseMinutes(clockOut) - parseMinutes(clockIn));
  return Math.round((diffMin / 60) * 100) / 100;
}

function rowToDto(row){
  return {
    id: row.id,
    date: row.work_date,
    clockIn: row.clock_in,
    clockOut: row.clock_out,
    hours: computeHoursDecimal(row.clock_in, row.clock_out),
    status: row.status,
    notes: row.notes ?? null
  };
}

// List with pagination and filters
router.get('/', authenticate, (req, res) => {
  const { offset = '0', limit = '10', start, end, status } = req.query;
  const userId = req.user.id;

  const conditions = ['user_id = ?'];
  const params = [userId];
  if (start) { conditions.push('work_date >= ?'); params.push(start); }
  if (end)   { conditions.push('work_date <= ?'); params.push(end); }
  if (status){ conditions.push('status = ?'); params.push(status); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const total = db.prepare(`SELECT COUNT(1) as c FROM time_records ${where}`).get(...params).c;

  const stmt = db.prepare(`
    SELECT * FROM time_records
    ${where}
    ORDER BY work_date DESC
    LIMIT ? OFFSET ?
  `);
  const rows = stmt.all(...params, Number(limit), Number(offset));
  res.json({
    data: rows.map(rowToDto),
    page: { offset: Number(offset), limit: Number(limit), total }
  });
});

// Create
router.post('/', authenticate, (req, res) => {
  const userId = req.user.id;
  const { date, clockIn, clockOut, status = 'completed', notes = null } = req.body || {};
  if(!date || !clockIn || !clockOut) return res.status(400).json({ error: 'date, clockIn, clockOut are required' });
  if(parseMinutes(clockOut) < parseMinutes(clockIn)) return res.status(400).json({ error: 'clockOut must be after clockIn' });
  const stmt = db.prepare(`INSERT INTO time_records (user_id, work_date, clock_in, clock_out, status, notes) VALUES (?,?,?,?,?,?)`);
  const info = stmt.run(userId, date, clockIn, clockOut, status, notes);
  const row = db.prepare('SELECT * FROM time_records WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(rowToDto(row));
});

// Get by id
router.get('/:id', authenticate, (req, res) => {
  const row = db.prepare('SELECT * FROM time_records WHERE id = ? AND user_id = ?').get(Number(req.params.id), req.user.id);
  if(!row) return res.status(404).json({ error: 'Not found' });
  res.json(rowToDto(row));
});

// Update partial
router.patch('/:id', authenticate, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM time_records WHERE id = ? AND user_id = ?').get(id, req.user.id);
  if(!existing) return res.status(404).json({ error: 'Not found' });

  const { date, clockIn, clockOut, status, notes } = req.body || {};
  const newDate = date ?? existing.work_date;
  const newIn = clockIn ?? existing.clock_in;
  const newOut = clockOut ?? existing.clock_out;
  if(parseMinutes(newOut) < parseMinutes(newIn)) return res.status(400).json({ error: 'clockOut must be after clockIn' });

  db.prepare(`UPDATE time_records SET work_date = ?, clock_in = ?, clock_out = ?, status = ?, notes = ?, updated_at = datetime('now') WHERE id = ?`).run(
    newDate, newIn, newOut, status ?? existing.status, notes ?? existing.notes, id
  );
  const row = db.prepare('SELECT * FROM time_records WHERE id = ?').get(id);
  res.json(rowToDto(row));
});

// Delete
router.delete('/:id', authenticate, (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM time_records WHERE id = ? AND user_id = ?').run(id, req.user.id);
  if(info.changes === 0) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
});

// CSV export with same filters
router.get('/export.csv', authenticate, (req, res) => {
  const { start, end, status } = req.query;
  const userId = req.user.id;
  const conditions = ['user_id = ?'];
  const params = [userId];
  if (start) { conditions.push('work_date >= ?'); params.push(start); }
  if (end)   { conditions.push('work_date <= ?'); params.push(end); }
  if (status){ conditions.push('status = ?'); params.push(status); }
  const where = `WHERE ${conditions.join(' AND ')}`;
  const rows = db.prepare(`SELECT * FROM time_records ${where} ORDER BY work_date ASC`).all(...params);
  const header = ['date','clockIn','clockOut','hours','status'];
  const csv = [header.join(',')].concat(rows.map(r => {
    const dto = rowToDto(r);
    return [dto.date, dto.clockIn, dto.clockOut, dto.hours, dto.status].join(',');
  })).join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="time-records.csv"');
  res.send(csv);
});

export default router;

