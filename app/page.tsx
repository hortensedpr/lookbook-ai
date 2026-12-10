'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Item, Pick, Pin, Profile, State } from '@/lib/store';
import Quiz from './quiz';
import { initialLang, locale, saveLang, setLangGlobal, t, tw, type Lang } from '@/lib/i18n';
import { AB, AGES, decay, EMPTY_AB, interleave, nevers, pretty, signTest, EMPTY_TASTE, feats, group, label, learn, MATERIALS, prior, rank, summary, type Gesture, type Taste } from '@/lib/taste';

const CATS = ['Vêtements', 'Chaussures', 'Beauté', 'Cheveux', 'Accessoires', 'Sport', 'Autre'];
const PRIO = (n: number) => (({ 1: t('Indispensable', 'Must-have'), 2: t('Envie', 'Want'), 3: t('Un jour', 'Someday') } as Record<number, string>)[n] || t('Envie', 'Want'));
const monthName = (m: number, short = false) => new Date(2026, m, 1).toLocaleDateString(locale(), { month: short ? 'short' : 'long' });
type Tab = 'toi' | 'wish' | 'inspi' | 'bilan';

const eur = (n: number) => new Intl.NumberFormat(locale(), { style: 'currency', currency: 'EUR', maximumFractionDigits: n % 1 ? 2 : 0 }).format(n || 0);
const num = (v: unknown) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : 0; };
const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const mk = (t?: number | null) => { const d = t ? new Date(t) : new Date(); return `${d.getFullYear()}-${d.getMonth()}`; };
const isDemoSrc = (u: string) => u.startsWith('/demo/') || u.startsWith('blob:');
const img = (id?: string | null) => (!id ? '' : isDemoSrc(id) ? id : `/api/img/${id}`);
const safeUrl = (u?: string) => (u && (/^https:\/\//.test(u) || u.startsWith('/demo/')) ? u : '');
const vintedUrl = (q: string, max?: number) =>
  `https://www.vinted.fr/catalog?search_text=${encodeURIComponent(q)}${max ? `&price_to=${Math.ceil(max)}` : ''}&order=newest_first`;

/** Shrink a photo before upload: max 1600px JPEG, keeps uploads light on mobile data. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej()), 'image/jpeg', 0.85));
  } catch { return file; }
}
async function uploadImage(file: File): Promise<string> {
  const fd = new FormData();
  fd.append('file', await shrink(file), 'photo.jpg');
  const r = await fetch('/api/upload', { method: 'POST', body: fd });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'upload');
  return (await r.json()).id;
}

/* ---------- little drawings ---------- */
const Flower = ({ size = 28, c1 = 'var(--rose2)', c2 = 'var(--deep)' }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
    {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="20" cy="10" rx="7" ry="9" fill={c1} transform={`rotate(${r} 20 20)`} />)}
    <circle cx="20" cy="20" r="5.5" fill={c2} />
  </svg>
);
const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const ICONS = {
  toi: 'M12 3l2.2 5.3L20 9l-4.3 3.8L17 18.5 12 15.6 7 18.5l1.3-5.7L4 9l5.8-.7z',
  wish: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  inspi: 'M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M15 9h.01',
  bilan: 'M5 20V10M12 20V4M19 20v-7',
};

/* ---------- language ---------- */
function LangSwitch({ lang, onLang }: { lang: Lang; onLang: (l: Lang) => void }) {
  return (
    <div className="langsw" role="group" aria-label="Langue / Language">
      {(['fr', 'en'] as Lang[]).map((l) => <button key={l} type="button" aria-pressed={lang === l} onClick={() => onLang(l)}>{l.toUpperCase()}</button>)}
    </div>
  );
}

/* ---------- gate ---------- */
function Gate({ mode, onOk, lang, onLang }: { mode: 'setup' | 'locked'; onOk: () => void; lang: Lang; onLang: (l: Lang) => void }) {
  const [code, setCode] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  return (
    <div className="gate">
      <LangSwitch lang={lang} onLang={onLang} />
      <form onSubmit={async (e) => {
        e.preventDefault(); setBusy(true); setErr('');
        const r = await fetch('/api/auth', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) });
        setBusy(false);
        if (r.ok) onOk(); else setErr((await r.json().catch(() => ({}))).error || t('Oups, réessaie.', 'Oops, try again.'));
      }}>
        <div><Flower size={48} /></div>
        <h1>{mode === 'setup' ? t('Bienvenue !', 'Welcome!') : t('Coucou toi', 'Hi there')}</h1>
        <p className="muted" style={{ margin: 0 }}>
          {mode === 'setup' ? t('Choisis un code secret pour protéger ton appli. Tu le retaperas seulement sur un nouvel appareil.', 'Choose a secret code to protect your app. You only type it again on a new device.') : t('Entre ton code secret.', 'Enter your secret code.')}
        </p>
        <input type="password" inputMode="text" autoComplete={mode === 'setup' ? 'new-password' : 'current-password'} value={code} onChange={(e) => setCode(e.target.value)} minLength={4} required autoFocus aria-label={t('Code secret', 'Secret code')} />
        {err && <p className="err">{err}</p>}
        <button className="pri" disabled={busy}>{busy ? '…' : mode === 'setup' ? t('Créer mon code', 'Create my code') : t('Entrer', 'Enter')}</button>
      </form>
    </div>
  );
}

/* ---------- app ---------- */
export default function Page() {
  const [lang, setLang] = useState<Lang>('fr');
  setLangGlobal(lang);
  useEffect(() => { const l = initialLang(); setLangGlobal(l); saveLang(l); setLang(l); }, []);
  const onLang = (l: Lang) => { setLangGlobal(l); saveLang(l); setLang(l); };
  const [status, setStatus] = useState<'loading' | 'ok' | 'setup' | 'locked'>('loading');
  useEffect(() => { fetch('/api/auth').then((r) => r.json()).then((d) => setStatus(d.status)).catch(() => setStatus('locked')); }, []);
  if (status === 'loading') return <div className="gate"><Flower size={48} /></div>;
  if (status !== 'ok') return <Gate mode={status} onOk={() => setStatus('ok')} lang={lang} onLang={onLang} />;
  return <App lang={lang} onLang={onLang} />;
}

