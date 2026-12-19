import fs from 'node:fs';
import { getJob, jobDir } from '@/lib/db.mjs';
import { getOwner } from '@/lib/web/owner.mjs';
import { rebuildFromOutput } from '@/lib/pipeline.mjs';

// Next.js projects: the owner sets the address of their deployed server/ folder. It goes into the app's .env
// as EXPO_PUBLIC_API_URL and the preview is rebuilt, so screens load real data from that server.
export async function POST(req, { params }) {
  const { id } = await params;
  const job = getJob(id);
  if (!job || job.owner !== (await getOwner())) return Response.json({ error: 'Not found' }, { status: 404 });
  if (job.status !== 'ready') return Response.json({ error: 'Project is not ready yet' }, { status: 409 });
  const raw = String((await req.json().catch(() => ({}))).url || '').trim();
  let url = '';
  if (raw) {
    try {
      const u = new URL(/^[a-z]+:\/\//i.test(raw) ? raw : `https://${raw}`);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error();
      url = (u.origin + u.pathname).replace(/\/+$/, '');
    } catch { return Response.json({ error: 'Enter the address of your server, e.g. https://my-app.vercel.app' }, { status: 400 }); }
  }
  const dir = jobDir(id);
  const envPath = `${dir}/output/.env`;
  let env = '';
  try { env = fs.readFileSync(envPath, 'utf8'); } catch {}
  const line = `EXPO_PUBLIC_API_URL=${url}`;
  env = /^\s*EXPO_PUBLIC_API_URL\s*=.*$/m.test(env) ? env.replace(/^\s*EXPO_PUBLIC_API_URL\s*=.*$/m, line) : `${line}\n${env}`;
  fs.writeFileSync(envPath, env);
  try {
    await rebuildFromOutput(dir, JSON.parse(job.report || '{}'));
  } catch (e) {
    return Response.json({ error: `Preview could not be rebuilt: ${e.message.split('\n')[0]}` }, { status: 500 });
  }
  return Response.json({ ok: true, url });
}
