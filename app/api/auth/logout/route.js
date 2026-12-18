import { clearOwner } from '@/lib/web/owner.mjs';
import { appUrl } from '@/lib/web/stripe.mjs';

export async function POST() {
  await clearOwner();
  return Response.redirect(`${appUrl()}/`, 303);
}
