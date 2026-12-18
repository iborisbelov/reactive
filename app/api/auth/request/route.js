import { createLoginToken, normalizeEmail, isEmail } from '@/lib/web/auth.mjs';
import { sendLoginEmail, mailConfigured } from '@/lib/web/mail.mjs';
import { appUrl } from '@/lib/web/stripe.mjs';

// POST { email } → emails a one-time sign-in link.
export async function POST(req) {
  const email = normalizeEmail((await req.json().catch(() => ({}))).email);
  if (!isEmail(email)) return Response.json({ error: 'Enter a valid email address' }, { status: 400 });
  const link = `${appUrl()}/api/auth/verify?token=${createLoginToken(email)}`;
  try { await sendLoginEmail(email, link); }
  catch (e) { console.error('[auth] email failed:', e.message); return Response.json({ error: 'Could not send the email, try again in a minute' }, { status: 502 }); }
  // No email provider in local development: hand the link back so the flow can be tested.
  const devLink = !mailConfigured() && process.env.NODE_ENV !== 'production' ? link : undefined;
  return Response.json({ ok: true, devLink });
}
