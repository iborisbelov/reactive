'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const CATEGORIES = ['Feature', 'Bug', 'Improvement'];

export default function NewPost() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('Feature');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const res = await fetch('/api/posts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, body, category }) });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) { setError(data.error); return; }
    router.push(`/posts/${data.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <h1 className="text-2xl font-bold">New post</h1>
      <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Short title" className="rounded-lg border border-stone-300 bg-white px-3 py-2" />
      <textarea value={body} onChange={e => setBody(e.target.value)} placeholder="Describe the idea or the problem" rows={5} className="rounded-lg border border-stone-300 bg-white px-3 py-2" />
      <div className="flex gap-2">
        {CATEGORIES.map(c => (
          <button key={c} type="button" onClick={() => setCategory(c)} className={c === category ? 'rounded-full bg-stone-900 px-3 py-1 text-sm text-white' : 'rounded-full border border-stone-300 px-3 py-1 text-sm'}>{c}</button>
        ))}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={saving} className="rounded-lg bg-stone-900 px-4 py-2 font-semibold text-white">{saving ? 'Posting…' : 'Post'}</button>
    </form>
  );
}
