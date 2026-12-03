import { veilleAndSave } from '@/lib/veille';
import { loadState } from '@/lib/store';
import { notifyAll } from '@/lib/push';

export const maxDuration = 300;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) return new Response('no', { status: 401 });
  const s = await loadState();
  // At most one automatic run every 6 days, whoever calls this URL.
  if (Date.now() - s.lastVeille < 6 * 24 * 3600_000) return Response.json({ skipped: true });
  try {
    const r = await veilleAndSave(true);
    if (r.picks.length) await notifyAll('Ta sélection de la semaine ✿', `${r.picks.length} trouvailles t'attendent dans « Pour toi ».`, '/');
    return Response.json({ ok: true, picks: r.picks.length });
  } catch (e) {
    console.error('cron', e);
    return Response.json({ ok: false }, { status: 500 });
  }
}
