const BASE = 'https://dummyjson.com';

export async function getRecipes(query = '') {
  const url = query ? `${BASE}/recipes/search?q=${encodeURIComponent(query)}` : `${BASE}/recipes?limit=20`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  const data = await res.json();
  return data.recipes;
}

export async function getRecipe(id) {
  const res = await fetch(`${BASE}/recipes/${id}`);
  if (!res.ok) throw new Error('Recipe not found');
  return res.json();
}
