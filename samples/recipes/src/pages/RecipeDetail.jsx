import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getRecipe } from '../api';
import { useFavorites } from '../context/Favorites';

export default function RecipeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { has, toggle } = useFavorites();
  const [recipe, setRecipe] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => { getRecipe(id).then(setRecipe).catch(e => setError(e.message)); }, [id]);

  if (error) return <div className="error">{error}</div>;
  if (!recipe) return <p className="status">Loading…</p>;
  const saved = has(recipe.id);
  return (
    <div>
      <button className="back" onClick={() => navigate(-1)}>← Back</button>
      <img src={recipe.image} alt={recipe.name} className="hero" />
      <h2 className="title">{recipe.name}</h2>
      <p className="meta">{recipe.cuisine} · serves {recipe.servings} · {recipe.difficulty}</p>
      <button className={saved ? 'save save-on' : 'save'} onClick={() => toggle(recipe.id)}>{saved ? '♥ Saved' : '♡ Save recipe'}</button>
      <h3 className="section">Ingredients</h3>
      {recipe.ingredients.map(i => <div key={i} className="item">{i}</div>)}
      <h3 className="section">Steps</h3>
      {recipe.instructions.map((s, n) => <div key={n} className="item">{n + 1}. {s}</div>)}
    </div>
  );
}
