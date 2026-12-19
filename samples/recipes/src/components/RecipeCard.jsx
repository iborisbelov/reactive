import { Link } from 'react-router-dom';
import styles from './RecipeCard.module.css';

export default function RecipeCard({ recipe, saved }) {
  return (
    <Link to={`/recipe/${recipe.id}`} className={styles.card}>
      <img src={recipe.image} alt={recipe.name} className={styles.thumb} />
      <div className={styles.body}>
        <span className={styles.name}>{recipe.name}</span>
        <span className={styles.meta}>{recipe.cuisine} · {recipe.prepTimeMinutes + recipe.cookTimeMinutes} min · ★ {recipe.rating}</span>
        {saved && <span className={styles.badge}>Saved</span>}
      </div>
    </Link>
  );
}
