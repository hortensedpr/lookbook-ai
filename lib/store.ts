import type { AB, Tags, Taste } from './taste';
import { get, put } from '@vercel/blob';

export const CATS = ['Vêtements', 'Chaussures', 'Beauté', 'Cheveux', 'Accessoires', 'Sport', 'Autre'] as const;

export type Item = {
  id: string; name: string; cat: string; price: number; prio: number; size?: string;
  query?: string; url?: string; imgId?: string | null; imgUrl?: string | null; at: number;
  bought?: boolean; paid?: number | null; where?: string | null; boughtAt?: number | null;
  /** Server-owned: last price read on the shop page, and a recent drop. */
  priceNow?: number | null; priceChecked?: number; drop?: { from: number; to: number; at: number } | null;
  tags?: Tags | null;
};
export type Profile = {
  liked: string[]; disliked: string[]; brands: string[];
  sizes: { haut?: string; bas?: string; chaussures?: string };
  brandSizes: { brand: string; size: string }[];
  maxPiece: number; never: string;
  resume: string; keywords: string[]; colors: string[]; avoid: string[]; at: number;
};
export type Piece = { name: string; cat: string; vinted: number; neuf: number; query: string };
export type Pin = {
  id: string; imgId: string; at: number; analysis?: { style: string; pieces: Piece[] } | null;
  /** Where it came from, when added from a link or a Pinterest board. */
  source?: 'tiktok' | 'pinterest' | null; link?: string | null; title?: string | null;
};
export type Pick = { id: string; name: string; shop: string; price: number; url: string; why: string; cat: string; query: string; img?: string | null; tags?: Tags | null };
export type Recos = { at: number; resume: string; picks: Pick[]; auto?: boolean };
export type State = {
  budget: number; items: Item[]; pins: Pin[]; dismissed: string[]; loved: string[];
  recos: Recos | null; lastVeille: number; profile: Profile | null;
  /** Taste memory, owned by the client. */
  taste?: Taste | null;
  /** Trending tags for her age bracket, written by the weekly search. */
  trends?: { at: number; tags: string[] } | null;
  /** Interleaving test results (client-owned). */
  ab?: AB | null;
  /** Interface language, also used by the weekly search when it runs alone. */
  lang?: 'fr' | 'en';
};

const EMPTY: State = { budget: 150, items: [], pins: [], dismissed: [], loved: [], recos: null, lastVeille: 0, profile: null };

export async function readJson<T>(path: string): Promise<T | null> {
  const r = await get(path, { access: 'private', useCache: false });
  if (!r || r.statusCode !== 200) return null;
  return JSON.parse(await new Response(r.stream).text()) as T;
}
export async function writeJson(path: string, data: unknown) {
  await put(path, JSON.stringify(data), {
    access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json',
  });
}

export async function loadState(): Promise<State> {
  const s = await readJson<Partial<State>>('data/state.json');
  return { ...EMPTY, ...(s || {}) };
}
export async function saveState(s: State) { await writeJson('data/state.json', s); }

export type AuthFile = { salt: string; hash: string };
export const loadAuth = () => readJson<AuthFile>('data/auth.json');
export const saveAuth = (a: AuthFile) => writeJson('data/auth.json', a);

export async function saveImage(id: string, body: Blob, type: string) {
  await put(`images/${id}`, body, { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: type });
}
export async function readImage(id: string) {
  const r = await get(`images/${id}`, { access: 'private' });
  if (!r || r.statusCode !== 200) return null;
  return r;
}
export async function imageBytes(id: string) {
  const r = await readImage(id);
  if (!r) return null;
  return { data: new Uint8Array(await new Response(r.stream).arrayBuffer()), type: r.blob.contentType };
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const cleanId = (s: unknown) => (typeof s === 'string' && /^[a-z0-9]{6,30}$/.test(s) ? s : null);
