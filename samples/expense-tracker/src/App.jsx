import { useEffect, useMemo, useState } from 'react';
import './App.css';
import Header from './components/Header';
import ExpenseForm from './components/ExpenseForm';
import ExpenseList from './components/ExpenseList';
import FilterBar from './components/FilterBar';
import Summary from './components/Summary';

const SEED = [
  { id: 1, title: 'Coffee beans', amount: 14.5, category: 'food', paid: true },
  { id: 2, title: 'Metro pass', amount: 42, category: 'transport', paid: false },
  { id: 3, title: 'Cinema', amount: 18, category: 'fun', paid: false },
];

export default function App() {
  const [expenses, setExpenses] = useState(() => {
    const saved = localStorage.getItem('expenses');
    return saved ? JSON.parse(saved) : SEED;
  });
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    localStorage.setItem('expenses', JSON.stringify(expenses));
  }, [expenses]);

  const visible = useMemo(
    () => (filter === 'all' ? expenses : expenses.filter(e => e.category === filter)),
    [expenses, filter]
  );

  const add = expense => setExpenses(prev => [...prev, { ...expense, id: Date.now(), paid: false }]);
  const toggle = id => setExpenses(prev => prev.map(e => (e.id === id ? { ...e, paid: !e.paid } : e)));
  const remove = id => setExpenses(prev => prev.filter(e => e.id !== id));

  return (
    <div className="app">
      <Header count={expenses.length} />
      <main className="content">
        <ExpenseForm onAdd={add} />
        <FilterBar value={filter} onChange={setFilter} />
        <ExpenseList items={visible} onToggle={toggle} onRemove={remove} />
        <Summary expenses={expenses} />
      </main>
      <footer className="footer">
        <span className="footer-text">Built with React · </span>
        <a className="link" href="https://react.dev">react.dev</a>
      </footer>
    </div>
  );
}
