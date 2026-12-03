'use client';

import { useEffect } from 'react';

/** Target of the phone's "Share" menu (Android): keeps the shared link and opens the app on Inspis. */
export default function Share() {
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const text = [q.get('url'), q.get('text'), q.get('title')].filter(Boolean).join(' ');
    const url = text.match(/https:\/\/[^\s<>"']+/)?.[0];
    try { if (url) sessionStorage.setItem('lookbook-share', url); } catch {}
    location.replace('/');
  }, []);
  return <div className="gate"><p>Ajout de ton inspiration…</p></div>;
}
