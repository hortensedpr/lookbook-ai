/**
 * Two languages, French (default) and English. The interface calls t('français', 'English').
 * The current language lives in one module variable, set by the page before each render;
 * stored values (categories, tags) stay in French and are translated only for display.
 */
export type Lang = 'fr' | 'en';
let L: Lang = 'fr';
export const getLang = () => L;
export const setLangGlobal = (l: Lang) => { L = l; };
export const t = (fr: string, en: string) => (L === 'en' ? en : fr);
export const locale = () => (L === 'en' ? 'en-GB' : 'fr-FR');

/** Saved choice, else the browser's language (French browsers get French, everyone else English). */
export function initialLang(): Lang {
  try { const s = localStorage.getItem('lookbook-lang'); if (s === 'fr' || s === 'en') return s; } catch {}
  return typeof navigator !== 'undefined' && !(navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'en' : 'fr';
}
export function saveLang(l: Lang) {
  try { localStorage.setItem('lookbook-lang', l); } catch {}
  // read by the server so its messages and the AI answer in the same language
  document.cookie = `lang=${l}; path=/; max-age=31536000; samesite=lax; secure`;
  document.documentElement.lang = l;
  window.dispatchEvent(new CustomEvent('lookbook-lang', { detail: l }));
}

const EN: Record<string, string> = {
  // categories
  'Vêtements': 'Clothes', 'Chaussures': 'Shoes', 'Beauté': 'Beauty', 'Cheveux': 'Hair', 'Accessoires': 'Accessories', 'Sport': 'Sport', 'Autre': 'Other', 'Toutes': 'All',
  // materials
  coton: 'cotton', lin: 'linen', laine: 'wool', cachemire: 'cashmere', soie: 'silk', viscose: 'viscose', polyester: 'polyester', cuir: 'leather', daim: 'suede', denim: 'denim', satin: 'satin', maille: 'knit', velours: 'velvet', 'synthétique': 'synthetic',
  // colours
  noir: 'black', blanc: 'white', 'crème': 'cream', beige: 'beige', camel: 'camel', marron: 'brown', gris: 'grey', marine: 'navy', bleu: 'blue', vert: 'green', rouge: 'red', rose: 'pink', violet: 'purple', jaune: 'yellow', orange: 'orange', 'doré': 'gold', 'argenté': 'silver', multicolore: 'multicolour',
  // styles
  'parisien chic': 'Parisian chic', 'clean girl': 'clean girl', 'bohème': 'boho', streetwear: 'streetwear', y2k: 'Y2K', preppy: 'preppy', romantique: 'romantic', minimaliste: 'minimalist', 'sporty chic': 'sporty chic', classique: 'classic', rock: 'rock',
  // price bands
  'moins de 30 €': 'under €30', '30 à 60 €': '€30 to 60', '60 à 100 €': '€60 to 100', 'plus de 100 €': 'over €100',
  // where bought
  Vinted: 'Vinted', Boutique: 'Shop', 'En ligne': 'Online',
};
/** Display name of a stored French word (category, material, colour, style…). */
export const tw = (fr: string) => (L === 'en' ? EN[fr] ?? fr : fr);
/** English word for a stored French word, whatever the current language (used for matching). */
export const enOf = (fr: string) => EN[fr] ?? fr;
