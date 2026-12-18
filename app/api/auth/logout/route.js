import { clearOwner } from '@/lib/web/owner.mjs';
import { siteUrl } from '@/lib/web/urls.mjs';

export async function POST() {
  await clearOwner();
  return Response.redirect(`${siteUrl()}/`, 303);
}
