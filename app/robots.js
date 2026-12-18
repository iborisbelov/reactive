import { headers } from 'next/headers';
import { SITE } from '@/lib/web/seo.mjs';

// The marketing site is indexable; the product (app.reactive.to) is not.
export default async function robots() {
  const host = (await headers()).get('host') || '';
  if (host.startsWith('app.')) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/job/', '/dashboard', '/billing', '/settings', '/login'] }],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
