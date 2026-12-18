import { getJob, jobDir } from '@/lib/db.mjs';
import { getOwner } from '@/lib/web/owner.mjs';
import { getUserByOwner } from '@/lib/web/auth.mjs';
import { ensureGrants, balance, spend } from '@/lib/credits.mjs';
import { requestEdit, editCost } from '@/lib/ai/editor.mjs';
import { listEdits, snapshot, restore, applyFiles, recordEdit } from '@/lib/ai/history.mjs';
import { rebuildFromOutput } from '@/lib/pipeline.mjs';

export const maxDuration = 180;
const busy = new Set(); // one edit at a time per project

async function context(params) {
  const { id } = await params;
  const job = getJob(id);
  const owner = await getOwner();
  if (!job || job.owner !== owner) return { error: Response.json({ error: 'Not found' }, { status: 404 }) };
  const signedIn = !!getUserByOwner(owner);
  ensureGrants(owner, { signedIn });
  return { job, owner, signedIn };
}

export async function GET(_req, { params }) {
  const c = await context(params);
  if (c.error) return c.error;
  return Response.json({ signedIn: c.signedIn, credits: balance(c.owner), edits: listEdits(c.job.id), configured: !!process.env.GROQ_API_KEY });
}

// POST { prompt } → applies the change, rebuilds the preview, charges credits.
export async function POST(req, { params }) {
  const c = await context(params);
  if (c.error) return c.error;
  const { job, owner, signedIn } = c;
  if (!signedIn) return Response.json({ error: 'Sign in to use the AI editor' }, { status: 401 });
  if (job.status !== 'ready') return Response.json({ error: 'Project is not ready yet' }, { status: 409 });
  const prompt = String((await req.json().catch(() => ({}))).prompt || '').trim().slice(0, 2000);
  if (prompt.length < 3) return Response.json({ error: 'Describe the change' }, { status: 400 });
  if (balance(owner) < 1) return Response.json({ error: 'No AI credits left', code: 'no_credits' }, { status: 402 });
  if (busy.has(job.id)) return Response.json({ error: 'Another edit is running on this project' }, { status: 409 });

  busy.add(job.id);
  const dir = jobDir(job.id);
  let version = null;
  try {
    const edit = await requestEdit(`${dir}/output`, prompt);
    version = snapshot(dir);
    applyFiles(dir, edit);
    const report = JSON.parse(job.report || '{}');
    report.warnings = [];
    await rebuildFromOutput(dir, report); // throws if the result doesn't bundle → rolled back below
    const credits = spend(owner, editCost(edit.usage), `${job.id}:${version}`);
    const files = [...edit.files.map(f => f.path), ...edit.deleted.map(p => `${p} (deleted)`)];
    recordEdit(job.id, { prompt, summary: edit.summary, files, credits, version });
    return Response.json({ ok: true, summary: edit.summary, files, credits, balance: balance(owner) });
  } catch (e) {
    if (version !== null) { restore(dir, version); await rebuildFromOutput(dir, JSON.parse(job.report || '{}')).catch(() => {}); }
    console.error('[editor]', job.id, e.message);
    if (e.code === 'ai_busy') return Response.json({ error: e.message, code: 'ai_busy' }, { status: 503 });
    return Response.json({ error: e.message.startsWith('AI') ? e.message : `The change could not be applied: ${e.message.split('\n')[0]}` }, { status: 422 });
  } finally {
    busy.delete(job.id);
  }
}
