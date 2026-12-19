import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, tagsFromText } from '../db';

export default function NoteEditor({ id, folders, onClose }) {
  const note = useLiveQuery(() => db.notes.get(id), [id]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  useEffect(() => { if (note) { setTitle(note.title); setBody(note.body); } }, [note?.id]);

  if (note === undefined) return <p className="muted">Loading…</p>;
  if (!note) return <p className="empty">This note was deleted. <button className="ghost" onClick={onClose}>Back</button></p>;

  async function save() {
    await db.notes.update(id, { title: title || 'Untitled', body, tags: tagsFromText(body), updatedAt: new Date(), wordCount: body.split(/\s+/).filter(Boolean).length });
    onClose();
  }
  async function remove() {
    await db.notes.delete(id);
    onClose();
  }

  return (
    <div className="app editor">
      <div className="editor-bar">
        <button className="ghost" onClick={onClose}>← Back</button>
        <div className="row">
          <button className="danger" onClick={remove}>Delete</button>
          <button className="primary" onClick={save}>Save</button>
        </div>
      </div>
      <input className="title-input" value={title} onChange={e => setTitle(e.target.value)} placeholder="Title" />
      <div className="chips">
        {folders.map(f => (
          <button key={f.id} className={note.folderId === f.id ? 'chip on' : 'chip'} onClick={() => db.notes.update(id, { folderId: f.id })}>{f.name}</button>
        ))}
      </div>
      <textarea className="body-input" value={body} onChange={e => setBody(e.target.value)} placeholder="Write something… use #tags" rows={12} />
      <p className="meta">Last saved {note.updatedAt.toLocaleString()}</p>
    </div>
  );
}
