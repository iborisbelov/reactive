import crypto from 'node:crypto';
import fs from 'node:fs';
import { db, jobDir } from '@/lib/db.mjs';
import { getOwner } from '@/lib/web/owner.mjs';

const MAX_UPLOAD = 20 * 1024 * 1024;

export async function POST(req) {
  const owner = await getOwner({ create: true });
  const form = await req.formData();
  const file = form.get('file');
  if (!file || typeof file === 'string') return Response.json({ error: 'No file uploaded' }, { status: 400 });
  if (!/\.zip$/i.test(file.name)) return Response.json({ error: 'Please upload a .zip archive of your React project' }, { status: 400 });
  if (file.size > MAX_UPLOAD) return Response.json({ error: 'Archive is larger than 20 MB. Remove node_modules and build folders.' }, { status: 413 });

  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.subarray(0, 2).toString() !== 'PK') return Response.json({ error: 'File is not a valid zip archive' }, { status: 400 });

  const id = crypto.randomBytes(9).toString('base64url');
  fs.mkdirSync(jobDir(id), { recursive: true });
  fs.writeFileSync(`${jobDir(id)}/upload.zip`, buf);
  const now = Date.now();
  db.prepare('INSERT INTO jobs (id, owner, filename, created_at, updated_at) VALUES (?, ?, ?, ?, ?)').run(id, owner, file.name.slice(0, 200), now, now);
  return Response.json({ id });
}
