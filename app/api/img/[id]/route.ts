import { sessionStatus } from '@/lib/auth';
import { cleanId, readImage } from '@/lib/store';

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  if ((await sessionStatus()) !== 'ok') return new Response('locked', { status: 401 });
  const id = cleanId((await ctx.params).id);
  const r = id ? await readImage(id) : null;
  if (!r) return new Response('not found', { status: 404 });
  return new Response(r.stream, {
    headers: { 'content-type': r.blob.contentType, 'cache-control': 'private, max-age=31536000, immutable' },
  });
}
