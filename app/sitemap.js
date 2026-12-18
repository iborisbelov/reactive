import { SITE } from '@/lib/web/seo.mjs';

export default function sitemap() {
  const at = new Date('2026-12-18');
  return [
    ['/', 1, 'weekly'], ['/guides/publish', 0.8, 'monthly'],
    ['/terms', 0.3, 'yearly'], ['/privacy', 0.3, 'yearly'], ['/refunds', 0.3, 'yearly'], ['/cookies', 0.2, 'yearly'],
  ].map(([p, priority, changeFrequency]) => ({ url: `${SITE}${p === '/' ? '' : p}`, lastModified: at, changeFrequency, priority }));
}
