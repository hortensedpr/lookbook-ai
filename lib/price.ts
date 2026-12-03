import { loadState, saveState, type Item } from './store';

const toNum = (v: unknown) => {
  const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 && n < 100000 ? n : null;
};

/** Reads the price a shop page declares for machines (schema.org, Open Graph, microdata). */
export function extractPrice(html: string): number | null {
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const stack: unknown[] = [JSON.parse(m[1])];
      while (stack.length) {
        const x = stack.pop();
        if (Array.isArray(x)) { stack.push(...x); continue; }
        if (!x || typeof x !== 'object') continue;
        const o = x as Record<string, unknown>;
        if (o.offers) {
          const offers = Array.isArray(o.offers) ? o.offers : [o.offers];
          for (const of of offers as Record<string, unknown>[]) {
            const p = toNum(of?.price ?? of?.lowPrice);
            if (p) return p;
          }
        }
        for (const k of ['@graph', 'mainEntity', 'itemListElement']) if (o[k]) stack.push(o[k]);
      }
    } catch { /* malformed JSON-LD: try the next one */ }
  }
  const meta = html.match(/<meta[^>]+(?:property|name)=["'](?:product:price:amount|og:price:amount)["'][^>]+content=["']([^"']+)["']/i)
    || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:product:price:amount|og:price:amount)["']/i)
    || html.match(/itemprop=["']price["'][^>]+content=["']([^"']+)["']/i);
  return meta ? toNum(meta[1]) : null;
}

/** The product photo a shop page declares (Open Graph, Twitter card, schema.org). */
export function extractImage(html: string, base: string): string | null {
  const m = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image(?::secure_url)?|twitter:image)["'][^>]+content=["']([^"']+)["']/i)
    || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image(?::secure_url)?|twitter:image)["']/i);
  let src = m?.[1] || null;
  if (!src) {
    const ld = html.match(/"image"\s*:\s*(?:\[\s*)?"([^"]+)"/);
    src = ld?.[1] || null;
  }
  if (!src) return null;
  try {
    const u = new URL(src.replace(/&amp;/g, '&'), base);
    return u.protocol === 'https:' ? u.href.slice(0, 1000) : null;
  } catch { return null; }
}

/** Reads a shop page once and returns its declared price and photo. */
export async function readPage(url: string) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch(url, {
      signal: ctl.signal, redirect: 'follow',
      headers: { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15', 'accept-language': 'fr-FR,fr;q=0.9' },
    });
    if (!r.ok) return { price: null, image: null };
    const html = (await r.text()).slice(0, 1_500_000);
    return { price: extractPrice(html), image: extractImage(html, r.url || url) };
  } catch { return { price: null, image: null }; } finally { clearTimeout(t); }
}

/** Checks the wishlist links, saves the prices, and returns the items whose price just fell. */
export async function checkPrices(max = 20) {
  const s = await loadState();
  const todo = s.items.filter((i) => !i.bought && i.url && /^https:\/\//.test(i.url))
    .sort((a, b) => (a.priceChecked || 0) - (b.priceChecked || 0)).slice(0, max);
  const found = new Map<string, number | null>();
  const images = new Map<string, string>();
  await Promise.all(todo.map(async (i) => {
    const p = await readPage(i.url!);
    found.set(i.id, p.price);
    if (p.image) images.set(i.id, p.image);
  }));

  const fresh = await loadState(); // the user may have edited meanwhile
  const drops: Item[] = [];
  const now = Date.now();
  fresh.items = fresh.items.map((i) => {
    if (!found.has(i.id)) return i;
    const p = found.get(i.id);
    const imgUrl = i.imgUrl || images.get(i.id) || null;
    if (p == null) return { ...i, imgUrl, priceChecked: now };
    const before = i.priceNow ?? null;
    const next: Item = { ...i, imgUrl, priceNow: p, priceChecked: now };
    if (before && p <= before * 0.97) { next.drop = { from: before, to: p, at: now }; drops.push(next); }
    return next;
  });
  await saveState(fresh);
  return { checked: todo.length, read: [...found.values()].filter((x) => x != null).length, drops };
}
