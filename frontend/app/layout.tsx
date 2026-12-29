import type { Metadata, Viewport } from 'next'
import {
  Space_Grotesk,
  Plus_Jakarta_Sans,
  IBM_Plex_Mono,
  Instrument_Serif,
} from 'next/font/google'
import { Provider as JotaiProvider } from 'jotai'
import { ThemeProvider } from '@/components/theme-provider'
import { AuthInitializer } from '@/components/auth-initializer'
import { SiteHeader } from '@/components/portfolio/site-header'
import './globals.css'

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-space-grotesk',
  display: 'swap',
})

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
})

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
})

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: ['400'],
  style: ['normal', 'italic'],
  variable: '--font-instrument-serif',
  display: 'swap',
})

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0c0c0e' },
    { media: '(prefers-color-scheme: light)', color: '#faf9f5' },
  ],
  width: 'device-width',
  initialScale: 1,
}

export const metadata: Metadata = {
  metadataBase: new URL('https://elhoceyne.tech'),
  title: {
    default: 'Souala Elhoussine — Systems Engineer & Quantum Computing Researcher',
    template: '%s | Souala Elhoussine',
  },
  description:
    'Software Engineer at Akakus Oil Operations, Co-Founder of Kodotiq, and PhD Researcher in Quantum Computing at USTHB. Shipped production platforms with verified latency benchmarks.',
  keywords: [
    'Souala Elhoussine',
    'Systems Engineer',
    'Quantum Computing PhD USTHB',
    'Kodotiq',
    'OpenDeskDZ',
    'Servos',
    'AutoHub',
    'Qiskit Contributor',
  ],
  authors: [{ name: 'Souala Elhoussine', url: 'https://elhoceyne.tech' }],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://elhoceyne.tech',
    siteName: 'Souala Elhoussine',
    title: 'Souala Elhoussine — Shipped Production Systems & Quantum Research',
    description:
      'Production SaaS, industrial, and quantum-safe platforms with real 16:9 E2E walkthroughs and measured response telemetry.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Souala Elhoussine — Systems Engineer & Quantum Researcher',
    description:
      'Production platforms built, deployed, and measured across SaaS, AI, industrial logistics, and quantum computing.',
  },
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  manifest: '/site.webmanifest',
  alternates: {
    canonical: '/',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${plusJakartaSans.variable} ${ibmPlexMono.variable} ${instrumentSerif.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@700;900&family=Shippori+Mincho:wght@600;800&text=%E9%9D%99%E4%B8%AD%E7%AF%89%E4%B8%87%E8%B1%A1%E5%8C%A0%E5%BF%83%E8%B2%AB%E6%AD%B3%E6%9C%88%E7%B2%BE%E7%B7%BB%E6%88%90%E9%AA%A8%E6%A0%BC%E6%96%B9%E5%AF%B8%E7%B4%8D%E4%B9%BE%E5%9D%A4%E6%B5%81%E6%B0%B4%E9%80%9A%E7%99%BE%E8%84%88%E7%84%A1%E5%A3%B0%E5%8B%95%E6%A9%9F%E5%A0%85%E7%89%A2%E5%AE%88%E5%AF%82%E9%A2%A8%E9%9B%A8%E4%B8%8D%E6%8F%BA%E5%BE%AE%E5%85%89%E6%98%A0%E9%81%A0%E6%99%AF%E4%B8%80%E7%B7%9A%E7%B5%90%E8%99%9A%E5%AE%9F%E7%96%BE%E7%9E%AC%E6%81%AF%E9%96%93%E6%AF%AB%E5%8E%98%E5%AE%9A%E7%9C%9F%E5%81%BD%E6%AD%A9%E5%88%BB%E7%9F%B3%E5%8D%83%E9%8D%9B%E5%87%BA%E6%B8%85%E9%9F%BF%E8%A1%86%E5%B8%B0%E5%A4%A7%E6%B5%B7%E5%85%B1%E7%81%AF%E7%85%A7%E5%A4%9C%E9%81%93%E5%A1%B5%E8%94%B5%E5%AE%87%E5%AE%99%E5%B9%BD%E7%90%86%E6%8E%A2%E6%9C%AA%E8%B8%8F%E6%B7%B1%E6%A0%B9%E9%A4%8A%E9%AB%98%E6%A8%B9%E5%AD%A6%E7%AA%AE%E5%B2%B8%E5%A2%A8%E7%97%95%E7%95%99%E6%84%8F%E6%80%9D%E5%89%B5%E9%80%A0%E6%A7%8B%E8%BB%8C%E8%B7%A1%E9%87%8F%E5%AD%90%E8%A8%BC%E6%A5%B5%E5%AF%86%E8%B2%A2%E7%8C%AE%E6%AD%B4%E8%A8%98&display=swap"
        />
      </head>
      <body className="min-h-screen bg-background text-foreground selection:bg-primary selection:text-primary-foreground">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
          <JotaiProvider>
            <AuthInitializer>
              <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
              >
                Skip to main content
              </a>
              <div className="relative flex min-h-screen flex-col">
                <SiteHeader />
                <main id="main-content" className="flex-1">
                  {children}
                </main>
              </div>
            </AuthInitializer>
          </JotaiProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
