import { getOwner } from '@/lib/web/owner.mjs';
import { getUserByOwner, setUserName, setProductEmails } from '@/lib/web/auth.mjs';

// PATCH { name?, productEmails? }
export async function PATCH(req) {
  const owner = await getOwner();
  if (!getUserByOwner(owner)) return Response.json({ error: 'Sign in first' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if ('name' in body) setUserName(owner, body.name);
  if ('productEmails' in body) setProductEmails(owner, !!body.productEmails);
  return Response.json({ ok: true });
}
