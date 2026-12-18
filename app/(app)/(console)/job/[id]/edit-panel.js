'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import PlanButton from '@/app/plan-button';

const EXAMPLES = ['Make all buttons green', 'Add a dark theme toggle', 'Add a settings screen with a profile name field', 'Make the header bigger and centered'];

// AI editor: describe a change, the preview and code update, undo the last edit.
export default function EditPanel({ id, onChanged }) {
  const [state, setState] = useState(null);
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const router = useRouter(); // refresh() re-renders the sidebar's credit counter

  const load = () => fetch(`/api/jobs/${id}/edits`, { cache: 'no-store' }).then(r => r.json()).then(setState);
  useEffect(() => { load(); }, [id]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const r = await fetch(`/api/jobs/${id}/edits`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt }) });
    const data = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) { setMsg({ ok: true, text: data.summary }); setPrompt(''); onChanged(); }
    else setMsg({ ok: false, text: data.error || 'Something went wrong', code: data.code });
    load(); router.refresh();
  }
  async function undo() {
    setBusy(true); setMsg(null);
    const r = await fetch(`/api/jobs/${id}/edits/undo`, { method: 'POST' });
    setBusy(false);
    if (r.ok) { setMsg({ ok: true, text: 'Last edit undone.' }); onChanged(); } else setMsg({ ok: false, text: 'Could not undo' });
    load(); router.refresh();
  }

  if (!state) return <div className="card-body muted">Loading…</div>;
  if (state.error) return <div className="card-body muted">{state.error}</div>;
  if (!state.signedIn) {
    return (
      <div className="card-body edit-empty">
        <b>Change your app with plain words.</b>
        <p className="muted">“Make buttons green”, “add a settings screen”: the AI edits the code and the preview updates. Sign in to get 3 free AI credits.</p>
        <a className="btn btn-primary" href="/login">Sign in to edit</a>
      </div>
    );
  }
  return (
    <div className="card-body edit-panel">
      <div className="edit-top"><span className="label">AI credits</span><b className="credits">{state.credits}</b></div>
      <form onSubmit={submit}>
        <textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Describe a change, e.g. “make all buttons green”" rows={3} maxLength={2000} disabled={busy}
          onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(e); }} />
        <div className="chips-row">{EXAMPLES.map(x => <button type="button" key={x} className="chip-btn" onClick={() => setPrompt(x)} disabled={busy}>{x}</button>)}</div>
        <div className="btn-row">
          <button className="btn btn-primary" type="submit" disabled={busy || prompt.trim().length < 3 || state.credits < 1}>{busy ? 'AI is editing…' : 'Apply change · 1+ credit'}</button>
          {state.edits.length > 0 && <button className="btn btn-secondary" type="button" onClick={undo} disabled={busy}>Undo last edit</button>}
        </div>
      </form>
      {busy && <div className="edit-progress"><i /></div>}
      {msg && <div className={msg.ok ? 'toast' : 'error'}>{msg.text}</div>}
      {state.credits < 1 && (
        <div className="edit-out">
          <p className="muted">You're out of AI credits. Pro includes 150 credits every month.</p>
          <PlanButton plan="pro" jobId={id} className="btn btn-primary">Go Pro · $36/month</PlanButton>
        </div>
      )}
      {state.edits.length > 0 && (
        <>
          <div className="report-sub">History</div>
          <ul className="edit-history">
            {state.edits.map(e => (
              <li key={e.id}>
                <div className="eh-prompt">{e.prompt}</div>
                <div className="eh-summary">{e.summary}</div>
                <div className="label">{e.files.join(' · ')} · {e.credits} credit{e.credits === 1 ? '' : 's'}</div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
