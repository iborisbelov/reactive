import ExpenseItem from './ExpenseItem';
import './ExpenseList.css';

export default function ExpenseList({ items, onToggle, onRemove }) {
  if (items.length === 0) return <p className="empty">No expenses yet.</p>;
  return (
    <ul className="list">
      {items.map(item => (
        <ExpenseItem key={item.id} item={item} onToggle={() => onToggle(item.id)} onRemove={() => onRemove(item.id)} />
      ))}
    </ul>
  );
}
