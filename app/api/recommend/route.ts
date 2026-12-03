import { aiErrorMessage } from '@/lib/ai-error';
import { deny, sessionStatus } from '@/lib/auth';
import { veilleAndSave } from '@/lib/veille';
import { loadState } from '@/lib/store';
import { pickL, reqLang } from '@/lib/lang-server';

export const maxDuration = 300;

export async function POST() {
  if ((await sessionStatus()) !== 'ok') return deny();
  const s = await loadState();
  const l = await reqLang();
  if (Date.now() - s.lastVeille < 2 * 60_000)
    return Response.json({ error: pickL(l, 'Une sélection vient d\'être faite, patiente deux minutes.', 'Picks were just made, wait two minutes.') }, { status: 429 });
  try {
    return Response.json(await veilleAndSave(false, l));
  } catch (e) {
    if (e instanceof Error && e.message === 'empty')
      return Response.json({ error: pickL(l, "Ajoute d'abord quelques inspirations ou envies.", 'First add some inspiration or wishlist items.') }, { status: 400 });
    console.error('recommend', e);
    return Response.json({ error: aiErrorMessage(e, pickL(l, 'La recherche a échoué, réessaie dans un moment.', 'The search failed, try again in a moment.'), l) }, { status: 502 });
  }
}
