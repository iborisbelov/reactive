// Versions for AI edits: before each edit, output/ is copied to versions/<n>; undo restores the last copy.
import fs from 'node:fs';
import path from 'node:path';
import { db } from '@/lib/db.mjs';

db.exec(`
  CREATE TABLE IF NOT EXISTS edits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id TEXT NOT NULL,
    prompt TEXT NOT NULL,
    summary TEXT,
    files TEXT,                -- JSON list of changed paths
    credits INTEGER NOT NULL DEFAULT 0,
    version INTEGER NOT NULL,  -- snapshot taken before this edit
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS edits_job ON edits(job_id);
`);

export const listEdits = jobId => db.prepare('SELECT id, prompt, summary, files, credits, created_at FROM edits WHERE job_id = ? ORDER BY id DESC').all(jobId).map(e => ({ ...e, files: JSON.parse(e.files || '[]') }));

export function snapshot(dir) {
  const v = (db.prepare('SELECT MAX(version) v FROM edits WHERE job_id = ?').get(path.basename(dir)).v ?? 0) + 1;
  const dest = path.join(dir, 'versions', String(v));
  fs.rmSync(dest, { recursive: true, force: true });
  fs.cpSync(path.join(dir, 'output'), dest, { recursive: true });
  return v;
}

export function restore(dir, v) {
  const src = path.join(dir, 'versions', String(v));
  const out = path.join(dir, 'output');
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(src, out, { recursive: true });
  fs.rmSync(src, { recursive: true, force: true });
}

export function applyFiles(dir, { files, deleted }) {
  const out = path.join(dir, 'output');
  for (const p of deleted) fs.rmSync(path.join(out, p), { force: true });
  for (const f of files) { fs.mkdirSync(path.dirname(path.join(out, f.path)), { recursive: true }); fs.writeFileSync(path.join(out, f.path), f.content); }
}

export function recordEdit(jobId, row) {
  db.prepare('INSERT INTO edits (job_id, prompt, summary, files, credits, version, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(jobId, row.prompt, row.summary, JSON.stringify(row.files), row.credits, row.version, Date.now());
}

export const lastEdit = jobId => db.prepare('SELECT id, version FROM edits WHERE job_id = ? ORDER BY id DESC LIMIT 1').get(jobId);
export const deleteEdit = id => db.prepare('DELETE FROM edits WHERE id = ?').run(id);
