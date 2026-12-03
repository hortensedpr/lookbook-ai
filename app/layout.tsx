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
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,600;1,9..144,500;1,9..144,700&family=Nunito:wght@400;600;800&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
