import JobView from './job-view';
import { siteUrl } from '@/lib/web/urls.mjs';

export const metadata = { title: 'Your conversion' };

export default async function JobPage({ params, searchParams }) {
  const { id } = await params;
  const { paid } = await searchParams;
  return <div className="page page-wide"><JobView id={id} justPaid={!!paid} siteHref={siteUrl()} /></div>;
}
