import type { Metadata, Viewport } from 'next';
import './globals.css';
import './extra.css';

export const metadata: Metadata = {
  title: 'Lookbook AI',
  description: 'Ma wishlist glow-up, mon mood board, mon budget et une veille d’articles par IA.',
  appleWebApp: { capable: true, title: 'Lookbook', statusBarStyle: 'default' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#fff3f7', viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <link rel="stylesheet" href="/fonts.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
