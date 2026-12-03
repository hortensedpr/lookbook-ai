'use client';

/**
 * Demo mode: a read-only copy of the app with fictional data.
 * Every /api call is answered in the browser, so the demo costs no AI credit
 * and never touches the real data. Nothing is saved: a reload starts over.
 */
import type { Item, Pin, Pick, Profile, State } from './store';

const DAY = 86400000;
const now = Date.now();
const D = (n: string) => `/demo/${n}.svg`;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const profile: Profile = {
  liked: ['Parisienne chic (trench, marinière, ballerines)', 'Clean girl (basiques nets, or discret)', 'Romantique (dentelle, nœuds, fleurs)'],
  disliked: ['Streetwear (baggy, sneakers, hoodies)', 'Y2K (taille basse, baby tee, paillettes)'],
  brands: ['Maison Lune', 'Atelier Coton', 'Petite Fabrique'],
  sizes: { haut: 'S', bas: '36', chaussures: '38' },
  brandSizes: [{ brand: 'Maison Lune', size: 'XS' }],
  maxPiece: 90, never: 'imprimé léopard',
  resume: 'Un style parisien doux : basiques nets, touches romantiques, couleurs claires et une pièce forte par tenue.',
  keywords: ['trench', 'cardigan', 'ballerines', 'jupe midi', 'or discret'],
  colors: ['crème', 'rose poudré', 'marine', 'camel'],
  avoid: ['logos voyants', 'imprimé léopard'],
  at: now - 9 * DAY,
};

const items: Item[] = [
  { id: 'd1', name: 'Trench beige mi-long', cat: 'Vêtements', price: 89, prio: 1, size: 'S', url: 'https://example.com/trench', imgUrl: D('trench'), at: now - 20 * DAY, bought: false, priceNow: 79, drop: { from: 89, to: 79, at: now - DAY } },
  { id: 'd2', name: 'Ballerines rouges', cat: 'Chaussures', price: 55, prio: 2, size: '38', url: 'https://example.com/ballerines', imgUrl: D('ballerines'), at: now - 18 * DAY, bought: false },
  { id: 'd3', name: 'Cardigan rose poudré', cat: 'Vêtements', price: 45, prio: 2, size: 'S', imgUrl: D('cardigan'), at: now - 12 * DAY, bought: true, paid: 39, where: 'Vinted', boughtAt: now - 3 * DAY },
  { id: 'd4', name: 'Sac en cuir camel', cat: 'Accessoires', price: 120, prio: 3, imgUrl: D('sac'), at: now - 10 * DAY, bought: false },
  { id: 'd5', name: 'Jupe plissée lavande', cat: 'Vêtements', price: 49, prio: 2, size: '36', imgUrl: D('jupe'), at: now - 6 * DAY, bought: false },
  { id: 'd6', name: 'Chemise blanche oversize', cat: 'Vêtements', price: 35, prio: 2, imgUrl: D('chemise'), at: now - 2 * DAY, bought: true, paid: 35, where: 'Atelier Coton', boughtAt: now },
];

const pins: Pin[] = [
  { id: 'p1', imgId: D('inspi-1'), at: now - 15 * DAY, analysis: { style: 'Parisienne chic : trench, jean droit et touche de rouge', pieces: [
    { name: 'Trench beige', cat: 'Vêtements', vinted: 35, neuf: 90, query: 'trench beige femme' },
    { name: 'Jean droit brut', cat: 'Vêtements', vinted: 15, neuf: 60, query: 'jean droit brut femme' },
    { name: 'Ballerines rouges', cat: 'Chaussures', vinted: 20, neuf: 55, query: 'ballerines rouges' },
  ] } },
  { id: 'p2', imgId: D('inspi-2'), at: now - 8 * DAY, analysis: { style: 'Romantique pastel : maille douce, rose et lavande', pieces: [
    { name: 'Cardigan rose', cat: 'Vêtements', vinted: 12, neuf: 45, query: 'cardigan rose maille' },
    { name: 'Jupe midi plissée', cat: 'Vêtements', vinted: 14, neuf: 50, query: 'jupe midi plissée' },
  ] } },
  { id: 'p3', imgId: D('inspi-3'), at: now - DAY, analysis: null },
];

