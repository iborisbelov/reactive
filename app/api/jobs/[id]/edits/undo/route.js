import { getJob, jobDir } from '@/lib/db.mjs';
import { getOwner } from '@/lib/web/owner.mjs';
import { lastEdit, restore, deleteEdit } from '@/lib/ai/history.mjs';
import { rebuildFromOutput } from '@/lib/pipeline.mjs';

// Reverts the most recent AI edit (credits are not refunded).
export async function POST(_req, { params }) {
  const { id } = await params;
  const job = getJob(id);
  if (!job || job.owner !== (await getOwner())) return Response.json({ error: 'Not found' }, { status: 404 });
  const last = lastEdit(id);
  if (!last) return Response.json({ error: 'Nothing to undo' }, { status: 409 });
  const dir = jobDir(id);
  restore(dir, last.version);
  deleteEdit(last.id);
  await rebuildFromOutput(dir, JSON.parse(job.report || '{}'));
  return Response.json({ ok: true });
}
