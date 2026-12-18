import { formatMoney } from '../utils/format';
import './ExpenseList.css';

export default function ExpenseItem({ item, onToggle, onRemove }) {
  return (
    <li className={`item ${item.paid ? 'item-paid' : ''}`}>
      <div className="item-main" onClick={onToggle}>
        <span className="item-title">{item.title}</span>
        <span className="item-category">{item.category}</span>
      </div>
      <strong className="item-amount">{formatMoney(item.amount)}</strong>
      <button className="remove" onClick={onRemove} aria-label="Remove">×</button>
    </li>
  );
}
