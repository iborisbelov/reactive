import { NextResponse } from 'next/server';

// Host split in production: marketing pages on SITE_HOST (reactive.to), the product on APP_HOST
// (app.reactive.to). Unset locally, where everything is served from one origin.
const APP_PATHS = /^\/(login|dashboard|billing|settings|account|job)(\/|$)/;

export function proxy(req) {
  const APP_HOST = process.env.APP_HOST, SITE_HOST = process.env.SITE_HOST;
  if (!APP_HOST || !SITE_HOST) return NextResponse.next();
  const host = (req.headers.get('host') || '').split(':')[0];
  const { pathname, search } = req.nextUrl;
  if (pathname.startsWith('/api/')) return NextResponse.next();
  if (host === APP_HOST) {
    if (pathname === '/') return NextResponse.redirect(`https://${APP_HOST}/dashboard${search}`);
    if (!APP_PATHS.test(pathname)) return NextResponse.redirect(`https://${SITE_HOST}${pathname}${search}`);
  } else if (APP_PATHS.test(pathname)) {
    return NextResponse.redirect(`https://${APP_HOST}${pathname}${search}`);
  }
  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next/|.*\\.(?:svg|png|jpg|jpeg|ico|webp|txt|xml)$).*)'] };
