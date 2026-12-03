'use client';

import { useEffect, useState } from 'react';
import { installDemo } from '@/lib/demo';
import { initialLang, type Lang } from '@/lib/i18n';
import Page from '../page';

// Must run before the app's first fetch.
installDemo();

function Band() {
  const [lang, setLang] = useState<Lang>('fr');
  useEffect(() => {
    setLang(initialLang());
    const on = (e: Event) => setLang((e as CustomEvent<Lang>).detail);
    window.addEventListener('lookbook-lang', on);
    return () => window.removeEventListener('lookbook-lang', on);
  }, []);
  return (
    <div className="demo-band" role="note">
      {lang === 'en' ? 'Demo · fictional data · nothing is saved' : 'Démo · données fictives · rien n’est enregistré'}
    </div>
  );
}

export default function Demo() {
  return (
    <>
      <Band />
      <Page />
    </>
  );
}
