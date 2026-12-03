import { generateVAPIDKeys, sendNotification, setVapidDetails, type PushSubscription } from 'web-push';
import { readJson, writeJson } from './store';

type Vapid = { publicKey: string; privateKey: string };

/** Keys are created once and kept in private storage, so no secret has to be configured by hand. */
export async function getVapid(): Promise<Vapid> {
  const v = await readJson<Vapid>('data/vapid.json');
  if (v) return v;
  const k = generateVAPIDKeys();
  await writeJson('data/vapid.json', k);
  return k;
}

const SUBS = 'data/push.json';
export async function addSubscription(sub: PushSubscription) {
  const list = (await readJson<PushSubscription[]>(SUBS)) || [];
  if (!list.some((s) => s.endpoint === sub.endpoint)) list.push(sub);
  await writeJson(SUBS, list.slice(-10));
}

export async function notifyAll(title: string, body: string, url = '/') {
  const list = (await readJson<PushSubscription[]>(SUBS)) || [];
  if (!list.length) return 0;
  const v = await getVapid();
  setVapidDetails('https://lookbook-ai-hortense.vercel.app', v.publicKey, v.privateKey);
  const keep: PushSubscription[] = [];
  let sent = 0;
  for (const s of list) {
    try {
      await sendNotification(s, JSON.stringify({ title, body, url }), { TTL: 60 * 60 * 24 });
      keep.push(s); sent++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code !== 404 && code !== 410) keep.push(s); // expired subscriptions are dropped
    }
  }
  if (keep.length !== list.length) await writeJson(SUBS, keep);
  return sent;
}
