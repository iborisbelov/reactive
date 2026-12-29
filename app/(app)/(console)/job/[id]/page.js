import JobView from './job-view';
import { siteUrl } from '@/lib/web/urls.mjs';

export const metadata = { title: 'Your conversion' };

export default async function JobPage({ params }) {
  const { id } = await params;
  return <div className="page page-wide"><JobView id={id} siteHref={siteUrl()} /></div>;
}
