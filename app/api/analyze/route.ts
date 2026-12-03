import { analyzeImage } from '@/lib/ai';
import { aiErrorMessage } from '@/lib/ai-error';
import { deny, sessionStatus } from '@/lib/auth';
import { cleanId } from '@/lib/store';

export const maxDuration = 120;

export async function POST(req: Request) {
  if ((await sessionStatus()) !== 'ok') return deny();
  const { imgId } = await req.json().catch(() => ({}));
  const id = cleanId(imgId);
  if (!id) return Response.json({ error: 'image manquante' }, { status: 400 });
  try {
    return Response.json(await analyzeImage(id));
  } catch (e) {
    console.error('analyze', e);
    return Response.json({ error: aiErrorMessage(e, "L'analyse a échoué, réessaie dans un instant.") }, { status: 502 });
  }
}
