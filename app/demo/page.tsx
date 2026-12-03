'use client';

import { installDemo } from '@/lib/demo';
import Page from '../page';

// Must run before the app's first fetch.
installDemo();

export default function Demo() {
  return (
    <>
      <div className="demo-band" role="note">Démo · données fictives · rien n’est enregistré</div>
      <Page />
    </>
  );
}