const picks: Pick[] = [
  { id: 'k1', name: 'Pull en laine camel', shop: 'Maison Lune', price: 69, url: 'https://example.com/pull', why: 'Une maille chaude dans tes couleurs, qui va avec ton trench.', cat: 'Vêtements', query: 'pull laine camel', img: D('pull'), tags: { brand: 'Maison Lune', materials: ['laine'], colors: ['camel'], style: 'parisien chic' } },
  { id: 'k2', name: 'Jean droit bleu clair', shop: 'Atelier Coton', price: 59, url: 'https://example.com/jean', why: 'La base parisienne qui manque à ta wishlist.', cat: 'Vêtements', query: 'jean droit bleu clair', img: D('jean'), tags: { brand: 'Atelier Coton', materials: ['denim', 'coton'], colors: ['bleu'], style: 'classique' } },
  { id: 'k3', name: 'Chemise rayée', shop: 'Petite Fabrique', price: 42, url: 'https://example.com/chemise', why: 'Un classique net, sous ton budget par pièce.', cat: 'Vêtements', query: 'chemise rayée femme', img: D('chemise'), tags: { brand: 'Petite Fabrique', materials: ['coton'], colors: ['blanc', 'marine'], style: 'minimaliste' } },
  { id: 'k4', name: 'Jupe midi satinée', shop: 'Maison Lune', price: 65, url: 'https://example.com/jupe', why: 'Ta touche romantique, en version sobre.', cat: 'Vêtements', query: 'jupe midi satinée', img: D('jupe'), tags: { brand: 'Maison Lune', materials: ['satin'], colors: ['violet'], style: 'romantique' } },
  { id: 'k5', name: 'Mini sac bandoulière', shop: 'Atelier Coton', price: 79, url: 'https://example.com/sac', why: 'Plus petit et moins cher que le sac de ta liste.', cat: 'Accessoires', query: 'mini sac bandoulière cuir', img: D('sac'), tags: { brand: 'Atelier Coton', materials: ['cuir'], colors: ['camel'], style: 'classique' } },
  { id: 'k6', name: 'Cardigan court lavande', shop: 'Les Jolies Mailles', price: 48, url: 'https://example.com/cardigan', why: 'La douceur pastel de tes inspis.', cat: 'Vêtements', query: 'cardigan court lavande', img: D('cardigan'), tags: { brand: 'Les Jolies Mailles', materials: ['maille', 'coton'], colors: ['violet'], style: 'romantique' } },
  { id: 'k7', name: 'Ballerines en daim', shop: 'Rue des Fleurs', price: 58, url: 'https://example.com/ballerines', why: 'Une alternative plus douce à tes ballerines rouges.', cat: 'Chaussures', query: 'ballerines daim', img: D('ballerines'), tags: { brand: 'Rue des Fleurs', materials: ['daim'], colors: ['rouge'], style: 'parisien chic' } },
  { id: 'k8', name: 'Trench court en coton', shop: 'Studio Crème', price: 85, url: 'https://example.com/trench', why: 'Ta pièce phare, en version plus courte.', cat: 'Vêtements', query: 'trench court coton', img: D('trench'), tags: { brand: 'Studio Crème', materials: ['coton'], colors: ['beige'], style: 'parisien chic' } },
  { id: 'k9', name: 'Veste zippée sport', shop: 'Belle Saison', price: 55, url: 'https://example.com/veste', why: 'Pour sortir un peu de tes habitudes.', cat: 'Sport', query: 'veste zippée femme', img: D('pull'), tags: { brand: 'Belle Saison', materials: ['polyester'], colors: ['gris'], style: 'sporty chic' } },
];

