import { deny, sessionStatus } from '@/lib/auth';
import { checkPrices } from '@/lib/price';

export const maxDuration = 60;

export async function POST() {
  if ((await sessionStatus()) !== 'ok') return deny();
  const r = await checkPrices();
  return Response.json({ checked: r.checked, read: r.read, drops: r.drops.length });
}
