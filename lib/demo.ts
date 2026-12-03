'use client';

/**
 * Demo mode: a read-only copy of the app with fictional data.
 * Every /api call is answered in the browser, so the demo costs no AI credit
 * and never touches the real data. Nothing is saved: a reload starts over.
 */
import type { Item, Pin, Pick, Profile, State } from './store';
import { t } from './i18n';

const DAY = 86400000;
const now = Date.now();
const D = (n: string) => `/demo/${n}.svg`;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

// Built on first use so the texts follow the language chosen in the app.
function data() {
  const profile: Profile = {
    liked: [t('Parisienne chic (trench, marinière, ballerines)', 'Parisian chic (trench, Breton top, ballet flats)'), t('Clean girl (basiques nets, or discret)', 'Clean girl (sleek basics, subtle gold)'), t('Romantique (dentelle, nœuds, fleurs)', 'Romantic (lace, bows, florals)')],
    disliked: [t('Streetwear (baggy, sneakers, hoodies)', 'Streetwear (baggy, sneakers, hoodies)'), t('Y2K (taille basse, baby tee, paillettes)', 'Y2K (low-rise, baby tee, sequins)')],
    brands: ['Maison Lune', 'Atelier Coton', 'Petite Fabrique'],
    sizes: { haut: 'S', bas: '36', chaussures: '38' },
    brandSizes: [{ brand: 'Maison Lune', size: 'XS' }],
    maxPiece: 90, never: t('imprimé léopard', 'leopard print'),
    resume: t('Un style parisien doux : basiques nets, touches romantiques, couleurs claires et une pièce forte par tenue.', 'A soft Parisian style: sleek basics, romantic touches, light colours and one statement piece per outfit.'),
    keywords: ['trench', 'cardigan', t('ballerines', 'ballet flats'), t('jupe midi', 'midi skirt'), t('or discret', 'subtle gold')],
    colors: [t('crème', 'cream'), t('rose poudré', 'powder pink'), t('marine', 'navy'), 'camel'],
    avoid: [t('logos voyants', 'loud logos'), t('imprimé léopard', 'leopard print')],
    at: now - 9 * DAY,
  };

  const items: Item[] = [
    { id: 'd1', name: t('Trench beige mi-long', 'Mid-length beige trench'), cat: 'Vêtements', price: 89, prio: 1, size: 'S', url: 'https://example.com/trench', imgUrl: D('trench'), at: now - 20 * DAY, bought: false, priceNow: 79, drop: { from: 89, to: 79, at: now - DAY } },
    { id: 'd2', name: t('Ballerines rouges', 'Red ballet flats'), cat: 'Chaussures', price: 55, prio: 2, size: '38', url: 'https://example.com/ballerines', imgUrl: D('ballerines'), at: now - 18 * DAY, bought: false },
    { id: 'd3', name: t('Cardigan rose poudré', 'Powder-pink cardigan'), cat: 'Vêtements', price: 45, prio: 2, size: 'S', imgUrl: D('cardigan'), at: now - 12 * DAY, bought: true, paid: 39, where: 'Vinted', boughtAt: now - 3 * DAY },
    { id: 'd4', name: t('Sac en cuir camel', 'Camel leather bag'), cat: 'Accessoires', price: 120, prio: 3, imgUrl: D('sac'), at: now - 10 * DAY, bought: false },
    { id: 'd5', name: t('Jupe plissée lavande', 'Lavender pleated skirt'), cat: 'Vêtements', price: 49, prio: 2, size: '36', imgUrl: D('jupe'), at: now - 6 * DAY, bought: false },
    { id: 'd6', name: t('Chemise blanche oversize', 'Oversized white shirt'), cat: 'Vêtements', price: 35, prio: 2, imgUrl: D('chemise'), at: now - 2 * DAY, bought: true, paid: 35, where: 'Atelier Coton', boughtAt: now },
  ];

  const pins: Pin[] = [
    { id: 'p1', imgId: D('inspi-1'), at: now - 15 * DAY, analysis: { style: t('Parisienne chic : trench, jean droit et touche de rouge', 'Parisian chic: trench, straight jeans and a touch of red'), pieces: [
      { name: t('Trench beige', 'Beige trench'), cat: 'Vêtements', vinted: 35, neuf: 90, query: 'trench beige femme' },
      { name: t('Jean droit brut', 'Raw straight jeans'), cat: 'Vêtements', vinted: 15, neuf: 60, query: 'jean droit brut femme' },
      { name: t('Ballerines rouges', 'Red ballet flats'), cat: 'Chaussures', vinted: 20, neuf: 55, query: 'ballerines rouges' },
    ] } },
    { id: 'p2', imgId: D('inspi-2'), at: now - 8 * DAY, analysis: { style: t('Romantique pastel : maille douce, rose et lavande', 'Pastel romantic: soft knit, pink and lavender'), pieces: [
      { name: t('Cardigan rose', 'Pink cardigan'), cat: 'Vêtements', vinted: 12, neuf: 45, query: 'cardigan rose maille' },
      { name: t('Jupe midi plissée', 'Pleated midi skirt'), cat: 'Vêtements', vinted: 14, neuf: 50, query: 'jupe midi plissée' },
    ] } },
    { id: 'p3', imgId: D('inspi-3'), at: now - DAY, analysis: null },
  ];

  const picks: Pick[] = [
    { id: 'k1', name: t('Pull en laine camel', 'Camel wool jumper'), shop: 'Maison Lune', price: 69, url: 'https://example.com/pull', why: t('Une maille chaude dans tes couleurs, qui va avec ton trench.', 'A warm knit in your colours that goes with your trench.'), cat: 'Vêtements', query: 'pull laine camel', img: D('pull'), tags: { brand: 'Maison Lune', materials: ['laine'], colors: ['camel'], style: 'parisien chic' } },
    { id: 'k2', name: t('Jean droit bleu clair', 'Light-blue straight jeans'), shop: 'Atelier Coton', price: 59, url: 'https://example.com/jean', why: t('La base parisienne qui manque à ta wishlist.', 'The Parisian basic your wishlist is missing.'), cat: 'Vêtements', query: 'jean droit bleu clair', img: D('jean'), tags: { brand: 'Atelier Coton', materials: ['denim', 'coton'], colors: ['bleu'], style: 'classique' } },
    { id: 'k3', name: t('Chemise rayée', 'Striped shirt'), shop: 'Petite Fabrique', price: 42, url: 'https://example.com/chemise', why: t('Un classique net, sous ton budget par pièce.', 'A crisp classic, under your per-piece budget.'), cat: 'Vêtements', query: 'chemise rayée femme', img: D('chemise'), tags: { brand: 'Petite Fabrique', materials: ['coton'], colors: ['blanc', 'marine'], style: 'minimaliste' } },
    { id: 'k4', name: t('Jupe midi satinée', 'Satin midi skirt'), shop: 'Maison Lune', price: 65, url: 'https://example.com/jupe', why: t('Ta touche romantique, en version sobre.', 'Your romantic touch, toned down.'), cat: 'Vêtements', query: 'jupe midi satinée', img: D('jupe'), tags: { brand: 'Maison Lune', materials: ['satin'], colors: ['violet'], style: 'romantique' } },
    { id: 'k5', name: t('Mini sac bandoulière', 'Mini crossbody bag'), shop: 'Atelier Coton', price: 79, url: 'https://example.com/sac', why: t('Plus petit et moins cher que le sac de ta liste.', 'Smaller and cheaper than the bag on your list.'), cat: 'Accessoires', query: 'mini sac bandoulière cuir', img: D('sac'), tags: { brand: 'Atelier Coton', materials: ['cuir'], colors: ['camel'], style: 'classique' } },
    { id: 'k6', name: t('Cardigan court lavande', 'Cropped lavender cardigan'), shop: 'Les Jolies Mailles', price: 48, url: 'https://example.com/cardigan', why: t('La douceur pastel de tes inspis.', 'The pastel softness of your inspiration.'), cat: 'Vêtements', query: 'cardigan court lavande', img: D('cardigan'), tags: { brand: 'Les Jolies Mailles', materials: ['maille', 'coton'], colors: ['violet'], style: 'romantique' } },
    { id: 'k7', name: t('Ballerines en daim', 'Suede ballet flats'), shop: 'Rue des Fleurs', price: 58, url: 'https://example.com/ballerines', why: t('Une alternative plus douce à tes ballerines rouges.', 'A softer alternative to your red ballet flats.'), cat: 'Chaussures', query: 'ballerines daim', img: D('ballerines'), tags: { brand: 'Rue des Fleurs', materials: ['daim'], colors: ['rouge'], style: 'parisien chic' } },
    { id: 'k8', name: t('Trench court en coton', 'Short cotton trench'), shop: 'Studio Crème', price: 85, url: 'https://example.com/trench', why: t('Ta pièce phare, en version plus courte.', 'Your signature piece, in a shorter cut.'), cat: 'Vêtements', query: 'trench court coton', img: D('trench'), tags: { brand: 'Studio Crème', materials: ['coton'], colors: ['beige'], style: 'parisien chic' } },
    { id: 'k9', name: t('Veste zippée sport', 'Sporty zip jacket'), shop: 'Belle Saison', price: 55, url: 'https://example.com/veste', why: t('Pour sortir un peu de tes habitudes.', 'To step a little outside your habits.'), cat: 'Sport', query: 'veste zippée femme', img: D('pull'), tags: { brand: 'Belle Saison', materials: ['polyester'], colors: ['gris'], style: 'sporty chic' } },
  ];

  const START: State = {
    budget: 150, items, pins, dismissed: [], loved: [t('Pull en laine camel', 'Camel wool jumper')],
    recos: { at: now - 2 * DAY, resume: t('Cette semaine : des basiques chauds et nets, pour compléter ton trench.', 'This week: warm, crisp basics to go with your trench.'), picks, auto: true },
    lastVeille: now - 2 * DAY, profile,
    trends: { at: now - 2 * DAY, tags: ['matiere:daim', 'couleur:marron', 'style:parisien chic'] },
    taste: { d: { 'marque:maison lune': 0.4, 'matiere:laine': 0.3 }, p: { 'marque:maison lune': 1.6, 'matiere:laine': 1.3 }, fixed: { 'matiere:polyester': -1 }, age: '25-34', gen: true, at: now - DAY, n: 7 },
  };

  const TILES = [
    [
      { label: t('Parisienne d’hiver', 'Winter Parisian'), desc: t('trench, col roulé, mocassins', 'trench, turtleneck, loafers'), colors: ['#c8a57c', '#1f2a44', '#f3ede4'] },
      { label: t('Douceur pastel', 'Pastel softness'), desc: t('maille rose, jupe midi', 'pink knit, midi skirt'), colors: ['#f6c1cc', '#c9a0dc', '#fff5f7'] },
      { label: t('Chic minimal', 'Minimal chic'), desc: t('chemise blanche, pantalon droit', 'white shirt, straight trousers'), colors: ['#ffffff', '#111111', '#d8c3a5'] },
      { label: t('Romantique moderne', 'Modern romantic'), desc: t('nœuds discrets, satin', 'subtle bows, satin'), colors: ['#f4ede6', '#e8b4c3', '#8b5e3c'] },
      { label: t('Néo-preppy', 'Neo-preppy'), desc: t('jupe plissée, mocassins', 'pleated skirt, loafers'), colors: ['#1d3a6b', '#ffffff', '#b3262e'] },
      { label: t('Casual doux', 'Soft casual'), desc: t('jean droit, pull oversize', 'straight jeans, oversized jumper'), colors: ['#5d7aa8', '#c9a27c', '#f3ede4'] },
      { label: t('Bijoux dorés', 'Gold jewellery'), desc: t('créoles fines, chaîne', 'thin hoops, chain'), colors: ['#f5d27a', '#f4ede6', '#b89b7a'] },
      { label: t('Total crème', 'All cream'), desc: t('ton sur ton, matières douces', 'tone on tone, soft fabrics'), colors: ['#f3ede4', '#e6dccd', '#d8c3a5'] },
      { label: t('Touche de rouge', 'A touch of red'), desc: t('ballerines, rouge à lèvres', 'ballet flats, red lipstick'), colors: ['#d9475a', '#1f2a44', '#f3ede4'] },
    ],
    [
      { label: t('Trench & marinière', 'Trench & Breton top'), desc: t('rayures marine, trench court', 'navy stripes, short trench'), colors: ['#1f2a44', '#ffffff', '#c8a57c'] },
      { label: t('Cardigan bijou', 'Jewel cardigan'), desc: t('boutons dorés, maille fine', 'gold buttons, fine knit'), colors: ['#f6c1cc', '#f5d27a', '#fff5f7'] },
      { label: t('Jupe midi satin', 'Satin midi skirt'), desc: t('satin crème, pull fin', 'cream satin, fine jumper'), colors: ['#f3ede4', '#d8c3a5', '#8b5e3c'] },
      { label: t('Ballerines & jean', 'Flats & jeans'), desc: t('jean brut, ballerines vernies', 'raw denim, patent flats'), colors: ['#2f3e5c', '#d9475a', '#f3ede4'] },
      { label: t('Col claudine', 'Peter Pan collar'), desc: t('blouse blanche, détails brodés', 'white blouse, embroidered details'), colors: ['#ffffff', '#f6c1cc', '#1f2a44'] },
      { label: t('Camel & crème', 'Camel & cream'), desc: t('manteau camel, col roulé crème', 'camel coat, cream turtleneck'), colors: ['#c8a57c', '#f3ede4', '#7d5a3c'] },
      { label: t('Nœud dans les cheveux', 'Hair bow'), desc: t('ruban velours, chignon bas', 'velvet ribbon, low bun'), colors: ['#1f2a44', '#b3262e', '#f4ede6'] },
      { label: t('Robe portefeuille', 'Wrap dress'), desc: t('imprimé fleuri discret', 'subtle floral print'), colors: ['#f6c1cc', '#7fb3d5', '#fff5f7'] },
      { label: t('Mocassins vernis', 'Patent loafers'), desc: t('chaussettes fines, jupe plissée', 'fine socks, pleated skirt'), colors: ['#111111', '#ffffff', '#1d3a6b'] },
    ],
  ];
  const LOOKS = [
    [t('Trench & jean', 'Trench & jeans'), t('trench camel, jean droit, ballerines rouges', 'camel trench, straight jeans, red flats')],
    [t('Pastel doux', 'Soft pastel'), t('cardigan rose, jupe lavande plissée', 'pink cardigan, pleated lavender skirt')],
    [t('Chemise nette', 'Crisp shirt'), t('chemise blanche, jean brut, créoles dorées', 'white shirt, raw jeans, gold hoops')],
    [t('Maille & midi', 'Knit & midi'), t('pull camel, jupe midi chocolat', 'camel jumper, chocolate midi skirt')],
    [t('Lavande & denim', 'Lavender & denim'), t('cardigan lavande, jean clair', 'lavender cardigan, light jeans')],
    [t('Rose & marine', 'Pink & navy'), t('chemise rose, jupe marine', 'pink shirt, navy skirt')],
  ].map(([label, desc], i) => ({ label, desc, colors: [], img: D(`look-${i + 1}`) }));
  return { profile, picks, START, TILES, LOOKS };
}

