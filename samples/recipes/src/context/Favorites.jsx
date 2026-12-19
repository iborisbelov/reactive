import { createContext, useContext, useEffect, useState } from 'react';

const FavoritesContext = createContext(null);
const KEY = 'favorites';

export function FavoritesProvider({ children }) {
  const [ids, setIds] = useState(() => JSON.parse(localStorage.getItem(KEY) || '[]'));
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(ids)); }, [ids]);
  const toggle = id => setIds(list => (list.includes(id) ? list.filter(x => x !== id) : [...list, id]));
  return <FavoritesContext.Provider value={{ ids, toggle, has: id => ids.includes(id) }}>{children}</FavoritesContext.Provider>;
}

export const useFavorites = () => useContext(FavoritesContext);
