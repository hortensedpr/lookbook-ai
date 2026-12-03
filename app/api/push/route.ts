import { deny, sessionStatus } from '@/lib/auth';
import { addSubscription, getVapid, notifyAll } from '@/lib/push';
import { reqLang } from '@/lib/lang-server';

export async function GET() {
  if ((await sessionStatus()) !== 'ok') return deny();
  return Response.json({ publicKey: (await getVapid()).publicKey });
}

export async function POST(req: Request) {
  if ((await sessionStatus()) !== 'ok') return deny();
  const b = await req.json().catch(() => null);
  if (b?.test) return Response.json({ sent: await notifyAll('Lookbook AI', (await reqLang()) === 'en' ? 'Notifications are working ✿' : 'Les notifications marchent ✿') });
  const sub = b?.subscription;
  if (!sub || typeof sub.endpoint !== 'string' || !/^https:\/\//.test(sub.endpoint) || !sub.keys?.p256dh || !sub.keys?.auth)
    return Response.json({ error: 'abonnement invalide' }, { status: 400 });
  await addSubscription({ endpoint: sub.endpoint, keys: { p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) } });
  return Response.json({ ok: true });
}
