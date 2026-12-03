'use client';

import { useState } from 'react';
import type { Profile } from '@/lib/store';

type Tile = { label: string; desc: string; colors: string[]; img?: string | null };
type Mark = 'like' | 'no';

const FIRST: Tile[] = [
  { label: 'Parisienne chic', desc: 'trench, marinière, ballerines', colors: ['#1f2a44', '#f3ede4', '#b3262e'] },
  { label: 'Clean girl', desc: 'basiques nets, or discret', colors: ['#f4ede6', '#d8c3a5', '#b89b7a'] },
  { label: 'Bohème', desc: 'robes fluides, crochet, daim', colors: ['#c08552', '#f1e3c8', '#7d5a3c'] },
  { label: 'Streetwear', desc: 'baggy, sneakers, hoodies', colors: ['#1a1a1a', '#9aa0a6', '#ff5a1f'] },
  { label: 'Y2K', desc: 'taille basse, baby tee, paillettes', colors: ['#ff8ad8', '#9be7ff', '#f5f5f5'] },
  { label: 'Preppy', desc: 'polo, jupe plissée, mocassins', colors: ['#1d3a6b', '#ffffff', '#2e7d4f'] },
  { label: 'Romantique', desc: 'dentelle, nœuds, fleurs', colors: ['#f6c1cc', '#fff5f7', '#c9a0dc'] },
  { label: 'Minimaliste', desc: 'coupes nettes, noir et blanc', colors: ['#111111', '#ffffff', '#bdbdbd'] },
  { label: 'Sporty chic', desc: 'legging, veste zippée, casquette', colors: ['#e8e8e8', '#2b2b2b', '#7fb3d5'] },
];
const BRANDS = ['Sézane', 'Rouje', '& Other Stories', 'Zara', 'Mango', 'Arket', 'COS', 'Maje', 'Sandro', 'Ba&sh', 'Sessùn',
  'Des Petits Hauts', 'Uniqlo', 'H&M', 'Pull&Bear', 'Nike', 'Adidas', 'Veja', 'Polène', 'Typology', 'Caudalie', 'Rare Beauty'];
const STEPS = ['Ton style', 'Plus précis', 'Encore plus précis', 'Tes looks', 'Tes marques', 'Encore des marques', 'Les infos pratiques'];

