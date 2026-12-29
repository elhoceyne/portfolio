'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X } from 'lucide-react'
import type { PortfolioProfileData } from '@/lib/api'
import { INITIAL_PROFILE } from '@/lib/portfolio-data'
import {
  buildEditionCssVars,
  getEditionMeta,
  PORTFOLIO_NAV_ITEMS,
  withStyleQuery,
  type EditionId,
} from '@/components/portfolio/shared/types'
import {
  EditionProvider,
  usePortfolioProfile,
} from '@/components/portfolio/shared/edition-context'
import { BmcFooterSupport } from '@/components/portfolio/shared/bmc-footer-support'
import { KANJI_POEMS } from '@/components/portfolio/shared/kanji-poems'
import { cn } from '@/lib/utils'

interface EditionVisualPreset {
  bg: string
  surface: string
  surfaceAlt: string
  fg: string
  muted: string
  border: string
  accent: string
  accentText: string
  headerBg: string
  headingClass: string
  cardRadius: string
  pillRadius: string
  dotColor: string
  showKanjiPoem?: boolean
  showGrid?: boolean
  showSwissMarks?: boolean
  showTopo?: boolean
  showAurora?: boolean
}

export const EDITION_PAGE_PRESETS: Record<EditionId | 'hub', EditionVisualPreset> = {
  'washi-kanji': {
    bg: '#F6F3EC',
    surface: '#FDFBF7',
    surfaceAlt: '#EAE3D5',
    fg: '#151413',
    muted: '#57534E',
    border: '#D9D1C1',
    accent: '#A42A22',
    accentText: '#FDFBF7',
    headerBg: 'rgba(246, 243, 236, 0.92)',
    headingClass: 'font-editorial font-normal',
    cardRadius: 'rounded-2xl',
    pillRadius: 'rounded-full',
    dotColor: '#C8372D',
    showKanjiPoem: true,
  },
  'yoru-kanji': {
    bg: '#0A101F',
    surface: '#111A30',
    surfaceAlt: '#172340',
    fg: '#F5F2EB',
    muted: '#98A7C4',
    border: '#1E2D4F',
    accent: '#D9AE5F',
    accentText: '#0A101F',
    headerBg: 'rgba(10, 16, 31, 0.88)',
    headingClass: 'font-editorial font-normal',
    cardRadius: 'rounded-2xl',
    pillRadius: 'rounded-full',
    dotColor: '#D9AE5F',
    showKanjiPoem: true,
    showGrid: true,
  },
  'emerald-forest': {
    bg: '#0B1915',
    surface: '#11251F',
    surfaceAlt: '#163028',
    fg: '#ECFDF5',
    muted: '#A7C7BA',
    border: '#21453A',
    accent: '#34D399',
    accentText: '#071712',
    headerBg: 'rgba(11, 25, 21, 0.88)',
    headingClass: 'font-display font-semibold tracking-[-0.03em]',
    cardRadius: 'rounded-2xl',
    pillRadius: 'rounded-full',
    dotColor: '#34D399',
  },
  'solenne-glacier': {
    bg: '#E8F0FA',
    surface: '#FFFFFF',
    surfaceAlt: '#DAE6F5',
    fg: '#0B1F3A',
    muted: '#3B5374',
    border: '#C3D4EA',
    accent: '#1D4ED8',
    accentText: '#FFFFFF',
    headerBg: 'rgba(232, 240, 250, 0.92)',
    headingClass: 'font-editorial font-normal',
    cardRadius: 'rounded-2xl',
    pillRadius: 'rounded-full',
    dotColor: '#1D4ED8',
    showGrid: true,
  },
  'swiss-vermilion': {
    bg: '#F7F6F2',
    surface: '#FFFFFF',
    surfaceAlt: '#ECEAE3',
    fg: '#111111',
    muted: '#4A4A46',
    border: '#181818',
    accent: '#C9331D',
    accentText: '#FFFFFF',
    headerBg: 'rgba(247, 246, 242, 0.95)',
    headingClass: 'font-display font-bold uppercase tracking-[-0.03em]',
    cardRadius: 'rounded-none',
    pillRadius: 'rounded-none',
    dotColor: '#C9331D',
    showSwissMarks: true,
  },
  'terracotta-atelier': {
    bg: '#EFE8DC',
    surface: '#FAF6EF',
    surfaceAlt: '#E3D9C7',
    fg: '#1F1713',
    muted: '#5C4D43',
    border: '#CFC3AE',
    accent: '#7A2842',
    accentText: '#FAF6EF',
    headerBg: 'rgba(239, 232, 220, 0.92)',
    headingClass: 'font-editorial font-normal',
    cardRadius: 'rounded-2xl',
    pillRadius: 'rounded-full',
    dotColor: '#7A2842',
  },
  'geminisland-voxel': {
    bg: '#EAF6FC',
    surface: '#FFFFFF',
    surfaceAlt: '#DCF0E2',
    fg: '#182218',
    muted: '#3F5444',
    border: '#B8D8C2',
    accent: '#2E7D32',
    accentText: '#FFFFFF',
    headerBg: 'rgba(234, 246, 252, 0.92)',
    headingClass: 'font-display font-bold tracking-[-0.03em]',
    cardRadius: 'rounded-2xl',
    pillRadius: 'rounded-full',
    dotColor: '#7BC950',
  },
  'gamepad-console': {
    bg: '#1C212B',
    surface: '#0D131C',
    surfaceAlt: '#262D3B',
    fg: '#F1F5F9',
    muted: '#94A3B8',
    border: '#333C4D',
    accent: '#38F28D',
    accentText: '#09110D',
    headerBg: 'rgba(28, 33, 43, 0.94)',
    headingClass: 'font-mono font-bold uppercase tracking-[-0.02em]',
    cardRadius: 'rounded-xl',
    pillRadius: 'rounded-lg',
    dotColor: '#38F28D',
  },
  'table-workbench': {
    bg: '#F5F7FA',
    surface: '#FFFFFF',
    surfaceAlt: '#E9EEF5',
    fg: '#0F172A',
    muted: '#475569',
    border: '#CBD5E1',
    accent: '#1D4ED8',
    accentText: '#FFFFFF',
    headerBg: 'rgba(245, 247, 250, 0.96)',
    headingClass: 'font-mono font-semibold tracking-[-0.02em]',
    cardRadius: 'rounded-md',
    pillRadius: 'rounded-md',
    dotColor: '#1D4ED8',
  },
  'flip-tile-wall': {
    bg: '#F2EFE6',
    surface: '#FFFFFF',
    surfaceAlt: '#FF9CE3',
    fg: '#111111',
    muted: '#3F3E3A',
    border: '#111111',
    accent: '#FF5429',
    accentText: '#111111',
    headerBg: 'rgba(242, 239, 230, 0.95)',
    headingClass: 'font-display font-bold uppercase tracking-[-0.04em]',
    cardRadius: 'rounded-none',
    pillRadius: 'rounded-none',
    dotColor: '#FF5429',
  },
  'light-table-canvas': {
    bg: '#0D131A',
    surface: '#151F2B',
    surfaceAlt: '#1C2938',
    fg: '#E2E8F0',
    muted: '#8CA2B8',
    border: '#26374B',
    accent: '#38BDF8',
    accentText: '#081018',
    headerBg: 'rgba(13, 19, 26, 0.92)',
    headingClass: 'font-display font-semibold tracking-[-0.025em]',
    cardRadius: 'rounded-xl',
    pillRadius: 'rounded-full',
    dotColor: '#38BDF8',
    showGrid: true,
  },
  'plain-minimal': {
    bg: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceAlt: '#F5F5F5',
    fg: '#111111',
    muted: '#4B5563',
    border: '#D4D4D4',
    accent: '#0055CC',
    accentText: '#FFFFFF',
    headerBg: '#FFFFFF',
    headingClass: 'font-sans font-bold tracking-tight',
    cardRadius: 'rounded-none',
    pillRadius: 'rounded-none',
    dotColor: '#0055CC',
  },
  hub: {
    bg: '#F8F8F6',
    surface: '#FFFFFF',
    surfaceAlt: '#ECEAE3',
    fg: '#121211',
    muted: '#52504A',
    border: '#DFDCD4',
    accent: '#121211',
    accentText: '#FFFFFF',
    headerBg: 'rgba(248, 248, 246, 0.92)',
    headingClass: 'font-editorial font-normal',
    cardRadius: 'rounded-2xl',
    pillRadius: 'rounded-full',
    dotColor: '#156E4B',
  },
}

