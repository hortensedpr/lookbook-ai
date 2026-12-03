import { deny, sessionStatus } from '@/lib/auth';
import { boards } from '@/lib/pinterest';
import { pinterestError } from '../errors';
import { reqLang } from '@/lib/lang-server';

export const dynamic = 'force-dynamic';

export async function GET() {
  if ((await sessionStatus()) !== 'ok') return deny();
  try { return Response.json({ boards: await boards() }); } catch (e) { return pinterestError(e, await reqLang()); }
}
