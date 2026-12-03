import { deny, sessionStatus } from '@/lib/auth';
import { loadState, saveState, type State } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  if ((await sessionStatus()) !== 'ok') return deny();
  return Response.json(await loadState());
}

/** The client owns budget, items, pins and dismissed; recos stay server-owned. */
export async function PUT(req: Request) {
  if ((await sessionStatus()) !== 'ok') return deny();
  const body = (await req.json().catch(() => null)) as Partial<State> | null;
  if (!body || !Array.isArray(body.items) || !Array.isArray(body.pins))
    return Response.json({ error: 'format' }, { status: 400 });
  const cur = await loadState();
  // Price fields are written by the server; keep the newest reading if the page sent an older copy.
  const curById = new Map(cur.items.map((i) => [i.id, i]));
  const items = body.items.slice(0, 500).map((it) => {
    const c = curById.get(it.id);
    if (c && (c.priceChecked || 0) > (it.priceChecked || 0))
      return { ...it, priceNow: c.priceNow, priceChecked: c.priceChecked, drop: c.drop, imgUrl: it.imgUrl || c.imgUrl };
    return it;
  });
  const next: State = {
    ...cur,
    budget: Math.max(0, Number(body.budget) || 0),
    items,
    pins: body.pins.slice(0, 300),
    dismissed: Array.isArray(body.dismissed) ? body.dismissed.slice(-200) : cur.dismissed,
    loved: Array.isArray(body.loved) ? body.loved.slice(-100) : cur.loved,
    profile: body.profile === undefined ? cur.profile : body.profile,
    recos: body.recos === undefined ? cur.recos : body.recos,
    taste: body.taste === undefined ? cur.taste : body.taste,
    ab: body.ab === undefined ? cur.ab : body.ab,
    lang: body.lang === 'en' || body.lang === 'fr' ? body.lang : cur.lang,
  };
  await saveState(next);
  return Response.json({ ok: true });
}
