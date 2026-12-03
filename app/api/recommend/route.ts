import { aiErrorMessage } from '@/lib/ai-error';
import { deny, sessionStatus } from '@/lib/auth';
import { veilleAndSave } from '@/lib/veille';
import { loadState } from '@/lib/store';

export const maxDuration = 300;

export async function POST() {
  if ((await sessionStatus()) !== 'ok') return deny();
  const s = await loadState();
  if (Date.now() - s.lastVeille < 2 * 60_000)
    return Response.json({ error: 'Une sélection vient d\'être faite, patiente deux minutes.' }, { status: 429 });
  try {
    return Response.json(await veilleAndSave(false));
  } catch (e) {
    if (e instanceof Error && e.message === 'empty')
      return Response.json({ error: "Ajoute d'abord quelques inspirations ou envies." }, { status: 400 });
    console.error('recommend', e);
    return Response.json({ error: aiErrorMessage(e, 'La recherche a échoué, réessaie dans un moment.') }, { status: 502 });
  }
}
