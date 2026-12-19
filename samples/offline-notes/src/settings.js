import { get, set } from 'idb-keyval';

// Small key-value settings, also in IndexedDB.
export const loadSort = async () => (await get('sort')) || 'recent';
export const saveSort = sort => set('sort', sort);
