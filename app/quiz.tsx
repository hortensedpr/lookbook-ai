'use client';

import { useState } from 'react';
import type { Profile } from '@/lib/store';
import { t } from '@/lib/i18n';

type Tile = { label: string; desc: string; colors: string[]; img?: string | null };
type Mark = 'like' | 'no';

const first = (): Tile[] => [
  { label: t('Parisienne chic', 'Parisian chic'), desc: t('trench, marinière, ballerines', 'trench, Breton top, ballet flats'), colors: ['#1f2a44', '#f3ede4', '#b3262e'] },
  { label: 'Clean girl', desc: t('basiques nets, or discret', 'sleek basics, subtle gold'), colors: ['#f4ede6', '#d8c3a5', '#b89b7a'] },
  { label: t('Bohème', 'Boho'), desc: t('robes fluides, crochet, daim', 'flowy dresses, crochet, suede'), colors: ['#c08552', '#f1e3c8', '#7d5a3c'] },
  { label: 'Streetwear', desc: 'baggy, sneakers, hoodies', colors: ['#1a1a1a', '#9aa0a6', '#ff5a1f'] },
  { label: 'Y2K', desc: t('taille basse, baby tee, paillettes', 'low-rise, baby tee, sequins'), colors: ['#ff8ad8', '#9be7ff', '#f5f5f5'] },
  { label: 'Preppy', desc: t('polo, jupe plissée, mocassins', 'polo, pleated skirt, loafers'), colors: ['#1d3a6b', '#ffffff', '#2e7d4f'] },
  { label: t('Romantique', 'Romantic'), desc: t('dentelle, nœuds, fleurs', 'lace, bows, florals'), colors: ['#f6c1cc', '#fff5f7', '#c9a0dc'] },
  { label: t('Minimaliste', 'Minimalist'), desc: t('coupes nettes, noir et blanc', 'clean cuts, black and white'), colors: ['#111111', '#ffffff', '#bdbdbd'] },
  { label: 'Sporty chic', desc: t('legging, veste zippée, casquette', 'leggings, zip jacket, cap'), colors: ['#e8e8e8', '#2b2b2b', '#7fb3d5'] },
];
const BRANDS = ['Sézane', 'Rouje', '& Other Stories', 'Zara', 'Mango', 'Arket', 'COS', 'Maje', 'Sandro', 'Ba&sh', 'Sessùn',
  'Des Petits Hauts', 'Uniqlo', 'H&M', 'Pull&Bear', 'Nike', 'Adidas', 'Veja', 'Polène', 'Typology', 'Caudalie', 'Rare Beauty'];
const steps = () => [t('Ton style', 'Your style'), t('Plus précis', 'More precise'), t('Encore plus précis', 'Even more precise'), t('Tes looks', 'Your looks'), t('Tes marques', 'Your brands'), t('Encore des marques', 'More brands'), t('Les infos pratiques', 'The practical details')];

const post = async (body: object) => {
  const r = await fetch('/api/quiz', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || t('Oups', 'Oops'));
  return d;
};
const swatch = (c: string[]) => (c.length ? `linear-gradient(135deg, ${c[0]} 0 38%, ${c[1]} 38% 70%, ${c[2]} 70%)` : 'linear-gradient(135deg, var(--rose), var(--lav))');

