'use client';
import { useRef, useState } from 'react';

const GITHUB = /^https?:\/\/(www\.)?github\.com\/[^/\s]+\/[^/\s]+/i;

// Prompt-first new conversion: one box takes a GitHub link (typed or pasted) or a .zip (attached or dropped).
export default function Composer() {
  const input = useRef(null);
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function pick(f) {
    if (!f) return;
    setError('');
    if (!/\.zip$/i.test(f.name)) return setError('Please choose a .zip archive of your React project.');
    if (f.size > 20 * 1024 * 1024) return setError('That archive is over 20 MB. Leave out node_modules and build folders.');
    setFile(f);
  }

  async function submit(e) {
    e?.preventDefault();
    setError('');
    const url = text.trim();
    if (!file && !GITHUB.test(url)) return setError(url ? 'That doesn’t look like a GitHub repository link.' : 'Paste a GitHub link or attach a .zip first.');
    setBusy(true);
    try {
      let res;
      if (file) {
        const fd = new FormData();
        fd.append('file', file);
        res = await fetch('/api/jobs', { method: 'POST', body: fd });
      } else {
        res = await fetch('/api/jobs/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) });
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong');
      window.location.assign(`/job/${data.id}`);
    } catch (err) { setError(err.message); setBusy(false); }
  }

  const ready = !busy && (file || text.trim());
  return (
    <form id="new" className={`composer${drag ? ' drag' : ''}`} onSubmit={submit}
      onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
      onDrop={e => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }}>
      <label className="sr-only" htmlFor="composer-text">GitHub repository link</label>
      <textarea id="composer-text" rows={2} value={text} disabled={busy}
        onChange={e => setText(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } }}
        placeholder="Paste a GitHub link, or drop a .zip of your React project here" />
      {file && <div className="composer-file"><span>{file.name}</span><span className="muted">{file.size < 1048576 ? `${Math.max(1, Math.round(file.size / 1024))} KB` : `${(file.size / 1048576).toFixed(1)} MB`}</span><button type="button" className="text-btn" onClick={() => setFile(null)} aria-label="Remove file">Remove</button></div>}
      <div className="composer-bar">
        <button type="button" className="icon-btn" aria-label="Attach .zip" onClick={() => input.current?.click()} disabled={busy}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M21 12l-8.5 8.5a5 5 0 0 1-7-7L14 5a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 8" /></svg>
        </button>
        <span className="composer-chip">.zip up to 20 MB · public GitHub repos</span>
        <span className="composer-grow" />
        <button type="submit" className="send-btn" aria-label="Convert" disabled={!ready}>
          {busy ? <span className="spinner" aria-hidden="true" /> : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>}
        </button>
      </div>
      <input ref={input} type="file" accept=".zip" hidden onChange={e => pick(e.target.files?.[0])} />
      {error && <div className="error composer-error">{error}</div>}
    </form>
  );
}
