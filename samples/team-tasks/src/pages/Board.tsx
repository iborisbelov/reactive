import { useTasks, type Status } from '../store/tasks';
import TaskCard from '../components/TaskCard';
import NewTaskDialog from '../components/NewTaskDialog';

const columns: { key: Status; title: string }[] = [
  { key: 'todo', title: 'To do' },
  { key: 'doing', title: 'In progress' },
  { key: 'done', title: 'Done' },
];

export default function Board() {
  const { tasks, loading } = useTasks();
  if (loading) return <p className="py-10 text-center text-slate-500">Loading tasks…</p>;
  return (
    <div className="flex flex-col gap-6">
      <NewTaskDialog />
      {columns.map(col => {
        const list = tasks.filter(t => t.status === col.key);
        return (
          <section key={col.key}>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">{col.title} · {list.length}</h2>
            <div className="flex flex-col gap-2">
              {list.map(t => <TaskCard key={t.id} task={t} />)}
              {list.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-400">Nothing here</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}
