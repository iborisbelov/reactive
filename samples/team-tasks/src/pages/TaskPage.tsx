import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';
import { useTasks, type Status } from '../store/tasks';
import { cn } from '../lib/utils';

const statuses: Status[] = ['todo', 'doing', 'done'];

export default function TaskPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tasks, move } = useTasks();
  const task = tasks.find(t => t.id === id);
  if (!task) return <p className="text-slate-500">Task not found.</p>;
  return (
    <div className="flex flex-col gap-4">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-indigo-600"><ArrowLeft size={16} /> Back</button>
      <h2 className="text-2xl font-bold text-slate-900">{task.title}</h2>
      <p className="text-sm text-slate-500">Assigned to {task.assignee} · due {format(new Date(task.due), 'EEE, MMM d')}</p>
      <div className="flex gap-2">
        {statuses.map(s => (
          <button key={s} onClick={() => move(task.id, s)} className={cn('flex-1 rounded-lg border px-3 py-2 text-sm capitalize', task.status === s ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-slate-700')}>{s}</button>
        ))}
      </div>
    </div>
  );
}
