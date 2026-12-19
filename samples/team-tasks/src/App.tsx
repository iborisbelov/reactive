import { useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Board from './pages/Board';
import TaskPage from './pages/TaskPage';
import Team from './pages/Team';
import { useTasks } from './store/tasks';

export default function App() {
  const load = useTasks(s => s.load);
  useEffect(() => { load(); }, [load]);
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Board />} />
        <Route path="tasks/:id" element={<TaskPage />} />
        <Route path="team" element={<Team />} />
      </Route>
    </Routes>
  );
}
