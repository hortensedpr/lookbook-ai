import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { loadAuth, type AuthFile } from './store';

const COOKIE = 'gs_session';

export function hashCode(code: string, salt = randomBytes(16).toString('hex')): AuthFile {
  return { salt, hash: scryptSync(code, salt, 32).toString('hex') };
}
export function checkCode(code: string, a: AuthFile) {
  const h = Buffer.from(scryptSync(code, a.salt, 32).toString('hex'));
  const ref = Buffer.from(a.hash);
  return h.length === ref.length && timingSafeEqual(h, ref);
}
const token = (a: AuthFile) => createHmac('sha256', a.hash).update('session-v1').digest('hex');

export async function setSession(a: AuthFile) {
  (await cookies()).set(COOKIE, token(a), {
    httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 365,
  });
}

/** 'ok' when logged in, 'setup' when no passcode exists yet, 'locked' otherwise. */
export async function sessionStatus(): Promise<'ok' | 'setup' | 'locked'> {
  const a = await loadAuth();
  if (!a) return 'setup';
  const c = (await cookies()).get(COOKIE)?.value;
  if (!c) return 'locked';
  const t = token(a);
  return c.length === t.length && timingSafeEqual(Buffer.from(c), Buffer.from(t)) ? 'ok' : 'locked';
}

export const deny = () => Response.json({ error: 'locked' }, { status: 401 });