function App({ lang, onLang }: { lang: Lang; onLang: (l: Lang) => void }) {
  const [s, setS] = useState<State | null>(null);
  const [tab, setTab] = useState<Tab>('wish');
  const [toast, setToast] = useState('');
  const [cat, setCat] = useState('Toutes');
  const [sort, setSort] = useState('prio');
  const [showDone, setShowDone] = useState(false);
  const [edit, setEdit] = useState<Item | null>(null);
  const [buy, setBuy] = useState<Item | null>(null);
  const [scanning, setScanning] = useState<Set<string>>(new Set());
  const [vBusy, setVBusy] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [quiz, setQuiz] = useState<null | 'full' | 'infos'>(null);
  const saveT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef<State | null>(null);

  const say = useCallback((t: string) => { setToast(t); setTimeout(() => setToast((x) => (x === t ? '' : x)), 2800); }, []);

  useEffect(() => {
    fetch('/api/state', { cache: 'no-store' }).then((r) => r.json()).then((d: State) => {
      setS(d); latest.current = d;
      setTab(d.recos?.picks.length ? 'toi' : 'wish');
    }).catch(() => say(t('Impossible de charger tes données.', 'Could not load your data.')));
  }, [say]);

  /** Apply a change locally, then save (debounced). withRecos also sends the recommendations. */
  const update = useCallback((fn: (d: State) => State, withRecos = false) => {
    setS((prev) => {
      if (!prev) return prev;
      const next = fn(prev); latest.current = next;
      if (saveT.current) clearTimeout(saveT.current);
      saveT.current = setTimeout(async () => {
        const d = latest.current!; const { recos, ...rest } = d;
        const r = await fetch('/api/state', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(withRecos ? d : rest) }).catch(() => null);
        if (!r?.ok) say(t('Pas pu enregistrer, vérifie ta connexion.', 'Could not save, check your connection.'));
        void recos;
      }, 350);
      return next;
    });
  }, [say]);

  const money = useMemo(() => {
    if (!s) return null;
    const m = mk(); const bought = s.items.filter((i) => i.bought && mk(i.boughtAt) === m);
    const spent = bought.reduce((a, i) => a + num(i.paid), 0);
    const todo = s.items.filter((i) => !i.bought);
    const must = todo.filter((i) => i.prio === 1).reduce((a, i) => a + num(i.price), 0);
    return { spent, must, all: todo.reduce((a, i) => a + num(i.price), 0), left: num(s.budget) - spent, bought, todo };
  }, [s]);

  // paste screenshots anywhere
  useEffect(() => {
    const h = (e: ClipboardEvent) => {
      const fs = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith('image/'));
      if (fs.length) { setTab('inspi'); addPins(fs); }
    };
    window.addEventListener('paste', h); return () => window.removeEventListener('paste', h);
  });

  // A link shared from another app (Android Share menu), or the return from Pinterest
  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    if (!s) return;
    let shared: string | null = null;
    try { shared = sessionStorage.getItem('lookbook-share'); sessionStorage.removeItem('lookbook-share'); } catch {}
    if (shared) { setTab('inspi'); addLink(shared); }
    const q = new URLSearchParams(location.search).get('pinterest');
    if (q) { setTab('inspi'); say(q === 'ok' ? t('Pinterest est connecté ✿', 'Pinterest is connected ✿') : t("La connexion à Pinterest n'a pas abouti.", 'The Pinterest connection did not go through.')); history.replaceState(null, '', '/'); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!s]);

  if (!s || !money) return <div className="gate"><Flower size={48} /></div>;

  async function addPins(files: File[]) {
    const imgs = files.filter((f) => f.type.startsWith('image/'));
    if (!imgs.length) return;
    setUploading((n) => n + imgs.length);
    for (const f of imgs) {
      try {
        const imgId = await uploadImage(f);
        update((d) => ({ ...d, pins: [{ id: nid(), imgId, at: Date.now(), analysis: null }, ...d.pins] }));
      } catch { say(t("Une image n'a pas pu être ajoutée.", 'An image could not be added.')); }
      setUploading((n) => n - 1);
    }
  }
  async function addLink(url: string) {
    setUploading((n) => n + 1);
    try {
      const r = await fetch('/api/link', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { say(d.error || t("Ce lien n'a pas pu être ajouté.", 'This link could not be added.')); return; }
      const pin: Pin = { id: nid(), imgId: d.imgId, at: Date.now(), analysis: null, source: d.source, link: d.link, title: d.title || null };
      update((x) => ({ ...x, pins: [pin, ...x.pins] }));
      say(d.source === 'tiktok' ? t('Vidéo TikTok ajoutée ✿', 'TikTok video added ✿') : t('Épingle ajoutée ✿', 'Pin added ✿'));
      scan(pin);
    } finally { setUploading((n) => n - 1); }
  }
  function addImported(list: { imgId: string; link: string; title: string }[]) {
    const pins: Pin[] = list.map((x, i) => ({ id: nid(), imgId: x.imgId, at: Date.now() - i, analysis: null, source: 'pinterest', link: x.link, title: x.title || null }));
    update((x) => ({ ...x, pins: [...pins, ...x.pins] }));
    say(pins.length ? t(`${pins.length} épingle${pins.length > 1 ? 's' : ''} importée${pins.length > 1 ? 's' : ''} ✿ Touche « Repérer les pièces » sur celles qui t'intéressent.`, `${pins.length} pin${pins.length > 1 ? 's' : ''} imported ✿ Tap “Spot the pieces” on the ones you like.`) : t('Rien de nouveau dans ce tableau.', 'Nothing new on this board.'));
  }
  async function scan(p: Pin) {
    setScanning((x) => new Set(x).add(p.id));
    const r = await fetch('/api/analyze', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ imgId: p.imgId }) }).catch(() => null);
    setScanning((x) => { const y = new Set(x); y.delete(p.id); return y; });
    if (!r?.ok) { say((await r?.json().catch(() => ({})))?.error || t("L'analyse a échoué.", 'The analysis failed.')); return; }
    const a = await r.json();
    update((d) => ({ ...d, pins: d.pins.map((x) => (x.id === p.id ? { ...x, analysis: a } : x)) }));
  }
  async function veille() {
    setVBusy(true);
    const r = await fetch('/api/recommend', { method: 'POST' }).catch(() => null);
    setVBusy(false);
    if (!r?.ok) { say((await r?.json().catch(() => ({})))?.error || t('La recherche a échoué.', 'The search failed.')); return; }
    const recos = await r.json();
    setS((d) => (d ? { ...d, recos } : d)); if (latest.current) latest.current = { ...latest.current, recos };
    say(recos.picks.length ? t(`${recos.picks.length} trouvailles pour toi ✿`, `${recos.picks.length} finds for you ✿`) : t('Rien trouvé cette fois, réessaie plus tard.', 'Nothing found this time, try again later.'));
  }
  const addItem = (it: Partial<Item>) => update((d) => ({
    ...d, items: [...d.items, { id: nid(), name: 'Envie', cat: 'Autre', price: 0, prio: 2, at: Date.now(), bought: false, ...it } as Item],
  }));
  /** Teach the taste memory from one gesture on a piece. */
  const teach = (fs: string[], g: Gesture) => update((d) => {
    const t = decay(d.taste || EMPTY_TASTE);
    return { ...d, taste: learn(t, prior(d.profile, t, d.trends?.tags || []), fs, g) };
  });
  const setTaste = (fn: (t: Taste) => Taste) => update((d) => ({ ...d, taste: fn(decay(d.taste || EMPTY_TASTE)) }));
  const pickFeats = (p: Pick) => feats(p.tags, p.cat, p.price);
  /** Interleaving test: credit the ranking that brought this piece. */
  const recordAb = (team: 'a' | 'b', win: boolean) => update((d) => {
    const ab = d.ab || { ...EMPTY_AB, since: Date.now() };
    const next = { ...ab[team], [win ? 'win' : 'loss']: ab[team][win ? 'win' : 'loss'] + 1 };
    return { ...d, ab: { ...ab, since: ab.since || Date.now(), [team]: next } };
  });
  const setAb = (fn: (ab: AB) => AB) => update((d) => ({ ...d, ab: fn(d.ab || { ...EMPTY_AB, since: Date.now() }) }));
  const takePick = (p: Pick) => {
    teach(pickFeats(p), 'wish');
    addItem({ name: p.name, cat: p.cat, price: p.price, url: p.url, query: p.query, imgUrl: p.img || null, tags: p.tags || null });
    update((d) => ({ ...d, recos: d.recos ? { ...d.recos, picks: d.recos.picks.filter((x) => x.id !== p.id) } : null }), true);
    say(t('Ajouté à ta wishlist', 'Added to your wishlist'));
  };
  const lovePick = (p: Pick) => { teach(pickFeats(p), s?.loved.includes(p.name) ? 'unlove' : 'love'); lovePickRaw(p); };
  const lovePickRaw = (p: Pick) => update((d) => ({
    ...d, loved: d.loved.includes(p.name) ? d.loved.filter((x) => x !== p.name) : [...d.loved, p.name],
  }));
  async function checkNow() {
    say(t('Je vérifie les prix…', 'Checking prices…'));
    const r = await fetch('/api/prices', { method: 'POST' }).catch(() => null);
    if (!r?.ok) { say(t('La vérification a échoué.', 'The check failed.')); return; }
    const d = await r.json();
    const fresh: State = await fetch('/api/state', { cache: 'no-store' }).then((x) => x.json());
    setS(fresh); latest.current = fresh;
    say(d.checked ? t(`${d.read} prix lus sur ${d.checked} lien${d.checked > 1 ? 's' : ''}${d.drops ? ` · ${d.drops} en baisse !` : ''}`, `${d.read} prices read from ${d.checked} link${d.checked > 1 ? 's' : ''}${d.drops ? ` · ${d.drops} dropped!` : ''}`) : t('Ajoute des liens à tes envies pour suivre leur prix.', 'Add links to your wishlist items to track their prices.'));
  }
  const dismissPick = (p: Pick) => { teach(pickFeats(p), 'dismiss'); dismissPickRaw(p); };
  const dismissPickRaw = (p: Pick) => update((d) => ({
    ...d, dismissed: [...d.dismissed, p.name], recos: d.recos ? { ...d.recos, picks: d.recos.picks.filter((x) => x.id !== p.id) } : null,
  }), true);

  const b = num(s.budget) || 1;
  const now = new Date();

  return (
    <>
      <header className="top">
        <svg className="blob" style={{ right: -60, top: -80 }} width="320" height="260" viewBox="0 0 320 260" aria-hidden="true">
          <path d="M70 40c50-50 150-30 200 20s40 140-30 170-170 20-210-40S20 90 70 40z" fill="var(--lav)" />
        </svg>
        <svg className="blob" style={{ left: -90, top: 40 }} width="220" height="200" viewBox="0 0 220 200" aria-hidden="true">
          <path d="M40 30c40-40 120-20 150 30s0 120-60 130S0 150 10 100s-10-30 30-70z" fill="var(--rose)" />
        </svg>
        <div className="wrap">
          <div className="hello">
            <div>
              <h1>Lookbook AI</h1>
              <p className="muted">{t('Ta wishlist glow-up, tes inspis et ton budget, au même endroit.', 'Your glow-up wishlist, inspiration and budget, in one place.')}</p>
            </div>
            <div className="hello-r"><LangSwitch lang={lang} onLang={(l) => { onLang(l); update((d) => ({ ...d, lang: l })); }} /><Flower size={44} /></div>
          </div>
          <section className="budget" aria-label={t('Budget du mois', 'Monthly budget')}>
            <div>
              <div className="small muted">{t('Il te reste en', 'Left to spend in')} {monthName(now.getMonth())}</div>
              <div className={`big ${money.left < 0 ? 'neg' : ''}`}>{eur(money.left)}</div>
            </div>
            <label className="bedit">{t('Budget du mois', 'Monthly budget')}
              <input type="number" min={0} step={10} inputMode="decimal" defaultValue={s.budget}
                onBlur={(e) => { const v = num(e.target.value); if (v !== s.budget) update((d) => ({ ...d, budget: v })); }} /> €
            </label>
            <div className="bar" role="img" aria-label={t(`Dépensé ${eur(money.spent)} sur ${eur(s.budget)}`, `Spent ${eur(money.spent)} of ${eur(s.budget)}`)}>
              <i className="s" style={{ width: `${Math.min(100, (money.spent / b) * 100)}%` }} />
              <i className="m" style={{ width: `${Math.min(100 - Math.min(100, (money.spent / b) * 100), (money.must / b) * 100)}%` }} />
            </div>
            <div className="legend">
              <span>{t('Dépensé', 'Spent')} <b>{eur(money.spent)}</b></span>
              <span>{t('Indispensables prévus', 'Planned must-haves')} <b>{eur(money.must)}</b></span>
              <span>{t('Wishlist entière', 'Whole wishlist')} <b>{eur(money.all)}</b></span>
            </div>
            {money.left >= 0 && money.must > money.left && <p className="warn">{t(`Tes indispensables dépassent ce qu'il te reste de ${eur(money.must - money.left)}.`, `Your must-haves are ${eur(money.must - money.left)} over what you have left.`)}</p>}
          </section>
        </div>
      </header>

      <main className="wrap">
        {tab === 'toi' && <ForYou s={s} left={money.left} busy={vBusy} onRun={veille} onTake={takePick} onDismiss={dismissPick} onLove={lovePick} onQuiz={setQuiz} say={say}
          onTeach={teach} onTaste={setTaste} onAb={recordAb} onSetAb={setAb} />}
        {tab === 'wish' && (
          <Wish s={s} left={money.left} onCheck={checkNow} onSeenDrop={(i) => update((d) => ({ ...d, items: d.items.map((x) => (x.id === i.id ? { ...x, drop: null } : x)) }))} cat={cat} setCat={setCat} sort={sort} setSort={setSort} showDone={showDone} setShowDone={setShowDone}
            onNew={() => setEdit({ id: '', name: '', cat: 'Vêtements', price: 0, prio: 2, at: 0 })} onEdit={setEdit} onBuy={setBuy}
            onUnbuy={(i) => update((d) => ({ ...d, items: d.items.map((x) => (x.id === i.id ? { ...x, bought: false, paid: null, boughtAt: null, where: null } : x)) }))}
            onDel={(i) => update((d) => ({ ...d, items: d.items.filter((x) => x.id !== i.id) }))} />
        )}
        {tab === 'inspi' && (
          <Inspi s={s} uploading={uploading} scanning={scanning} onFiles={addPins} onScan={scan} onLink={addLink} onImported={addImported} say={say}
            onTake={(p, k) => { const x = p.analysis!.pieces[k]; addItem({ name: x.name, cat: x.cat, price: x.vinted || x.neuf, query: x.query, imgId: p.imgId }); say(t(`${x.name} ajouté à ta wishlist`, `${x.name} added to your wishlist`)); }}
            onDel={(p) => update((d) => ({ ...d, pins: d.pins.filter((x) => x.id !== p.id) }))} />
        )}
        {tab === 'bilan' && <Bilan s={s} money={money} />}
        {tab === 'bilan' && <p style={{ textAlign: 'center', marginTop: 28, fontSize: 14, color: 'var(--soft)' }}><a href="/donnees.html">{t('Données et mentions légales', 'Data and legal notice')}</a></p>}
      </main>

      <nav className="nav" aria-label="Sections">
        {([['toi', t('Pour toi', 'For you')], ['wish', 'Wishlist'], ['inspi', t('Inspis', 'Inspo')], ['bilan', 'Budget']] as [Tab, string][]).map(([k, l]) => (
          <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => { setTab(k); window.scrollTo({ top: 0 }); }}>
            <Icon d={ICONS[k]} />{l}
          </button>
        ))}
      </nav>

      {quiz && <Quiz profile={s.profile} startAtInfos={quiz === 'infos'} onClose={() => setQuiz(null)} onDone={(p) => {
        update((d) => ({ ...d, profile: p })); setQuiz(null); setTab('toi'); say(t('Ton profil style est prêt ✿', 'Your style profile is ready ✿'));
      }} />}
      {edit && <EditDialog item={edit} brandSizes={s.profile?.brandSizes || []} onClose={() => setEdit(null)} onSave={async (it, file) => {
        let imgId = it.imgId || null;
        if (file) { try { imgId = await uploadImage(file); } catch { say(t("La photo n'a pas pu être ajoutée.", 'The photo could not be added.')); } }
        if (it.id) update((d) => ({ ...d, items: d.items.map((x) => (x.id === it.id ? { ...it, imgId } : x)) }));
        else addItem({ ...it, id: nid(), imgId, at: Date.now() });
        setEdit(null); say(it.id ? t('Modifiée', 'Updated') : t('Ajoutée à ta wishlist', 'Added to your wishlist'));
      }} />}
      {buy && <BuyDialog item={buy} onClose={() => setBuy(null)} onSave={(paid, where) => {
        if (buy.tags) teach(feats(buy.tags, buy.cat, paid || buy.price), 'buy');
        update((d) => ({ ...d, items: d.items.map((x) => (x.id === buy.id ? { ...x, bought: true, paid, where, boughtAt: Date.now() } : x)) }));
        setBuy(null); say(t('Bien joué ✿ Ton budget est à jour.', 'Nice ✿ Your budget is up to date.'));
      }} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}

