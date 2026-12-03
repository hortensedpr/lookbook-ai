import { COLORS, decay, EMPTY_TASTE, MATERIALS, pretty, normFeat, prior, STYLES, summary } from './taste';
import { gateway, generateImage, generateText, isStepCount, Output } from 'ai';
import { z } from 'zod';
import type { Lang } from './i18n';
import { CATS, imageBytes, newId, type Pick, type Piece, type State } from './store';

const MODEL = process.env.AI_GATEWAY_MODEL || 'anthropic/claude-sonnet-5.5';
const QUICK = process.env.AI_GATEWAY_QUICK_MODEL || 'anthropic/claude-haiku-5.5';
const IMAGE = process.env.AI_GATEWAY_IMAGE_MODEL || 'bfl/flux-3-image-klein';
const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : 0; };
/** Language instruction for every text the person will read. */
const say = (l: Lang) => (l === 'en' ? 'Write every text field in English (British spelling), addressing the person as "you". Keep shop and brand names as they are.' : 'Réponds en français.');
const catOf = (c: unknown) => ((CATS as readonly string[]).includes(String(c)) ? String(c) : 'Autre');

const pieceSchema = z.object({
  style: z.string().describe('Le style de la photo en une phrase courte'),
  pieces: z.array(z.object({
    name: z.string().describe('Nom court et précis, ex. "Jean droit taille haute bleu clair"'),
    cat: z.string().describe(`Une valeur parmi : ${CATS.join(', ')}`),
    vinted: z.number().describe("Prix d'occasion typique sur Vinted, en euros"),
    neuf: z.number().describe('Prix neuf typique, en euros'),
    query: z.string().describe('2 à 5 mots-clés pour chercher la pièce sur Vinted'),
  })).max(5),
});

export async function analyzeImage(imgId: string, lang: Lang = 'fr') {
  const img = await imageBytes(imgId);
  if (!img) throw new Error('image introuvable');
  const { output } = await generateText({
    model: MODEL,
    output: Output.object({ schema: pieceSchema }),
    messages: [{
      role: 'user',
      content: [
        { type: 'text', text: `Tu es une personal shopper parisienne, pragmatique et attentive au budget. Cette image est une inspiration mode ou beauté (capture Pinterest, Instagram…) pour un glow-up. Repère jusqu'à 5 pièces ou produits visibles qu'on pourrait acheter pour recréer le look, les plus marquants d'abord. ${say(lang)}` },
        { type: 'file', mediaType: img.type || 'image/jpeg', data: img.data },
      ],
    }],
  });
  const pieces: Piece[] = output.pieces.map((p) => ({
    name: p.name.slice(0, 80), cat: catOf(p.cat), vinted: num(p.vinted), neuf: num(p.neuf), query: p.query.slice(0, 80),
  }));
  return { style: output.style.slice(0, 200), pieces };
}

const picksSchema = z.object({
  resume: z.string().describe('En 1 ou 2 phrases, le style que tu as compris et l\'idée de la sélection, en tutoyant'),
  picks: z.array(z.object({
    name: z.string(), shop: z.string().describe('Nom de la boutique'),
    price: z.number().describe('Prix affiché en euros'),
    url: z.string().describe('URL exacte de la page produit, copiée depuis les résultats de recherche'),
    why: z.string().describe('Pourquoi ça lui va, en une phrase'),
    cat: z.string().describe(`Une valeur parmi : ${CATS.join(', ')}`),
    query: z.string().describe('2 à 5 mots-clés pour chercher une pièce similaire sur Vinted'),
    brand: z.string().describe('Marque de la pièce (ou nom de la boutique si pas de marque)'),
    materials: z.array(z.enum(MATERIALS)).max(3).describe('Matières principales, lues dans la composition si possible'),
    colors: z.array(z.enum(COLORS)).max(2),
    style: z.enum(STYLES).describe('Le style le plus proche'),
  })).max(15),
  tendances: z.object({
    materials: z.array(z.enum(MATERIALS)).max(3), colors: z.array(z.enum(COLORS)).max(3), styles: z.array(z.enum(STYLES)).max(2),
  }).describe('Ce qui est tendance en ce moment pour sa tranche d\'âge, d\'après tes recherches'),
});

