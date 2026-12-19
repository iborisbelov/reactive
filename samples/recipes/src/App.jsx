import { Routes, Route, NavLink } from 'react-router-dom';
import RecipeList from './pages/RecipeList';
import RecipeDetail from './pages/RecipeDetail';
import Favorites from './pages/Favorites';
import { useFavorites } from './context/Favorites';
import './App.css';

export default function App() {
  const { ids } = useFavorites();
  return (
    <div className="app">
      <header className="topbar">
        <h1 className="brand">Cookbook</h1>
        <nav className="tabs">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'tab tab-active' : 'tab')}>Recipes</NavLink>
          <NavLink to="/favorites" className={({ isActive }) => (isActive ? 'tab tab-active' : 'tab')}>Saved ({ids.length})</NavLink>
        </nav>
      </header>
      <main className="content">
        <Routes>
          <Route path="/" element={<RecipeList />} />
          <Route path="/recipe/:id" element={<RecipeDetail />} />
          <Route path="/favorites" element={<Favorites />} />
        </Routes>
      </main>
    </div>
  );
}