const START: State = {
  budget: 150, items, pins, dismissed: [], loved: ['Pull en laine camel'],
  recos: { at: now - 2 * DAY, resume: 'Cette semaine : des basiques chauds et nets, pour compléter ton trench.', picks, auto: true },
  lastVeille: now - 2 * DAY, profile,
  trends: { at: now - 2 * DAY, tags: ['matiere:daim', 'couleur:marron', 'style:parisien chic'] },
  taste: { d: { 'marque:maison lune': 0.4, 'matiere:laine': 0.3 }, p: { 'marque:maison lune': 1.6, 'matiere:laine': 1.3 }, fixed: { 'matiere:polyester': -1 }, age: '25-34', gen: true, at: now - DAY, n: 7 },
};

const TILES = [
  [
    { label: 'Parisienne d’hiver', desc: 'trench, col roulé, mocassins', colors: ['#c8a57c', '#1f2a44', '#f3ede4'] },
    { label: 'Douceur pastel', desc: 'maille rose, jupe midi', colors: ['#f6c1cc', '#c9a0dc', '#fff5f7'] },
    { label: 'Chic minimal', desc: 'chemise blanche, pantalon droit', colors: ['#ffffff', '#111111', '#d8c3a5'] },
    { label: 'Romantique moderne', desc: 'nœuds discrets, satin', colors: ['#f4ede6', '#e8b4c3', '#8b5e3c'] },
    { label: 'Néo-preppy', desc: 'jupe plissée, mocassins', colors: ['#1d3a6b', '#ffffff', '#b3262e'] },
    { label: 'Casual doux', desc: 'jean droit, pull oversize', colors: ['#5d7aa8', '#c9a27c', '#f3ede4'] },
    { label: 'Bijoux dorés', desc: 'créoles fines, chaîne', colors: ['#f5d27a', '#f4ede6', '#b89b7a'] },
    { label: 'Total crème', desc: 'ton sur ton, matières douces', colors: ['#f3ede4', '#e6dccd', '#d8c3a5'] },
    { label: 'Touche de rouge', desc: 'ballerines, rouge à lèvres', colors: ['#d9475a', '#1f2a44', '#f3ede4'] },
  ],
  [
    { label: 'Trench & marinière', desc: 'rayures marine, trench court', colors: ['#1f2a44', '#ffffff', '#c8a57c'] },
    { label: 'Cardigan bijou', desc: 'boutons dorés, maille fine', colors: ['#f6c1cc', '#f5d27a', '#fff5f7'] },
    { label: 'Jupe midi satin', desc: 'satin crème, pull fin', colors: ['#f3ede4', '#d8c3a5', '#8b5e3c'] },
    { label: 'Ballerines & jean', desc: 'jean brut, ballerines vernies', colors: ['#2f3e5c', '#d9475a', '#f3ede4'] },
    { label: 'Col claudine', desc: 'blouse blanche, détails brodés', colors: ['#ffffff', '#f6c1cc', '#1f2a44'] },
    { label: 'Camel & crème', desc: 'manteau camel, col roulé crème', colors: ['#c8a57c', '#f3ede4', '#7d5a3c'] },
    { label: 'Nœud dans les cheveux', desc: 'ruban velours, chignon bas', colors: ['#1f2a44', '#b3262e', '#f4ede6'] },
    { label: 'Robe portefeuille', desc: 'imprimé fleuri discret', colors: ['#f6c1cc', '#7fb3d5', '#fff5f7'] },
    { label: 'Mocassins vernis', desc: 'chaussettes fines, jupe plissée', colors: ['#111111', '#ffffff', '#1d3a6b'] },
  ],
];
const LOOKS = [
  ['Trench & jean', 'trench camel, jean droit, ballerines rouges'],
  ['Pastel doux', 'cardigan rose, jupe lavande plissée'],
  ['Chemise nette', 'chemise blanche, jean brut, créoles dorées'],
  ['Maille & midi', 'pull camel, jupe midi chocolat'],
  ['Lavande & denim', 'cardigan lavande, jean clair'],
  ['Rose & marine', 'chemise rose, jupe marine'],
].map(([label, desc], i) => ({ label, desc, colors: [], img: D(`look-${i + 1}`) }));
const MORE_BRANDS = ['Maison Lune', 'Atelier Coton', 'Petite Fabrique', 'Les Jolies Mailles', 'Rue des Fleurs', 'Studio Crème', 'Belle Saison', 'Ruban Rouge'];

