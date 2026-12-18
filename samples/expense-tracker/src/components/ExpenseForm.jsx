import { useState } from 'react';
import { CATEGORIES } from '../utils/format';
import './ExpenseForm.css';

export default function ExpenseForm({ onAdd }) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('food');
  const [error, setError] = useState('');

  const submit = e => {
    e.preventDefault();
    const value = parseFloat(amount);
    if (!title.trim() || !(value > 0)) {
      setError('Enter a title and a positive amount');
      return;
    }
    onAdd({ title: title.trim(), amount: value, category });
    setTitle('');
    setAmount('');
    setError('');
  };

  return (
    <form className="expense-form" onSubmit={submit}>
      <h2 className="form-title">Add expense</h2>
      <div className="form-row">
        <label htmlFor="title" className="field-label">Title</label>
        <input id="title" className="field" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Groceries" />
      </div>
      <div className="form-row">
        <label htmlFor="amount" className="field-label">Amount</label>
        <input id="amount" className="field" type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" />
      </div>
      <div className="chips">
        {CATEGORIES.slice(1).map(c => (
          <button type="button" key={c} className={category === c ? 'chip chip-active' : 'chip'} onClick={() => setCategory(c)}>
            {c}
          </button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
      <button className="submit" type="submit">Add expense</button>
    </form>
  );
}
