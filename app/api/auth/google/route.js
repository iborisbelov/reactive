import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { googleConfigured, authUrl } from '@/lib/web/google.mjs';
import { appUrl } from '@/lib/web/stripe.mjs';

export async function GET() {
  if (!googleConfigured()) return Response.redirect(`${appUrl()}/account?error=google-off`, 303);
  const state = crypto.randomBytes(24).toString('base64url');
  (await cookies()).set('g_state', state, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 600, path: '/' });
  return Response.redirect(authUrl(state), 303);
}
