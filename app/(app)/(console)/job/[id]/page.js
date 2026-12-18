import JobView from './job-view';

export const metadata = { title: 'Your conversion · reactive.to' };

export default async function JobPage({ params, searchParams }) {
  const { id } = await params;
  const { paid } = await searchParams;
  return <div className="page page-wide"><JobView id={id} justPaid={!!paid} /></div>;
}