const MORE_BRANDS = ['Maison Lune', 'Atelier Coton', 'Petite Fabrique', 'Les Jolies Mailles', 'Rue des Fleurs', 'Studio Crème', 'Belle Saison', 'Ruban Rouge'];

export function installDemo() {
  if (typeof window === 'undefined') return;
  const w = window as unknown as { __demo?: boolean; fetch: typeof fetch };
  if (w.__demo) return;
  w.__demo = true;
  let d: ReturnType<typeof data> | null = null;
  let st: State | null = null;
  const D0 = () => (d ??= data());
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
        st ??= structuredClone(D0().START);
        if (method === 'PUT') { st = { ...st, ...body }; return json({ ok: true }); }
        return json(st);
      case '/api/upload': {
        const f = init?.body instanceof FormData ? init.body.get('file') : null;
        await wait(400);
        return json({ id: f instanceof Blob ? URL.createObjectURL(f) : D('inspi-3') });
      }
      case '/api/analyze':
        await wait(1500);
        return json({ style: t('Chic décontracté : chemise nette, jean et accessoires dorés', 'Relaxed chic: crisp shirt, jeans and gold accessories'), pieces: [
          { name: t('Chemise blanche', 'White shirt'), cat: 'Vêtements', vinted: 10, neuf: 40, query: 'chemise blanche femme' },
          { name: t('Jean droit', 'Straight jeans'), cat: 'Vêtements', vinted: 15, neuf: 60, query: 'jean droit femme' },
          { name: t('Créoles dorées', 'Gold hoops'), cat: 'Accessoires', vinted: 8, neuf: 30, query: 'créoles dorées fines' },
        ] });
      case '/api/recommend':
        await wait(2500);
        return json({ ...D0().START.recos, at: Date.now(), auto: false, picks: D0().picks.filter((p) => !(st?.dismissed ?? []).includes(p.name)) });
      case '/api/prices':
        await wait(1200);
        if (st) st = { ...st, items: st.items.map((i) => (i.id === 'd2' && !i.drop ? { ...i, priceNow: 45, drop: { from: 55, to: 45, at: Date.now() } } : i)) };
        return json({ checked: 2, read: 2, drops: 1 });
      case '/api/quiz': {
        await wait(body?.kind === 'looks' ? 2500 : 1000);
        if (body?.kind === 'refine') return json({ tiles: D0().TILES[Number(body.round) >= 3 ? 1 : 0] });
        if (body?.kind === 'looks') return json({ tiles: D0().LOOKS });
        if (body?.kind === 'brands') return json({ brands: MORE_BRANDS });
        return json({ resume: D0().profile.resume, keywords: D0().profile.keywords, colors: D0().profile.colors, avoid: D0().profile.avoid });
      }
      case '/api/link': {
        await wait(900);
        const u = String(body?.url || '');
        const source = /tiktok\.com/i.test(u) ? 'tiktok' : /pinterest\.|pin\.it/i.test(u) ? 'pinterest' : null;
        if (!source) return json({ error: t('Seuls les liens Pinterest et TikTok sont acceptés.', 'Only Pinterest and TikTok links are accepted.') }, 400);
        return json({ imgId: D(source === 'tiktok' ? 'inspi-2' : 'inspi-3'), source, link: u, title: t('Inspiration de démonstration', 'Demo inspiration') });
      }
      case '/api/pinterest': return json({ configured: false, connected: false });
      case '/api/push': return json({ error: t('Désactivé dans la démo.', 'Turned off in the demo.') }, 403);
      default: return json({ error: t('Désactivé dans la démo.', 'Turned off in the demo.') }, 403);
    }
  };
}
