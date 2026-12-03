import { analyzeImage } from '@/lib/ai';
import { aiErrorMessage } from '@/lib/ai-error';
import { deny, sessionStatus } from '@/lib/auth';
import { cleanId } from '@/lib/store';
import { pickL, reqLang } from '@/lib/lang-server';

export const maxDuration = 120;

export async function POST(req: Request) {
  if ((await sessionStatus()) !== 'ok') return deny();
  const { imgId } = await req.json().catch(() => ({}));
  const id = cleanId(imgId);
  const l = await reqLang();
  if (!id) return Response.json({ error: 'image manquante' }, { status: 400 });
  try {
    return Response.json(await analyzeImage(id, l));
  } catch (e) {
    console.error('analyze', e);
    return Response.json({ error: aiErrorMessage(e, pickL(l, "L'analyse a échoué, réessaie dans un instant.", 'The analysis failed, try again in a moment.'), l) }, { status: 502 });
  }
}
