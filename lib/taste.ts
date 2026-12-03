/**
 * Taste memory ("second brain"): one weight and one confidence per tag
 * (brand, material, colour, style, category, price band), learnt by online
 * Bayesian logistic regression from every gesture. Runs on the phone and on the server.
 */
import type { Profile } from './store';
import { enOf, t, tw } from './i18n';

export const MATERIALS = ['coton', 'lin', 'laine', 'cachemire', 'soie', 'viscose', 'polyester', 'cuir', 'daim', 'denim', 'satin', 'maille', 'velours', 'synthétique'] as const;
export const COLORS = ['noir', 'blanc', 'crème', 'beige', 'camel', 'marron', 'gris', 'marine', 'bleu', 'vert', 'rouge', 'rose', 'violet', 'jaune', 'orange', 'doré', 'argenté', 'multicolore'] as const;
export const STYLES = ['parisien chic', 'clean girl', 'bohème', 'streetwear', 'y2k', 'preppy', 'romantique', 'minimaliste', 'sporty chic', 'classique', 'rock'] as const;
export const AGES = ['18-24', '25-34', '35-44', '45+'] as const;

export type Tags = { brand?: string; materials?: string[]; colors?: string[]; style?: string };
export type Taste = {
  d: Record<string, number>;      // learnt deviation from the prior, per feature
  p: Record<string, number>;      // confidence (precision) per feature
  fixed: Record<string, 1 | -1>;  // explicit "always" / "never"
  age: string | null;             // optional age bracket, never inferred
  gen: boolean;                   // use the generation's trends as a starting point
  at: number;                     // last update, for forgetting
  n: number;                      // number of gestures learnt
};
export const EMPTY_TASTE: Taste = { d: {}, p: {}, fixed: {}, age: null, gen: true, at: 0, n: 0 };

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9+ -]/g, '').trim();
const HALF_LIFE_DAYS = 60;
const sig = (z: number) => 1 / (1 + Math.exp(-z));

export function priceBand(p: number) { return p < 30 ? 'moins de 30 €' : p < 60 ? '30 à 60 €' : p < 100 ? '60 à 100 €' : 'plus de 100 €'; }

/** Feature keys of a product. */
export function feats(t: Tags | null | undefined, cat: string, price: number): string[] {
  const f: string[] = [];
  if (t?.brand) f.push(`marque:${norm(t.brand)}`);
  for (const m of t?.materials || []) f.push(`matiere:${norm(m)}`);
  for (const c of t?.colors || []) f.push(`couleur:${norm(c)}`);
  if (t?.style) f.push(`style:${norm(t.style)}`);
  if (cat) f.push(`cat:${norm(cat)}`);
  if (price > 0) f.push(`prix:${norm(priceBand(price))}`);
  return [...new Set(f)];
}
export const group = (f: string) => f.slice(0, f.indexOf(':'));
export const label = (f: string) => f.slice(f.indexOf(':') + 1);

/** Where the memory starts from: the quiz, explicit choices and (optionally) the generation's trends. */
export function prior(profile: Profile | null, taste: Taste, trends: string[] = []): Record<string, number> {
  const w: Record<string, number> = {};
  const add = (f: string, v: number) => { w[f] = (w[f] || 0) + v; };
  if (profile) {
    for (const b of profile.brands) add(`marque:${norm(b)}`, 0.6);
    const words = (xs: string[]) => norm(xs.join(' '));
    const likedTxt = words([...profile.liked, ...profile.keywords, ...profile.colors]);
    const avoidTxt = words([...profile.disliked, ...profile.avoid, profile.never]);
    // French or English profile words (the quiz follows the interface language)
    const keys = (w: string, len: number) => [...new Set([norm(w), norm(enOf(w))].map((x) => x.split(' ')[0].slice(0, len)))];
    const has = (txt: string, ks: string[]) => ks.some((k) => new RegExp(`\\b${k}`).test(txt));
    for (const s of STYLES) {
      const k = keys(s, 6);
      if (has(likedTxt, k)) add(`style:${norm(s)}`, 0.5);
      if (has(avoidTxt, k)) add(`style:${norm(s)}`, -0.6);
    }
    for (const c of COLORS) {
      const k = keys(c, 20);
      if (has(likedTxt, k)) add(`couleur:${norm(c)}`, 0.4);
      if (has(avoidTxt, k)) add(`couleur:${norm(c)}`, -0.6);
    }
    for (const m of MATERIALS) if (has(avoidTxt, keys(m, 20))) add(`matiere:${norm(m)}`, -0.8);
  }
  if (taste.gen && taste.age) for (const t of trends) add(t, 0.3);
  for (const [f, v] of Object.entries(taste.fixed)) add(f, v * 1.5);
  return w;
}

