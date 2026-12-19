'use client';
import { useState } from 'react';

// Next.js projects: screens get their data from the project's own server (the server/ folder of the
// download). Its address goes into the app's .env, and the preview starts loading real data from it.
export default function ServerCard({ id, server, onSaved }) {
  const [url, setUrl] = useState(server.url || '');
  const [state, setState] = useState({ status: 'idle' });
  const dirty = url.trim() !== (server.url || '');

  async function save(e) {
    e.preventDefault();
    setState({ status: 'saving' });
    try {
      const res = await fetch(`/api/jobs/${id}/server`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong');
      setUrl(data.url);
      setState({ status: 'saved' });
      onSaved(data.url);
    } catch (err) { setState({ status: 'error', error: err.message }); }
  }

  const parts = [server.loaders && `${server.loaders} screen${server.loaders > 1 ? 's' : ''} loading data`, server.actions && `${server.actions} server actions`, server.apiRoutes?.length && `${server.apiRoutes.length} API route${server.apiRoutes.length > 1 ? 's' : ''}`].filter(Boolean);
  return (
    <form className="server-cta" onSubmit={save}>
      <div className="server-cta-text">
        <b>Connect your server</b>
        <p>Your Next.js server code ({parts.join(', ')}) stays on a server. Deploy the <code>server/</code> folder of the download (e.g. to Vercel) and paste its address: the app and this preview load data from it.</p>
      </div>
      <div className="server-cta-row">
        <input type="url" inputMode="url" value={url} onChange={e => { setUrl(e.target.value); setState({ status: 'idle' }); }} placeholder="https://my-app.vercel.app" aria-label="Server address" spellCheck={false} />
        <button type="submit" className="btn btn-outline btn-sm" disabled={state.status === 'saving' || !dirty}>{state.status === 'saving' ? 'Saving…' : 'Save'}</button>
      </div>
      {state.status === 'saved' && <div className="toast">{url ? 'Connected: the preview now loads data from your server.' : 'Server address removed.'}</div>}
      {state.status === 'error' && <div className="error">{state.error}</div>}
    </form>
  );
}
