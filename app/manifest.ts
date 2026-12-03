import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Lookbook AI', short_name: 'Lookbook', start_url: '/', display: 'standalone',
    // Android: the installed app appears in the Share menu of Pinterest, TikTok…
    share_target: { action: '/share', method: 'GET', params: { title: 'title', text: 'text', url: 'url' } },
    background_color: '#fff3f7', theme_color: '#fff3f7', lang: 'fr',
    icons: [
      { src: '/icon-192', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
