import { checkPrices } from '@/lib/price';
import { notifyAll } from '@/lib/push';

export const maxDuration = 60;
const eur = (n: number) => `${Math.round(n * 100) / 100} €`;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) return new Response('no', { status: 401 });
  const r = await checkPrices();
  for (const i of r.drops.slice(0, 3))
    await notifyAll('Prix en baisse ✿', `${i.name} : ${eur(i.drop!.from)} → ${eur(i.drop!.to)}`, '/');
  return Response.json({ checked: r.checked, drops: r.drops.length });
}
