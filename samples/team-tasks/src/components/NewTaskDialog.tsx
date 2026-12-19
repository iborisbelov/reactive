import { useState, type FormEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { useTasks } from '../store/tasks';

export default function NewTaskDialog() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [assignee, setAssignee] = useState('Ana');
  const add = useTasks(s => s.add);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await add(title.trim(), assignee);
    setTitle(''); setOpen(false);
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white">
        <Plus size={18} /> New task
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="rounded-xl border border-indigo-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">New task</h2>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close"><X size={18} className="text-slate-500" /></button>
      </div>
      <input value={title} onChange={e => setTitle(e.target.value)} placeholder="What needs doing?" className="mb-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-base" />
      <div className="mb-4 flex gap-2">
        {['Ana', 'Leo', 'Mia'].map(name => (
          <button key={name} type="button" onClick={() => setAssignee(name)} className={assignee === name ? 'rounded-full bg-indigo-600 px-3 py-1 text-sm text-white' : 'rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700'}>{name}</button>
        ))}
      </div>
      <button type="submit" className="w-full rounded-lg bg-indigo-600 py-2 font-semibold text-white">Add task</button>
    </form>
  );
}
