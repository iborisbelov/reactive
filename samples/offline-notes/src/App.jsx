import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, deleteFolder } from './db';
import { loadSort, saveSort } from './settings';
import Sidebar from './components/Sidebar';
import NoteList from './components/NoteList';
import NoteEditor from './components/NoteEditor';
import './App.css';

export default function App() {
  const [folderId, setFolderId] = useState(null);
  const [tag, setTag] = useState(null);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('recent');
  const [openId, setOpenId] = useState(null);

  useEffect(() => { loadSort().then(setSort); }, []);

  const folders = useLiveQuery(() => db.folders.orderBy('name').toArray(), []);
  const total = useLiveQuery(() => db.notes.count(), [], 0);
  const notes = useLiveQuery(async () => {
    let coll = tag ? db.notes.where('tags').equals(tag)
      : folderId ? db.notes.where('folderId').equals(folderId)
      : db.notes.toCollection();
    if (query) coll = coll.filter(n => (n.title + ' ' + n.body).toLowerCase().includes(query.toLowerCase()));
    const list = sort === 'title' ? await coll.sortBy('title') : (await coll.reverse().sortBy('updatedAt'));
    return list.sort((a, b) => b.pinned - a.pinned);
  }, [folderId, tag, query, sort]);
  const tags = useLiveQuery(() => db.notes.orderBy('tags').uniqueKeys(), []);

  const changeSort = s => { setSort(s); saveSort(s); };

  async function newNote() {
    const id = await db.notes.add({ folderId: folderId || folders?.[0]?.id || null, title: 'Untitled', body: '', tags: [], pinned: 0, updatedAt: new Date(), wordCount: 0 });
    setOpenId(id);
  }

  async function removeFolder(id) {
    await deleteFolder(id);
    if (folderId === id) setFolderId(null);
  }

  if (openId) return <NoteEditor id={openId} folders={folders || []} onClose={() => setOpenId(null)} />;

  return (
    <div className="app">
      <header className="top">
        <div>
          <h1>Notes</h1>
          <p className="muted">{total} notes · saved on this device</p>
        </div>
        <button className="primary" onClick={newNote}>+ New</button>
      </header>
      <Sidebar folders={folders} tags={tags} folderId={folderId} tag={tag}
        onFolder={id => { setFolderId(id); setTag(null); }} onTag={t => { setTag(t); setFolderId(null); }} onDeleteFolder={removeFolder} />
      <div className="toolbar">
        <input className="search" placeholder="Search notes" value={query} onChange={e => setQuery(e.target.value)} />
        <div className="seg">
          <button className={sort === 'recent' ? 'seg-btn on' : 'seg-btn'} onClick={() => changeSort('recent')}>Recent</button>
          <button className={sort === 'title' ? 'seg-btn on' : 'seg-btn'} onClick={() => changeSort('title')}>A–Z</button>
        </div>
      </div>
      {notes === undefined ? <p className="muted">Loading…</p> : <NoteList notes={notes} folders={folders || []} onOpen={setOpenId} />}
    </div>
  );
}
