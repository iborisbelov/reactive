import fs from 'node:fs';
import path from 'node:path';
import { getJob, jobDir, isMine } from '@/lib/db.mjs';
import { getOwner } from '@/lib/web/owner.mjs';

// Code viewer, for the project's owner.
export async function GET(req, { params }) {
  const { id } = await params;
  const job = getJob(id);
  if (!isMine(job, await getOwner()) || job.status !== 'ready') return Response.json({ error: 'Not found' }, { status: 404 });
  const rel = new URL(req.url).searchParams.get('path') || '';
  const tree = JSON.parse(fs.readFileSync(`${jobDir(id)}/tree.json`, 'utf8'));
  if (!tree.includes(rel)) return Response.json({ error: 'Not found' }, { status: 404 });
  return Response.json({ path: rel, content: fs.readFileSync(path.join(jobDir(id), 'output', rel), 'utf8') });
}
