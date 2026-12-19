'use client';
import { useEffect, useState } from 'react';
import PlanButton from '@/app/plan-button';
import EditPanel from './edit-panel';
import PhonePreview from './phone-preview';
import DevicePreview from './device-preview';
import ServerCard from './server-card';
import ProjectMenu from './project-menu';

// What the pipeline does, shown step by step while a fresh upload converts.
const STEPS = [
  ['Unpacking the archive', 'Reading your source files. node_modules, builds and .git are skipped; nothing is executed.'],
  ['Parsing components', 'Building a syntax tree for every .js/.jsx/.ts/.tsx file: components, hooks, props and JSX.'],
  ['Mapping to React Native', '<div> → <View>, text → <Text>, onClick → onPress, forms → buttons, localStorage → device storage.'],
  ['Converting styles', 'CSS classes become StyleSheet objects; flex direction and inherited text styles are carried over.'],
  ['Building the preview', 'Bundling the Expo project with react-native-web so you can try it on the phone below.'],
];
const STEP_MS = 1300;

const STATUS = {
  queued: ['warn', 'Queued'],
  processing: ['warn', 'Converting'],
  ready: ['ok', 'Ready'],
  failed: ['err', 'Failed'],
};

export default function JobView({ id, justPaid, siteHref = '' }) {
  const [job, setJob] = useState(null);
  const [tab, setTab] = useState('edit');
  const [file, setFile] = useState(null);
  const [code, setCode] = useState(null);
  const [previewHtml, setPreviewHtml] = useState(null);
  const [rev, setRev] = useState(0); // bumps after an AI edit or undo: reload preview, tree and code
  const [step, setStep] = useState(-1); // -1: no walkthrough (job was already done when the page opened)

  // Start the walkthrough only for a job that is still converting when the page opens.
  useEffect(() => {
    if (job && step === -1 && (job.status === 'queued' || job.status === 'processing')) setStep(0);
  }, [job, step]);
  useEffect(() => {
    if (step < 0 || step >= STEPS.length) return;
    const last = step === STEPS.length - 1;
    if (last && job?.status !== 'ready' && job?.status !== 'failed') return; // wait for the real result
    const t = setTimeout(() => setStep(step + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [step, job?.status]);

  // The preview is inlined via srcdoc (still sandboxed, opaque origin): some embedded browsers block
  // sandboxed iframes that navigate to a URL, which left the phone blank.
  useEffect(() => {
    if (job?.status !== 'ready') return;
    let alive = true;
    fetch(`/api/jobs/${id}/preview?r=${rev}`, { cache: 'no-store' }).then(r => (r.ok ? r.text() : null)).then(h => { if (alive) setPreviewHtml(h); });
    return () => { alive = false; };
  }, [id, job?.status, rev]);

  useEffect(() => {
    let timer, alive = true;
    const load = async () => {
      const res = await fetch(`/api/jobs/${id}`, { cache: 'no-store' });
      const data = await res.json();
      if (!alive) return;
      setJob(data);
      if (!data.mine) setTab('report'); // someone else's project: no AI edit or code
      if (data.status === 'queued' || data.status === 'processing') timer = setTimeout(load, 1200);
    };
    load();
    return () => { alive = false; clearTimeout(timer); };
  }, [id, rev]);

  useEffect(() => {
    if (job?.status === 'ready' && !file) setFile(job.tree.find(p => p === job.report?.entry) || job.tree[0]);
  }, [job, file]);

  useEffect(() => {
    if (!file) return;
    setCode(null);
    fetch(`/api/jobs/${id}/file?path=${encodeURIComponent(file)}`, { cache: 'no-store' }).then(r => r.json()).then(setCode);
  }, [id, file, job?.unlocked, rev]);

  if (!job) return <div className="processing"><div className="spinner" /></div>;
  if (job.error === 'Not found') return <div className="processing"><h2>Project not found</h2><a className="btn btn-secondary" href="/">Upload a project</a></div>;


  const walking = step >= 0 && step < STEPS.length && job.status !== 'failed';
  const busy = job.status === 'queued' || job.status === 'processing' || walking;
  const [tone, label] = STATUS[walking && job.status === 'ready' ? 'processing' : job.status] || ['', job.status];

  return (
    <>
      <div className="job-head">
        <div>
          <span className={`badge ${tone}`}><span className="badge-dot" />{label}</span>
          <h1 className="job-title">{job.filename.replace(/\.zip$/i, '')}</h1>
          <div className="muted small">React → React Native (Expo)</div>
        </div>
        <div className="job-actions">
          {job.mine && job.status === 'ready' && !walking && (job.unlocked
            ? <a className="btn btn-primary btn-lg" href={`/api/jobs/${id}/download`}>↓ Download Expo project</a>
            : <PlanButton plan="oneOff" jobId={id} className="btn btn-primary btn-lg">Unlock download · $49</PlanButton>)}
          {job.mine && job.status !== 'processing' && (
            <ProjectMenu id={id} name={job.filename.replace(/\.zip$/i, '')} unlocked={job.unlocked}
              onRename={n => setJob(j => ({ ...j, filename: n }))} />
          )}
        </div>
      </div>

      {justPaid && job.unlocked && <div className="toast">Payment received. Your project is unlocked.</div>}

      {busy && (
        <div className="card convert-steps">
          <div className="card-head"><b>{job.status === 'queued' && step <= 0 ? 'Waiting in queue' : 'Converting your project'}</b><span className="label">{Math.min(Math.max(step, 0) + 1, STEPS.length)} / {STEPS.length}</span></div>
          <ol>
            {STEPS.map(([title, text], i) => {
              const state = i < step ? 'done' : i === Math.max(step, 0) ? 'active' : 'todo';
              return (
                <li key={title} className={state}>
                  <span className="cs-dot" aria-hidden="true" />
                  <div><b>{title}</b>{state !== 'todo' && <p>{text}</p>}</div>
                  <span className="label">{state === 'done' ? 'Done' : state === 'active' ? 'Running' : ''}</span>
                </li>
              );
            })}
          </ol>
          <div className="cs-bar"><i style={{ width: `${(Math.min(Math.max(step, 0) + 0.5, STEPS.length) / STEPS.length) * 100}%` }} /></div>
        </div>
      )}

      {job.status === 'failed' && (
        <div className="card card-body">
          <div className="error" style={{ marginTop: 0 }}>{job.error}</div>
          <a className="btn btn-secondary" style={{ marginTop: 16 }} href="/">Try another archive</a>
        </div>
      )}

      {job.status === 'ready' && !walking && (
        <div className="workspace">
          <div className="card">
            <div className="card-head"><b>Live preview</b><span className="label">react-native-web</span></div>
            <DevicePreview html={previewHtml} background={job.report.pageBg || "#ffffff"} />
            {job.server && <ServerCard id={id} server={job.server} onSaved={() => setRev(r => r + 1)} />}
            {job.mine && <PhonePreview id={id} rev={rev} />}
          </div>

          <div className="side">
            <div className="stat-row">
              <div className="stat"><b>{job.report.converted}</b><span className="muted small">files converted</span></div>
              <div className="stat"><b>{job.report.copied}</b><span className="muted small">assets copied</span></div>
              <div className="stat"><b>{job.report.warnings.length}</b><span className="muted small">to review</span></div>
            </div>

            {!job.mine && (
              <div className="card shared-card">
                <span className="label">Shared preview</span>
                <b>This app was converted from React to React Native with Reactive.</b>
                <p className="muted">Try it in the live preview. Convert your own React app the same way: free preview, no sign-up needed.</p>
                <a className="btn btn-primary" href={`${siteHref}/#upload`}>Convert your own app</a>
              </div>
            )}

            <div className="card">
              <div className="card-head">
                {job.mine ? <div className="tabs">
                  <button className={`tab${tab === 'edit' ? ' active' : ''}`} onClick={() => setTab('edit')}>AI edit</button>
                  <button className={`tab${tab === 'code' ? ' active' : ''}`} onClick={() => setTab('code')}>Code</button>
                  <button className={`tab${tab === 'report' ? ' active' : ''}`} onClick={() => setTab('report')}>Report</button>
                </div> : <b>Conversion report</b>}
                {job.mine && <span className="muted small">{job.unlocked ? 'Full access' : 'Preview: first 12 lines'}</span>}
              </div>

              {tab === 'edit' ? (
                <EditPanel id={id} onChanged={() => setRev(r => r + 1)} />
              ) : tab === 'code' ? (
                <div className="code-wrap">
                  <div className="files">
                    {job.tree.map(p => <button key={p} className={`file${p === file ? ' active' : ''}`} onClick={() => setFile(p)} title={p}>{p}</button>)}
                  </div>
                  <div className="code">
                    <pre>{code ? code.content : ' '}</pre>
                    {code?.truncated && (
                      <div className="locked">
                        <b>{code.totalLines - 12} more lines</b>
                        <div className="muted small" style={{ margin: '4px 0 14px' }}>Unlock to see and download the full project.</div>
                        <PlanButton plan="oneOff" jobId={id} className="btn btn-primary">Unlock for $49</PlanButton>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="card-body">
                  {job.report.warnings.length
                    ? <ul className="warn-list">{job.report.warnings.map(w => <li key={w}>{w}</li>)}</ul>
                    : <p className="muted">No warnings: everything was mapped automatically.</p>}
                  {job.report.notes?.length > 0 && (
                    <>
                      <div className="report-sub">Adapted automatically</div>
                      <ul className="warn-list">{job.report.notes.map(n => <li key={n}>{n}</li>)}</ul>
                    </>
                  )}
                </div>
              )}
            </div>

            {job.mine && !job.unlocked && (
              <div className="card paybox">
                <b>Converting several apps?</b>
                <span className="muted small">Pro unlocks every project you convert: $36/month or $297/year.</span>
                <PlanButton plan="pro" jobId={id} className="btn btn-secondary">Go Pro</PlanButton>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
