import { cookies } from 'next/headers';
import { sessionStatus } from '@/lib/auth';
import { connect, pinterestConfigured } from '@/lib/pinterest';

export async function GET(req: Request) {
  const u = new URL(req.url);
  const back = (r: string) => Response.redirect(`${u.origin}/?pinterest=${r}`, 302);
  if ((await sessionStatus()) !== 'ok' || !pinterestConfigured()) return back('erreur');
  const jar = await cookies();
  const state = jar.get('pin_state')?.value; jar.delete('pin_state');
  const code = u.searchParams.get('code');
  if (!state || state !== u.searchParams.get('state') || !code) return back('erreur');
  try { await connect(code, `${u.origin}/api/pinterest/callback`); return back('ok'); }
  catch (e) { console.error('pinterest connect', e); return back('erreur'); }
}
