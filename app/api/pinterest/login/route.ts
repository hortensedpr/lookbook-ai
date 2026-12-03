import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { deny, sessionStatus } from '@/lib/auth';
import { authUrl, pinterestConfigured } from '@/lib/pinterest';

export async function GET(req: Request) {
  if ((await sessionStatus()) !== 'ok') return deny();
  if (!pinterestConfigured()) return Response.json({ error: 'Pinterest non configuré.' }, { status: 404 });
  const state = randomBytes(16).toString('hex');
  (await cookies()).set('pin_state', state, { httpOnly: true, secure: true, sameSite: 'lax', path: '/api/pinterest', maxAge: 600 });
  return Response.redirect(authUrl(`${new URL(req.url).origin}/api/pinterest/callback`, state), 302);
}
