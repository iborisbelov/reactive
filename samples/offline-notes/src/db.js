import Dexie from 'dexie';

// Offline-first storage in IndexedDB.
export const db = new Dexie('offline-notes');

db.version(1).stores({
  folders: '++id, &name',
  notes: '++id, folderId, updatedAt, pinned, *tags',
});

db.version(2).stores({
  notes: '++id, folderId, updatedAt, pinned, *tags, [folderId+pinned]',
}).upgrade(tx => tx.table('notes').toCollection().modify(note => {
  note.wordCount = (note.body || '').split(/\s+/).filter(Boolean).length;
}));

db.on('populate', async () => {
  const personal = await db.folders.add({ name: 'Personal', color: '#6d5efc' });
  const work = await db.folders.add({ name: 'Work', color: '#0ea5e9' });
  const now = Date.now();
  await db.notes.bulkAdd([
    { folderId: personal, title: 'Groceries', body: 'Milk, eggs, coffee beans, lemons', tags: ['shopping'], pinned: 1, updatedAt: new Date(now - 3600e3), wordCount: 5 },
    { folderId: personal, title: 'Trip ideas', body: 'Lisbon in May. Porto for a weekend.', tags: ['travel', 'ideas'], pinned: 0, updatedAt: new Date(now - 86400e3), wordCount: 7 },
    { folderId: work, title: 'Standup', body: 'Ship the offline mode. Review the sync PR.', tags: ['ideas'], pinned: 0, updatedAt: new Date(now - 7200e3), wordCount: 8 },
  ]);
});

export async function deleteFolder(folderId) {
  // Both tables in one transaction: if anything fails, nothing is deleted.
  await db.transaction('rw', db.folders, db.notes, async () => {
    await db.notes.where('folderId').equals(folderId).delete();
    await db.folders.delete(folderId);
  });
}

export function tagsFromText(text) {
  return [...new Set((text.match(/#[\w-]+/g) || []).map(t => t.slice(1).toLowerCase()))];
}