export default function Quiz({ profile, startAtInfos, onDone, onClose }: {
  profile: Profile | null; startAtInfos: boolean; onDone: (p: Profile) => void; onClose: () => void;
}) {
  const [step, setStep] = useState(startAtInfos ? 6 : 0);
  const [tiles, setTiles] = useState<Tile[]>(first);
  const [brands, setBrands] = useState<string[]>(BRANDS);
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [liked, setLiked] = useState<string[]>(startAtInfos ? profile?.liked || [] : []);
  const [disliked, setDisliked] = useState<string[]>(startAtInfos ? profile?.disliked || [] : []);
  const [likedBrands, setLikedBrands] = useState<string[]>(startAtInfos ? profile?.brands || [] : []);
  const [noBrands, setNoBrands] = useState<string[]>([]);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [rows, setRows] = useState(profile?.brandSizes?.length ? profile.brandSizes : [{ brand: '', size: '' }]);

  const cycle = (k: string) => setMarks((m) => {
    const n = { ...m };
    if (!n[k]) n[k] = 'like'; else if (n[k] === 'like') n[k] = 'no'; else delete n[k];
    return n;
  });

  async function next() {
    setErr('');
    const isTiles = step <= 3;
    const keyOf = (x: Tile) => `${x.label} (${x.desc})`;
    const L = isTiles ? [...liked, ...tiles.filter((x) => marks[x.label] === 'like').map(keyOf)] : liked;
    const D = isTiles ? [...disliked, ...tiles.filter((x) => marks[x.label] === 'no').map(keyOf)] : disliked;
    const LB = !isTiles ? [...likedBrands, ...brands.filter((b) => marks[b] === 'like')] : likedBrands;
    const NB = !isTiles ? [...noBrands, ...brands.filter((b) => marks[b] === 'no')] : noBrands;
    try {
      if (step < 2) { setBusy(t("J'affine…", 'Refining…')); const d = await post({ kind: 'refine', liked: L, disliked: D, round: step + 2 }); setTiles(d.tiles); }
      else if (step === 2) { setBusy(t('Je compose tes looks… (une petite minute)', 'Putting your looks together… (about a minute)')); const d = await post({ kind: 'looks', liked: L, disliked: D }); setTiles(d.tiles); }
      else if (step === 4) { setBusy(t('Je cherche des marques proches…', 'Looking for similar brands…')); const d = await post({ kind: 'brands', liked: LB, disliked: NB, styles: L.slice(-8) }); setBrands(d.brands.filter((b: string) => !LB.includes(b))); }
    } catch (e) { setBusy(''); setErr((e as Error).message); return; }
    setLiked(L); setDisliked(D); setLikedBrands(LB); setNoBrands(NB); setMarks({}); setBusy(''); setStep(step + 1);
  }

  async function finish(f: FormData) {
    setBusy(t('Je dresse ton profil…', 'Building your profile…')); setErr('');
    const never = String(f.get('never') || '').trim().slice(0, 200);
    const base = {
      liked, disliked, brands: likedBrands, never,
      sizes: { haut: String(f.get('haut') || '').trim().slice(0, 10), bas: String(f.get('bas') || '').trim().slice(0, 10), chaussures: String(f.get('chaussures') || '').trim().slice(0, 10) },
      brandSizes: rows.filter((r) => r.brand.trim() && r.size.trim()).map((r) => ({ brand: r.brand.trim().slice(0, 30), size: r.size.trim().slice(0, 10) })).slice(0, 20),
      maxPiece: Math.max(0, Number(String(f.get('maxPiece') || '').replace(',', '.')) || 0),
    };
    try {
      const sum = startAtInfos && profile && profile.never === never
        ? { resume: profile.resume, keywords: profile.keywords, colors: profile.colors, avoid: profile.avoid }
        : await post({ kind: 'summary', liked, disliked, brands: likedBrands, never });
      onDone({ ...base, ...sum, at: Date.now() });
    } catch (e) { setBusy(''); setErr((e as Error).message); }
  }

  const picked = Object.keys(marks).length;
  return (
    <div className="quiz" role="dialog" aria-modal="true" aria-label={t('Quiz de style', 'Style quiz')}>
      <div className="quiz-in">
        <div className="row">
          <span className="small muted">{startAtInfos ? t('Mes infos', 'My details') : t(`Étape ${step + 1} sur 7`, `Step ${step + 1} of 7`) + ` · ${steps().at(step)}`}</span>
          <button className="ghost" onClick={onClose}>{t('Fermer', 'Close')}</button>
        </div>
        {!startAtInfos && <div className="steps" aria-hidden="true">{steps().map((_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>}

        {busy ? (
          <div className="loading" style={{ marginTop: 24 }}><div className="dots"><i /><i /><i /></div><div>{busy}</div></div>
        ) : step <= 3 ? (
          <>
            <h2>{step === 0 ? t('Quels styles te parlent ?', 'Which styles speak to you?') : step === 3 ? t('Lesquels de ces looks porterais-tu ?', 'Which of these looks would you wear?') : t('Et parmi ceux-là ?', 'And among these?')}</h2>
            <p className="small muted">{t("Touche une fois pour « j'aime », deux fois pour « pas du tout moi ». Les vignettes changent à chaque étape pour affiner.", 'Tap once for “I like it”, twice for “not me at all”. The tiles change at each step to refine.')}</p>
            <div className={`tiles ${step === 3 ? 'looks' : ''}`} key={step}>
              {tiles.map((tl) => (
                <button key={tl.label} className={`tile ${marks[tl.label] || ''}`} onClick={() => cycle(tl.label)} aria-pressed={!!marks[tl.label]}>
                  <span className="sw" style={{ background: tl.img ? undefined : swatch(tl.colors) }}>{tl.img && <img src={tl.img} alt="" />}</span>
                  <span className="tl">{tl.label}</span>
                  <span className="td">{tl.desc}</span>
                  {marks[tl.label] && <span className="badge">{marks[tl.label] === 'like' ? '♥' : '✕'}</span>}
                </button>
              ))}
            </div>
          </>
        ) : step <= 5 ? (
          <>
            <h2>{step === 4 ? t('Les marques que tu aimes', 'The brands you like') : t('Et celles-ci ?', 'And these?')}</h2>
            <p className="small muted">{t("Une fois pour « j'aime », deux fois pour « pas pour moi ».", 'Once for “I like it”, twice for “not for me”.')}</p>
            <div className="bchips" key={step}>
              {brands.map((b) => <button key={b} className={`chip ${marks[b] || ''}`} onClick={() => cycle(b)}>{marks[b] === 'like' ? '♥ ' : marks[b] === 'no' ? '✕ ' : ''}{b}</button>)}
            </div>
          </>
        ) : (
          <form id="infos" onSubmit={(e) => { e.preventDefault(); finish(new FormData(e.currentTarget)); }}>
            <h2>{t('Les infos pratiques', 'The practical details')}</h2>
            <div className="g3">
              <label>{t('Taille haut', 'Top size')}<input name="haut" defaultValue={profile?.sizes.haut || ''} placeholder="S, 36…" maxLength={10} /></label>
              <label>{t('Taille bas', 'Bottom size')}<input name="bas" defaultValue={profile?.sizes.bas || ''} placeholder="36, W27…" maxLength={10} /></label>
              <label>{t('Pointure', 'Shoe size')}<input name="chaussures" defaultValue={profile?.sizes.chaussures || ''} placeholder="38" maxLength={10} /></label>
            </div>
            <label>{t('Budget max par pièce (€)', 'Max budget per piece (€)')}<input name="maxPiece" type="number" min={0} step={5} inputMode="decimal" defaultValue={profile?.maxPiece || ''} placeholder={t('ex. 60', 'e.g. 60')} /></label>
            <label>{t('Ce que tu ne portes jamais', 'What you never wear')}<input name="never" defaultValue={profile?.never || ''} maxLength={200} placeholder={t('ex. talons hauts, jaune moutarde, crop tops', 'e.g. high heels, mustard yellow, crop tops')} /></label>
            <div>
              <div className="lbl">{t('Ta taille selon la marque', 'Your size by brand')}</div>
              <datalist id="mybrands">{likedBrands.map((b) => <option key={b} value={b} />)}</datalist>
              {rows.map((r, i) => (
                <div className="g2b" key={i}>
                  <input list="mybrands" aria-label={t('Marque', 'Brand')} placeholder={t('Marque', 'Brand')} value={r.brand} maxLength={30} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, brand: e.target.value } : x)))} />
                  <input aria-label={t('Taille', 'Size')} placeholder={t('Taille', 'Size')} value={r.size} maxLength={10} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, size: e.target.value } : x)))} />
                  <button type="button" className="ghost" aria-label={t('Retirer', 'Remove')} onClick={() => setRows(rows.length > 1 ? rows.filter((_, j) => j !== i) : [{ brand: '', size: '' }])}>✕</button>
                </div>
              ))}
              <button type="button" className="lav" onClick={() => setRows([...rows, { brand: '', size: '' }])}>{t('+ Une marque', '+ A brand')}</button>
            </div>
          </form>
        )}

        {err && <p className="err">{err}</p>}
        {!busy && (
          <div className="row quiz-foot">
            <span className="small muted">{step <= 5 ? (picked ? t(`${picked} choix`, `${picked} chosen`) : t('Rien ne te parle ? Passe.', 'Nothing speaks to you? Skip.')) : ''}</span>
            {step <= 5
              ? <button className="pri" onClick={next}>{picked ? t('Suivant', 'Next') : t('Passer', 'Skip')}</button>
              : <button className="pri" form="infos">{startAtInfos ? t('Enregistrer', 'Save') : t('Voir mon profil', 'See my profile')}</button>}
          </div>
        )}
      </div>
    </div>
  );
}
