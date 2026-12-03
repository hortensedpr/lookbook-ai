import { finalLooks, moreBrands, refineStyles, summarizeProfile } from '@/lib/ai';
import { aiErrorMessage } from '@/lib/ai-error';
import { deny, sessionStatus } from '@/lib/auth';
import { pickL, reqLang } from '@/lib/lang-server';

export const maxDuration = 120;
const list = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').map((x) => x.slice(0, 80)).slice(0, 40) : []);

export async function POST(req: Request) {
  if ((await sessionStatus()) !== 'ok') return deny();
  const b = await req.json().catch(() => ({}));
  const liked = list(b.liked), disliked = list(b.disliked);
  const l = await reqLang();
  try {
    if (b.kind === 'refine') return Response.json({ tiles: await refineStyles(liked, disliked, Number(b.round) || 2, l) });
    if (b.kind === 'looks') return Response.json({ tiles: await finalLooks(liked, disliked, l) });
    if (b.kind === 'brands') return Response.json({ brands: await moreBrands(liked, disliked, list(b.styles)) });
    if (b.kind === 'summary')
      return Response.json(await summarizeProfile({ liked, disliked, brands: list(b.brands), never: String(b.never || '').slice(0, 200) }, l));
    return Response.json({ error: 'kind' }, { status: 400 });
  } catch (e) {
    console.error('quiz', e);
    return Response.json({ error: aiErrorMessage(e, pickL(l, 'Petit souci de mon côté, réessaie.', 'Small hiccup on my side, try again.'), l) }, { status: 502 });
  }
}
