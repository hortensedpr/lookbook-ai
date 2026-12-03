import { deny, sessionStatus } from '@/lib/auth';
import { connected, disconnect, pinterestConfigured } from '@/lib/pinterest';

export const dynamic = 'force-dynamic';

export async function GET() {
  if ((await sessionStatus()) !== 'ok') return deny();
  return Response.json({ configured: pinterestConfigured(), connected: await connected() });
}
export async function DELETE() {
  if ((await sessionStatus()) !== 'ok') return deny();
  await disconnect();
  return Response.json({ ok: true });
}
