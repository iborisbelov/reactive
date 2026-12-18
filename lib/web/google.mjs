// Google sign-in (OAuth 2.0 authorization code flow), no extra dependencies.
// Needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET; the redirect URI to register is APP_URL/api/auth/google/callback.
import { appUrl } from '@/lib/web/stripe.mjs';

export const googleConfigured = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export const redirectUri = () => `${appUrl()}/api/auth/google/callback`;

export function authUrl(state) {
  const q = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID, redirect_uri: redirectUri(), response_type: 'code',
    scope: 'openid email profile', state, prompt: 'select_account',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

// Exchanges the code and returns { email, name } of a verified Google account, or throws.
export async function exchangeCode(code) {
  const tok = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID, client_secret: process.env.GOOGLE_CLIENT_SECRET, redirect_uri: redirectUri(), grant_type: 'authorization_code' }),
  }).then(r => r.json());
  if (!tok.access_token) throw new Error(tok.error_description || tok.error || 'token exchange failed');
  const me = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: `Bearer ${tok.access_token}` } }).then(r => r.json());
  if (!me.email || me.email_verified !== true) throw new Error('Google account email is not verified');
  const picture = /^https:\/\/[a-z0-9.-]+\.googleusercontent\.com\//i.test(me.picture || '') ? me.picture : null;
  return { email: me.email, name: me.name || null, picture };
}
