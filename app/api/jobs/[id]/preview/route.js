import fs from 'node:fs';
import { getJob, jobDir } from '@/lib/db.mjs';

// Preview runs untrusted converted code: serve it with a CSP sandbox so it gets an opaque origin
// (no access to our cookies / API), even when opened directly instead of through the iframe.
export async function GET(_req, { params }) {
  const { id } = await params;
  const job = getJob(id);
  if (!job || job.status !== 'ready') return new Response('Not ready', { status: 404 });
  const html = fs.readFileSync(`${jobDir(id)}/preview.html`);
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': `sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline' https://unpkg.com; worker-src blob:; frame-src 'self' about:; style-src 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com; img-src data: blob: https:; font-src data: https://fonts.gstatic.com; connect-src https: blob: data:${process.env.NODE_ENV === 'production' ? '' : ' http://localhost:* http://127.0.0.1:*'}`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=300',
    },
  });
}
