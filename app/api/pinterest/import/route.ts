import { deny, sessionStatus } from '@/lib/auth';
import { importBoard } from '@/lib/pinterest';
import { pinterestError } from '../errors';
import { reqLang } from '@/lib/lang-server';

export const maxDuration = 60;

export async function POST(req: Request) {
  if ((await sessionStatus()) !== 'ok') return deny();
  const b = (await req.json().catch(() => ({}))) as { boardId?: string };
  try { return Response.json({ pins: await importBoard(String(b.boardId || '')) }); } catch (e) { return pinterestError(e, await reqLang()); }
}
