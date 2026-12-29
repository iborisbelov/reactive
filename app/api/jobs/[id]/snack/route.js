import QRCode from 'qrcode';
import { getJob, jobDir } from '@/lib/db.mjs';
import { getOwner } from '@/lib/web/owner.mjs';
import { publishSnack } from '@/lib/snack.mjs';

const pending = new Map(); // job id -> in-flight publish, so double clicks share one Snack

// POST -> { url, qr } : publishes the project to Expo Snack (compiled bundle only) and returns the Expo Go link
// plus a QR code as SVG. Owner only; cached until the preview is rebuilt.
export async function POST(_req, { params }) {
  const { id } = await params;
  const job = getJob(id);
  if (!job || job.owner !== (await getOwner())) return Response.json({ error: 'Not found' }, { status: 404 });
  if (job.status !== 'ready') return Response.json({ error: 'Project is not ready yet' }, { status: 409 });
  const entry = JSON.parse(job.report).entry;
  try {
    if (!pending.has(id)) pending.set(id, publishSnack(jobDir(id), { name: job.filename.replace(/\.zip$/i, ''), entry }).finally(() => pending.delete(id)));
    const snack = await pending.get(id);
    const qr = await QRCode.toString(snack.url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#171818', light: '#ffffff' } });
    return Response.json({ url: snack.url, qr, sdk: snack.sdkVersion.split('.')[0] });
  } catch (e) {
    console.error('[snack]', id, e.message);
    return Response.json({ error: 'Could not prepare the phone preview. Try again in a minute.' }, { status: 502 });
  }
}