/* ---------- Pour toi ---------- */
/** Small seeded random generator, so the discovery slot does not change on every render. */
const seeded = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const REASONS = (): [string, string][] => [['marque', t('La marque', 'The brand')], ['matiere', t('La matière', 'The material')], ['couleur', t('La couleur', 'The colour')], ['style', t('Le style', 'The style')], ['prix', t('Le prix', 'The price')]];

function ForYou({ s, left, busy, onRun, onTake, onDismiss, onLove, onQuiz, say, onTeach, onTaste, onAb, onSetAb }: {
  s: State; left: number; busy: boolean; onRun: () => void; onTake: (p: Pick) => void; onDismiss: (p: Pick) => void;
  onLove: (p: Pick) => void; onQuiz: (m: 'full' | 'infos') => void; say: (t: string) => void;
  onTeach: (fs: string[], g: Gesture) => void; onTaste: (fn: (t: Taste) => Taste) => void;
  onAb: (team: 'a' | 'b', win: boolean) => void; onSetAb: (fn: (ab: AB) => AB) => void;
}) {
  const r = s.recos;
  const taste = useMemo(() => decay(s.taste || EMPTY_TASTE), [s.taste]);
  const trends = useMemo(() => s.trends?.tags || [], [s.trends]);
  const pr = useMemo(() => prior(s.profile, taste, trends), [s.profile, taste, trends]);
  const fsOf = (p: Pick) => feats(p.tags, p.cat, p.price);
  // Ranked again after every gesture: 4 best matches + 1 discovery, with style variety.
  const ab = s.ab || EMPTY_AB;
  const ranked = useMemo(() => {
    if (!r) return [];
    const rnd = seeded(r.at + taste.n);
    const base = rank(r.picks, fsOf, (p) => p.price, { pr, taste, trends, left, rnd });
    if (!ab.on) return base.map((x) => ({ ...x, team: null as 'a' | 'b' | null }));
    // Interleaving: the old ranking (quiz only, no memory, no trends) and the new one each fill half of the
    // sure slots; the discovery stays apart. Gestures credit the ranking that brought the piece.
    const disc = base.find((x) => x.discovery);
    const all = r.picks.length;
    const t0 = { ...EMPTY_TASTE, fixed: taste.fixed };
    const listA = rank(r.picks, fsOf, (p) => p.price, { pr: prior(s.profile, t0, []), taste: t0, trends: [], left, show: all, rnd }).map((x) => x.item);
    const fullB = rank(r.picks, fsOf, (p) => p.price, { pr, taste, trends, left, show: all, rnd });
    const why = new Map(fullB.map((x) => [x.item.id, x.why]));
    const notDisc = (l: Pick[]) => l.filter((p) => p.id !== disc?.item.id);
    const mixed = interleave(notDisc(listA), notDisc(fullB.map((x) => x.item)), disc ? 4 : 5, (p) => p.id, rnd)
      .map(({ item, team }) => ({ item, team: team as 'a' | 'b' | null, score: 0, discovery: false, why: why.get(item.id) || [] }));
    return disc ? [...mixed, { ...disc, team: null }] : mixed;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r, pr, taste, left, ab.on]);
  const reserve = r ? r.picks.filter((p) => !fsOf(p).some((f) => nevers(taste).has(f))).length - ranked.length : 0;
  const [refus, setRefus] = useState<{ name: string; fs: string[] } | null>(null);
  useEffect(() => { if (!refus) return; const t = setTimeout(() => setRefus(null), 9000); return () => clearTimeout(t); }, [refus]);
  const empty = !s.pins.length && !s.items.length && !s.profile;
  return (
    <>
      <div className="head">
        <div>
          <h2>{t('Ta sélection', 'Your picks')}</h2>
          <p className="small muted" style={{ margin: '4px 0 0' }}>
            {r ? `${r.auto ? t('Sélection automatique', 'Automatic picks') : t('Demandée', 'Requested')} ${t('le', 'on')} ${new Date(r.at).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' })}. ` : ''}
            {t('Nouvelle sélection automatique chaque lundi matin.', 'New automatic picks every Monday morning.')}
          </p>
        </div>
        <button className="pri" onClick={onRun} disabled={busy || empty}>{busy ? t('Je cherche…', 'Searching…') : t('Recommande-moi', 'Recommend me')}</button>
      </div>
      <StyleCard p={s.profile} onQuiz={onQuiz} />
      <Brain s={s} pr={pr} taste={taste} onTaste={onTaste} say={say} ab={ab} onSetAb={onSetAb} />
      {busy && <div className="loading"><div className="dots"><i /><i /><i /></div><div>{t('Je regarde tes inspis et je fouille les boutiques. Ça prend en général une à deux minutes.', 'Looking at your inspiration and searching the shops. This usually takes one to two minutes.')}</div></div>}
      {empty ? (
        <div className="empty"><Flower size={40} /><p><b>{t('Je ne te connais pas encore assez.', "I don't know you well enough yet.")}</b></p><p className="muted">{t('Fais le quiz de style juste au-dessus, ou ajoute des captures dans Inspis, puis demande-moi une sélection.', 'Take the style quiz just above, or add screenshots in Inspo, then ask me for picks.')}</p></div>
      ) : r ? (
        <>
          {r.resume && <div className="reco-intro"><h3>{t("Ce que j'ai compris de ton style", 'What I understood of your style')}</h3><p>{r.resume}</p></div>}
          {refus && (
            <div className="refus" role="status">
              <span className="small"><b>« {refus.name} »</b> : {t('plutôt à cause de…', 'mostly because of…')}</span>
              <div className="acts">
                {REASONS().filter(([g]) => refus.fs.some((f) => group(f) === g)).map(([g, l]) => (
                  <button key={g} className="lav" onClick={() => { onTeach(refus.fs.filter((f) => group(f) === g), 'reason'); setRefus(null); say(t('Noté, je retiens ça.', "Got it, I'll remember that.")); }}>{l}</button>
                ))}
                <button className="ghost" onClick={() => setRefus(null)}>{t('Je ne sais pas', "I don't know")}</button>
              </div>
            </div>
          )}
          {ranked.length ? (
            <div className="grid">
              {ranked.map(({ item: p, discovery, why, team }) => (
                <article className={`card reco ${s.loved.includes(p.name) ? 'loved' : ''} ${discovery ? 'disc' : ''}`} key={p.id}>
                  {discovery && <span className="badge-disc">{t('Découverte', 'Discovery')}</span>}
                  {safeUrl(p.img || '') && <div className="ph"><img src={safeUrl(p.img || '')} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => { (e.currentTarget.parentElement as HTMLElement).style.display = 'none'; }} /></div>}
                  <div className="cb">
                    <span className="shop">{p.shop}</span>
                    <span className="nm">{p.name}</span>
                    <span className="price">{eur(p.price)}</span>
                    <span className={`fit ${p.price <= left ? 'ok' : 'ko'}`}>{p.price <= left ? t('Rentre dans ton budget', 'Fits your budget') : t(`Dépasse de ${eur(p.price - left)}`, `${eur(p.price - left)} over budget`)}</span>
                    <span className="why">{p.why}</span>
                    {!!why.length && <span className="because small">{t('Pourquoi cette pièce\u00a0?', 'Why this piece?')} {why.join(' · ')}</span>}
                    <div className="acts">
                      {safeUrl(p.url) && <a href={safeUrl(p.url)} target="_blank" rel="noopener noreferrer" onClick={() => onTeach(fsOf(p), 'click')}>{t('Voir', 'View')}</a>}
                      <a href={vintedUrl(p.query, p.price)} target="_blank" rel="noopener noreferrer">{t('Sur Vinted', 'On Vinted')}</a>
                      <button className={s.loved.includes(p.name) ? 'pri' : 'lav'} aria-pressed={s.loved.includes(p.name)} onClick={() => { if (team && !s.loved.includes(p.name)) onAb(team, true); onLove(p); }}>{s.loved.includes(p.name) ? t('♥ Adoré', '♥ Loved') : t("♡ J'adore", '♡ Love it')}</button>
                      <button onClick={() => { if (team) onAb(team, true); onTake(p); }}>+ Wishlist</button>
                      <button className="ghost" onClick={() => { if (team) onAb(team, false); onDismiss(p); if (p.tags) setRefus({ name: p.name, fs: fsOf(p) }); }}>{t('Pas pour moi', 'Not for me')}</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : <div className="empty"><p>{t('Tu as tout trié ! Demande une nouvelle sélection quand tu veux.', "You've sorted everything! Ask for new picks whenever you like.")}</p></div>}
          {reserve > 0 && <p className="small muted" style={{ marginTop: 12 }}>{t(`${reserve} autre${reserve > 1 ? 's' : ''} pièce${reserve > 1 ? 's' : ''} en réserve : elles arrivent quand tu tries celles-ci.`, `${reserve} more piece${reserve > 1 ? 's' : ''} in reserve: they come in as you sort these.`)}</p>}
          <p className="small muted" style={{ marginTop: 16 }}>{t("Chaque geste (J'adore, Pas pour moi, Wishlist, Voir) apprend tes goûts et reclasse la sélection aussitôt. Les prix et les stocks viennent des boutiques au moment de la recherche : vérifie sur la page avant d'acheter.", 'Every gesture (Love it, Not for me, Wishlist, View) teaches your taste and re-ranks the picks at once. Prices and stock come from the shops at search time: check the page before buying.')}</p>
        </>
      ) : <div className="empty"><Flower size={40} /><p><b>{t('Pas encore de sélection.', 'No picks yet.')}</b></p><p className="muted">{t('Appuie sur « Recommande-moi » : je cherche des articles réels qui collent à tes inspis et à ton budget.', 'Tap “Recommend me”: I look for real items that match your inspiration and your budget.')}</p></div>}
      <Notifs say={say} />
    </>
  );
}

/* ---------- Test par entrelacement ---------- */
const AB_TARGET = 200;
function AbPanel({ ab, onSetAb }: { ab: AB; onSetAb: (fn: (ab: AB) => AB) => void }) {
  const wa = ab.a.win, wb = ab.b.win, n = wa + wb;
  const p = signTest(wb, wa);
  const share = n ? Math.round((wb / n) * 100) : 0;
  const pf = (d: number) => t(p.toFixed(d).replace('.', ','), p.toFixed(d));
  const verdict = n < 30 ? t(`Encore ${30 - n} choix avant une première lecture.`, `${30 - n} more choices before a first reading.`)
    : p < 0.05 ? (wb > wa ? t(`La nouvelle version gagne : ${share} % de tes choix (p = ${pf(3)}).`, `The new version wins: ${share}% of your choices (p = ${pf(3)}).`) : t(`L'ancienne version gagne : ${100 - share} % de tes choix (p = ${pf(3)}).`, `The old version wins: ${100 - share}% of your choices (p = ${pf(3)}).`))
    : t(`Pas encore de différence nette (${share} % pour la nouvelle, p = ${pf(2)}).`, `No clear difference yet (${share}% for the new one, p = ${pf(2)}).`);
  return (
    <div className="brain-row ab">
      <b className="small">{t('Test en cours : ancienne ou nouvelle façon de choisir ?', 'Test running: old or new way of choosing?')}</b>
      <p className="small" style={{ margin: 0 }}>{t("Ta sélection mélange, sans te le dire, des pièces choisies par l'ancienne méthode (ton quiz seul) et par ta mémoire de goût. Chaque J'adore ou ajout compte pour celle qui a proposé la pièce.", 'Your picks quietly mix pieces chosen by the old method (your quiz only) and by your taste memory. Each Love it or add counts for the one that suggested the piece.')}</p>
      <div className="abbar" role="img" aria-label={t(`Nouvelle version ${wb} choix, ancienne ${wa}`, `New version ${wb} choices, old ${wa}`)}><i style={{ width: `${n ? (wb / n) * 100 : 50}%` }} /></div>
      <p className="small" style={{ margin: 0 }}><b>{t('Nouvelle :', 'New:')} {wb}</b> {t('choix', 'choices')} · <b>{t('Ancienne :', 'Old:')} {wa}</b> {t('choix', 'choices')} · {t('refus', 'refusals')} {ab.b.loss} / {ab.a.loss} · {t(`${n} sur ~${AB_TARGET} pour trancher`, `${n} of ~${AB_TARGET} to decide`)}</p>
      <p className="small" style={{ margin: 0 }}>{verdict}</p>
      <div className="acts">
        <button className="ghost" onClick={() => onSetAb((x) => ({ ...x, on: !x.on }))}>{ab.on ? t('Mettre le test en pause', 'Pause the test') : t('Reprendre le test', 'Resume the test')}</button>
        {n > 0 && <button className="ghost" onClick={() => onSetAb((x) => ({ ...EMPTY_AB, on: x.on, since: Date.now() }))}>{t('Remettre à zéro', 'Reset')}</button>}
      </div>
    </div>
  );
}

/* ---------- Mon second cerveau ---------- */
function Brain({ s, pr, taste, onTaste, say, ab, onSetAb }: { s: State; pr: Record<string, number>; taste: Taste; onTaste: (fn: (t: Taste) => Taste) => void; say: (t: string) => void; ab: AB; onSetAb: (fn: (ab: AB) => AB) => void }) {
  const [armed, setArmed] = useState(false);
  const { likes, dislikes } = summary(pr, taste, 8);
  // "Forget": the tag goes back to neutral (its explicit choice removed, its learnt weight cancelled).
  const forget = (f: string) => onTaste((t) => {
    const base = (pr[f] || 0) - (t.fixed[f] || 0) * 1.5;
    const fixed = { ...t.fixed }; delete fixed[f];
    return { ...t, d: { ...t.d, [f]: -base }, fixed };
  });
  const cycle = (f: string) => onTaste((t) => {
    const cur = t.fixed[f]; const fixed = { ...t.fixed };
    if (!cur) fixed[f] = 1; else if (cur === 1) fixed[f] = -1; else delete fixed[f];
    return { ...t, fixed };
  });
  const exportData = () => {
    const blob = new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = t('lookbook-ai-mes-donnees.json', 'lookbook-ai-my-data.json'); a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const nice = pretty;
  return (
    <details className="reco-intro brain">
      <summary><h3>{t('Mon second cerveau', 'My second brain')}</h3><span className="small muted">{taste.n ? t(`${taste.n} geste${taste.n > 1 ? 's' : ''} appris`, `${taste.n} gesture${taste.n > 1 ? 's' : ''} learnt`) : t('ce que j’apprends de toi', 'what I learn about you')}</span></summary>
      <p className="small">{t("J'apprends de chacun de tes gestes. Retire ce qui est faux d'une touche.", 'I learn from each of your gestures. Remove anything wrong with one tap.')}</p>
      <div className="brain-row"><b className="small">{t('Tu aimes', 'You like')}</b>
        <div className="tags">{likes.length ? likes.map((x) => <button key={x.f} className="chip chip-yes" onClick={() => forget(x.f)} aria-label={t(`Oublier ${pretty(x.f)}`, `Forget ${pretty(x.f)}`)}>{nice(x.f)} ✕</button>) : <span className="small muted">{t('Pas encore assez de gestes.', 'Not enough gestures yet.')}</span>}</div></div>
      <div className="brain-row"><b className="small">{t('Tu évites', 'You avoid')}</b>
        <div className="tags">{dislikes.length ? dislikes.map((x) => <button key={x.f} className="chip chip-no" onClick={() => forget(x.f)} aria-label={t(`Oublier ${pretty(x.f)}`, `Forget ${pretty(x.f)}`)}>{nice(x.f)} ✕</button>) : <span className="small muted">{t('Rien pour l’instant.', 'Nothing yet.')}</span>}</div></div>
      <div className="brain-row"><b className="small">{t('Matières', 'Materials')}</b> <span className="small muted">{t('touche : toujours, puis jamais, puis neutre', 'tap: always, then never, then neutral')}</span>
        <div className="tags">{MATERIALS.map((m) => { const f = `matiere:${label(feats({ materials: [m] }, '', 0)[0])}`; const v = taste.fixed[f]; return (
          <button key={m} className={`chip ${v === 1 ? 'chip-yes' : v === -1 ? 'chip-no' : ''}`} aria-pressed={!!v} onClick={() => cycle(f)}>{v === 1 ? '♥ ' : v === -1 ? '✕ ' : ''}{tw(m)}</button>); })}</div></div>
      <div className="brain-row">
        <label className="small"><b>{t("Tranche d'âge", 'Age bracket')}</b> {t('(facultatif)', '(optional)')}
          <select value={taste.age || ''} onChange={(e) => onTaste((t) => ({ ...t, age: e.target.value || null }))}>
            <option value="">{t('Je préfère ne pas dire', "I'd rather not say")}</option>{AGES.map((a) => <option key={a} value={a}>{a} {t('ans', 'years')}</option>)}
          </select>
        </label>
        <label className="small check"><input type="checkbox" checked={taste.gen} disabled={!taste.age} onChange={(e) => onTaste((t) => ({ ...t, gen: e.target.checked }))} /> {t('Partir des tendances de ma génération', "Start from my generation's trends")}</label>
        <p className="small muted">{t("Ton âge n'est jamais deviné. Tes données ne sont ni partagées ni revendues.", 'Your age is never guessed. Your data is never shared or sold.')}</p>
      </div>
      <AbPanel ab={ab} onSetAb={onSetAb} />
      <div className="acts">
        <button onClick={exportData}>{t('Exporter mes données', 'Export my data')}</button>
        <button className={armed ? 'pri' : 'ghost'} onClick={() => {
          if (!armed) { setArmed(true); setTimeout(() => setArmed(false), 4000); return; }
          onTaste((t) => ({ ...EMPTY_TASTE, age: t.age, gen: t.gen })); setArmed(false); say(t('Mémoire effacée.', 'Memory erased.'));
        }}>{armed ? t('Confirmer l’effacement', 'Confirm erase') : t('Effacer ma mémoire', 'Erase my memory')}</button>
      </div>
    </details>
  );
}

function StyleCard({ p, onQuiz }: { p: Profile | null; onQuiz: (m: 'full' | 'infos') => void }) {
  if (!p) return (
    <div className="reco-intro quiz-invite">
      <h3>{t('Apprends-moi ton style', 'Teach me your style')}</h3>
      <p>{t("Un petit quiz en 7 étapes : des styles, des looks, des marques. Les vignettes s'affinent à chaque choix. Ça prend deux minutes.", 'A short 7-step quiz: styles, looks, brands. The tiles refine with each choice. It takes two minutes.')}</p>
      <button className="pri" style={{ marginTop: 12 }} onClick={() => onQuiz('full')}>{t('Commencer le quiz', 'Start the quiz')}</button>
    </div>
  );
  return (
    <section className="reco-intro profile">
      <div className="row"><h3>{t('Mon profil style', 'My style profile')}</h3><Flower size={26} /></div>
      <p>{p.resume}</p>
      {!!p.keywords.length && <div className="tags">{p.keywords.map((k) => <span key={k} className="pill">{k}</span>)}</div>}
      {!!p.brands.length && <p className="small"><b>{t('Marques :', 'Brands:')}</b> {p.brands.join(', ')}</p>}
      <p className="small">
        <b>{t('Tailles :', 'Sizes:')}</b> {t('haut', 'top')} {p.sizes.haut || '—'} · {t('bas', 'bottom')} {p.sizes.bas || '—'} · {t('pointure', 'shoes')} {p.sizes.chaussures || '—'}
        {p.brandSizes.length ? ` · ${p.brandSizes.map((b) => `${b.brand} ${b.size}`).join(', ')}` : ''}
        {p.maxPiece ? t(` · max ${eur(p.maxPiece)} par pièce`, ` · max ${eur(p.maxPiece)} per piece`) : ''}
      </p>
      <div className="acts"><button onClick={() => onQuiz('infos')}>{t('Modifier mes infos', 'Edit my details')}</button><button className="ghost" onClick={() => onQuiz('full')}>{t('Refaire le quiz', 'Retake the quiz')}</button></div>
    </section>
  );
}

function Notifs({ say }: { say: (t: string) => void }) {
  const [state, setState] = useState<'idle' | 'on' | 'busy'>('idle');
  const demo = typeof window !== 'undefined' && !!(window as unknown as { __demo?: boolean }).__demo;
  const supported = !demo && typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const ios = typeof navigator !== 'undefined' && /iPhone|iPad/.test(navigator.userAgent);
  const standalone = typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)').matches;
  useEffect(() => {
    if (!supported) return;
    navigator.serviceWorker.getRegistration('/').then((r) => r?.pushManager.getSubscription()).then((sub) => { if (sub && Notification.permission === 'granted') setState('on'); }).catch(() => {});
  }, [supported]);
  async function enable() {
    setState('busy');
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      if ((await Notification.requestPermission()) !== 'granted') { setState('idle'); say(t('Notifications refusées dans les réglages.', 'Notifications are blocked in your settings.')); return; }
      const { publicKey } = await fetch('/api/push').then((r) => r.json());
      const raw = atob(publicKey.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (publicKey.length % 4)) % 4));
      const key = Uint8Array.from(raw, (c) => c.charCodeAt(0));
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      const r = await fetch('/api/push', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ subscription: sub.toJSON() }) });
      if (!r.ok) throw new Error();
      setState('on');
      await fetch('/api/push', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ test: true }) });
    } catch { setState('idle'); say(t("Impossible d'activer les notifications ici.", 'Notifications cannot be turned on here.')); }
  }
  return (
    <section className="panel notifs">
      <h3>Notifications</h3>
      {state === 'on' ? <p className="small">{t('Activées ✿ Je te préviens le lundi quand ta sélection est prête, et quand un article de ta wishlist baisse de prix.', "On ✿ I'll tell you on Monday when your picks are ready, and when a wishlist item drops in price.")}</p>
        : demo ? <p className="small muted">{t('Les notifications sont désactivées dans la démo.', 'Notifications are turned off in the demo.')}</p>
        : ios && !standalone ? <p className="small">{t("Sur iPhone, ajoute d'abord l'appli à ton écran d'accueil (bouton Partager, puis « Sur l'écran d'accueil »), ouvre-la depuis l'icône, puis reviens ici.", 'On iPhone, first add the app to your home screen (Share button, then “Add to Home Screen”), open it from the icon, then come back here.')}</p>
        : !supported ? <p className="small muted">{t('Ce navigateur ne gère pas les notifications.', "This browser doesn't support notifications.")}</p>
        : <><p className="small">{t('Reçois un message le lundi quand ta sélection est prête, et quand un article de ta wishlist baisse de prix.', 'Get a message on Monday when your picks are ready, and when a wishlist item drops in price.')}</p>
          <button className="pri" onClick={enable} disabled={state === 'busy'}>{state === 'busy' ? '…' : t('Activer les notifications', 'Turn on notifications')}</button></>}
    </section>
  );
}

