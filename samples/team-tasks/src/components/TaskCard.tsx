import { Link } from 'react-router-dom';
import { CalendarDays, CircleCheck } from 'lucide-react';
import { formatDistanceToNow, isPast } from 'date-fns';
import { cn } from '../lib/utils';
import type { Task } from '../store/tasks';

export default function TaskCard({ task }: { task: Task }) {
  const overdue = task.status !== 'done' && isPast(new Date(task.due));
  return (
    <Link to={`/tasks/${task.id}`} className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <p className={cn('text-base font-medium text-slate-900', task.status === 'done' && 'text-slate-400 line-through')}>{task.title}</p>
        {task.status === 'done' && <CircleCheck size={18} className="text-emerald-500" />}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">{task.assignee}</span>
        <span className={cn('flex items-center gap-1 text-xs', overdue ? 'text-rose-600' : 'text-slate-500')}>
          <CalendarDays size={14} />
          {formatDistanceToNow(new Date(task.due), { addSuffix: true })}
        </span>
      </div>
    </Link>
  );
}
