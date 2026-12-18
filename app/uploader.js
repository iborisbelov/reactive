'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Uploader() {
  const router = useRouter();
  const input = useRef(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function upload(file) {
    if (!file) return;
    setError('');
    if (!/\.zip$/i.test(file.name)) return setError('Please choose a .zip archive of your React project.');
    setBusy(true);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await fetch('/api/jobs', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      router.push(`/job/${data.id}`);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <div className="card card-lg">
      <div className="card-head">
        <b>New conversion</b>
        <span className="muted small">.zip · up to 20 MB</span>
      </div>
      <div className="card-body">
        <div
          className={`dropzone${drag ? ' drag' : ''}`}
          onClick={() => !busy && input.current?.click()}
          onDragOver={e => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={e => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files?.[0]); }}
        >
          <div className="dz-icon">{busy ? '…' : '↑'}</div>
          <div className="dz-title">{busy ? 'Uploading…' : 'Drop your React project here'}</div>
          <div className="muted small">or click to browse. Leave out node_modules.</div>
          <input ref={input} type="file" accept=".zip" hidden onChange={e => upload(e.target.files?.[0])} />
        </div>
        {error && <div className="error">{error}</div>}
        <div className="steps-mini">
          <div><b>1 · Upload</b>source .zip</div>
          <div><b>2 · Convert</b>~10 seconds</div>
          <div><b>3 · Preview</b>free</div>
        </div>
      </div>
    </div>
  );
}
