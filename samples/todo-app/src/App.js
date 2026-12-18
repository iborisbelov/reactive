import React, { useState } from 'react';
import './App.css';
import Item from './Item';

export default function App() {
  const [text, setText] = useState('');
  const [items, setItems] = useState([{ id: 1, title: 'Try reactive.to', done: false }]);
  const add = () => {
    if (!text.trim()) return;
    setItems([...items, { id: Date.now(), title: text, done: false }]);
    setText('');
  };
  return (
    <div className="app">
      <h1 className="title">My todos</h1>
      <div className="row">
        <input className="input" value={text} onChange={e => setText(e.target.value)} placeholder="What needs doing?" />
        <button className="btn" onClick={add}><span className="btn-text">Add</span></button>
      </div>
      {items.map(it => (
        <Item key={it.id} item={it} onToggle={() => setItems(items.map(x => x.id === it.id ? { ...x, done: !x.done } : x))} />
      ))}
      <p>{`${items.filter(i => !i.done).length} left`}</p>
    </div>
  );
}