/** Forget a little: learnt deviations halve every 60 days without new gestures. */
export function decay(t: Taste, now = Date.now()): Taste {
  if (!t.at) return t;
  const k = 0.5 ** ((now - t.at) / 864e5 / HALF_LIFE_DAYS);
  if (k > 0.999) return t;
  const d: Record<string, number> = {}, p: Record<string, number> = {};
  for (const f of Object.keys(t.d)) d[f] = t.d[f] * k;
  for (const f of Object.keys(t.p)) p[f] = 1 + (t.p[f] - 1) * k;
  return { ...t, d, p, at: now };
}

export const weight = (pr: Record<string, number>, t: Taste, f: string) => (pr[f] || 0) + (t.d[f] || 0);

export type Gesture = 'love' | 'unlove' | 'wish' | 'buy' | 'click' | 'dismiss' | 'reason';
const G: Record<Gesture, { y: number; s: number }> = {
  love: { y: 1, s: 1 }, wish: { y: 1, s: 1.5 }, buy: { y: 1, s: 2 }, click: { y: 0.6, s: 0.3 },
  dismiss: { y: 0, s: 0.6 }, reason: { y: 0, s: 2 }, unlove: { y: 0, s: 0.5 },
};

/** One online logistic-regression step: the credit is shared between the tags of the piece. */
export function learn(t: Taste, pr: Record<string, number>, fs: string[], g: Gesture): Taste {
  if (!fs.length) return t;
  const { y, s } = G[g];
  const z = fs.reduce((a, f) => a + weight(pr, t, f), 0) - 1;
  const q = sig(z);
  const d = { ...t.d }, p = { ...t.p };
  for (const f of fs) {
    const pf = (p[f] || 1) + s * q * (1 - q);
    p[f] = pf;
    d[f] = Math.max(-3, Math.min(3, (d[f] || 0) + (s * (y - q)) / pf));
  }
  return { ...t, d, p, at: Date.now(), n: t.n + 1 };
}

/** Tags marked "never": pieces carrying one are never shown. */
export const nevers = (t: Taste) => new Set(Object.entries(t.fixed).filter(([, v]) => v === -1).map(([f]) => f));

export type Ranked<T> = { item: T; score: number; discovery: boolean; why: string[] };

/** Rank candidates: taste + trend + budget, hard "never" filter, style variety, 1 discovery in 5. */
export function rank<T>(items: T[], fsOf: (x: T) => string[], priceOf: (x: T) => number, opts: {
  pr: Record<string, number>; taste: Taste; trends: string[]; left: number; show?: number; rnd?: () => number;
}): Ranked<T>[] {
  const { pr, taste, trends, left, show = 5, rnd = Math.random } = opts;
  const never = nevers(taste);
  const trend = new Set(trends);
  const pool = items.filter((x) => !fsOf(x).some((f) => never.has(f))).map((x) => {
    const fs = fsOf(x);
    const parts = fs.map((f) => ({ f, v: weight(pr, taste, f) }));
    const tr = fs.filter((f) => trend.has(f) && weight(pr, taste, f) >= 0).length;
    const fit = priceOf(x) <= left ? 1 : 0;
    const score = parts.reduce((a, c) => a + c.v, 0) + 0.15 * Math.min(tr, 2) + 0.1 * fit;
    const why = [...new Set(parts.filter((c) => c.v > 0.15).sort((a, b) => b.v - a.v).map((c) => (trend.has(c.f) && c.v - (taste.gen && taste.age ? 0.3 : 0) <= 0.15 ? t('tendance du moment', 'trending now') : reason(c.f))))].slice(0, 2);
    if (why.length < 2 && tr && !why.includes(t('tendance du moment', 'trending now'))) why.push(t('tendance du moment', 'trending now'));
    if (why.length < 2 && fit) why.push(t('dans ton budget', 'within your budget'));
    return { item: x, fs, score, why };
  });
  const out: Ranked<T>[] = [];
  const styles = new Set<string>();
  const rest = [...pool];
  const sure = pool.length > show ? show - 1 : show;
  while (out.length < sure && rest.length) {
    // variety: a style already shown costs 0.3
    let bi = 0, bv = -Infinity;
    rest.forEach((c, i) => { const st = c.fs.find((f) => f.startsWith('style:')); const v = c.score - (st && styles.has(st) ? 0.3 : 0); if (v > bv) { bv = v; bi = i; } });
    const [c] = rest.splice(bi, 1);
    const st = c.fs.find((f) => f.startsWith('style:')); if (st) styles.add(st);
    out.push({ item: c.item, score: c.score, discovery: false, why: c.why });
  }
  if (out.length < show && rest.length) {
    // discovery (Thompson sampling): plausible weights drawn from each tag's confidence, unseen styles favoured
    const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
    let bi = 0, bv = -Infinity;
    rest.forEach((c, i) => {
      const v = c.fs.reduce((a, f) => a + weight(pr, taste, f) + gauss() / Math.sqrt(taste.p[f] || 1), 0)
        + (c.fs.some((f) => f.startsWith('style:') && !styles.has(f)) ? 0.3 : 0);
      if (v > bv) { bv = v; bi = i; }
    });
    const c = rest[bi];
    out.push({ item: c.item, score: c.score, discovery: true, why: [t('découverte : pour mieux te connaître', 'discovery: to get to know you better')] });
  }
  return out;
}

