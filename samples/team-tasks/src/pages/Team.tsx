import { useTasks } from '../store/tasks';

export default function Team() {
  const tasks = useTasks(s => s.tasks);
  const people = ['Ana', 'Leo', 'Mia'].map(name => ({ name, open: tasks.filter(t => t.assignee === name && t.status !== 'done').length }));
  return (
    <div className="flex flex-col gap-2">
      {people.map(p => (
        <div key={p.name} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700">{p.name[0]}</div>
            <span className="font-medium text-slate-900">{p.name}</span>
          </div>
          <span className="text-sm text-slate-500">{p.open} open</span>
        </div>
      ))}
    </div>
  );
}
