import { deny, sessionStatus } from '@/lib/auth';
import { newId, saveImage } from '@/lib/store';
import { reqLang } from '@/lib/lang-server';

export async function POST(req: Request) {
  if ((await sessionStatus()) !== 'ok') return deny();
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof Blob) || !/^image\/(jpeg|png|webp|gif)$/.test(file.type) || file.size > 4_000_000)
    return Response.json({ error: (await reqLang()) === 'en' ? 'Image not accepted.' : 'Image non acceptée.' }, { status: 400 });
  const id = newId();
  await saveImage(id, file, file.type);
  return Response.json({ id });
}
