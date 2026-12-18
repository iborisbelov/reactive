import { cookies } from 'next/headers';
import { exchangeCode } from '@/lib/web/google.mjs';
import { signIn, normalizeEmail, setUserName } from '@/lib/web/auth.mjs';
import { getOwner, setOwner } from '@/lib/web/owner.mjs';
import { appUrl } from '@/lib/web/stripe.mjs';

export async function GET(req) {
  const url = new URL(req.url);
  const jar = await cookies();
  const expected = jar.get('g_state')?.value;
  jar.delete('g_state');
  if (!expected || url.searchParams.get('state') !== expected || !url.searchParams.get('code')) return Response.redirect(`${appUrl()}/account?error=google`, 303);
  try {
    const { email, name } = await exchangeCode(url.searchParams.get('code'));
    const owner = signIn(normalizeEmail(email), await getOwner(), 'google');
    if (name) setUserName(owner, name, { onlyIfEmpty: true });
    await setOwner(owner);
    return Response.redirect(`${appUrl()}/account?welcome=1`, 303);
  } catch (e) {
    console.error('[auth] google:', e.message);
    return Response.redirect(`${appUrl()}/account?error=google`, 303);
  }
}
