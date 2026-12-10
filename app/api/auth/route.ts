import { reqLang } from '@/lib/lang-server';
import { checkCode, hashCode, sessionStatus, setSession } from '@/lib/auth';
import { loadAuth, readJson, saveAuth, writeJson } from '@/lib/store';

// Contre les essais en série : 5 erreurs par adresse IP en 15 min, 30 erreurs en tout par heure, puis attente.
type Fails = Record<string, number[]>;
const FAILS = 'data/auth-fails.json';
const ipOf = (req: Request) => (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'inconnue';
function blocked(f: Fails, ip: string, now: number) {
  const all = Object.values(f).flat().filter((t) => now - t < 3600e3).length;
  const mine = (f[ip] || []).filter((t) => now - t < 900e3).length;
  return mine >= 5 || all >= 30;
}

export async function GET() {
  return Response.json({ status: await sessionStatus() });
}

export async function POST(req: Request) {
  const { code } = await req.json().catch(() => ({}));
  if (typeof code !== 'string' || code.length < 4 || code.length > 64)
    return Response.json({ error: (await reqLang()) === 'en' ? 'The code must be at least 4 characters.' : 'Le code doit faire au moins 4 caractères.' }, { status: 400 });
  const existing = await loadAuth();
  if (!existing) {
    const a = hashCode(code);
    await saveAuth(a);
    await setSession(a);
    return Response.json({ status: 'ok' });
  }
  const now = Date.now(), ip = ipOf(req);
  const fails: Fails = (await readJson<Fails>(FAILS)) || {};
  const en = (await reqLang()) === 'en';
  if (blocked(fails, ip, now)) return Response.json({ error: en ? 'Too many attempts. Try again in 15 minutes.' : 'Trop d’essais. Réessaie dans 15 minutes.' }, { status: 429 });
  await new Promise((r) => setTimeout(r, 400));
  if (!checkCode(code, existing)) {
    for (const k of Object.keys(fails)) { fails[k] = fails[k].filter((t) => now - t < 3600e3); if (!fails[k].length) delete fails[k]; }
    fails[ip] = [...(fails[ip] || []), now];
    await writeJson(FAILS, fails);
    return Response.json({ error: en ? 'Wrong code.' : 'Code incorrect.' }, { status: 401 });
  }
  await setSession(existing);
  return Response.json({ status: 'ok' });
}
