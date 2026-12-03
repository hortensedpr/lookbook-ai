import { runVeille } from './ai';
import { readPage } from './price';
import { loadState, saveState } from './store';
import type { Lang } from './i18n';

export async function veilleAndSave(auto: boolean, lang?: Lang) {
  const s = await loadState();
  if (!s.pins.length && !s.items.length) throw new Error('empty');
  const r = await runVeille(s, lang || s.lang || 'fr');
  // Fetch each product page once to show its photo on the card.
  const pages = await Promise.all(r.picks.map((p) => readPage(p.url)));
  r.picks = r.picks.map((p, i) => ({ ...p, img: pages[i].image, price: p.price || pages[i].price || 0 }));
  const fresh = await loadState(); // the user may have edited meanwhile
  fresh.recos = { at: Date.now(), resume: r.resume, picks: r.picks, auto };
  fresh.lastVeille = Date.now();
  if (r.trends.length) fresh.trends = { at: Date.now(), tags: r.trends };
  await saveState(fresh);
  return fresh.recos;
}
