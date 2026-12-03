import type { Lang } from '@/lib/i18n';
import { pickL } from '@/lib/lang-server';

export function pinterestError(e: unknown, l: Lang = 'fr') {
  const m = e instanceof Error ? e.message : '';
  if (m === 'not-connected') return Response.json({ error: pickL(l, 'Connecte d’abord ton compte Pinterest.', 'Connect your Pinterest account first.') }, { status: 400 });
  if (m === 'denied') return Response.json({ error: pickL(l, 'Pinterest n’a pas encore autorisé l’appli à lire tes tableaux. En attendant, colle des liens ou ajoute des captures.', 'Pinterest has not yet allowed the app to read your boards. Meanwhile, paste links or add screenshots.') }, { status: 403 });
  console.error('pinterest', e);
  return Response.json({ error: pickL(l, 'Pinterest ne répond pas, réessaie plus tard.', 'Pinterest is not responding, try again later.') }, { status: 502 });
}
