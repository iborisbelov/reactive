import crypto from 'node:crypto';
import fs from 'node:fs';
import AdmZip from 'adm-zip';
import { db, jobDir } from '@/lib/db.mjs';
import { getOwner } from '@/lib/web/owner.mjs';

const MAX_DOWNLOAD = 30 * 1024 * 1024;

// POST { url } — public GitHub repo, optionally a branch and folder:
// https://github.com/owner/repo, …/tree/<branch>, …/tree/<branch>/<folder>
// Lovable, Bolt and v0 export to GitHub, so this covers them too.
export async function POST(req) {
  const owner = await getOwner({ create: true });
  const { url } = await req.json().catch(() => ({}));
  const m = String(url || '').trim().match(/^https?:\/\/(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:\/tree\/([^/]+)(?:\/(.+?))?)?\/?$/);
  if (!m) return Response.json({ error: 'Paste a public GitHub link like https://github.com/user/repo' }, { status: 400 });
  const [, user, repo, branchArg, folder] = m;
  const gh = { headers: { 'User-Agent': 'reactive.to', Accept: 'application/vnd.github+json' } };

  let branch = branchArg;
  if (!branch) {
    const info = await fetch(`https://api.github.com/repos/${user}/${repo}`, gh);
    if (info.status === 404) return Response.json({ error: 'Repository not found. Only public repositories can be imported for now.' }, { status: 404 });
    if (!info.ok) return Response.json({ error: 'GitHub is not responding, try again in a minute' }, { status: 502 });
    branch = (await info.json()).default_branch;
  }

  const res = await fetch(`https://codeload.github.com/${user}/${repo}/zip/refs/heads/${encodeURIComponent(branch)}`, { headers: gh.headers });
  if (!res.ok) return Response.json({ error: `Could not download branch “${branch}”` }, { status: 404 });
  if (Number(res.headers.get('content-length') || 0) > MAX_DOWNLOAD) return Response.json({ error: 'Repository is larger than 30 MB' }, { status: 413 });
  const chunks = []; let size = 0;
  for await (const c of res.body) { size += c.length; if (size > MAX_DOWNLOAD) return Response.json({ error: 'Repository is larger than 30 MB' }, { status: 413 }); chunks.push(c); }
  let buf = Buffer.concat(chunks);

  if (folder) {
    // Keep only the requested folder, re-rooted so the converter sees it as the project root.
    const src = new AdmZip(buf), out = new AdmZip();
    const prefix = `${src.getEntries()[0]?.entryName.split('/')[0]}/${folder.replace(/\/$/, '')}/`;
    for (const e of src.getEntries()) if (!e.isDirectory && e.entryName.startsWith(prefix)) out.addFile(`${repo}/${e.entryName.slice(prefix.length)}`, e.getData());
    if (!out.getEntries().length) return Response.json({ error: `Folder “${folder}” not found in the repository` }, { status: 404 });
    buf = out.toBuffer();
  }

  const id = crypto.randomBytes(9).toString('base64url');
  fs.mkdirSync(jobDir(id), { recursive: true });
  fs.writeFileSync(`${jobDir(id)}/upload.zip`, buf);
  const now = Date.now();
  db.prepare('INSERT INTO jobs (id, owner, filename, created_at, updated_at) VALUES (?, ?, ?, ?, ?)').run(id, owner, `${folder ? folder.split('/').pop() : repo}.zip`, now, now);
  return Response.json({ id });
}
