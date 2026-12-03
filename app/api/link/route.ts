import { deny, sessionStatus } from '@/lib/auth';
import { firstUrl, importLink } from '@/lib/link';

export const maxDuration = 30;

/** A Pinterest or TikTok link (pasted or shared) becomes an inspiration image. */
export async function POST(req: Request) {
  if ((await sessionStatus()) !== 'ok') return deny();
  const b = (await req.json().catch(() => ({}))) as { url?: string };
  const url = firstUrl(String(b.url || '').slice(0, 2000));
  if (!url) return Response.json({ error: 'Colle un lien Pinterest ou TikTok.' }, { status: 400 });
  try {
    return Response.json(await importLink(url));
  } catch (e) {
    const m = e instanceof Error ? e.message : '';
    if (m === 'lien') return Response.json({ error: 'Seuls les liens Pinterest et TikTok sont acceptés.' }, { status: 400 });
    console.error('link', e);
    return Response.json({ error: "Je n'ai pas pu récupérer l'image de ce lien. Ajoute plutôt une capture." }, { status: 422 });
  }
}
