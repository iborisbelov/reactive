import { useEffect, useState } from 'react';
import { getRecipes } from '../api';
import RecipeCard from '../components/RecipeCard';
import { useFavorites } from '../context/Favorites';

export default function RecipeList() {
  const [query, setQuery] = useState('');
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { has } = useFavorites();

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const t = setTimeout(() => {
      getRecipes(query)
        .then(r => { if (alive) { setRecipes(r); setError(null); } })
        .catch(e => alive && setError(e.message))
        .finally(() => alive && setLoading(false));
    }, 300);
    return () => { alive = false; clearTimeout(t); };
  }, [query]);

  return (
    <div>
      <input className="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search recipes" />
      {error && <div className="error">{error}</div>}
      {loading ? <p className="status">Loading…</p> : (
        recipes.length === 0 ? <p className="empty">Nothing found for “{query}”.</p> :
        <div className="grid">{recipes.map(r => <RecipeCard key={r.id} recipe={r} saved={has(r.id)} />)}</div>
      )}
    </div>
  );
}
