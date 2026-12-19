import { create } from 'zustand';
import { supabase } from '../lib/supabase';

export type Status = 'todo' | 'doing' | 'done';
export interface Task { id: string; title: string; status: Status; assignee: string; due: string; }

const demo: Task[] = [
  { id: '1', title: 'Design onboarding screens', status: 'doing', assignee: 'Ana', due: new Date(Date.now() + 86400000).toISOString() },
  { id: '2', title: 'Set up Supabase auth', status: 'todo', assignee: 'Leo', due: new Date(Date.now() + 3 * 86400000).toISOString() },
  { id: '3', title: 'Write release notes', status: 'done', assignee: 'Mia', due: new Date(Date.now() - 86400000).toISOString() },
  { id: '4', title: 'Fix push notifications', status: 'todo', assignee: 'Ana', due: new Date(Date.now() + 2 * 86400000).toISOString() },
];

interface TasksState {
  tasks: Task[];
  loading: boolean;
  load: () => Promise<void>;
  add: (title: string, assignee: string) => Promise<void>;
  move: (id: string, status: Status) => Promise<void>;
}

export const useTasks = create<TasksState>((set, get) => ({
  tasks: [],
  loading: false,
  load: async () => {
    set({ loading: true });
    if (!supabase) { set({ tasks: demo, loading: false }); return; }
    const { data, error } = await supabase.from('tasks').select('*').order('due');
    set({ tasks: error ? demo : (data as Task[]), loading: false });
  },
  add: async (title, assignee) => {
    const task: Task = { id: crypto.randomUUID(), title, assignee, status: 'todo', due: new Date(Date.now() + 7 * 86400000).toISOString() };
    set({ tasks: [task, ...get().tasks] });
    if (supabase) await supabase.from('tasks').insert(task);
  },
  move: async (id, status) => {
    set({ tasks: get().tasks.map(t => (t.id === id ? { ...t, status } : t)) });
    if (supabase) await supabase.from('tasks').update({ status }).eq('id', id);
  },
}));
