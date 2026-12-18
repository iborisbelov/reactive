import { CATEGORIES } from '../utils/format';
import './FilterBar.css';

export default function FilterBar({ value, onChange }) {
  return (
    <nav className="filters">
      {CATEGORIES.map(c => (
        <button key={c} className={`filter ${value === c ? 'filter-active' : ''}`} onClick={() => onChange(c)}>
          {c === 'all' ? 'All' : c}
        </button>
      ))}
    </nav>
  );
}
