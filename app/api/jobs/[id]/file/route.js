import fs from 'node:fs';
import path from 'node:path';
import { getJob, jobDir, canDownload } from '@/lib/db.mjs';
import { getOwner } from '@/lib/web/owner.mjs';

const FREE_LINES = 12;

// Code viewer: full file when unlocked, otherwise only the first lines.
export async function GET(req, { params }) {
  const { id } = await params;
  const job = getJob(id);
  if (!job || job.status !== 'ready') return Response.json({ error: 'Not found' }, { status: 404 });
  const rel = new URL(req.url).searchParams.get('path') || '';
  const tree = JSON.parse(fs.readFileSync(`${jobDir(id)}/tree.json`, 'utf8'));
  if (!tree.includes(rel)) return Response.json({ error: 'Not found' }, { status: 404 });
  const content = fs.readFileSync(path.join(jobDir(id), 'output', rel), 'utf8');
  const unlocked = canDownload(job, await getOwner());
  const lines = content.split('\n');
  return Response.json({ path: rel, content: unlocked ? content : lines.slice(0, FREE_LINES).join('\n'), truncated: !unlocked && lines.length > FREE_LINES, totalLines: lines.length });
}