export function installDemo() {
  if (typeof window === 'undefined') return;
  const w = window as unknown as { __demo?: boolean; fetch: typeof fetch };
  if (w.__demo) return;
  w.__demo = true;
  let state: State = structuredClone(START);
  const real = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const path = new URL(url, location.origin).pathname;
    if (!path.startsWith('/api/')) return real(input, init);
    const method = (init?.method || 'GET').toUpperCase();
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : null;

    switch (path) {
      case '/api/auth': return json({ status: 'ok' });
      case '/api/state':
        if (method === 'PUT') { state = { ...state, ...body }; return json({ ok: true }); }
        return json(state);
      case '/api/upload': {
        const f = init?.body instanceof FormData ? init.body.get('file') : null;
        await wait(400);
        return json({ id: f instanceof Blob ? URL.createObjectURL(f) : D('inspi-3') });
      }
      case '/api/analyze':
        await wait(1500);
        return json({ style: 'Chic décontracté : chemise nette, jean et accessoires dorés', pieces: [
          { name: 'Chemise blanche', cat: 'Vêtements', vinted: 10, neuf: 40, query: 'chemise blanche femme' },
          { name: 'Jean droit', cat: 'Vêtements', vinted: 15, neuf: 60, query: 'jean droit femme' },
          { name: 'Créoles dorées', cat: 'Accessoires', vinted: 8, neuf: 30, query: 'créoles dorées fines' },
        ] });
      case '/api/recommend':
        await wait(2500);
        return json({ ...START.recos, at: Date.now(), auto: false, picks: picks.filter((p) => !state.dismissed.includes(p.name)) });
      case '/api/prices':
        await wait(1200);
        state = { ...state, items: state.items.map((i) => (i.id === 'd2' && !i.drop ? { ...i, priceNow: 45, drop: { from: 55, to: 45, at: Date.now() } } : i)) };
        return json({ checked: 2, read: 2, drops: 1 });
      case '/api/quiz': {
        await wait(body?.kind === 'looks' ? 2500 : 1000);
        if (body?.kind === 'refine') return json({ tiles: TILES[Number(body.round) >= 3 ? 1 : 0] });
        if (body?.kind === 'looks') return json({ tiles: LOOKS });
        if (body?.kind === 'brands') return json({ brands: MORE_BRANDS });
        return json({ resume: profile.resume, keywords: profile.keywords, colors: profile.colors, avoid: profile.avoid });
      }
      case '/api/link': {
        await wait(900);
        const u = String(body?.url || '');
        const source = /tiktok\.com/i.test(u) ? 'tiktok' : /pinterest\.|pin\.it/i.test(u) ? 'pinterest' : null;
        if (!source) return json({ error: 'Seuls les liens Pinterest et TikTok sont acceptés.' }, 400);
        return json({ imgId: D(source === 'tiktok' ? 'inspi-2' : 'inspi-3'), source, link: u, title: 'Inspiration de démonstration' });
      }
      case '/api/pinterest': return json({ configured: false, connected: false });
      case '/api/push': return json({ error: 'Désactivé dans la démo.' }, 403);
      default: return json({ error: 'Désactivé dans la démo.' }, 403);
    }
  };
}
