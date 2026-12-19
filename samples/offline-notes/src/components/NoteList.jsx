import { db } from '../db';

function ago(date) {
  const min = Math.round((Date.now() - date.getTime()) / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  if (min < 1440) return `${Math.round(min / 60)} h ago`;
  return date.toLocaleDateString();
}

export default function NoteList({ notes, folders, onOpen }) {
  if (!notes.length) return <p className="empty">No notes here yet.</p>;
  return (
    <ul className="notes">
      {notes.map(n => {
        const folder = folders.find(f => f.id === n.folderId);
        return (
          <li key={n.id} className="note" onClick={() => onOpen(n.id)}>
            <div className="note-head">
              <h3>{n.pinned ? '📌 ' : ''}{n.title}</h3>
              <button className="ghost" onClick={e => { e.stopPropagation(); db.notes.update(n.id, { pinned: n.pinned ? 0 : 1 }); }}>{n.pinned ? 'Unpin' : 'Pin'}</button>
            </div>
            <p className="preview">{n.body || 'Empty note'}</p>
            <p className="meta">{folder ? folder.name : 'No folder'} · {ago(n.updatedAt)} · {n.wordCount} words</p>
          </li>
        );
      })}
    </ul>
  );
}
