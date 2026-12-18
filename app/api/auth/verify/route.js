import { consumeLoginToken, signIn } from '@/lib/web/auth.mjs';
import { getOwner, setOwner } from '@/lib/web/owner.mjs';
import { appUrl } from '@/lib/web/stripe.mjs';

export async function GET(req) {
  const email = consumeLoginToken(new URL(req.url).searchParams.get('token'));
  if (!email) return Response.redirect(`${appUrl()}/account?error=link`, 303);
  await setOwner(signIn(email, await getOwner()));
  return Response.redirect(`${appUrl()}/account?welcome=1`, 303);
}