function monthLeft(s: State) {
  const d = new Date(), key = `${d.getFullYear()}-${d.getMonth()}`;
  const spent = s.items.filter((i) => {
    if (!i.bought || !i.boughtAt) return false;
    const b = new Date(i.boughtAt); return `${b.getFullYear()}-${b.getMonth()}` === key;
  }).reduce((a, i) => a + num(i.paid), 0);
  return Math.max(0, num(s.budget) - spent);
}

export async function runVeille(s: State, lang: Lang = s.lang || 'fr'): Promise<{ resume: string; picks: Pick[]; trends: string[] }> {
  const left = monthLeft(s);
  const pins = [...s.pins].sort((a, b) => b.at - a.at);
  const styles = pins.map((p) => p.analysis?.style).filter(Boolean).slice(0, 10);
  const seenPieces = pins.flatMap((p) => p.analysis?.pieces.map((x) => x.name) || []).slice(0, 25);
  const wish = s.items.filter((i) => !i.bought).map((i) => `${i.name} (${i.cat}, ~${i.price} €)`).slice(0, 25);
  const avoid = [...s.dismissed, ...(s.recos?.picks.map((p) => p.name) || [])].slice(-40);
  const loved = s.loved.slice(-20);
  const pr = s.profile;
  const maxPiece = pr?.maxPiece ? Math.min(pr.maxPiece, Math.max(15, left)) : Math.max(15, Math.round(left * 0.6));
  const profileText = pr ? `- Son profil style : ${pr.resume}
- Mots-clés : ${pr.keywords.join(', ')}. Couleurs : ${pr.colors.join(', ')}.
- Styles qu'elle aime : ${pr.liked.join(', ')}. Styles qu'elle n'aime pas : ${pr.disliked.join(', ') || '—'}.
- Marques qu'elle aime : ${pr.brands.join(', ') || '—'}
- Tailles : haut ${pr.sizes.haut || '?'}, bas ${pr.sizes.bas || '?'}, chaussures ${pr.sizes.chaussures || '?'}
- Ce qu'elle ne porte jamais : ${[pr.never, ...pr.avoid].filter(Boolean).join(', ') || '—'}` : '';

  // What the taste memory has learnt steers the search itself (largest gain in the simulation).
  const taste = decay(s.taste || EMPTY_TASTE);
  const mem = summary(prior(pr, taste, s.trends?.tags || []), taste, 8);
  const memText = taste.n || Object.keys(taste.fixed).length
    ? `- Ce que sa mémoire de goût a appris (cherche en priorité dans ce sens) : ${mem.likes.map((x) => pretty(x.f)).join(', ') || '—'}
- Ce qu'elle rejette (à éviter) : ${mem.dislikes.map((x) => pretty(x.f)).join(', ') || '—'}`
    : '';
  const never = Object.entries(taste.fixed).filter(([, v]) => v === -1).map(([f]) => pretty(f));

  const images = (await Promise.all(pins.slice(0, 4).map((p) => imageBytes(p.imgId)))).filter((x) => x !== null);

  const text = `Tu es la personal shopper d'une femme${taste.age ? ` (tranche d'âge ${taste.age} ans)` : ''} qui vit en France et prépare son glow-up.
Ta mission : trouver sur le web 12 à 15 articles RÉELS, en vente en ce moment dans des boutiques en ligne livrant en France, qui collent à son style.

Ce que tu sais d'elle :
${profileText}
- Articles de ses sélections précédentes qu'elle a adorés (va dans ce sens) : ${loved.join(', ') || '—'}
- Styles repérés dans son mood board : ${styles.length ? styles.join(' | ') : 'regarde les images jointes'}
- Pièces repérées dans ses inspirations : ${seenPieces.join(', ') || '—'}
- Sa wishlist actuelle : ${wish.join(', ') || 'vide'}
- Budget qui lui reste ce mois-ci : ${left} €. Propose surtout des articles à moins de ${maxPiece} €, au plus un coup de cœur un peu au-dessus.
- À ne pas reproposer : ${avoid.join(', ') || '—'}
${memText}
${never.length ? `- Elle ne veut JAMAIS : ${never.join(', ')}` : ''}
${images.length ? `Les ${images.length} images jointes sont ses inspirations les plus récentes.` : ''}

Règles :
- Utilise l'outil de recherche (plusieurs requêtes en français, une par type de pièce). Varie les catégories (vêtements, beauté, accessoires…) et les boutiques, de la mode accessible au seconde main.
- N'invente JAMAIS une URL ni un prix : n'utilise que des pages produit trouvées dans les résultats. Si tu n'es pas sûre du prix, mets ton meilleur relevé de la page.
- Pas de doublon avec sa wishlist. Varie les styles : pas plus de 4 pièces du même style.
- Pour chaque pièce, indique sa marque, ses matières, ses couleurs et son style, à partir de la fiche produit.
- Indique aussi 2 ou 3 tendances du moment pour sa tranche d'âge (matières, couleurs, styles), d'après ce que tu as lu.
- ${say(lang)}`;

  const { output } = await generateText({
    model: MODEL,
    tools: { recherche: gateway.tools.perplexitySearch({ country: 'FR', searchLanguageFilter: ['fr'], maxResults: 8 }) },
    stopWhen: isStepCount(12),
    output: Output.object({ schema: picksSchema }),
    messages: [{
      role: 'user',
      content: [{ type: 'text', text }, ...images.map((im) => ({ type: 'file' as const, mediaType: im.type || 'image/jpeg', data: im.data }))],
    }],
  });

  const picks: Pick[] = output.picks
    .filter((p) => /^https:\/\/[^\s]+$/.test(p.url))
    .map((p) => ({
      id: newId(), name: p.name.slice(0, 90), shop: p.shop.slice(0, 40), price: num(p.price), url: p.url,
      why: p.why.slice(0, 200), cat: catOf(p.cat), query: p.query.slice(0, 80),
      tags: { brand: p.brand.slice(0, 40), materials: p.materials, colors: p.colors, style: p.style },
    }));
  const t = output.tendances;
  const trends = [...t.materials.map((m) => `matiere:${m}`), ...t.colors.map((c) => `couleur:${c}`), ...t.styles.map((x) => `style:${x}`)]
    .map(normFeat);
  return { resume: output.resume.slice(0, 300), picks, trends };
}

/* ---------- style quiz ---------- */
const tileSchema = z.object({
  tiles: z.array(z.object({
    label: z.string().describe('2 à 4 mots'),
    desc: z.string().describe('3 à 6 mots : pièces ou détails qui le définissent'),
    colors: z.array(z.string().describe('couleur hexadécimale #rrggbb')).length(3),
  })).length(9),
});
const hex = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#e6defc');

export async function refineStyles(liked: string[], disliked: string[], round: number, lang: Lang = 'fr') {
  const { output } = await generateText({
    model: QUICK,
    output: Output.object({ schema: tileSchema }),
    prompt: `Tu animes un quiz de style pour une femme qui prépare son glow-up. Tour ${round} sur 4 : chaque tour doit être plus précis que le précédent.
Elle aime : ${liked.join(' | ') || 'rien encore'}
Elle n'aime pas : ${disliked.join(' | ') || 'rien encore'}
Propose 9 nouvelles vignettes qui affinent ses goûts : des déclinaisons concrètes de ce qu'elle aime (silhouettes, pièces signatures, matières, ambiances), plus 1 ou 2 pistes voisines pour vérifier. Jamais de doublon avec les libellés ci-dessus. Pour chaque vignette, donne une palette de 3 couleurs qui l'évoque. ${say(lang)}`,
  });
  return output.tiles.map((t) => ({ label: t.label.slice(0, 40), desc: t.desc.slice(0, 60), colors: t.colors.map(hex) }));
}

const looksSchema = z.object({
  looks: z.array(z.object({
    label: z.string().describe('Nom du look, 2 à 4 mots'),
    desc: z.string().describe('Les pièces du look en une ligne'),
    prompt: z.string().describe('Description en anglais pour un générateur d\'images : photo de mode éditoriale, tenue complète sur un mannequin cadré du cou aux pieds (visage hors cadre), fond neutre, lumière douce'),
  })).length(6),
});

export async function finalLooks(liked: string[], disliked: string[], lang: Lang = 'fr') {
  const { output } = await generateText({
    model: QUICK,
    output: Output.object({ schema: looksSchema }),
    prompt: `Quiz de style, dernier tour. Elle aime : ${liked.join(' | ')}. Elle n'aime pas : ${disliked.join(' | ') || '—'}.
Imagine 6 tenues complètes et portables au quotidien qui synthétisent ses goûts, chacune un peu différente (une plus habillée, une plus décontractée, une avec une touche audacieuse…). ${say(lang)} (le champ prompt reste en anglais).`,
  });
  const images = await Promise.all(output.looks.map(async (l) => {
    try {
      const { image } = await generateImage({ model: gateway.image(IMAGE), prompt: l.prompt, aspectRatio: '3:4' });
      return `data:${image.mediaType || 'image/png'};base64,${image.base64}`;
    } catch (e) { console.error('image', e); return null; }
  }));
  return output.looks.map((l, i) => ({ label: l.label.slice(0, 40), desc: l.desc.slice(0, 90), colors: [], img: images[i] }));
}

const brandsSchema = z.object({ brands: z.array(z.string()).max(12) });
export async function moreBrands(liked: string[], disliked: string[], styles: string[]) {
  const { output } = await generateText({
    model: QUICK,
    output: Output.object({ schema: brandsSchema }),
    prompt: `Elle aime ces marques : ${liked.join(', ') || '—'}. Elle n'aime pas : ${disliked.join(', ') || '—'}. Son style : ${styles.join(', ')}.
Propose 12 autres marques de mode ou de beauté vendues en France (en ligne ou en boutique), proches de ses goûts, en mélangeant prix accessibles et coups de cœur. Pas de doublon avec les marques citées. Uniquement les noms.`,
  });
  return output.brands.map((b) => b.slice(0, 30));
}

const summarySchema = z.object({
  resume: z.string().describe('2 phrases maximum, en la tutoyant, qui décrivent son style'),
  keywords: z.array(z.string()).max(8),
  colors: z.array(z.string().describe('nom de couleur')).max(6),
  avoid: z.array(z.string()).max(6).describe('ce qu\'il ne faut pas lui proposer'),
});
export async function summarizeProfile(p: { liked: string[]; disliked: string[]; brands: string[]; never: string }, lang: Lang = 'fr') {
  const { output } = await generateText({
    model: QUICK,
    output: Output.object({ schema: summarySchema }),
    prompt: `Résume le profil style issu de ce quiz. ${say(lang)}
Aime : ${p.liked.join(' | ')}
N'aime pas : ${p.disliked.join(' | ') || '—'}
Marques préférées : ${p.brands.join(', ') || '—'}
Ne porte jamais : ${p.never || '—'}`,
  });
  return { resume: output.resume.slice(0, 300), keywords: output.keywords.map((k) => k.slice(0, 30)), colors: output.colors.map((c) => c.slice(0, 20)), avoid: output.avoid.map((a) => a.slice(0, 40)) };
}