interface EditionPageFrameProps {
  activeStyle: EditionId | 'hub'
  styleQuery?: string | null
  initialProfile?: PortfolioProfileData | null
  children: ReactNode
}

function PlainMinimalFrameFooter({
  hrefFor,
}: {
  hrefFor: (href: string) => string
}) {
  const profile = usePortfolioProfile()
  return (
    <footer className="border-t border-[#E5E5E5] bg-[#FFFFFF] py-6">
      <div className="mx-auto flex max-w-[720px] flex-wrap items-center justify-between gap-3 px-5 text-xs text-[#4B5563]">
        <span className="font-mono text-[#111111]">
          {profile.full_name} · {profile.location}
        </span>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {profile.email && (
            <a
              href={`mailto:${profile.email}`}
              className="text-[#0055CC] underline underline-offset-2 hover:text-[#003388]"
            >
              {profile.email}
            </a>
          )}
          {profile.github_url && (
            <a
              href={profile.github_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#0055CC] underline underline-offset-2 hover:text-[#003388]"
            >
              GitHub
            </a>
          )}
          {profile.linkedin_url && (
            <a
              href={profile.linkedin_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#0055CC] underline underline-offset-2 hover:text-[#003388]"
            >
              LinkedIn
            </a>
          )}
          {profile.scholar_url && (
            <a
              href={profile.scholar_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#0055CC] underline underline-offset-2 hover:text-[#003388]"
            >
              Scholar
            </a>
          )}
          <BmcFooterSupport edition="plain-minimal" variant="plain-minimal" />
          <Link
            href={hrefFor('/')}
            className="text-[#0055CC] underline underline-offset-2 hover:text-[#003388]"
          >
            Portfolio
          </Link>
        </div>
      </div>
    </footer>
  )
}

function EditorialFrameFooter({
  activeStyle,
  preset,
  hrefFor,
}: {
  activeStyle: EditionId | 'hub'
  preset: EditionVisualPreset
  hrefFor: (href: string) => string
}) {
  const profile = usePortfolioProfile()
  return (
    <footer
      className="relative z-10 border-t py-8"
      style={{
        borderColor: preset.border,
        backgroundColor: preset.bg,
      }}
    >
      <div className="mx-auto max-w-6xl space-y-4 px-4 text-xs sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2" style={{ color: preset.muted }}>
            <span className="font-semibold" style={{ color: preset.fg }}>
              {profile.full_name}
            </span>
            <span aria-hidden="true">·</span>
            <span>{profile.location}</span>
          </div>

          <div className="flex flex-wrap items-center gap-4" style={{ color: preset.muted }}>
            {profile.email && (
              <a href={`mailto:${profile.email}`} className="hover:underline">
                {profile.email}
              </a>
            )}
            {profile.github_url && (
              <a
                href={profile.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                GitHub
              </a>
            )}
            {profile.linkedin_url && (
              <a
                href={profile.linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                LinkedIn
              </a>
            )}
            {profile.scholar_url && (
              <a
                href={profile.scholar_url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                Scholar
              </a>
            )}
            <Link href={hrefFor('/')} className="hover:underline">
              Portfolio
            </Link>
          </div>
        </div>

        <BmcFooterSupport edition={activeStyle} variant="editorial" />
      </div>
    </footer>
  )
}

export function EditionPageFrame({
  activeStyle,
  styleQuery = null,
  initialProfile = null,
  children,
}: EditionPageFrameProps) {
  const safeInitialProfile = initialProfile ?? INITIAL_PROFILE
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)

  const editionMeta = useMemo(
    () => (activeStyle === 'hub' ? null : getEditionMeta(activeStyle)),
    [activeStyle],
  )
  const themeStyle = useMemo(
    () => (editionMeta ? buildEditionCssVars(editionMeta.themeVars) : undefined),
    [editionMeta],
  )
  const preset = EDITION_PAGE_PRESETS[activeStyle] ?? EDITION_PAGE_PRESETS.hub

  useEffect(() => {
    const scheme = editionMeta?.themeVars.colorScheme ?? 'light'
    document.documentElement.classList.toggle('dark', scheme === 'dark')
    document.documentElement.classList.toggle('light', scheme === 'light')
  }, [editionMeta])

  const hrefFor = (href: string) => {
    const normalized = href.startsWith('#') ? `/${href}` : href
    return withStyleQuery(normalized, styleQuery)
  }

  if (activeStyle === 'plain-minimal') {
    return (
      <EditionProvider
        edition={activeStyle}
        styleQuery={styleQuery}
        initialProfile={safeInitialProfile}
      >
        <div
          style={{
            ...themeStyle,
            backgroundColor: '#FFFFFF',
            color: '#111111',
          }}
          className="flex min-h-screen flex-col bg-[#FFFFFF] font-sans text-[#111111] antialiased"
        >
          <header className="sticky top-0 z-40 border-b border-[#D4D4D4] bg-[#FFFFFF]">
            <div className="mx-auto flex h-11 max-w-[720px] items-center justify-between gap-4 px-5 text-sm">
              <Link
                href={hrefFor('/')}
                className="shrink-0 font-bold tracking-tight text-[#111111] hover:underline"
              >
                Souala Elhoussine
              </Link>
              <nav aria-label="Primary navigation" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm">
                <Link
                  href={hrefFor('/')}
                  className={
                    pathname === '/'
                      ? 'font-semibold text-[#111111] underline underline-offset-2'
                      : 'text-[#0055CC] underline underline-offset-2 hover:text-[#003388]'
                  }
                >
                  Portfolio
                </Link>
                <Link
                  href={hrefFor('/bio')}
                  aria-current={pathname.startsWith('/bio') ? 'page' : undefined}
                  className={
                    pathname.startsWith('/bio')
                      ? 'font-semibold text-[#111111] underline underline-offset-2'
                      : 'text-[#0055CC] underline underline-offset-2 hover:text-[#003388]'
                  }
                >
                  Bio
                </Link>
                <Link
                  href={hrefFor('/blogs')}
                  aria-current={pathname.startsWith('/blogs') ? 'page' : undefined}
                  className={
                    pathname.startsWith('/blogs')
                      ? 'font-semibold text-[#111111] underline underline-offset-2'
                      : 'text-[#0055CC] underline underline-offset-2 hover:text-[#003388]'
                  }
                >
                  Writing
                </Link>
                <a
                  href="https://github.com/elhoceyne"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0055CC] underline underline-offset-2 hover:text-[#003388]"
                >
                  GitHub
                </a>
                <a
                  href="mailto:e.souala@esi-sba.dz"
                  className="hidden text-[#0055CC] underline underline-offset-2 hover:text-[#003388] sm:inline"
                >
                  Email
                </a>
              </nav>
            </div>
          </header>

          <div className="flex-1">{children}</div>

          <PlainMinimalFrameFooter hrefFor={hrefFor} />
        </div>
      </EditionProvider>
    )
  }

  return (
    <EditionProvider
      edition={activeStyle}
      styleQuery={styleQuery}
      initialProfile={safeInitialProfile}
    >
      <div
        style={{
          ...themeStyle,
          backgroundColor: preset.bg,
          color: preset.fg,
        }}
        className="relative flex min-h-screen flex-col overflow-x-clip"
      >
        {/* Subtle edition ambient backdrop */}
        {preset.showGrid && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0"
            style={{
              backgroundImage:
                activeStyle === 'yoru-kanji'
                  ? 'linear-gradient(to right, rgba(30,45,79,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(30,45,79,0.4) 1px, transparent 1px)'
                  : 'linear-gradient(to right, rgba(11,31,58,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(11,31,58,0.045) 1px, transparent 1px)',
              backgroundSize: '56px 56px',
            }}
          />
        )}

        {preset.showKanjiPoem && (
          <>
            {/* Colossal bottom-left edge-cropped architectural Kanji super-seal */}
            <div
              aria-hidden="true"
              className="pointer-events-none fixed bottom-4 -left-14 z-0 hidden select-none lg:block"
            >
              <span
                className={cn(
                  'block font-kanji text-[clamp(14rem,24vw,22rem)] leading-none font-black',
                  activeStyle === 'yoru-kanji'
                    ? 'text-[#D9AE5F]/28'
                    : 'text-[#C8372D]/22',
                )}
              >
                {pathname.startsWith('/bio')
                  ? '歴'
                  : pathname.startsWith('/blogs')
                    ? '記'
                    : KANJI_POEMS.editorial.seal}
              </span>
            </div>

            {/* Brutally massive high-contrast right-gutter vertical Kanshi couplet */}
            <div
              aria-hidden="true"
              data-kanji-poem="vertical"
              className="pointer-events-none fixed top-20 right-3 z-0 hidden items-start gap-2.5 select-none lg:flex xl:right-7 xl:gap-3.5"
            >
              <span
                className={cn(
                  'mt-12 font-kanji text-[clamp(3.4rem,6.2vw,6.4rem)] leading-[0.96] font-black tracking-[0.08em]',
                  activeStyle === 'yoru-kanji'
                    ? 'text-[#D9AE5F]/85'
                    : 'text-[#151413]/88 drop-shadow-[4px_4px_0_rgba(200,55,45,0.75)]',
                )}
                style={{ writingMode: 'vertical-rl', textOrientation: 'upright' }}
              >
                {KANJI_POEMS.editorial.line2}
              </span>
              <span
                className={cn(
                  'font-kanji text-[clamp(3.8rem,7vw,7.2rem)] leading-[0.96] font-black tracking-[0.08em]',
                  activeStyle === 'yoru-kanji'
                    ? 'text-[#F5F2EB]/92 drop-shadow-[4px_4px_0_rgba(217,174,95,0.42)]'
                    : 'text-[#151413]/92 drop-shadow-[5px_5px_0_rgba(200,55,45,0.82)]',
                )}
                style={{ writingMode: 'vertical-rl', textOrientation: 'upright' }}
              >
                {KANJI_POEMS.editorial.line1}
              </span>
            </div>
          </>
        )}

        {preset.showTopo && (
          <svg
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 h-full w-full opacity-[0.07]"
            viewBox="0 0 1200 800"
            preserveAspectRatio="xMidYMid slice"
          >
            <g fill="none" stroke="#2F4F3E" strokeWidth="1.2">
              <path d="M-80 180 C 160 90, 320 260, 560 190 C 820 115, 980 260, 1280 150" />
              <path d="M-80 310 C 210 210, 390 380, 650 300 C 890 225, 1020 350, 1280 270" />
              <path d="M-80 460 C 190 390, 420 540, 680 440 C 920 350, 1080 510, 1280 430" />
              <path d="M-80 620 C 240 540, 440 700, 720 600 C 960 520, 1080 680, 1280 600" />
            </g>
          </svg>
        )}

        {preset.showAurora && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0"
            style={{
              backgroundImage:
                'radial-gradient(62% 48% at 50% 10%, rgba(143,255,224,0.14) 0%, rgba(96,165,250,0.08) 45%, transparent 78%)',
            }}
          />
        )}

        {/* Edition-Styled Sticky Single-Row Header */}
        <header
          className="sticky top-0 z-40 border-b backdrop-blur-md"
          style={{
            backgroundColor: preset.headerBg,
            borderColor: preset.border,
          }}
        >
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
            <Link
              href={hrefFor('/')}
              className="inline-flex min-h-9 shrink-0 items-center gap-2 text-sm font-semibold tracking-tight transition-opacity hover:opacity-80"
              style={{ color: preset.fg }}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'h-2 w-2 shrink-0',
                  activeStyle === 'swiss-vermilion' ||
                    activeStyle === 'flip-tile-wall' ||
                    activeStyle === 'table-workbench'
                    ? 'rounded-none'
                    : 'rounded-full',
                )}
                style={{ backgroundColor: preset.dotColor }}
              />
              <span className={activeStyle === 'swiss-vermilion' ? 'font-display uppercase' : ''}>
                Souala Elhoussine
              </span>
            </Link>

            <nav aria-label="Primary navigation" className="hidden items-center gap-0.5 lg:flex">
              {PORTFOLIO_NAV_ITEMS.map((item) => {
                const isCurrent = item.isRoute && pathname.startsWith(item.href)
                return (
                  <Link
                    key={item.href}
                    href={hrefFor(item.href)}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={cn(
                      'inline-flex h-8 items-center px-2.5 text-xs font-medium whitespace-nowrap transition-colors',
                      preset.pillRadius,
                      activeStyle === 'swiss-vermilion' && 'font-mono',
                    )}
                    style={{
                      backgroundColor: isCurrent ? preset.surfaceAlt : 'transparent',
                      color: isCurrent ? preset.fg : preset.muted,
                    }}
                  >
                    {item.label}
                  </Link>
                )
              })}
            </nav>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className={cn(
                'inline-flex h-9 w-9 items-center justify-center border lg:hidden',
                preset.pillRadius,
              )}
              style={{
                borderColor: preset.border,
                backgroundColor: preset.surface,
                color: preset.fg,
              }}
            >
              {mobileOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {mobileOpen && (
            <nav
              aria-label="Mobile navigation"
              className="border-t px-4 py-3 lg:hidden"
              style={{
                borderColor: preset.border,
                backgroundColor: preset.surface,
              }}
            >
              <div className="mx-auto grid max-w-6xl grid-cols-2 gap-1.5">
                {PORTFOLIO_NAV_ITEMS.map((item) => {
                  const isCurrent = item.isRoute && pathname.startsWith(item.href)
                  return (
                    <Link
                      key={item.href}
                      href={hrefFor(item.href)}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'flex min-h-10 items-center px-3 text-sm font-medium',
                        preset.cardRadius,
                      )}
                      style={{
                        backgroundColor: isCurrent ? preset.surfaceAlt : 'transparent',
                        color: preset.fg,
                      }}
                    >
                      {item.label}
                    </Link>
                  )
                })}
              </div>
            </nav>
          )}
        </header>

        <div className="relative z-10 flex-1">{children}</div>

        {/* Edition-Styled Minimal Footer */}
        <EditorialFrameFooter activeStyle={activeStyle} preset={preset} hrefFor={hrefFor} />
      </div>
    </EditionProvider>
  )
}
