const STYLE_ALIASES = {
  '0': 'plain-minimal',
  hub: 'plain-minimal',
  '1': 'washi-kanji',
  '01': 'washi-kanji',
  'washi-kanji': 'washi-kanji',
  '2': 'yoru-kanji',
  '02': 'yoru-kanji',
  'yoru-kanji': 'yoru-kanji',
  '3': 'emerald-forest',
  '03': 'emerald-forest',
  'emerald-forest': 'emerald-forest',
  '4': 'solenne-glacier',
  '04': 'solenne-glacier',
  'solenne-glacier': 'solenne-glacier',
  '5': 'swiss-vermilion',
  '05': 'swiss-vermilion',
  'swiss-vermilion': 'swiss-vermilion',
  '6': 'terracotta-atelier',
  '06': 'terracotta-atelier',
  'terracotta-atelier': 'terracotta-atelier',
  '7': 'geminisland-voxel',
  '07': 'geminisland-voxel',
  'geminisland-voxel': 'geminisland-voxel',
  '8': 'gamepad-console',
  '08': 'gamepad-console',
  'gamepad-console': 'gamepad-console',
  '9': 'table-workbench',
  '09': 'table-workbench',
  'table-workbench': 'table-workbench',
  '10': 'flip-tile-wall',
  'flip-tile-wall': 'flip-tile-wall',
  '11': 'light-table-canvas',
  'light-table-canvas': 'light-table-canvas',
  '12': 'plain-minimal',
  'blank-html': 'plain-minimal',
  '12-blank-html': 'plain-minimal',
  'plain-minimal': 'plain-minimal',
}

function resolveLockedEdition() {
  const raw = (process.env.PORTFOLIO_STYLE || process.env.NEXT_PUBLIC_PORTFOLIO_STYLE || '12')
    .trim()
    .toLowerCase()
  return STYLE_ALIASES[raw] || 'plain-minimal'
}

const lockedEdition = resolveLockedEdition()
const backendDestinationBase = (
  process.env.BACKEND_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://127.0.0.1:8000/api'
).replace(/\/$/, '')

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(process.env.DOCKER_STANDALONE === 'true' ? { output: 'standalone' } : {}),
  compress: true,
  poweredByHeader: false,
  typescript: {
    ignoreBuildErrors: true,
  },
  env: {
    NEXT_PUBLIC_LOCKED_EDITION: lockedEdition,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: '**.giphy.com' },
      { protocol: 'https', hostname: 'img.buymeacoffee.com' },
    ],
  },
  async headers() {
    return [
      {
        source: '/(captures|videos|bmc)/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ]
  },
  async rewrites() {
    return [
      {
        source: '/backend-api/:path*',
        destination: `${backendDestinationBase}/:path*`,
      },
    ]
  },
}

export default nextConfig
