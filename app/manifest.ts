import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Chrono Luxe Dubai',
    short_name: 'Chrono Luxe',
    description: 'Watches, handbags, accessories and auction enquiries from Dubai.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f4f4f2',
    theme_color: '#0f2a33',
    icons: [
      { src: '/brand/a/icon-180.png', sizes: '180x180', type: 'image/png' },
      { src: '/brand/a/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/brand/a/icon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
  }
}
