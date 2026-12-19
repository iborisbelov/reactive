import { useState } from 'react';
import { db } from '../db';

export default function Sidebar({ folders, tags, folderId, tag, onFolder, onTag, onDeleteFolder }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  async function addFolder(e) {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await db.folders.add({ name: name.trim(), color: '#f59e0b' });
      setName(''); setError('');
    } catch (err) {
      setError(err.name === 'ConstraintError' ? 'A folder with this name exists' : 'Could not add folder');
    }
  }

  return (
    <nav className="sidebar">
      <div className="chips">
        <button className={!folderId && !tag ? 'chip on' : 'chip'} onClick={() => onFolder(null)}>All</button>
        {(folders || []).map(f => (
          <button key={f.id} className={folderId === f.id ? 'chip on' : 'chip'} onClick={() => onFolder(f.id)} onDoubleClick={() => onDeleteFolder(f.id)}>
            <span className="dot" style={{ backgroundColor: f.color }} /> {f.name}
          </button>
        ))}
      </div>
      {tags && tags.length > 0 && (
        <div className="chips">
          {tags.map(t => <button key={t} className={tag === t ? 'chip tag on' : 'chip tag'} onClick={() => onTag(t)}>#{t}</button>)}
        </div>
      )}
      <form className="add-folder" onSubmit={addFolder}>
        <input placeholder="New folder" value={name} onChange={e => setName(e.target.value)} />
        <button type="submit">Add</button>
      </form>
      {error && <p className="error">{error}</p>}
    </nav>
  );
}
