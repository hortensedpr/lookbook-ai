import { deny, sessionStatus } from '@/lib/auth';
import { firstUrl, importLink } from '@/lib/link';
import { pickL, reqLang } from '@/lib/lang-server';

export const maxDuration = 30;

/** A Pinterest or TikTok link (pasted or shared) becomes an inspiration image. */
export async function POST(req: Request) {
  if ((await sessionStatus()) !== 'ok') return deny();
  const l = await reqLang();
  const b = (await req.json().catch(() => ({}))) as { url?: string };
  const url = firstUrl(String(b.url || '').slice(0, 2000));
  if (!url) return Response.json({ error: pickL(l, 'Colle un lien Pinterest ou TikTok.', 'Paste a Pinterest or TikTok link.') }, { status: 400 });
  try {
    return Response.json(await importLink(url));
  } catch (e) {
    const m = e instanceof Error ? e.message : '';
    if (m === 'lien') return Response.json({ error: pickL(l, 'Seuls les liens Pinterest et TikTok sont acceptés.', 'Only Pinterest and TikTok links are accepted.') }, { status: 400 });
    console.error('link', e);
    return Response.json({ error: pickL(l, "Je n'ai pas pu récupérer l'image de ce lien. Ajoute plutôt une capture.", "I couldn't get the image from this link. Add a screenshot instead.") }, { status: 422 });
  }
}