const post = async (body: object) => {
  const r = await fetch('/api/quiz', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Oups');
  return d;
};
const swatch = (c: string[]) => (c.length ? `linear-gradient(135deg, ${c[0]} 0 38%, ${c[1]} 38% 70%, ${c[2]} 70%)` : 'linear-gradient(135deg, var(--rose), var(--lav))');

export default function Quiz({ profile, startAtInfos, onDone, onClose }: {
  profile: Profile | null; startAtInfos: boolean; onDone: (p: Profile) => void; onClose: () => void;
}) {
  const [step, setStep] = useState(startAtInfos ? 6 : 0);
  const [tiles, setTiles] = useState<Tile[]>(FIRST);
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
    const keyOf = (t: Tile) => `${t.label} (${t.desc})`;
    const L = isTiles ? [...liked, ...tiles.filter((t) => marks[t.label] === 'like').map(keyOf)] : liked;
    const D = isTiles ? [...disliked, ...tiles.filter((t) => marks[t.label] === 'no').map(keyOf)] : disliked;
    const LB = !isTiles ? [...likedBrands, ...brands.filter((b) => marks[b] === 'like')] : likedBrands;
    const NB = !isTiles ? [...noBrands, ...brands.filter((b) => marks[b] === 'no')] : noBrands;
    try {
      if (step < 2) { setBusy("J'affine…"); const d = await post({ kind: 'refine', liked: L, disliked: D, round: step + 2 }); setTiles(d.tiles); }
      else if (step === 2) { setBusy('Je compose tes looks… (une petite minute)'); const d = await post({ kind: 'looks', liked: L, disliked: D }); setTiles(d.tiles); }
      else if (step === 4) { setBusy('Je cherche des marques proches…'); const d = await post({ kind: 'brands', liked: LB, disliked: NB, styles: L.slice(-8) }); setBrands(d.brands.filter((b: string) => !LB.includes(b))); }
    } catch (e) { setBusy(''); setErr((e as Error).message); return; }
    setLiked(L); setDisliked(D); setLikedBrands(LB); setNoBrands(NB); setMarks({}); setBusy(''); setStep(step + 1);
  }

  async function finish(f: FormData) {
    setBusy('Je dresse ton profil…'); setErr('');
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
    <div className="quiz" role="dialog" aria-modal="true" aria-label="Quiz de style">
      <div className="quiz-in">
        <div className="row">
          <span className="small muted">{startAtInfos ? 'Mes infos' : `Étape ${step + 1} sur 7 · ${STEPS[step]}`}</span>
          <button className="ghost" onClick={onClose}>Fermer</button>
        </div>
        {!startAtInfos && <div className="steps" aria-hidden="true">{STEPS.map((_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>}

        {busy ? (
          <div className="loading" style={{ marginTop: 24 }}><div className="dots"><i /><i /><i /></div><div>{busy}</div></div>
        ) : step <= 3 ? (
          <>
            <h2>{step === 0 ? 'Quels styles te parlent ?' : step === 3 ? 'Lesquels de ces looks porterais-tu ?' : 'Et parmi ceux-là ?'}</h2>
            <p className="small muted">Touche une fois pour « j&apos;aime », deux fois pour « pas du tout moi ». Les vignettes changent à chaque étape pour affiner.</p>
            <div className={`tiles ${step === 3 ? 'looks' : ''}`} key={step}>
              {tiles.map((t) => (
                <button key={t.label} className={`tile ${marks[t.label] || ''}`} onClick={() => cycle(t.label)} aria-pressed={!!marks[t.label]}>
                  <span className="sw" style={{ background: t.img ? undefined : swatch(t.colors) }}>{t.img && <img src={t.img} alt="" />}</span>
                  <span className="tl">{t.label}</span>
                  <span className="td">{t.desc}</span>
                  {marks[t.label] && <span className="badge">{marks[t.label] === 'like' ? '♥' : '✕'}</span>}
                </button>
              ))}
            </div>
          </>
        ) : step <= 5 ? (
          <>
            <h2>{step === 4 ? 'Les marques que tu aimes' : 'Et celles-ci ?'}</h2>
            <p className="small muted">Une fois pour « j&apos;aime », deux fois pour « pas pour moi ».</p>
            <div className="bchips" key={step}>
              {brands.map((b) => <button key={b} className={`chip ${marks[b] || ''}`} onClick={() => cycle(b)}>{marks[b] === 'like' ? '♥ ' : marks[b] === 'no' ? '✕ ' : ''}{b}</button>)}
            </div>
          </>
        ) : (
          <form id="infos" onSubmit={(e) => { e.preventDefault(); finish(new FormData(e.currentTarget)); }}>
            <h2>Les infos pratiques</h2>
            <div className="g3">
              <label>Taille haut<input name="haut" defaultValue={profile?.sizes.haut || ''} placeholder="S, 36…" maxLength={10} /></label>
              <label>Taille bas<input name="bas" defaultValue={profile?.sizes.bas || ''} placeholder="36, W27…" maxLength={10} /></label>
              <label>Pointure<input name="chaussures" defaultValue={profile?.sizes.chaussures || ''} placeholder="38" maxLength={10} /></label>
            </div>
            <label>Budget max par pièce (€)<input name="maxPiece" type="number" min={0} step={5} inputMode="decimal" defaultValue={profile?.maxPiece || ''} placeholder="ex. 60" /></label>
            <label>Ce que tu ne portes jamais<input name="never" defaultValue={profile?.never || ''} maxLength={200} placeholder="ex. talons hauts, jaune moutarde, crop tops" /></label>
            <div>
              <div className="lbl">Ta taille selon la marque</div>
              <datalist id="mybrands">{likedBrands.map((b) => <option key={b} value={b} />)}</datalist>
              {rows.map((r, i) => (
                <div className="g2b" key={i}>
                  <input list="mybrands" aria-label="Marque" placeholder="Marque" value={r.brand} maxLength={30} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, brand: e.target.value } : x)))} />
                  <input aria-label="Taille" placeholder="Taille" value={r.size} maxLength={10} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, size: e.target.value } : x)))} />
                  <button type="button" className="ghost" aria-label="Retirer" onClick={() => setRows(rows.length > 1 ? rows.filter((_, j) => j !== i) : [{ brand: '', size: '' }])}>✕</button>
                </div>
              ))}
              <button type="button" className="lav" onClick={() => setRows([...rows, { brand: '', size: '' }])}>+ Une marque</button>
            </div>
          </form>
        )}

        {err && <p className="err">{err}</p>}
        {!busy && (
          <div className="row quiz-foot">
            <span className="small muted">{step <= 5 ? (picked ? `${picked} choix` : 'Rien ne te parle ? Passe.') : ''}</span>
            {step <= 5
              ? <button className="pri" onClick={next}>{picked ? 'Suivant' : 'Passer'}</button>
              : <button className="pri" form="infos">{startAtInfos ? 'Enregistrer' : 'Voir mon profil'}</button>}
          </div>
        )}
      </div>
    </div>
  );
}