/** Human words for a tag, accents restored from the vocabulary. */
export function pretty(f: string) {
  const g = group(f), l = label(f);
  const voc = g === 'matiere' ? MATERIALS : g === 'couleur' ? COLORS : g === 'style' ? STYLES : null;
  const hit = voc?.find((v) => norm(v) === l);
  if (hit) return tw(hit);
  if (g === 'prix') { const band = ['moins de 30 €', '30 à 60 €', '60 à 100 €', 'plus de 100 €'].find((b) => norm(b) === l); if (band) return tw(band); }
  return g === 'marque' ? l.replace(/\b\w/g, (c) => c.toUpperCase()) : l;
}

function reason(f: string) {
  const g = group(f), l = pretty(f);
  if (g === 'marque') return t(`tu aimes ${l}`, `you like ${l}`);
  if (g === 'matiere') return t(`matière que tu aimes : ${l}`, `a material you like: ${l}`);
  if (g === 'couleur') return t(`ta couleur : ${l}`, `your colour: ${l}`);
  if (g === 'style') return t(`ton style : ${l}`, `your style: ${l}`);
  if (g === 'prix') return t('ta gamme de prix', 'your price range');
  return t('tu aimes ce type de pièce', 'you like this kind of piece');
}

/** Strongest likes and dislikes, for the "Mon second cerveau" panel and the weekly search. */
export function summary(pr: Record<string, number>, t: Taste, k = 8) {
  const all = new Set([...Object.keys(pr), ...Object.keys(t.d)]);
  const list = [...all].filter((f) => !f.startsWith('cat:') && !f.startsWith('prix:')).map((f) => ({ f, v: weight(pr, t, f) }));
  return {
    likes: list.filter((x) => x.v > 0.2).sort((a, b) => b.v - a.v).slice(0, k),
    dislikes: list.filter((x) => x.v < -0.2).sort((a, b) => a.v - b.v).slice(0, k),
  };
}

/** Normalise a "group:value" key written by the AI (accents, case). */
export const normFeat = (f: string) => `${group(f)}:${norm(label(f))}`;

/* ---------- Interleaving test (team-draft): old ranking (quiz only) vs taste memory ---------- */
export type AB = { on: boolean; a: { win: number; loss: number }; b: { win: number; loss: number }; since: number };
export const EMPTY_AB: AB = { on: true, a: { win: 0, loss: 0 }, b: { win: 0, loss: 0 }, since: 0 };

/** Merges two rankings fairly: each round, the team with fewer picks (coin flip on a tie) adds its best unused item. */
export function interleave<T>(listA: T[], listB: T[], k: number, keyOf: (x: T) => string, rnd: () => number) {
  const out: { item: T; team: 'a' | 'b' }[] = []; const used = new Set<string>();
  let na = 0, nb = 0;
  while (out.length < k) {
    const aFirst = na < nb || (na === nb && rnd() < 0.5);
    const from = aFirst ? listA : listB;
    const next = from.find((x) => !used.has(keyOf(x))) ?? (aFirst ? listB : listA).find((x) => !used.has(keyOf(x)));
    if (next === undefined) break;
    used.add(keyOf(next)); out.push({ item: next, team: aFirst ? 'a' : 'b' });
    if (aFirst) na++; else nb++;
  }
  return out;
}

/** Exact two-sided sign test: are "new" wins more frequent than "old" wins than chance would give? */
export function signTest(winsB: number, winsA: number) {
  const n = winsA + winsB; if (!n) return 1;
  const k = Math.min(winsA, winsB);
  let p = 0, c = 1; // C(n, 0)
  for (let i = 0; i <= k; i++) { p += c; c = (c * (n - i)) / (i + 1); }
  return Math.min(1, 2 * p * 0.5 ** n);
}
