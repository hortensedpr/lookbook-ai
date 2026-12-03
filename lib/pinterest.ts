/**
 * Optional Pinterest connection (read-only: boards:read, pins:read).
 * Turned on only when PINTEREST_APP_ID and PINTEREST_APP_SECRET are set in Vercel.
 * The token is stored encrypted (AES-256-GCM) in private Blob storage.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { del } from '@vercel/blob';
import { newId, readJson, saveImage, writeJson } from './store';

const ID = process.env.PINTEREST_APP_ID || '';
const SECRET = process.env.PINTEREST_APP_SECRET || '';
const FILE = 'data/pinterest.json';
export const pinterestConfigured = () => !!(ID && SECRET);

const key = () => createHash('sha256').update(`lookbook-pinterest:${SECRET}`).digest();
function seal(text: string) {
  const iv = randomBytes(12); const c = createCipheriv('aes-256-gcm', key(), iv);
  const enc = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64');
}
function open(b64: string) {
  const b = Buffer.from(b64, 'base64'); const d = createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
}

type Saved = { box: string; exp: number; imported: string[] };
type Tokens = { access: string; refresh: string };

export function authUrl(redirect: string, state: string) {
  const q = new URLSearchParams({ client_id: ID, redirect_uri: redirect, response_type: 'code', scope: 'boards:read,pins:read', state });
  return `https://www.pinterest.com/oauth/?${q}`;
}

async function tokenCall(body: Record<string, string>) {
  const r = await fetch('https://api.pinterest.com/v5/oauth/token', {
    method: 'POST',
    headers: { authorization: `Basic ${Buffer.from(`${ID}:${SECRET}`).toString('base64')}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body),
  });
  if (!r.ok) throw new Error(`token ${r.status}`);
  return (await r.json()) as { access_token: string; refresh_token?: string; expires_in: number };
}

export async function connect(code: string, redirect: string) {
  const t = await tokenCall({ grant_type: 'authorization_code', code, redirect_uri: redirect });
  const prev = await readJson<Saved>(FILE);
  await writeJson(FILE, { box: seal(JSON.stringify({ access: t.access_token, refresh: t.refresh_token || '' })), exp: Date.now() + t.expires_in * 1000, imported: prev?.imported || [] } satisfies Saved);
}

export async function disconnect() { await del(FILE).catch(() => {}); }
export async function connected() { return pinterestConfigured() && !!(await readJson<Saved>(FILE)); }

async function token(): Promise<{ access: string; saved: Saved }> {
  const saved = await readJson<Saved>(FILE);
  if (!saved) throw new Error('not-connected');
  let tk = JSON.parse(open(saved.box)) as Tokens;
  if (saved.exp - Date.now() < 86400000 && tk.refresh) {
    const t = await tokenCall({ grant_type: 'refresh_token', refresh_token: tk.refresh });
    tk = { access: t.access_token, refresh: t.refresh_token || tk.refresh };
    saved.box = seal(JSON.stringify(tk)); saved.exp = Date.now() + t.expires_in * 1000;
    await writeJson(FILE, saved);
  }
  return { access: tk.access, saved };
}

async function api<T>(path: string, access: string): Promise<T> {
  const r = await fetch(`https://api.pinterest.com/v5${path}`, { headers: { authorization: `Bearer ${access}` } });
  if (r.status === 403) {
    const j = await r.json().catch(() => ({})) as { code?: string | number; message?: string };
    throw new Error(String(j.message || j.code || '').includes('PINNER_DATA_ACCESS_DENIED') ? 'denied' : 'forbidden');
  }
  if (!r.ok) throw new Error(`api ${r.status}`);
  return r.json() as Promise<T>;
}

export async function boards() {
  const { access } = await token();
  const j = await api<{ items: { id: string; name: string; pin_count?: number }[] }>('/boards?page_size=50', access);
  return j.items.map((b) => ({ id: b.id, name: b.name, count: b.pin_count ?? null }));
}

type ApiPin = { id: string; title?: string; link?: string; media?: { images?: Record<string, { url: string }> } };

/** Copies up to `max` new pins of a board into private storage. */
export async function importBoard(boardId: string, max = 12) {
  if (!/^\d+$/.test(boardId)) throw new Error('board');
  const { access, saved } = await token();
  const j = await api<{ items: ApiPin[] }>(`/boards/${boardId}/pins?page_size=50`, access);
  const done = new Set(saved.imported);
  const out: { imgId: string; link: string; title: string }[] = [];
  for (const p of j.items) {
    if (out.length >= max || done.has(p.id)) continue;
    const im = p.media?.images; const src = im?.['600x']?.url || im?.['1200x']?.url || im?.originals?.url;
    if (!src || !/^https:\/\/i\.pinimg\.com\//.test(src)) continue;
    const r = await fetch(src); const type = (r.headers.get('content-type') || '').split(';')[0];
    if (!r.ok || !/^image\/(jpeg|png|webp|gif)$/.test(type)) continue;
    const imgId = newId(); await saveImage(imgId, await r.blob(), type);
    out.push({ imgId, link: `https://www.pinterest.com/pin/${p.id}/`, title: (p.title || '').slice(0, 140) });
    done.add(p.id);
  }
  await writeJson(FILE, { ...saved, imported: [...done].slice(-2000) });
  return out;
}
