import fs from 'node:fs';
import { db, getJob, jobDir, canDownload, hasActiveSubscription } from '@/lib/db.mjs';
import { getOwner } from '@/lib/web/owner.mjs';
import { publicEnv } from '@/lib/pipeline.mjs';

export async function GET(_req, { params }) {
  const { id } = await params;
  const job = getJob(id);
  if (!job) return Response.json({ error: 'Not found' }, { status: 404 });
  const owner = await getOwner();
  let tree = [];
  try { tree = JSON.parse(fs.readFileSync(`${jobDir(id)}/tree.json`, 'utf8')); } catch {}
  const report = job.report ? JSON.parse(job.report) : null;
  const mine = !!owner && job.owner === owner;
  return Response.json({
    id: job.id, filename: job.filename, status: job.status, error: job.error,
    report: report && { converted: report.converted.length, copied: report.copied.length, warnings: report.warnings, notes: report.notes || [], entry: report.entry, pageBg: report.pageBg || null },
    tree,
    unlocked: canDownload(job, owner),
    subscribed: owner ? hasActiveSubscription(owner) : false,
    mine,
    // Next.js projects: the app talks to the project's own server (server/ folder) at this address.
    server: report?.server && mine ? { ...report.server, url: publicEnv(`${jobDir(id)}/output`).EXPO_PUBLIC_API_URL || '' } : null,
  });
}

// Owner deletes a project (files and record). Processing jobs are left alone.
export async function DELETE(_req, { params }) {
  const { id } = await params;
  const job = getJob(id);
  if (!job || job.owner !== (await getOwner())) return Response.json({ error: 'Not found' }, { status: 404 });
  if (job.status === 'processing') return Response.json({ error: 'Project is converting, try again in a moment' }, { status: 409 });
  db.prepare('DELETE FROM jobs WHERE id = ?').run(id);
  fs.rmSync(jobDir(id), { recursive: true, force: true });
  return Response.json({ ok: true });
}

// Owner renames a project: { name }.
export async function PATCH(req, { params }) {
  const { id } = await params;
  const job = getJob(id);
  if (!job || job.owner !== (await getOwner())) return Response.json({ error: 'Not found' }, { status: 404 });
  const { name } = await req.json().catch(() => ({}));
  const clean = String(name || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 80);
  if (!clean) return Response.json({ error: 'Enter a name' }, { status: 400 });
  db.prepare('UPDATE jobs SET filename = ? WHERE id = ?').run(clean, id);
  return Response.json({ ok: true, name: clean });
}
