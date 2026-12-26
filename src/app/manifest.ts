import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '카워시 가이드 · 내 차 상태 위젯',
    short_name: '카워시가이드',
    description: '차량·재질별 세차용품 가이드 및 실시간 내 차 상태 위젯',
    id: '/',
    lang: 'ko',
    start_url: '/?tab=home',
    display: 'standalone',
    background_color: '#0f172a',
    theme_color: '#0f172a',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      {
        src: '/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
