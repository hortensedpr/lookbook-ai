/**
 * Turns a shared Pinterest or TikTok link into an inspiration image.
 * TikTok: public oEmbed (cover image + title). Pinterest: the pin page's Open Graph image.
 * Only these sites and their image CDNs are fetched (no arbitrary URLs from the server).
 */
import { extractImage } from './price';
import { newId, saveImage } from './store';

const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const PAGE_HOSTS = /(^|\.)(tiktok\.com|pinterest\.[a-z.]+|pin\.it)$/i;
const IMG_HOSTS = /(^|\.)(pinimg\.com|tiktokcdn[\w-]*\.com|ibyteimg\.com|ibytedtos\.com|muscdn\.com)$/i;

export type Source = 'tiktok' | 'pinterest';
export function sourceOf(raw: string): { url: URL; source: Source } | null {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== 'https:' || !PAGE_HOSTS.test(u.hostname)) return null;
  return { url: u, source: /tiktok\.com$/i.test(u.hostname) ? 'tiktok' : 'pinterest' };
}

/** First https link found in shared text ("Regarde ça https://pin.it/xyz"). */
export const firstUrl = (text: string) => text.match(/https:\/\/[^\s<>"']+/)?.[0] || null;

async function get(url: string, accept: string, ms = 9000) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(url, { signal: ctl.signal, redirect: 'follow', headers: { 'user-agent': UA, accept, 'accept-language': 'fr-FR,fr;q=0.9' } }); }
  finally { clearTimeout(t); }
}

async function imageOf(url: URL, source: Source): Promise<{ img: string; title: string } | null> {
  if (source === 'tiktok') {
    const r = await get(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url.href)}`, 'application/json');
    if (!r.ok) return null;
    const j = await r.json().catch(() => null) as { thumbnail_url?: string; title?: string } | null;
    return j?.thumbnail_url ? { img: j.thumbnail_url, title: (j.title || '').slice(0, 140) } : null;
  }
  const r = await get(url.href, 'text/html');
  // pin.it short links redirect: the final page must still be Pinterest
  const final = new URL(r.url || url.href);
  if (!r.ok || !PAGE_HOSTS.test(final.hostname)) return null;
  const html = (await r.text()).slice(0, 1_500_000);
  const img = extractImage(html, final.href);
  const title = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']*)["']/i)?.[1] || '';
  return img ? { img, title: title.slice(0, 140) } : null;
}

function sniff(b: Uint8Array): string | null {
  if (b[0] === 0xff && b[1] === 0xd8) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return 'image/gif';
  if (String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP') return 'image/webp';
  return null;
}

/** Downloads the cover image into private storage; returns its id. */
export async function importLink(raw: string): Promise<{ imgId: string; source: Source; link: string; title: string }> {
  const s = sourceOf(raw);
  if (!s) throw new Error('lien');
  const found = await imageOf(s.url, s.source);
  if (!found) throw new Error('image');
  const iu = new URL(found.img);
  if (iu.protocol !== 'https:' || !IMG_HOSTS.test(iu.hostname)) throw new Error('image');
  const r = await get(iu.href, 'image/*');
  if (!r.ok) throw new Error('image');
  const buf = new Uint8Array(await r.arrayBuffer());
  // CDNs sometimes send no usable type: trust the file's own signature.
  const type = sniff(buf);
  if (!type || buf.length > 6_000_000) throw new Error('image');
  const imgId = newId();
  await saveImage(imgId, new Blob([buf], { type }), type);
  return { imgId, source: s.source, link: s.url.href, title: found.title };
}
