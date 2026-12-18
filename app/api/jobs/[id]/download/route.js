import fs from 'node:fs';
import { getJob, jobDir, canDownload } from '@/lib/db.mjs';
import { getOwner } from '@/lib/web/owner.mjs';

export async function GET(_req, { params }) {
  const { id } = await params;
  const job = getJob(id);
  if (!job) return new Response('Not found', { status: 404 });
  if (!canDownload(job, await getOwner())) return new Response('Payment required', { status: 402 });
  const buf = fs.readFileSync(`${jobDir(id)}/result.zip`);
  const name = job.filename.replace(/\.zip$/i, '').replace(/[^\w.-]/g, '_') + '-react-native.zip';
  return new Response(buf, { headers: { 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="${name}"` } });
}
