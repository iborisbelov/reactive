import { getOwner, setOwner } from '@/lib/web/owner.mjs';
import { getUserByOwner, rotateOwner } from '@/lib/web/auth.mjs';

export async function POST() {
  const owner = await getOwner();
  if (!getUserByOwner(owner)) return Response.json({ error: 'Sign in first' }, { status: 401 });
  await setOwner(rotateOwner(owner));
  return Response.json({ ok: true });
}