/* ---------- Wishlist ---------- */
function Wish(p: {
  s: State; left: number; onCheck: () => void; onSeenDrop: (i: Item) => void; cat: string; setCat: (c: string) => void; sort: string; setSort: (s: string) => void;
  showDone: boolean; setShowDone: (b: boolean) => void; onNew: () => void; onEdit: (i: Item) => void; onBuy: (i: Item) => void; onUnbuy: (i: Item) => void; onDel: (i: Item) => void;
}) {
  const [armed, setArmed] = useState('');
  const by: Record<string, (a: Item, b: Item) => number> = {
    prio: (a, b) => a.prio - b.prio || num(a.price) - num(b.price), cheap: (a, b) => num(a.price) - num(b.price),
    dear: (a, b) => num(b.price) - num(a.price), recent: (a, b) => b.at - a.at,
  };
  const list = p.s.items.filter((i) => (p.showDone || !i.bought) && (p.cat === 'Toutes' || i.cat === p.cat)).sort(by[p.sort]);
  return (
    <>
      <div className="head">
        <h2>{t('Mes envies', 'My wishlist')}</h2>
        <button className="pri" onClick={p.onNew}>{t('+ Ajouter', '+ Add')}</button>
      </div>
      <div className="chips">{['Toutes', ...CATS].map((c) => <button key={c} className={c === p.cat ? 'on' : ''} onClick={() => p.setCat(c)}>{tw(c)}</button>)}</div>
      <div className="row" style={{ marginBottom: 14 }}>
        <select value={p.sort} onChange={(e) => p.setSort(e.target.value)} aria-label={t('Trier', 'Sort')}>
          <option value="prio">{t('Par priorité', 'By priority')}</option><option value="cheap">{t("Moins cher d'abord", 'Cheapest first')}</option><option value="dear">{t("Plus cher d'abord", 'Most expensive first')}</option><option value="recent">{t('Plus récentes', 'Newest')}</option>
        </select>
        <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button className="lav small" onClick={p.onCheck}>{t('Vérifier les prix', 'Check prices')}</button>
          <button className="ghost small" onClick={() => p.setShowDone(!p.showDone)}>{p.showDone ? t('Masquer les achats', 'Hide purchases') : t('Voir les achats', 'Show purchases')}</button>
        </span>
      </div>
      {list.length ? (
        <div className="grid">
          {list.map((i) => {
            const price = num(i.price), age = (Date.now() - i.at) / 36e5, wait = !i.bought && i.prio !== 1 && age < 48;
            const q = `${i.query || i.name}${i.size ? ' ' + i.size : ''}`;
            return (
              <article key={i.id} className={`card ${i.bought ? 'done' : ''}`}>
                <div className="ph">
                  {i.imgId ? <img src={img(i.imgId)} alt="" loading="lazy" />
                    : safeUrl(i.imgUrl || '') ? <img src={safeUrl(i.imgUrl || '')} alt="" loading="lazy" referrerPolicy="no-referrer" />
                    : <span className="ini">{(i.name || '?')[0].toUpperCase()}</span>}
                  <span className={`pill prio ${i.prio === 1 ? 'p1' : ''}`}>{PRIO(i.prio)}</span>
                </div>
                <div className="cb">
                  <span className="nm">{i.name}</span>
                  <span className="price">{i.bought ? eur(num(i.paid)) : price ? eur(price) : '—'}</span>
                  <span className="small muted">{tw(i.cat)}{i.size ? ` · ${i.size}` : ''}{i.bought ? t(` · acheté (${i.where})`, ` · bought (${tw(i.where || '')})`) : ''}</span>
                  {!i.bought && i.drop && <button className="dropb" onClick={() => p.onSeenDrop(i)} title={t('Masquer', 'Hide')}>{t('Prix en baisse :', 'Price drop:')} {eur(i.drop.from)} → {eur(i.drop.to)} ✕</button>}
                  {!i.bought && !i.drop && i.priceNow ? <span className="small muted">{t('En boutique :', 'In shop:')} {eur(i.priceNow)}</span> : null}
                  {!i.bought && price > 0 && <span className={`fit ${price <= p.left ? 'ok' : 'ko'}`}>{price <= p.left ? t('Rentre dans ton budget', 'Fits your budget') : t(`Dépasse de ${eur(price - p.left)}`, `${eur(price - p.left)} over budget`)}</span>}
                  {wait && <span className="wait">{t(`Règle des 48 h : encore ${Math.ceil(48 - age)} h avant d'acheter`, `48-hour rule: ${Math.ceil(48 - age)} h left before buying`)}</span>}
                  <div className="acts">
                    {i.bought ? <button onClick={() => p.onUnbuy(i)}>{t("Annuler l'achat", 'Undo purchase')}</button> : <>
                      <a href={vintedUrl(q, price)} target="_blank" rel="noopener noreferrer">Vinted</a>
                      <a href={`https://www.google.com/search?tbm=shop&q=${encodeURIComponent(i.query || i.name)}`} target="_blank" rel="noopener noreferrer">{t('Neuf', 'New')}</a>
                      <button className="pri" onClick={() => p.onBuy(i)}>{t('Acheté', 'Bought')}</button>
                    </>}
                    {safeUrl(i.url) && <a href={safeUrl(i.url)} target="_blank" rel="noopener noreferrer">{t('Lien', 'Link')}</a>}
                    <button onClick={() => p.onEdit(i)}>{t('Modifier', 'Edit')}</button>
                    <button className="ghost" onClick={() => {
                      if (armed !== i.id) { setArmed(i.id); setTimeout(() => setArmed((a) => (a === i.id ? '' : a)), 3000); return; }
                      p.onDel(i);
                    }}>{armed === i.id ? t('Sûre ?', 'Sure?') : t('Suppr.', 'Delete')}</button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : <div className="empty"><Flower size={40} /><p><b>{t("Rien ici pour l'instant.", 'Nothing here yet.')}</b></p><p className="muted">{t('Ajoute une envie, ou dépose une capture dans Inspis pour que je repère les pièces.', 'Add an item, or drop a screenshot in Inspo so I can spot the pieces.')}</p></div>}
    </>
  );
}

/* ---------- Inspis ---------- */
/** Optional: import a Pinterest board. Hidden until the Pinterest app keys are set in Vercel. */
function PinterestBoards({ onImported, say }: { onImported: (l: { imgId: string; link: string; title: string }[]) => void; say: (t: string) => void }) {
  const [st, setSt] = useState<{ configured: boolean; connected: boolean } | null>(null);
  const [list, setList] = useState<{ id: string; name: string; count: number | null }[] | null>(null);
  const [busy, setBusy] = useState('');
  useEffect(() => { fetch('/api/pinterest').then((r) => (r.ok ? r.json() : null)).then(setSt).catch(() => setSt(null)); }, []);
  if (!st?.configured) return null;
  if (!st.connected) return (
    <div className="pinbox"><span className="small"><b>Pinterest</b> : {t('importe directement tes tableaux.', 'import your boards directly.')}</span>
      <a className="btn lav" href="/api/pinterest/login">{t('Connecter Pinterest', 'Connect Pinterest')}</a></div>
  );
  async function load() {
    setBusy('list'); const r = await fetch('/api/pinterest/boards'); const d = await r.json().catch(() => ({})); setBusy('');
    if (!r.ok) { say(d.error || t('Pinterest ne répond pas.', 'Pinterest is not responding.')); return; } setList(d.boards);
  }
  async function take(id: string) {
    setBusy(id); const r = await fetch('/api/pinterest/import', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ boardId: id }) });
    const d = await r.json().catch(() => ({})); setBusy('');
    if (!r.ok) { say(d.error || t("L'import a échoué.", 'The import failed.')); return; } onImported(d.pins);
  }
  return (
    <div className="pinbox">
      <span className="small"><b>{t('Pinterest connecté.', 'Pinterest connected.')}</b> {t("Choisis un tableau : j'importe ses 12 dernières épingles.", 'Choose a board: I import its 12 latest pins.')}</span>
      {list ? <div className="tags">{list.map((b) => <button key={b.id} className="lav" disabled={!!busy} onClick={() => take(b.id)}>{busy === b.id ? '…' : b.name}</button>)}</div>
        : <button className="lav" disabled={!!busy} onClick={load}>{busy ? '…' : t('Voir mes tableaux', 'Show my boards')}</button>}
      <button className="ghost small" onClick={async () => { await fetch('/api/pinterest', { method: 'DELETE' }); setSt({ ...st, connected: false }); setList(null); say(t('Pinterest déconnecté.', 'Pinterest disconnected.')); }}>{t('Déconnecter', 'Disconnect')}</button>
    </div>
  );
}

function Inspi({ s, uploading, scanning, onFiles, onScan, onTake, onDel, onLink, onImported, say }: {
  s: State; uploading: number; scanning: Set<string>; onFiles: (f: File[]) => void; onScan: (p: Pin) => void; onTake: (p: Pin, k: number) => void; onDel: (p: Pin) => void;
  onLink: (url: string) => void; onImported: (l: { imgId: string; link: string; title: string }[]) => void; say: (t: string) => void;
}) {
  const [over, setOver] = useState(false); const [armed, setArmed] = useState(''); const [link, setLink] = useState('');
  return (
    <>
      <div className="head"><h2>{t('Mes inspis', 'My inspiration')}</h2></div>
      <label className={`drop ${over ? 'over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); onFiles([...e.dataTransfer.files]); }}>
        <Flower size={34} c1="var(--lav)" c2="var(--lav2)" />
        <div><b>{uploading ? t(`Ajout de ${uploading} image${uploading > 1 ? 's' : ''}…`, `Adding ${uploading} image${uploading > 1 ? 's' : ''}…`) : t('Ajoute tes captures Pinterest ou Insta', 'Add your Pinterest or Insta screenshots')}</b></div>
        <div className="small muted">{t('Touche ici pour choisir des photos, glisse-les, ou colle-les (⌘V). Elles servent aussi à ta sélection de la semaine.', 'Tap here to choose photos, drag them in, or paste them (⌘V). They also feed your weekly picks.')}</div>
        <input type="file" accept="image/*" multiple onChange={(e) => { onFiles([...(e.target.files || [])]); e.target.value = ''; }} />
      </label>
      <form className="linkbar" onSubmit={(e) => { e.preventDefault(); if (link.trim()) { onLink(link.trim()); setLink(''); } }}>
        <input type="url" inputMode="url" placeholder={t('Colle un lien Pinterest ou TikTok', 'Paste a Pinterest or TikTok link')} value={link} onChange={(e) => setLink(e.target.value)} aria-label={t('Lien Pinterest ou TikTok', 'Pinterest or TikTok link')} />
        <button className="pri" disabled={!link.trim()}>{t('Ajouter', 'Add')}</button>
      </form>
      <p className="small muted" style={{ margin: '6px 0 14px' }}>{t("Sur Android, tu peux aussi partager directement depuis Pinterest ou TikTok vers Lookbook (appli installée sur l'écran d'accueil).", 'On Android, you can also share straight from Pinterest or TikTok to Lookbook (app installed on the home screen).')}</p>
      <PinterestBoards onImported={onImported} say={say} />
      {s.pins.length ? (
        <div className="board">
          {[...s.pins].sort((a, b) => b.at - a.at).map((p) => (
            <figure className="pin" key={p.id}>
              <img src={img(p.imgId)} alt="Inspiration" loading="lazy" />
              {p.source && safeUrl(p.link || '') && <a className={`src ${p.source}`} href={safeUrl(p.link || '')} target="_blank" rel="noopener noreferrer">{p.source === 'tiktok' ? 'TikTok' : 'Pinterest'}</a>}
              <div className="cb">
                {p.title && <div className="small muted">{p.title}</div>}
                {p.analysis && <>
                  {p.analysis.style && <div className="style">{p.analysis.style}</div>}
                  {p.analysis.pieces.map((x, k) => (
                    <div className="piece" key={k}>
                      <span><b>{x.name}</b><br /><span className="small muted">Vinted ~{eur(x.vinted)} · {t('neuf', 'new')} ~{eur(x.neuf)}</span></span>
                      <button onClick={() => onTake(p, k)}>+ Wishlist</button>
                    </div>
                  ))}
                </>}
                <div className="acts">
                  <button className="pri" disabled={scanning.has(p.id)} onClick={() => onScan(p)}>
                    {scanning.has(p.id) ? t('Je regarde…', 'Looking…') : p.analysis ? t('Réanalyser', 'Analyse again') : t('Repérer les pièces', 'Spot the pieces')}
                  </button>
                  <button className="ghost" onClick={() => {
                    if (armed !== p.id) { setArmed(p.id); setTimeout(() => setArmed((a) => (a === p.id ? '' : a)), 3000); return; }
                    onDel(p);
                  }}>{armed === p.id ? t('Sûre ?', 'Sure?') : t('Retirer', 'Remove')}</button>
                </div>
              </div>
            </figure>
          ))}
        </div>
      ) : <div className="empty"><p className="muted">{t("Aucune inspi pour l'instant.", 'No inspiration yet.')}</p></div>}
    </>
  );
}

/* ---------- Bilan ---------- */
function Bilan({ s, money }: { s: State; money: { spent: number; bought: Item[]; todo: Item[] } }) {
  const rows = CATS.map((c) => ({
    c, sp: money.bought.filter((i) => i.cat === c).reduce((a, i) => a + num(i.paid), 0),
    pl: money.todo.filter((i) => i.cat === c).reduce((a, i) => a + num(i.price), 0),
  })).filter((r) => r.sp + r.pl > 0);
  const max = Math.max(1, ...rows.map((r) => r.sp + r.pl));
  const hist = Array.from({ length: 6 }, (_, k) => {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (5 - k)); const key = mk(d.getTime());
    return { l: monthName(d.getMonth(), true), v: s.items.filter((i) => i.bought && mk(i.boughtAt) === key).reduce((a, i) => a + num(i.paid), 0) };
  });
  const hm = Math.max(num(s.budget), ...hist.map((h) => h.v), 1);
  const saved = s.items.filter((i) => i.bought && num(i.price) > num(i.paid)).reduce((a, i) => a + num(i.price) - num(i.paid), 0);
  return (
    <>
      <div className="head"><h2>{t('Mon budget', 'My budget')}</h2></div>
      <div className="two">
        <section className="panel">
          <h3>{t('Ce mois-ci, par catégorie', 'This month, by category')}</h3>
          <p className="small muted">{t('Plein : dépensé. Rayé : encore dans ta wishlist.', 'Solid: spent. Striped: still on your wishlist.')}</p>
          {rows.length ? rows.map((r) => (
            <div className="hrow" key={r.c}><span>{tw(r.c)}</span>
              <span className="t"><i className="s" style={{ display: 'block', background: 'var(--deep)', width: `${(r.sp / max) * 100}%` }} /><i style={{ display: 'block', background: 'repeating-linear-gradient(-45deg,var(--rose2) 0 5px,transparent 5px 10px)', width: `${(r.pl / max) * 100}%` }} /></span>
              <span className="n">{eur(r.sp)}</span></div>
          )) : <p className="muted">{t("Rien pour l'instant.", 'Nothing yet.')}</p>}
          {saved > 0 && <p className="fit ok" style={{ marginTop: 12 }}>{t('Économisé par rapport à tes prix visés :', 'Saved against your target prices:')} {eur(saved)}</p>}
        </section>
        <section className="panel">
          <h3>{t('Six derniers mois', 'Last six months')}</h3>
          {hist.map((h) => (
            <div className="hrow" key={h.l}><span>{h.l}</span><span className="t"><i style={{ display: 'block', background: 'var(--lav2)', borderRadius: 99, width: `${(h.v / hm) * 100}%` }} /></span><span className="n">{eur(h.v)}</span></div>
          ))}
          <p className="small muted">{t('Budget mensuel :', 'Monthly budget:')} {eur(s.budget)}</p>
        </section>
      </div>
      <section className="panel" style={{ marginTop: 18 }}>
        <h3>{t('Achats du mois', "This month's purchases")}</h3>
        {money.bought.length ? <ul className="list">{money.bought.map((i) => <li key={i.id}><span>{i.name} <span className="small muted">· {tw(i.where || '')}</span></span><b>{eur(num(i.paid))}</b></li>)}</ul>
          : <p className="muted">{t('Aucun achat ce mois-ci.', 'No purchases this month.')}</p>}
      </section>
    </>
  );
}

/* ---------- dialogs ---------- */
function useModal() {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return ref;
}
function EditDialog({ item, brandSizes, onClose, onSave }: { item: Item; brandSizes: { brand: string; size: string }[]; onClose: () => void; onSave: (i: Item, f: File | null) => Promise<void> }) {
  const ref = useModal(); const [busy, setBusy] = useState(false);
  const [name, setName] = useState(item.name);
  const hint = brandSizes.find((b) => b.brand && name.toLowerCase().includes(b.brand.toLowerCase()));
  return (
    <dialog ref={ref} onCancel={onClose} onClose={onClose}>
      <form onSubmit={async (e) => {
        e.preventDefault(); setBusy(true);
        const f = new FormData(e.currentTarget); const url = String(f.get('url') || '').trim();
        const file = f.get('photo');
        await onSave({
          ...item, name: String(f.get('name')).trim().slice(0, 80), cat: String(f.get('cat')), price: num(f.get('price')),
          prio: Number(f.get('prio')) || 2, size: String(f.get('size') || '').trim().slice(0, 12), query: String(f.get('query') || '').trim().slice(0, 80),
          url: safeUrl(url),
        }, file instanceof File && file.size ? file : null);
        setBusy(false);
      }}>
        <h2>{item.id ? t('Modifier', 'Edit') : t('Nouvelle envie', 'New item')}</h2>
        <label>{t('Quoi ?', 'What?')}<input name="name" required maxLength={80} defaultValue={item.name} onChange={(e) => setName(e.target.value)} placeholder={t('Ex. trench beige oversize', 'E.g. oversized beige trench')} /></label>
        {hint && <p className="small" style={{ margin: 0 }}>{t(`Chez ${hint.brand}, tu prends du`, `At ${hint.brand}, you take a`)} <b>{hint.size}</b>.</p>}
        <div className="g2">
          <label>{t('Catégorie', 'Category')}<select name="cat" defaultValue={item.cat}>{CATS.map((c) => <option key={c} value={c}>{tw(c)}</option>)}</select></label>
          <label>{t('Prix visé (€)', 'Target price (€)')}<input name="price" type="number" min={0} step={0.5} inputMode="decimal" defaultValue={item.price || ''} /></label>
        </div>
        <div className="g2">
          <label>{t('Priorité', 'Priority')}<select name="prio" defaultValue={item.prio}><option value={1}>{PRIO(1)}</option><option value={2}>{PRIO(2)}</option><option value={3}>{PRIO(3)}</option></select></label>
          <label>{t('Taille', 'Size')}<input name="size" maxLength={12} defaultValue={item.size || hint?.size || ''} key={hint?.size || 'x'} placeholder="S, 38…" /></label>
        </div>
        <label>{t('Mots-clés Vinted', 'Vinted keywords')}<input name="query" maxLength={80} defaultValue={item.query || ''} placeholder={t("Vide = le nom de l'article", 'Empty = the item name')} /></label>
        <label>{t('Lien (optionnel)', 'Link (optional)')}<input name="url" type="url" defaultValue={item.url || ''} placeholder="https://…" /></label>
        <label>{t('Photo', 'Photo')}<input name="photo" type="file" accept="image/*" /></label>
        <div className="row"><button type="button" className="ghost" onClick={onClose}>{t('Annuler', 'Cancel')}</button><button className="pri" disabled={busy}>{busy ? '…' : t('Enregistrer', 'Save')}</button></div>
      </form>
    </dialog>
  );
}
function BuyDialog({ item, onClose, onSave }: { item: Item; onClose: () => void; onSave: (paid: number, where: string) => void }) {
  const ref = useModal();
  return (
    <dialog ref={ref} onCancel={onClose} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); onSave(num(f.get('paid')), String(f.get('where'))); }}>
        <h2>{t('Achetée !', 'Bought!')}</h2>
        <p className="muted" style={{ margin: 0 }}>{item.name}</p>
        <label>{t('Prix payé (€)', 'Price paid (€)')}<input name="paid" type="number" min={0} step={0.5} inputMode="decimal" required defaultValue={item.price || ''} /></label>
        <label>{t('Où ?', 'Where?')}<select name="where">{['Vinted', 'Boutique', 'En ligne', 'Autre'].map((w) => <option key={w} value={w}>{tw(w)}</option>)}</select></label>
        <div className="row"><button type="button" className="ghost" onClick={onClose}>{t('Annuler', 'Cancel')}</button><button className="pri">{t('Valider', 'Confirm')}</button></div>
      </form>
    </dialog>
  );
}
