import fs from 'node:fs';
import { getJob, jobDir, isMine } from '@/lib/db.mjs';
import { getOwner } from '@/lib/web/owner.mjs';

export async function GET(_req, { params }) {
  const { id } = await params;
  const job = getJob(id);
  if (!isMine(job, await getOwner()) || job.status !== 'ready') return new Response('Not found', { status: 404 });
  const buf = fs.readFileSync(`${jobDir(id)}/result.zip`);
  const name = job.filename.replace(/\.zip$/i, '').replace(/[^\w.-]/g, '_') + '-react-native.zip';
  return new Response(buf, { headers: { 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="${name}"` } });
}
