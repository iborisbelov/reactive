import { consumeLoginToken, signIn } from '@/lib/web/auth.mjs';
import { getOwner, setOwner } from '@/lib/web/owner.mjs';
import { appUrl } from '@/lib/web/stripe.mjs';

export async function GET(req) {
  const email = consumeLoginToken(new URL(req.url).searchParams.get('token'));
  if (!email) return Response.redirect(`${appUrl()}/login?error=link`, 303);
  await setOwner(signIn(email, await getOwner()));
  return Response.redirect(`${appUrl()}/dashboard?welcome=1`, 303);
}
