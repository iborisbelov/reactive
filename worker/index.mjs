// Background worker: polls queued jobs and processes them one by one.
import { db, jobDir, setJob } from '../lib/db.mjs';
import { processJob } from '../lib/pipeline.mjs';

const POLL_MS = 1000;

async function tick() {
  // Atomically claim the oldest queued job.
  const job = db.prepare(`UPDATE jobs SET status = 'processing', updated_at = ? WHERE id = (SELECT id FROM jobs WHERE status = 'queued' ORDER BY created_at LIMIT 1) RETURNING *`).get(Date.now());
  if (!job) return false;
  const started = Date.now();
  console.log(`[worker] ${job.id} ${job.filename} …`);
  try {
    const report = await processJob(jobDir(job.id));
    setJob(job.id, { status: 'ready', report: JSON.stringify(report), error: null });
    console.log(`[worker] ${job.id} ready in ${Date.now() - started}ms (${report.converted.length} files, ${report.warnings.length} warnings)`);
  } catch (e) {
    setJob(job.id, { status: 'failed', error: String(e.message || e).slice(0, 2000) });
    console.error(`[worker] ${job.id} failed:`, e.message);
  }
  return true;
}

// Jobs stuck in "processing" after a crash go back to the queue.
db.prepare(`UPDATE jobs SET status = 'queued' WHERE status = 'processing'`).run();
console.log('[worker] started');
for (;;) {
  const worked = await tick().catch(e => (console.error(e), false));
  if (!worked) await new Promise(r => setTimeout(r, POLL_MS));
}
