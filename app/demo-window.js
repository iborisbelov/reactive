'use client';
import { useState } from 'react';

// Real input and (trimmed) real output of samples/todo-app, so the demo shows what the converter actually emits.
const SOURCES = {
  react: {
    label: 'src/App.js · React',
    files: ['App.js', 'Item.js', 'App.css', 'index.js'],
    code: `import React, { useState } from 'react';
import './App.css';
import Item from './Item';

export default function App() {
  const [text, setText] = useState('');
  const [items, setItems] = useState([...]);

  return (
    <div className="app">
      <h1 className="title">My todos</h1>
      <div className="row">
        <input className="input" value={text}
          onChange={e => setText(e.target.value)}
          placeholder="What needs doing?" />
        <button className="btn" onClick={add}>
          <span className="btn-text">Add</span>
        </button>
      </div>
      {items.map(it => <Item key={it.id} item={it} />)}
      <p>{\`\${left} left\`}</p>
    </div>
  );
}`,
  },
  native: {
    label: 'src/App.js · React Native',
    files: ['App.js', 'Item.js', 'index.js', 'app.json'],
    code: `import React, { useState } from 'react';
import Item from './Item';
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

export default function App() {
  const [text, setText] = useState('');
  const [items, setItems] = useState([...]);

  return <View style={styles.app}>
      <Text style={styles.title}>My todos</Text>
      <View style={styles.row}>
        <TextInput value={text}
          onChangeText={text => (e => setText(e.target.value))({ target: { value: text } })}
          placeholder="What needs doing?" style={styles.input} />
        <Pressable onPress={add} style={styles.btn}>
          <Text style={styles.btnText}>Add</Text>
        </Pressable>
      </View>
      {items.map(it => <Item key={it.id} item={it} />)}
      <Text>{\`\${left} left\`}</Text>
    </View>;
}

const styles = StyleSheet.create({ app: { padding: 24, flex: 1 }, ... });`,
  },
};

const TOKEN = /('[^']*'|"[^"]*"|`[^`]*`)|\b(import|from|export|default|function|const|return|if)\b|(<\/?[A-Za-z][\w.]*)/g;

function highlight(line) {
  const out = [];
  let last = 0;
  for (const m of line.matchAll(TOKEN)) {
    if (m.index > last) out.push(line.slice(last, m.index));
    const cls = m[1] ? 'tk-str' : m[2] ? 'tk-kw' : 'tk-tag';
    out.push(<span key={m.index} className={cls}>{m[0]}</span>);
    last = m.index + m[0].length;
  }
  out.push(line.slice(last));
  return out;
}

function MiniTodo() {
  const [text, setText] = useState('');
  const [items, setItems] = useState([{ id: 1, title: 'Try reactive.to', done: false }]);
  const add = () => {
    if (!text.trim()) return;
    setItems([...items, { id: Date.now(), title: text.trim(), done: false }]);
    setText('');
  };
  return (
    <div className="mini-app">
      <div className="mini-title">My todos</div>
      <form className="mini-row" onSubmit={e => { e.preventDefault(); add(); }}>
        <input value={text} onChange={e => setText(e.target.value)} placeholder="What needs doing?" aria-label="New todo" />
        <button type="submit">Add</button>
      </form>
      {items.map(it => (
        <button key={it.id} type="button" className={`mini-item${it.done ? ' done' : ''}`}
          onClick={() => setItems(items.map(x => x.id === it.id ? { ...x, done: !x.done } : x))}>
          {it.title}
        </button>
      ))}
      <div className="mini-left">{items.filter(i => !i.done).length} left</div>
    </div>
  );
}

export default function DemoWindow() {
  const [tab, setTab] = useState('react');
  const src = SOURCES[tab];
  return (
    <div className="window">
      <div className="window-bar">
        <div className="lights"><i /><i /><i /></div>
        <div className="seg" role="tablist">
          <button role="tab" aria-selected={tab === 'react'} className={tab === 'react' ? 'on' : ''} onClick={() => setTab('react')}>React</button>
          <button role="tab" aria-selected={tab === 'native'} className={tab === 'native' ? 'on' : ''} onClick={() => setTab('native')}>React Native</button>
        </div>
        <div className="window-label">{src.label}</div>
      </div>
      <div className="window-body">
        <div className="window-files">
          <div className="files-head">Files</div>
          {src.files.map((f, i) => <div key={f} className={`wfile${i === 0 ? ' on' : ''}`}><span className="wfile-ic" />{f}</div>)}
        </div>
        <pre className="window-code"><code>
          {src.code.split('\n').map((line, i) => (
            <div className="ln" key={i}><span className="ln-n">{i + 1}</span><span>{highlight(line)}</span></div>
          ))}
        </code></pre>
        <div className="window-device">
          <div className="device-caption">Live preview</div>
          <div className="device"><MiniTodo /></div>
        </div>
      </div>
    </div>
  );
}
