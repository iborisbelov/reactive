import { getOwner } from '@/lib/web/owner.mjs';
import { getUserByOwner, exportData } from '@/lib/web/auth.mjs';

export async function GET() {
  const owner = await getOwner();
  if (!getUserByOwner(owner)) return Response.json({ error: 'Sign in first' }, { status: 401 });
  return new Response(JSON.stringify(exportData(owner), null, 2), {
    headers: { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="reactive-account.json"' },
  });
}
