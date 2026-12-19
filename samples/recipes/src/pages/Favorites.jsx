import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getRecipe } from '../api';
import RecipeCard from '../components/RecipeCard';
import { useFavorites } from '../context/Favorites';

export default function Favorites() {
  const { ids } = useFavorites();
  const [recipes, setRecipes] = useState([]);
  useEffect(() => { Promise.all(ids.map(getRecipe)).then(setRecipes).catch(() => setRecipes([])); }, [ids]);
  if (!ids.length) return <div className="empty"><p>No saved recipes yet.</p><Link to="/">Browse recipes</Link></div>;
  return <div className="grid">{recipes.map(r => <RecipeCard key={r.id} recipe={r} saved />)}</div>;
}
