import React from 'react';
import './App.css';

export default function Item({ item, onToggle }) {
  return (
    <div className={`item ${item.done ? 'done' : ''}`} onClick={onToggle}>
      {item.title}
    </div>
  );
}
