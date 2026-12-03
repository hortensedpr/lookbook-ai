import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Glow-up Shopper', short_name: 'Glow-up', start_url: '/', display: 'standalone',
    background_color: '#fff3f7', theme_color: '#fff3f7', lang: 'fr',
    icons: [
      { src: '/icon-192', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
