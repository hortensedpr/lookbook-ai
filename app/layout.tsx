import type { Metadata, Viewport } from 'next';
import './globals.css';
import './extra.css';
import Script from 'next/script';

export const metadata: Metadata = {
  title: 'Lookbook AI',
  description: 'Ma wishlist, mon mood board, mon budget et une veille d’articles par IA.',
  appleWebApp: { capable: true, title: 'Lookbook', statusBarStyle: 'default' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#fff3f7', viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <link rel="stylesheet" href="/fonts.css" />
      </head>
      <body>{children}<Script src="/anim.js" strategy="afterInteractive" data-watch="body" data-items=".card, .panel, .grid > *, .brain-row, .head" data-magnet=".pri" /><Script src="/trail.js" strategy="afterInteractive" /><Script src="/fx-kit.js" strategy="afterInteractive" data-root="body" data-split=".top .hello h1" data-tilt=".card" data-cursor=".card" data-cursor-label="Voir" data-accent="#c2416f" /></body>
    </html>
  );
}
