import { cookies } from 'next/headers';
import crypto from 'node:crypto';

export const OWNER_COOKIE = 'rid';

// Anonymous identity: a random id in an httpOnly cookie. Uploads, purchases and subscriptions are bound to it.
// COOKIE_DOMAIN=.reactive.to shares the session between the site and app.reactive.to.
const COOKIE_OPTS = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 24 * 365, path: '/', ...(process.env.COOKIE_DOMAIN ? { domain: process.env.COOKIE_DOMAIN } : {}) };

export async function setOwner(id) { (await cookies()).set(OWNER_COOKIE, id, COOKIE_OPTS); }
export async function clearOwner() { (await cookies()).set(OWNER_COOKIE, '', { ...COOKIE_OPTS, maxAge: 0 }); }

export async function getOwner({ create = false } = {}) {
  const jar = await cookies();
  let id = jar.get(OWNER_COOKIE)?.value;
  if (!id && create) {
    id = crypto.randomUUID();
    jar.set(OWNER_COOKIE, id, COOKIE_OPTS);
  }
  return id || null;
}
