import { reqLang } from '@/lib/lang-server';
import { checkCode, hashCode, sessionStatus, setSession } from '@/lib/auth';
import { loadAuth, saveAuth } from '@/lib/store';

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
  await new Promise((r) => setTimeout(r, 400));
  if (!checkCode(code, existing)) return Response.json({ error: 'Code incorrect.' }, { status: 401 });
  await setSession(existing);
  return Response.json({ status: 'ok' });
}
