'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion'
import {
  ArrowDown,
  ArrowUpRight,
  ChevronDown,
  ExternalLink,
  Maximize2,
  Menu,
  Network,
  X,
} from 'lucide-react'
import type { ProjectData, PublicationData } from '@/lib/api'
import {
  PORTFOLIO_NAV_ITEMS,
  getOssEcosystemLabel,
  splitPortfolioTaxonomy,
  type PortfolioDesignViewProps,
} from '@/components/portfolio/shared/types'
import {
  useEditionHref,
  usePortfolioProfile,
} from '@/components/portfolio/shared/edition-context'
import { BmcFooterSupport } from '@/components/portfolio/shared/bmc-footer-support'
import { E2EVideoStage } from '@/components/portfolio/shared/e2e-video-stage'
import { ClientBenchmarkShowcase } from '@/components/portfolio/shared/client-benchmark-showcase'
import {
  KANJI_POEMS,
  WORK_POEM_STANZAS,
  type KanjiPoemCouplet,
} from '@/components/portfolio/shared/kanji-poems'
import { cn } from '@/lib/utils'

type ResearchTabKey = 'papers' | 'certs'
type IndexFilterKey = 'all' | 'live' | 'enterprise'

const FLAGSHIP_ORDER = [
  'opendesk',
  'servos',
  'autohub',
  'niro',
  'gemgym',
  'flashmind',
  'sge',
  'qff-26-qtc',
] as const

const WORK_CHAPTERS = [
  { poem: WORK_POEM_STANZAS[0], range: '01–02' },
  { poem: WORK_POEM_STANZAS[1], range: '03–04' },
  { poem: WORK_POEM_STANZAS[2], range: '05–06' },
  { poem: WORK_POEM_STANZAS[3], range: '07–08' },
] as const

function WashiVerticalPoem({
  poem,
  align = 'right',
  size = 'section',
  showSuperSeal = true,
  yPrimary,
  yGhost,
  xPrimary,
  xGhost,
  scalePrimary,
  shouldReduceMotion,
  className,
}: {
  poem: KanjiPoemCouplet
  align?: 'right' | 'left'
  size?: 'hero' | 'section'
  showSuperSeal?: boolean
  yPrimary?: MotionValue<number>
  yGhost?: MotionValue<number>
  xPrimary?: MotionValue<number>
  xGhost?: MotionValue<number>
  scalePrimary?: MotionValue<number>
  shouldReduceMotion: boolean
  className?: string
}) {
  const isHero = size === 'hero'
  const primarySizeClass = isHero
    ? 'text-[clamp(4.25rem,8.4vw,8.5rem)]'
    : 'text-[clamp(3.75rem,7.2vw,7.25rem)]'
  const secondarySizeClass = isHero
    ? 'text-[clamp(3.85rem,7.6vw,7.75rem)]'
    : 'text-[clamp(3.4rem,6.6vw,6.6rem)]'

  return (
    <div
      aria-hidden="true"
      data-kanji-poem="vertical"
      className={cn(
        'pointer-events-none relative flex items-start gap-2 select-none sm:gap-4',
        align === 'right' ? 'justify-end' : 'justify-start',
        className,
      )}
    >
      {/* Colossal architectural edge-cropped vermilion woodblock super-seal */}
      {showSuperSeal && (
        <span
          className={cn(
            'pointer-events-none absolute top-1/2 -z-10 -translate-y-1/2 font-kanji text-[clamp(14rem,28vw,26rem)] leading-none font-black text-[#C8372D]/[0.18]',
            align === 'right' ? '-right-14 lg:-right-16' : '-left-14 lg:-left-16',
          )}
        >
          {poem.seal}
        </span>
      )}

      {/* Staggered left column (line 2 — read second in traditional vertical-rl scroll order) */}
      <div className="relative mt-10 sm:mt-16">
        <motion.span
          style={shouldReduceMotion ? undefined : { y: yGhost, x: xGhost }}
          className={cn(
            'block translate-x-[5px] translate-y-[5px] font-kanji leading-[0.96] font-black tracking-[0.08em] text-[#C8372D]/80',
            secondarySizeClass,
          )}
        >
          <span style={{ writingMode: 'vertical-rl', textOrientation: 'upright' }}>
            {poem.line2}
          </span>
        </motion.span>
        <motion.span
          style={
            shouldReduceMotion
              ? undefined
              : { y: yPrimary, x: xPrimary, scale: scalePrimary }
          }
          className={cn(
            'absolute inset-0 block font-kanji leading-[0.96] font-black tracking-[0.08em] text-[#151413]/92',
            secondarySizeClass,
          )}
        >
          <span style={{ writingMode: 'vertical-rl', textOrientation: 'upright' }}>
            {poem.line2}
          </span>
        </motion.span>
      </div>

      {/* Primary right column (line 1 — read first in traditional vertical-rl scroll order) */}
      <div className="relative flex flex-col items-center">
        <div className="relative">
          <motion.span
            style={shouldReduceMotion ? undefined : { y: yGhost, x: xGhost }}
            className={cn(
              'block translate-x-[5px] translate-y-[5px] font-kanji leading-[0.96] font-black tracking-[0.08em] text-[#C8372D]/80',
              primarySizeClass,
            )}
          >
            <span style={{ writingMode: 'vertical-rl', textOrientation: 'upright' }}>
              {poem.line1}
            </span>
          </motion.span>
          <motion.span
            style={
              shouldReduceMotion
                ? undefined
                : { y: yPrimary, x: xPrimary, scale: scalePrimary }
            }
            className={cn(
              'absolute inset-0 block font-kanji leading-[0.96] font-black tracking-[0.08em] text-[#151413]/92',
              primarySizeClass,
            )}
          >
            <span style={{ writingMode: 'vertical-rl', textOrientation: 'upright' }}>
              {poem.line1}
            </span>
          </motion.span>
        </div>

        {/* Carved cinnabar vermilion hanko seal stamp at foot of primary column */}
        <span className="mt-4 inline-flex h-11 w-11 items-center justify-center border-2 border-[#C8372D] bg-[#C8372D] font-kanji text-xl leading-none font-black text-[#FDFBF7] shadow-sm">
          {poem.seal}
        </span>
      </div>
    </div>
  )
}

const HERO_LINES = [
  'Production software systems',
  'and quantum-safe computing,',
  'built to endure.',
] as const

const WASHI_REVEAL_EASE = [0.22, 1, 0.36, 1] as const
const WASHI_MAGNETIC_SPRING = { stiffness: 280, damping: 22, mass: 0.45 }
const WASHI_PARALLAX_SPRING = { stiffness: 120, damping: 26, mass: 0.4 }
const WASHI_PLATE_SPRING = { stiffness: 320, damping: 32, mass: 0.6 }
const TAB_INDICATOR_SPRING = { stiffness: 420, damping: 36, mass: 0.5 }

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A42A22]'

const WASHI_GRAIN_BG =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180' viewBox='0 0 180 180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")"

function getMetricDisplay(
  project: ProjectData,
  latencyMap: Record<string, number>,
): { text: string; isLiveMs: boolean } | null {
  if (project.slug && latencyMap[project.slug] !== undefined) {
    return { text: `${latencyMap[project.slug]}ms`, isLiveMs: true }
  }
  const first = project.metrics?.[0]
  if (!first?.value) return null
  if (first.unit === 'ms' && /^\d+$/.test(first.value)) {
    return { text: `${first.value}ms`, isLiveMs: true }
  }
  return { text: first.value, isLiveMs: false }
}

function formatPeriod(start: string, end: string | null): string {
  return `${start} — ${end ?? 'Present'}`
}

function getCompactRailTitle(title: string): string {
  return title.split(' — ')[0]?.trim() || title
}

function getCompactRailMetric(text: string): string {
  return text === 'FR / AR RTL' ? 'FR/AR' : text
}

function formatYear(value?: string | null): string {
  if (!value) return 'Present'
  return /^\d{4}/.test(value) ? value.slice(0, 4) : value
}

function isLiveProject(
  project: ProjectData,
  latencyMap: Record<string, number>,
): boolean {
  return Boolean(
    project.live_url || (project.slug && latencyMap[project.slug] !== undefined),
  )
}

interface ArtPrintPlateProps {
  project: ProjectData
  index: number
  total: number
  isActive: boolean
  isNearActive: boolean
  deckProgress: MotionValue<number>
  metric: { text: string; isLiveMs: boolean } | null
  shouldReduceMotion: boolean
  onInspect: () => void
  onInspectArchitecture: () => void
  registerRef: (el: HTMLDivElement | null) => void
}

function ArtPrintPlate({
  project,
  index,
  total,
  isActive,
  isNearActive,
  deckProgress,
  metric,
  shouldReduceMotion,
  onInspect,
  onInspectArchitecture,
  registerRef,
}: ArtPrintPlateProps) {
  const isLast = index === total - 1
  const visitUrl = project.live_url || project.link || null
  const stickyTopPx = 76

  const segment = 1 / Math.max(1, total - 1)
  const start = index * segment
  const end = Math.min(1, (index + 1) * segment)

  // Covered plate scales down subtly & fades cleanly to 0 so it never bleeds behind the active plate
  const rawScale = useTransform(deckProgress, [start, end], [1, 0.94])
  const scale = useSpring(rawScale, WASHI_PLATE_SPRING)
  const opacity = useTransform(deckProgress, [start, end], [1, 0])

  return (
    <>
      {/* Non-sticky flow sentinel so quick-jump rail always lands on the exact pin pixel */}
      <div
        ref={registerRef}
        id={`plate-${project.slug}`}
        aria-hidden="true"
        className="h-0"
        style={{ scrollMarginTop: `${stickyTopPx}px` }}
      />
      {/* Direct-sibling outer sticky wrapper (NO transform) so ALL plates stack cleanly at top: 76px */}
      <div
        className={cn('sticky', isLast ? 'mb-0' : 'mb-[22svh]')}
        style={{ top: `${stickyTopPx}px`, zIndex: 10 + index }}
      >
        {/* Inner transformed article — compositor-only scale/opacity */}
        <motion.article
          style={
            shouldReduceMotion || isLast
              ? undefined
              : { scale, opacity, transformOrigin: 'top center' }
          }
          className={cn(
            'mx-auto w-full max-w-[min(100%,860px,calc((100svh-19.5rem)*1.7778))] rounded-2xl border bg-[#FDFBF7] p-3.5 shadow-[0_20px_54px_-28px_rgba(21,20,19,0.28)] transition-colors duration-200 sm:p-5',
            isActive ? 'border-[#C8372D]/60' : 'border-[#D9D1C1]',
          )}
        >
          {/* Woodblock Specimen Header Strip */}
          <div className="mb-3 flex items-center justify-between gap-3 px-0.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="font-mono text-xs font-semibold text-[#A42A22] tabular-nums">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3 className="truncate font-editorial text-xl tracking-[-0.015em] text-[#151413] sm:text-2xl">
                {project.title}
              </h3>
              {metric && (
                <span
                  className={cn(
                    'shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums',
                    metric.isLiveMs
                      ? 'bg-[#E6F2EC] text-[#166534]'
                      : 'bg-[#EAE3D5] text-[#57534E]',
                  )}
                >
                  {metric.text}
                </span>
              )}
            </div>
            {project.category && (
              <span className="hidden shrink-0 font-mono text-[11px] text-[#57534E] sm:inline">
                {project.category}
              </span>
            )}
          </div>

          {/* Edge-to-edge true 16:9 E2EVideoStage with zero dark outer backing */}
          <E2EVideoStage
            project={project}
            priority={index === 0}
            active={isNearActive}
            compact
            onInspect={onInspect}
            className="rounded-xl border border-[#D9D1C1]/85"
          />

          {/* Compact Plate Caption & Actions Footer */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 px-0.5">
            <p className="line-clamp-1 min-w-0 flex-1 text-xs text-[#57534E] sm:text-sm">
              {project.tagline || project.category}
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={onInspect}
                aria-label={`Inspect ${project.title}`}
                className={cn(
                  'inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#151413] px-3.5 text-xs font-medium text-[#FDFBF7] transition-colors hover:bg-[#2B2927]',
                  FOCUS_RING,
                )}
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Inspect</span>
              </button>
              <button
                type="button"
                onClick={onInspectArchitecture}
                aria-label={`Inspect architecture of ${project.title}`}
                className={cn(
                  'inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C8372D]/35 bg-[#FDFBF7] px-3 text-xs font-medium text-[#A42A22] transition-colors hover:bg-[#C8372D]/[0.07]',
                  FOCUS_RING,
                )}
              >
                <Network className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Architecture</span>
              </button>
              {visitUrl && (
                <a
                  href={visitUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Visit ${project.title} live site`}
                  className={cn(
                    'inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D9D1C1] bg-[#F6F3EC] px-3 text-xs font-medium text-[#151413] transition-colors hover:bg-[#EAE3D5]',
                    FOCUS_RING,
                  )}
                >
                  <span>Visit</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </motion.article>
      </div>
    </>
  )
}

export function Edition01WashiKanji({
  projects,
  experiences,
  educations,
  publications,
  latencyMap,
  liveApps,
  stressReport,
  onInspectProject,
  onOpenBenchmarks,
}: PortfolioDesignViewProps) {
  const shouldReduceMotion = Boolean(useReducedMotion())
  const editionHref = useEditionHref()
  const profile = usePortfolioProfile()

  const heroRef = useRef<HTMLElement>(null)
  const deckRef = useRef<HTMLDivElement>(null)
  const mobileDeckRef = useRef<HTMLDivElement>(null)
  const benchRef = useRef<HTMLElement>(null)
  const careerRef = useRef<HTMLElement>(null)
  const openSourceRef = useRef<HTMLElement>(null)
  const researchRef = useRef<HTMLElement>(null)
  const educationRef = useRef<HTMLElement>(null)
  const plateRefs = useRef<Array<HTMLDivElement | null>>([])
  const mobilePlateRefs = useRef<Array<HTMLElement | null>>([])
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  // Hero counter-parallax dual-layer woodblock Kanji (創造)
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })
  const heroKanjiY = useSpring(
    useTransform(heroScroll, [0, 1], [0, 72]),
    WASHI_PARALLAX_SPRING,
  )
  const heroKanjiX = useSpring(
    useTransform(heroScroll, [0, 1], [0, -24]),
    WASHI_PARALLAX_SPRING,
  )
  const heroKanjiScale = useSpring(
    useTransform(heroScroll, [0, 1], [1, 0.94]),
    WASHI_PARALLAX_SPRING,
  )
  const heroGhostY = useSpring(
    useTransform(heroScroll, [0, 1], [0, 108]),
    WASHI_PARALLAX_SPRING,
  )
  const heroGhostX = useSpring(
    useTransform(heroScroll, [0, 1], [0, 20]),
    WASHI_PARALLAX_SPRING,
  )

  // Magnetic pointer-attracted CTA (zero React re-renders during pointer move)
  const rawMagX = useMotionValue(0)
  const rawMagY = useMotionValue(0)
  const magX = useSpring(rawMagX, WASHI_MAGNETIC_SPRING)
  const magY = useSpring(rawMagY, WASHI_MAGNETIC_SPRING)
  const magInnerX = useTransform(magX, (v) => v * 0.45)
  const magInnerY = useTransform(magY, (v) => v * 0.45)

  const handleCtaPointerMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (shouldReduceMotion || e.pointerType !== 'mouse') return
    const rect = e.currentTarget.getBoundingClientRect()
    const dx = e.clientX - (rect.left + rect.width / 2)
    const dy = e.clientY - (rect.top + rect.height / 2)
    rawMagX.set(Math.max(-16, Math.min(16, dx * 0.22)))
    rawMagY.set(Math.max(-10, Math.min(10, dy * 0.28)))
  }

  const handleCtaPointerLeave = () => {
    rawMagX.set(0)
    rawMagY.set(0)
  }

  // Scroll-pinned stacked deck counter-parallax Kanji + rail progress
  const { scrollYProgress: deckParallax } = useScroll({
    target: deckRef,
    offset: ['start end', 'end start'],
  })
  const deckKanjiY = useSpring(
    useTransform(deckParallax, [0, 1], [48, -68]),
    WASHI_PARALLAX_SPRING,
  )
  const deckKanjiX = useSpring(
    useTransform(deckParallax, [0, 1], [36, -24]),
    WASHI_PARALLAX_SPRING,
  )
  const deckGhostY = useSpring(
    useTransform(deckParallax, [0, 1], [72, -44]),
    WASHI_PARALLAX_SPRING,
  )
  const deckGhostX = useSpring(
    useTransform(deckParallax, [0, 1], [54, -10]),
    WASHI_PARALLAX_SPRING,
  )
  const { scrollYProgress: deckProgress } = useScroll({
    target: deckRef,
    offset: ['start 88px', 'end end'],
  })
  const railScaleY = useSpring(deckProgress, WASHI_PLATE_SPRING)

  // Benchmarks counter-parallax Kanji (証)
  const { scrollYProgress: benchScroll } = useScroll({
    target: benchRef,
    offset: ['start end', 'end start'],
  })
  const benchKanjiY = useSpring(
    useTransform(benchScroll, [0, 1], [54, -54]),
    WASHI_PARALLAX_SPRING,
  )
  const benchKanjiX = useSpring(
    useTransform(benchScroll, [0, 1], [24, -24]),
    WASHI_PARALLAX_SPRING,
  )
  const benchGhostY = useSpring(
    useTransform(benchScroll, [0, 1], [76, -34]),
    WASHI_PARALLAX_SPRING,
  )

  // Career counter-parallax Kanji (軌跡)
  const { scrollYProgress: careerScroll } = useScroll({
    target: careerRef,
    offset: ['start end', 'end start'],
  })
  const careerKanjiY = useSpring(
    useTransform(careerScroll, [0, 1], [46, -54]),
    WASHI_PARALLAX_SPRING,
  )
  const careerKanjiX = useSpring(
    useTransform(careerScroll, [0, 1], [-18, 22]),
    WASHI_PARALLAX_SPRING,
  )
  const careerGhostY = useSpring(
    useTransform(careerScroll, [0, 1], [68, -32]),
    WASHI_PARALLAX_SPRING,
  )

  // Open Source counter-parallax Kanji (貢献)
  const { scrollYProgress: openSourceScroll } = useScroll({
    target: openSourceRef,
    offset: ['start end', 'end start'],
  })
  const openSourceKanjiY = useSpring(
    useTransform(openSourceScroll, [0, 1], [46, -54]),
    WASHI_PARALLAX_SPRING,
  )
  const openSourceKanjiX = useSpring(
    useTransform(openSourceScroll, [0, 1], [20, -20]),
    WASHI_PARALLAX_SPRING,
  )
  const openSourceGhostY = useSpring(
    useTransform(openSourceScroll, [0, 1], [70, -32]),
    WASHI_PARALLAX_SPRING,
  )

  // Research counter-parallax Kanji (量子)
  const { scrollYProgress: researchScroll } = useScroll({
    target: researchRef,
    offset: ['start end', 'end start'],
  })
  const researchKanjiY = useSpring(
    useTransform(researchScroll, [0, 1], [48, -56]),
    WASHI_PARALLAX_SPRING,
  )
  const researchKanjiX = useSpring(
    useTransform(researchScroll, [0, 1], [24, -24]),
    WASHI_PARALLAX_SPRING,
  )
  const researchGhostY = useSpring(
    useTransform(researchScroll, [0, 1], [72, -30]),
    WASHI_PARALLAX_SPRING,
  )

  // Education counter-parallax Kanji (学歴)
  const { scrollYProgress: educationScroll } = useScroll({
    target: educationRef,
    offset: ['start end', 'end start'],
  })
  const educationKanjiY = useSpring(
    useTransform(educationScroll, [0, 1], [44, -52]),
    WASHI_PARALLAX_SPRING,
  )
  const educationKanjiX = useSpring(
    useTransform(educationScroll, [0, 1], [-18, 20]),
    WASHI_PARALLAX_SPRING,
  )
  const educationGhostY = useSpring(
    useTransform(educationScroll, [0, 1], [66, -30]),
    WASHI_PARALLAX_SPRING,
  )

  // Ordered 8 flagship plates
  const featuredProjects = useMemo(() => {
    const bySlug = new Map<string, ProjectData>()
    for (const p of projects) {
      if (p.slug) bySlug.set(p.slug, p)
    }
    const ordered: ProjectData[] = []
    const seen = new Set<number>()
    for (const slug of FLAGSHIP_ORDER) {
      const match = bySlug.get(slug)
      if (match && !seen.has(match.id)) {
        ordered.push(match)
        seen.add(match.id)
      }
    }
    for (const p of projects) {
      if (ordered.length >= 8) break
      if (p.featured && !seen.has(p.id)) {
        ordered.push(p)
        seen.add(p.id)
      }
    }
    if (ordered.length < 8) {
      for (const p of projects) {
        if (ordered.length >= 8) break
        if (!seen.has(p.id)) {
          ordered.push(p)
          seen.add(p.id)
        }
      }
    }
    return ordered
  }, [projects])

  const featuredIndexById = useMemo(() => {
    const map = new Map<number, number>()
    featuredProjects.forEach((p, idx) => map.set(p.id, idx))
    return map
  }, [featuredProjects])

  const videoCount = useMemo(
    () => projects.filter((p) => Boolean(p.video_url)).length,
    [projects],
  )
  const liveCount = useMemo(
    () => projects.filter((p) => isLiveProject(p, latencyMap)).length,
    [projects, latencyMap],
  )
  const enterpriseCount = Math.max(0, projects.length - liveCount)

  const latencyValues = useMemo(
    () =>
      Object.values(latencyMap).filter(
        (n) => typeof n === 'number' && Number.isFinite(n) && n > 0,
      ),
    [latencyMap],
  )
  const minLatency = latencyValues.length > 0 ? Math.min(...latencyValues) : 75
  const maxLatency = latencyValues.length > 0 ? Math.max(...latencyValues) : 252
  const telemetryRangeLabel =
    minLatency === maxLatency
      ? `${minLatency}ms live`
      : `${minLatency}ms–${maxLatency}ms live`

  const [activeDeckIndex, setActiveDeckIndex] = useState(0)
  const [mobileActiveIndex, setMobileActiveIndex] = useState(0)
  const [showFullIndex, setShowFullIndex] = useState(false)
  const [indexFilter, setIndexFilter] = useState<IndexFilterKey>('all')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [openExpId, setOpenExpId] = useState<number | null>(
    experiences[0]?.id ?? null,
  )
  const [activeTab, setActiveTab] = useState<ResearchTabKey>('papers')

  // Sync desktop active plate index directly from deckProgress (zero scroll listeners)
  useMotionValueEvent(deckProgress, 'change', (latest) => {
    const count = featuredProjects.length
    if (count <= 1) return
    const nextIdx = Math.min(
      count - 1,
      Math.max(0, Math.floor(latest * (count - 1) + 0.35)),
    )
    setActiveDeckIndex((prev) => (prev === nextIdx ? prev : nextIdx))
  })

  // Observe mobile plate cards so strictly 1 video decodes at a time on mobile
  useEffect(() => {
    const nodes = mobilePlateRefs.current.filter(
      (n): n is HTMLElement => n !== null,
    )
    if (nodes.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idxAttr = entry.target.getAttribute('data-mobile-plate-index')
            const idx = idxAttr ? Number(idxAttr) : NaN
            if (!Number.isNaN(idx)) {
              setMobileActiveIndex(idx)
            }
          }
        }
      },
      { rootMargin: '-25% 0px -45% 0px', threshold: 0 },
    )

    nodes.forEach((n) => observer.observe(n))
    return () => observer.disconnect()
  }, [featuredProjects.length])

  const activeChapter =
    WORK_CHAPTERS[
      Math.min(WORK_CHAPTERS.length - 1, Math.floor(activeDeckIndex / 2))
    ]

  const filteredIndexProjects = useMemo(() => {
    if (indexFilter === 'live') {
      return projects.filter((p) => isLiveProject(p, latencyMap))
    }
    if (indexFilter === 'enterprise') {
      return projects.filter((p) => !isLiveProject(p, latencyMap))
    }
    return projects
  }, [projects, indexFilter, latencyMap])

  const totalSystems = projects.length || 15

  const jumpToPlate = (idx: number) => {
    setActiveDeckIndex(idx)
    const el = plateRefs.current[idx]
    if (el) {
      const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 76)
      window.scrollTo({
        top,
        behavior: shouldReduceMotion ? 'auto' : 'smooth',
      })
    }
  }

  const jumpToMobilePlate = (idx: number) => {
    setMobileActiveIndex(idx)
    const el = mobilePlateRefs.current[idx]
    if (el) {
      el.scrollIntoView({
        behavior: shouldReduceMotion ? 'auto' : 'smooth',
        block: 'start',
      })
    }
  }

  const jumpToFullIndex = () => {
    setShowFullIndex(true)
    window.setTimeout(() => {
      document.getElementById('washi-index-drawer')?.scrollIntoView({
        behavior: shouldReduceMotion ? 'auto' : 'smooth',
        block: 'start',
      })
    }, 60)
  }

  const { openSource, researchPapers, researchCredentials } = useMemo(
    () => splitPortfolioTaxonomy(publications),
    [publications],
  )

  const researchTabs: Array<{
    key: ResearchTabKey
    label: string
    items: PublicationData[]
  }> = [
    { key: 'papers', label: 'Papers & Research', items: researchPapers },
    { key: 'certs', label: 'Credentials', items: researchCredentials },
  ]

  const currentTabData =
    researchTabs.find((tab) => tab.key === activeTab) ?? researchTabs[0]

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex = index
    if (e.key === 'ArrowRight') nextIndex = (index + 1) % researchTabs.length
    else if (e.key === 'ArrowLeft')
      nextIndex = (index - 1 + researchTabs.length) % researchTabs.length
    else if (e.key === 'Home') nextIndex = 0
    else if (e.key === 'End') nextIndex = researchTabs.length - 1
    else return

    e.preventDefault()
    const nextTab = researchTabs[nextIndex]
    setActiveTab(nextTab.key)
    tabRefs.current[nextIndex]?.focus()
  }

  return (
    <div
      id="top"
      className="relative min-h-screen overflow-x-clip bg-[#F6F3EC] text-[#151413] selection:bg-[#151413] selection:text-[#FDFBF7]"
    >
      {/* Subtle static mulberry paper grain texture (zero animation cost) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 opacity-[0.026]"
        style={{ backgroundImage: WASHI_GRAIN_BG }}
      />

      {/* Bespoke Sticky Washi Header */}
      <header className="sticky top-0 z-40 border-b border-[#D9D1C1] bg-[#F6F3EC]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <a
            href="#top"
            className={cn(
              'inline-flex min-h-9 shrink-0 items-center gap-2.5 rounded-md px-1 font-display text-sm font-semibold tracking-tight text-[#151413] transition-opacity hover:opacity-80 sm:text-[15px]',
              FOCUS_RING,
            )}
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-[#C8372D]"
            />
            <span>Souala Elhoussine</span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-0.5 lg:flex"
          >
            {PORTFOLIO_NAV_ITEMS.map((item) =>
              item.isRoute ? (
                <Link
                  key={item.href}
                  href={editionHref(item.href)}
                  className={cn(
                    'inline-flex min-h-9 items-center whitespace-nowrap rounded-md px-2.5 text-xs font-medium text-[#57534E] transition-colors hover:bg-[#EAE3D5]/75 hover:text-[#151413]',
                    FOCUS_RING,
                  )}
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'inline-flex min-h-9 items-center whitespace-nowrap rounded-md px-2.5 text-xs font-medium text-[#57534E] transition-colors hover:bg-[#EAE3D5]/75 hover:text-[#151413]',
                    FOCUS_RING,
                  )}
                >
                  {item.label}
                </a>
              ),
            )}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onOpenBenchmarks}
              className={cn(
                'inline-flex min-h-9 items-center gap-2 rounded-full border border-[#166534]/25 bg-[#E6F2EC] px-3 font-mono text-xs font-medium text-[#166534] transition-colors hover:bg-[#D7EBDF]',
                FOCUS_RING,
              )}
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[#166534]"
              />
              <span>{minLatency}ms Verified</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="washi-mobile-nav"
              aria-label="Toggle navigation menu"
              className={cn(
                'inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#D9D1C1] bg-[#FDFBF7] text-[#151413] transition-colors hover:bg-[#EAE3D5] lg:hidden',
                FOCUS_RING,
              )}
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {mobileMenuOpen && (
            <motion.nav
              id="washi-mobile-nav"
              aria-label="Mobile navigation"
              initial={
                shouldReduceMotion ? { opacity: 1 } : { opacity: 0, height: 0 }
              }
              animate={{ opacity: 1, height: 'auto' }}
              exit={
                shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }
              }
              transition={{
                duration: shouldReduceMotion ? 0 : 0.18,
                ease: 'easeOut',
              }}
              className="overflow-hidden border-t border-[#D9D1C1] bg-[#FDFBF7] lg:hidden"
            >
              <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3">
                {PORTFOLIO_NAV_ITEMS.map((item) =>
                  item.isRoute ? (
                    <Link
                      key={item.href}
                      href={editionHref(item.href)}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        'flex min-h-10 items-center rounded-md px-3 text-sm font-medium text-[#151413] transition-colors hover:bg-[#EAE3D5]',
                        FOCUS_RING,
                      )}
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        'flex min-h-10 items-center rounded-md px-3 text-sm font-medium text-[#151413] transition-colors hover:bg-[#EAE3D5]',
                        FOCUS_RING,
                      )}
                    >
                      {item.label}
                    </a>
                  ),
                )}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* 1. Poster Hero — Clip-Path Reveal, Magnetic CTA & Brutalist Woodblock Kanshi */}
      <section
        ref={heroRef}
        aria-labelledby="washi-hero-heading"
        className="relative flex min-h-[min(82svh,740px)] flex-col justify-center overflow-hidden bg-[#F6F3EC]"
      >
        {/* Desktop & Tablet (md+): Monumental vertical poetic Kanshi hanging scroll (静中築万象 / 匠心貫歳月) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 hidden overflow-hidden select-none md:block"
        >
          <div className="absolute top-1/2 right-4 -translate-y-1/2 lg:right-8 xl:right-12">
            <WashiVerticalPoem
              poem={KANJI_POEMS.hero}
              align="right"
              size="hero"
              yPrimary={heroKanjiY}
              yGhost={heroGhostY}
              xPrimary={heroKanjiX}
              xGhost={heroGhostX}
              scalePrimary={heroKanjiScale}
              shouldReduceMotion={shouldReduceMotion}
            />
          </div>
          {/* Directional Washi paper reading-corridor shield: keeps left headline 100% pure while exposing full brutalist right ink */}
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,#F6F3EC_0%,#F6F3EC_54%,rgba(246,243,236,0)_74%)]" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:py-20">
          {/* Mobile (< md): Dedicated full-width brutalist high-contrast woodblock Kanji masthead above headline (zero overlap!) */}
          <div
            aria-hidden="true"
            className="mb-7 flex items-center justify-between gap-3 border-b border-[#D9D1C1] pb-5 select-none md:hidden"
          >
            <div className="min-w-0">
              <span className="block font-kanji text-[clamp(2.5rem,12.5vw,3.75rem)] leading-[0.98] font-black tracking-[0.08em] text-[#151413] drop-shadow-[3px_3px_0_rgba(200,55,45,0.82)]">
                {KANJI_POEMS.hero.line1}
              </span>
              <span className="mt-1 block font-kanji text-[clamp(1.35rem,6.5vw,2rem)] leading-none font-black tracking-[0.16em] text-[#C8372D]">
                {KANJI_POEMS.hero.line2}
              </span>
            </div>
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center border-2 border-[#C8372D] bg-[#C8372D] font-kanji text-2xl leading-none font-black text-[#FDFBF7] shadow-sm">
              {KANJI_POEMS.hero.seal}
            </span>
          </div>

          <div className="max-w-xl lg:max-w-[40rem]">
            <motion.div
              aria-hidden="true"
              initial={shouldReduceMotion ? { scaleX: 1 } : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.55,
                ease: WASHI_REVEAL_EASE,
              }}
              className="mb-5 h-[2px] w-12 origin-left bg-[#C8372D] sm:mb-6"
            />

            <h1
              id="washi-hero-heading"
              className="font-editorial text-[2.2rem] leading-[1.06] tracking-[-0.025em] text-[#151413] sm:text-6xl sm:leading-[1.03] sm:tracking-[-0.02em] lg:text-[4.5rem]"
            >
              {HERO_LINES.map((line, idx) => (
                <span key={line} className="block overflow-hidden pb-[0.06em]">
                  <motion.span
                    className="block"
                    initial={
                      shouldReduceMotion
                        ? { opacity: 1 }
                        : { clipPath: 'inset(0 0 100% 0)', y: '18%' }
                    }
                    animate={{ clipPath: 'inset(0 0 0% 0)', y: '0%' }}
                    transition={{
                      duration: shouldReduceMotion ? 0 : 0.72,
                      delay: shouldReduceMotion ? 0 : idx * 0.11,
                      ease: WASHI_REVEAL_EASE,
                    }}
                  >
                    {line}
                  </motion.span>
                </span>
              ))}
            </h1>

            <motion.p
              initial={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { clipPath: 'inset(0 0 100% 0)', y: '12%' }
              }
              animate={{ clipPath: 'inset(0 0 0% 0)', y: '0%' }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.6,
                delay: shouldReduceMotion ? 0 : 0.38,
                ease: WASHI_REVEAL_EASE,
              }}
              className="mt-5 max-w-xl text-[15px] leading-relaxed text-[#57534E] sm:mt-6 sm:text-lg"
            >
              Software Engineer at Akakus, Co-Founder of Kodotiq, Quantum
              Computing PhD Researcher at USTHB.
            </motion.p>

            {/* Magnetic CTA + Proof Strip */}
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.52,
                delay: shouldReduceMotion ? 0 : 0.48,
                ease: WASHI_REVEAL_EASE,
              }}
              className="mt-8 flex max-w-xl flex-col items-start gap-5 border-t border-[#D9D1C1] pt-5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-7 sm:gap-y-4"
            >
              <motion.a
                href="#work"
                onPointerMove={handleCtaPointerMove}
                onPointerLeave={handleCtaPointerLeave}
                style={shouldReduceMotion ? undefined : { x: magX, y: magY }}
                className={cn(
                  'group inline-flex min-h-11 items-center gap-2.5 rounded-full bg-[#151413] px-6 text-sm font-medium text-[#FDFBF7] shadow-[0_12px_28px_-14px_rgba(21,20,19,0.55)] transition-colors hover:bg-[#2B2927]',
                  FOCUS_RING,
                )}
              >
                <motion.span
                  style={
                    shouldReduceMotion
                      ? undefined
                      : { x: magInnerX, y: magInnerY }
                  }
                  className="inline-flex items-center gap-2"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[#C8372D] transition-transform duration-200 group-hover:scale-125"
                  />
                  <span>Explore Selected Work</span>
                  <ArrowDown
                    aria-hidden="true"
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-y-0.5"
                  />
                </motion.span>
              </motion.a>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <button
                  type="button"
                  onClick={onOpenBenchmarks}
                  className={cn(
                    'inline-flex min-h-9 items-center gap-2 rounded-md font-mono text-xs text-[#151413] underline-offset-4 transition-colors hover:text-[#166534] hover:underline sm:text-sm',
                    FOCUS_RING,
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-[#166534]"
                  />
                  <span className="tabular-nums">{telemetryRangeLabel}</span>
                </button>

                <a
                  href="#work"
                  className={cn(
                    'inline-flex min-h-9 items-center rounded-md font-mono text-xs text-[#57534E] underline-offset-4 transition-colors hover:text-[#151413] hover:underline sm:text-sm',
                    FOCUS_RING,
                  )}
                >
                  {totalSystems} systems
                </a>

                <a
                  href="#research"
                  className={cn(
                    'inline-flex min-h-9 items-center rounded-md font-mono text-xs text-[#57534E] underline-offset-4 transition-colors hover:text-[#151413] hover:underline sm:text-sm',
                    FOCUS_RING,
                  )}
                >
                  #1 PhD rank
                </a>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Signature #work — Scroll-Pinned Stacked Art-Print Cinema */}
      <section
        id="work"
        aria-labelledby="washi-work-heading"
        className="relative scroll-mt-16 overflow-x-clip border-t border-[#D9D1C1] bg-[#F6F3EC]"
      >
        <div className="pt-12 pb-16 sm:pt-14 sm:pb-20">
          {/* Section Header + Mobile bold high-contrast woodblock Kanji stamp */}
          <div className="relative z-10 mx-auto mb-6 flex max-w-7xl flex-wrap items-end justify-between gap-4 px-4 sm:mb-8 sm:px-6 lg:pr-52 xl:pr-64">
            <div>
              <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#A42A22] uppercase">
                Portfolio · 2023–2026
              </p>
              <h2
                id="washi-work-heading"
                className="mt-1.5 font-editorial text-4xl leading-none tracking-[-0.02em] text-[#151413] sm:text-5xl"
              >
                Selected Systems
              </h2>
            </div>

            <div className="flex w-full items-center justify-between gap-4 sm:w-auto">
              <span className="font-mono text-xs text-[#57534E] tabular-nums">
                {featuredProjects.length} flagship plates · {totalSystems} shipped
              </span>
              <span
                aria-hidden="true"
                className="inline-flex items-center gap-2 select-none lg:hidden"
              >
                <span className="font-kanji text-2xl leading-none font-black tracking-[0.12em] text-[#151413]">
                  {activeChapter.poem.line1}
                </span>
                <span className="inline-flex h-8 w-8 items-center justify-center bg-[#C8372D] font-kanji text-sm font-black text-[#FDFBF7]">
                  {activeChapter.poem.seal}
                </span>
              </span>
            </div>
          </div>

          {/* DESKTOP (lg+): Full-bleed sticky vertical Kanshi poem + Stacked Deck + Left Sticky Rail */}
          <div ref={deckRef} className="relative hidden w-full lg:block">
            {/* Full-bleed Sticky Vertical Poetic Scroll Backdrop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 select-none"
            >
              <div className="sticky top-0 flex h-[100svh] w-full items-center justify-end overflow-hidden pr-2 xl:pr-6">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeChapter.poem.line1}
                    initial={
                      shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 18 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -18 }
                    }
                    transition={{
                      duration: shouldReduceMotion ? 0 : 0.4,
                      ease: WASHI_REVEAL_EASE,
                    }}
                  >
                    <WashiVerticalPoem
                      poem={activeChapter.poem}
                      align="right"
                      size="section"
                      yPrimary={deckKanjiY}
                      yGhost={deckGhostY}
                      xPrimary={deckKanjiX}
                      xGhost={deckGhostX}
                      shouldReduceMotion={shouldReduceMotion}
                    />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-[248px_minmax(0,1fr)] gap-7 px-6 lg:pr-52 xl:grid-cols-[276px_minmax(0,1fr)] xl:gap-10 xl:pr-64">
              {/* Left Sticky Quick-Jump Chapter Rail */}
              <aside
                aria-label="Featured systems chapter rail"
                className="min-w-0"
              >
                <div className="sticky top-24 z-20 space-y-5 rounded-2xl bg-[#F6F3EC]/95 p-3 backdrop-blur-sm">
                  {/* Active Chapter Poetic Verse Header */}
                  <div className="flex items-end justify-between gap-2 border-b border-[#D9D1C1] pb-4">
                    <div className="min-w-0">
                      <span
                        aria-hidden="true"
                        className="block font-kanji text-base leading-none font-bold tracking-[0.2em] text-[#C8372D]"
                      >
                        {activeChapter.poem.line1}
                      </span>
                      <span className="mt-1.5 block truncate font-mono text-[10.5px] font-medium text-[#57534E]">
                        {activeChapter.poem.gloss}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-semibold text-[#151413] tabular-nums">
                      {String(activeDeckIndex + 1).padStart(2, '0')} /{' '}
                      {String(featuredProjects.length).padStart(2, '0')}
                    </span>
                  </div>

                  {/* Quick-Jump Index Rows + Vertical Scroll Progress Hairline */}
                  <div className="relative pl-3">
                    {/* Track */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-1 left-0 w-[2px] rounded-full bg-[#D9D1C1]"
                    >
                      <motion.div
                        style={
                          shouldReduceMotion
                            ? { scaleY: (activeDeckIndex + 1) / Math.max(1, featuredProjects.length) }
                            : { scaleY: railScaleY }
                        }
                        className="h-full w-full origin-top rounded-full bg-[#C8372D]"
                      />
                    </div>

                    <div className="space-y-0.5">
                      {featuredProjects.map((project, idx) => {
                        const isActive = idx === activeDeckIndex
                        const metric = getMetricDisplay(project, latencyMap)
                        return (
                          <button
                            key={project.id}
                            type="button"
                            onClick={() => jumpToPlate(idx)}
                            aria-current={isActive ? 'true' : undefined}
                            className={cn(
                              'relative flex min-h-10 w-full items-center justify-between gap-3 rounded-r-lg px-3 py-2 text-left transition-colors',
                              FOCUS_RING,
                              isActive
                                ? 'bg-[#EAE3D5]/80 text-[#151413]'
                                : 'text-[#57534E] hover:bg-[#EAE3D5]/45 hover:text-[#151413]',
                            )}
                          >
                            {isActive &&
                              (shouldReduceMotion ? (
                                <span
                                  aria-hidden="true"
                                  className="absolute inset-y-1.5 -left-[1px] w-[3px] rounded-full bg-[#C8372D]"
                                />
                              ) : (
                                <motion.span
                                  layoutId="washi-rail-active"
                                  transition={WASHI_PLATE_SPRING}
                                  aria-hidden="true"
                                  className="absolute inset-y-1.5 -left-[1px] w-[3px] rounded-full bg-[#C8372D]"
                                />
                              ))}
                            <span className="flex min-w-0 items-center gap-2">
                              <span
                                className={cn(
                                  'font-mono text-[11px] tabular-nums',
                                  isActive
                                    ? 'font-semibold text-[#A42A22]'
                                    : 'text-[#57534E]',
                                )}
                              >
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span
                                className={cn(
                                  'truncate text-[13px]',
                                  isActive ? 'font-semibold text-[#151413]' : 'font-medium',
                                )}
                              >
                                {getCompactRailTitle(project.title)}
                              </span>
                            </span>
                            {metric && (
                              <span
                                className={cn(
                                  'shrink-0 font-mono text-[10px] tracking-[-0.01em] whitespace-nowrap tabular-nums',
                                  metric.isLiveMs && isActive
                                    ? 'font-semibold text-[#166534]'
                                    : 'text-[#57534E]',
                                )}
                              >
                                {getCompactRailMetric(metric.text)}
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Jump to Full 15-System Ledger */}
                  <button
                    type="button"
                    onClick={jumpToFullIndex}
                    className={cn(
                      'inline-flex min-h-9 w-full items-center justify-between rounded-lg border border-[#D9D1C1] bg-[#FDFBF7] px-3 font-mono text-xs font-medium text-[#151413] transition-colors hover:bg-[#EAE3D5]',
                      FOCUS_RING,
                    )}
                  >
                    <span>Jump to all {totalSystems}</span>
                    <ArrowDown aria-hidden="true" className="h-3.5 w-3.5 text-[#A42A22]" />
                  </button>
                </div>
              </aside>

              {/* Right Column: Tiered Scroll-Pinned 16:9 Art-Print Plates */}
              <div className="min-w-0 pb-12">
                {featuredProjects.map((project, idx) => (
                  <ArtPrintPlate
                    key={project.id}
                    project={project}
                    index={idx}
                    total={featuredProjects.length}
                    isActive={idx === activeDeckIndex}
                    isNearActive={Math.abs(idx - activeDeckIndex) <= 1}
                    deckProgress={deckProgress}
                    metric={getMetricDisplay(project, latencyMap)}
                    shouldReduceMotion={shouldReduceMotion}
                    onInspect={() => onInspectProject(project, 'overview')}
                    onInspectArchitecture={() =>
                      onInspectProject(project, 'architecture')
                    }
                    registerRef={(el) => {
                      plateRefs.current[idx] = el
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* MOBILE & TABLET (< lg): Non-sticky clean vertical art-print cards + sticky chapter pill strip */}
          <div ref={mobileDeckRef} className="mx-auto max-w-7xl px-4 sm:px-6 lg:hidden">
            <div
              role="navigation"
              aria-label="Quick jump to featured system"
              className="sticky top-16 z-30 -mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto border-b border-[#D9D1C1] bg-[#F6F3EC]/95 px-4 py-2.5 backdrop-blur-md sm:-mx-6 sm:px-6"
            >
              {featuredProjects.map((project, idx) => {
                const isActive = idx === mobileActiveIndex
                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => jumpToMobilePlate(idx)}
                    aria-current={isActive ? 'true' : undefined}
                    className={cn(
                      'inline-flex min-h-9 shrink-0 snap-start items-center gap-1.5 rounded-full border px-3 text-xs font-medium whitespace-nowrap transition-colors',
                      FOCUS_RING,
                      isActive
                        ? 'border-[#151413] bg-[#151413] text-[#FDFBF7]'
                        : 'border-[#D9D1C1] bg-[#FDFBF7] text-[#151413] hover:bg-[#EAE3D5]',
                    )}
                  >
                    <span className="font-mono text-[10px] tabular-nums opacity-75">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{getCompactRailTitle(project.title)}</span>
                  </button>
                )
              })}
            </div>

            <div className="space-y-6 pt-5">
              {featuredProjects.map((project, idx) => {
                const metric = getMetricDisplay(project, latencyMap)
                const visitUrl = project.live_url || project.link || null
                return (
                  <article
                    key={project.id}
                    id={`mobile-plate-${project.slug}`}
                    data-mobile-plate-index={idx}
                    ref={(el) => {
                      mobilePlateRefs.current[idx] = el
                    }}
                    className="scroll-mt-[136px] rounded-2xl border border-[#D9D1C1] bg-[#FDFBF7] p-3.5 shadow-[0_14px_34px_-24px_rgba(21,20,19,0.22)] sm:p-4"
                  >
                    <div className="mb-3 flex items-center justify-between gap-2 px-0.5">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#A42A22] tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <h3 className="truncate font-editorial text-xl leading-tight text-[#151413]">
                          {project.title}
                        </h3>
                      </div>
                      {metric && (
                        <span
                          className={cn(
                            'shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums',
                            metric.isLiveMs
                              ? 'bg-[#E6F2EC] text-[#166534]'
                              : 'bg-[#EAE3D5] text-[#57534E]',
                          )}
                        >
                          {metric.text}
                        </span>
                      )}
                    </div>

                    <E2EVideoStage
                      project={project}
                      priority={idx === 0}
                      active={mobileActiveIndex === idx}
                      compact
                      onInspect={() => onInspectProject(project, 'overview')}
                      className="rounded-xl border border-[#D9D1C1]/85"
                    />

                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 px-0.5">
                      <p className="line-clamp-2 min-w-0 flex-1 text-xs leading-relaxed text-[#57534E]">
                        {project.tagline || project.category}
                      </p>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onInspectProject(project, 'overview')}
                          aria-label={`Inspect ${project.title}`}
                          className={cn(
                            'inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#151413] px-3 text-xs font-medium text-[#FDFBF7] transition-colors hover:bg-[#2B2927]',
                            FOCUS_RING,
                          )}
                        >
                          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Inspect</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onInspectProject(project, 'architecture')
                          }
                          aria-label={`Inspect architecture of ${project.title}`}
                          className={cn(
                            'inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C8372D]/35 bg-[#FDFBF7] px-3 text-xs font-medium text-[#A42A22] transition-colors hover:bg-[#C8372D]/[0.07]',
                            FOCUS_RING,
                          )}
                        >
                          <Network className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Architecture</span>
                        </button>
                        {visitUrl && (
                          <a
                            href={visitUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Visit ${project.title} live site`}
                            className={cn(
                              'inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D9D1C1] bg-[#F6F3EC] px-3 text-xs font-medium text-[#151413] transition-colors hover:bg-[#EAE3D5]',
                              FOCUS_RING,
                            )}
                          >
                            <span>Visit</span>
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </div>

          {/* Full 15-System Index Collapsible Woodblock Ledger Drawer */}
          <div id="washi-index-drawer" className="relative z-20 mx-auto mt-10 max-w-7xl scroll-mt-24 px-4 sm:px-6">
            <button
              type="button"
              aria-expanded={showFullIndex}
              aria-controls="washi-all-systems-ledger"
              onClick={() => setShowFullIndex((prev) => !prev)}
              className={cn(
                'flex min-h-12 w-full items-center justify-between gap-4 rounded-xl border border-[#D9D1C1] bg-[#FDFBF7] px-4 py-3 text-left transition-colors hover:bg-[#EAE3D5]/75 sm:px-5',
                FOCUS_RING,
              )}
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-display text-sm font-semibold text-[#151413]">
                  Full {totalSystems}-System Index
                </span>
                <span className="rounded-full bg-[#EAE3D5] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#57534E] tabular-nums">
                  {totalSystems} shipped · {videoCount} videos
                </span>
              </div>
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  'h-4 w-4 shrink-0 text-[#57534E] transition-transform duration-200',
                  showFullIndex && 'rotate-180 text-[#A42A22]',
                )}
              />
            </button>

            <AnimatePresence initial={false}>
              {showFullIndex && (
                <motion.div
                  id="washi-all-systems-ledger"
                  initial={
                    shouldReduceMotion ? { opacity: 1 } : { opacity: 0, height: 0 }
                  }
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={
                    shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }
                  }
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.24,
                    ease: 'easeOut',
                  }}
                  className="overflow-hidden"
                >
                  <div className="mt-4 space-y-4 rounded-2xl border border-[#D9D1C1] bg-[#FDFBF7]/90 p-4 sm:p-5">
                    {/* Quick Filter Pills */}
                    <div
                      role="group"
                      aria-label="Filter shipped systems"
                      className="flex flex-wrap gap-2"
                    >
                      {(
                        [
                          { key: 'all', label: `All (${totalSystems})` },
                          { key: 'live', label: `Live (${liveCount})` },
                          {
                            key: 'enterprise',
                            label: `Enterprise & AI (${enterpriseCount})`,
                          },
                        ] as const
                      ).map((chip) => {
                        const active = indexFilter === chip.key
                        return (
                          <button
                            key={chip.key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setIndexFilter(chip.key)}
                            className={cn(
                              'inline-flex min-h-9 items-center rounded-full border px-3.5 font-mono text-xs font-medium transition-colors',
                              FOCUS_RING,
                              active
                                ? 'border-[#151413] bg-[#151413] text-[#FDFBF7]'
                                : 'border-[#D9D1C1] bg-[#F6F3EC] text-[#57534E] hover:bg-[#EAE3D5] hover:text-[#151413]',
                            )}
                          >
                            {chip.label}
                          </button>
                        )
                      })}
                    </div>

                    {/* All-Systems Grid */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {filteredIndexProjects.map((project, i) => {
                        const metric = getMetricDisplay(project, latencyMap)
                        const plateIdx = featuredIndexById.get(project.id)

                        return (
                          <div
                            key={project.id}
                            className="flex flex-col justify-between gap-3 rounded-xl border border-[#D9D1C1] bg-[#FDFBF7] p-4 transition-colors hover:bg-[#EAE3D5]/65"
                          >
                            <div className="min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex min-w-0 items-baseline gap-2">
                                  <span className="shrink-0 font-mono text-[11px] font-semibold text-[#A42A22] tabular-nums">
                                    {String(i + 1).padStart(2, '0')}
                                  </span>
                                  <h4 className="truncate text-sm font-semibold text-[#151413]">
                                    {project.title}
                                  </h4>
                                </div>
                                {metric && (
                                  <span
                                    className={cn(
                                      'shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums',
                                      metric.isLiveMs
                                        ? 'bg-[#E6F2EC] text-[#166534]'
                                        : 'bg-[#EAE3D5] text-[#57534E]',
                                    )}
                                  >
                                    {metric.text}
                                  </span>
                                )}
                              </div>
                              {(project.tagline || project.category) && (
                                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#57534E]">
                                  {project.tagline || project.category}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() =>
                                  onInspectProject(project, 'overview')
                                }
                                aria-label={`Inspect ${project.title}`}
                                className={cn(
                                  'inline-flex min-h-9 items-center gap-1.5 rounded-md bg-[#151413] px-3 text-xs font-medium text-[#FDFBF7] transition-colors hover:bg-[#2B2927]',
                                  FOCUS_RING,
                                )}
                              >
                                <span>Inspect</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onInspectProject(project, 'architecture')
                                }
                                aria-label={`Inspect architecture of ${project.title}`}
                                className={cn(
                                  'inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[#C8372D]/35 bg-[#FDFBF7] px-2.5 text-xs font-medium text-[#A42A22] transition-colors hover:bg-[#C8372D]/[0.07]',
                                  FOCUS_RING,
                                )}
                              >
                                <Network
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>Architecture</span>
                              </button>
                              {plateIdx !== undefined && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (window.innerWidth >= 1024) {
                                      jumpToPlate(plateIdx)
                                    } else {
                                      jumpToMobilePlate(plateIdx)
                                    }
                                  }}
                                  className={cn(
                                    'inline-flex min-h-9 items-center rounded-md border border-[#D9D1C1] bg-[#F6F3EC] px-3 font-mono text-[11px] font-medium text-[#A42A22] transition-colors hover:bg-[#EAE3D5]',
                                    FOCUS_RING,
                                  )}
                                >
                                  Jump to plate
                                </button>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* 3. #benchmarks — Dedicated Washi Client Speed & Scale Section (証) */}
      <section
        ref={benchRef}
        id="benchmarks"
        aria-label="Production speed and scale benchmarks"
        className="relative scroll-mt-16 overflow-x-clip border-t border-[#D9D1C1] bg-[#EAE3D5]/32"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 hidden overflow-hidden select-none lg:block"
        >
          <div className="absolute top-8 right-2 xl:right-6">
            <WashiVerticalPoem
              poem={KANJI_POEMS.benchmarks}
              align="right"
              size="section"
              yPrimary={benchKanjiY}
              yGhost={benchGhostY}
              xPrimary={benchKanjiX}
              xGhost={benchKanjiX}
              shouldReduceMotion={shouldReduceMotion}
            />
          </div>
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:pr-56 xl:pr-68">
          <div className="rounded-3xl border border-[#D9D1C1] bg-[#FDFBF7] p-5 shadow-[0_14px_40px_-28px_rgba(21,20,19,0.2)] sm:p-8 lg:p-10">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-[#D9D1C1] pb-4 font-mono text-[11px] font-medium tracking-[0.12em] text-[#57534E] uppercase">
              <span className="inline-flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="font-kanji text-xl leading-none font-black tracking-[0.14em] text-[#151413] lg:text-base lg:text-[#A42A22]"
                >
                  {KANJI_POEMS.benchmarks.line1}
                </span>
                <span>Verified Production Telemetry</span>
              </span>
              <span className="text-[#166534] tabular-nums">
                {minLatency}ms Fastest Live Response
              </span>
            </div>

            <ClientBenchmarkShowcase
              liveApps={liveApps}
              stressReport={stressReport}
              onOpenFullReport={onOpenBenchmarks}
              accentColor="#A42A22"
              verifiedColor="#166534"
            />
          </div>
        </div>
      </section>

      {/* 4. Progressive-Disclosure Career Ledger — Counter-Parallax 軌跡 */}
      <section
        ref={careerRef}
        id="career"
        aria-labelledby="washi-career-heading"
        className="relative scroll-mt-16 overflow-x-clip border-t border-[#D9D1C1] bg-[#F6F3EC]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 hidden overflow-hidden select-none lg:block"
        >
          <div className="absolute top-10 left-2 xl:left-6">
            <WashiVerticalPoem
              poem={KANJI_POEMS.career}
              align="left"
              size="section"
              yPrimary={careerKanjiY}
              yGhost={careerGhostY}
              xPrimary={careerKanjiX}
              xGhost={careerKanjiX}
              shouldReduceMotion={shouldReduceMotion}
            />
          </div>
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:pl-56 xl:pl-68">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <h2
              id="washi-career-heading"
              className="font-editorial text-4xl leading-none tracking-[-0.02em] text-[#151413] sm:text-5xl"
            >
              Work Experience
            </h2>
            <span aria-hidden="true" className="inline-flex items-center gap-2 lg:hidden">
              <span className="font-kanji text-3xl leading-none font-black text-[#151413]">
                {KANJI_POEMS.career.line1}
              </span>
              <span className="inline-flex h-8 w-8 items-center justify-center bg-[#C8372D] font-kanji text-sm font-black text-[#FDFBF7]">
                {KANJI_POEMS.career.seal}
              </span>
            </span>
          </div>

          <div className="divide-y divide-[#D9D1C1] rounded-2xl border border-[#D9D1C1] bg-[#FDFBF7] shadow-[0_10px_30px_-24px_rgba(21,20,19,0.2)]">
            {experiences.map((exp) => {
              const isOpen = openExpId === exp.id
              const primaryMetric = exp.metrics?.[0]

              return (
                <div key={exp.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`washi-career-panel-${exp.id}`}
                    onClick={() => setOpenExpId(isOpen ? null : exp.id)}
                    className={cn(
                      'flex min-h-[68px] w-full items-center justify-between gap-4 px-3 py-4 text-left transition-colors sm:px-4',
                      FOCUS_RING,
                      isOpen ? 'bg-[#EAE3D5]/70' : 'hover:bg-[#EAE3D5]/45',
                    )}
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-5">
                      <span className="shrink-0 font-mono text-xs whitespace-nowrap text-[#57534E] tabular-nums sm:w-[164px]">
                        {formatPeriod(exp.start, exp.end)}
                      </span>
                      <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <span className="text-[15px] font-medium text-[#151413] sm:text-base">
                          {exp.title}
                        </span>
                        <span className="text-sm text-[#57534E]">
                          {exp.company}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      {primaryMetric && (
                        <span className="hidden rounded-full border border-[#D9D1C1] bg-[#EAE3D5]/80 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#151413] md:inline-block">
                          {primaryMetric.value}
                        </span>
                      )}
                      <ChevronDown
                        aria-hidden="true"
                        className={cn(
                          'h-4 w-4 shrink-0 text-[#57534E] transition-transform duration-200',
                          isOpen && 'rotate-180 text-[#A42A22]',
                        )}
                      />
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`washi-career-panel-${exp.id}`}
                        role="region"
                        aria-label={`${exp.title} at ${exp.company} details`}
                        initial={
                          shouldReduceMotion
                            ? { opacity: 1 }
                            : { opacity: 0, height: 0 }
                        }
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={
                          shouldReduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, height: 0 }
                        }
                        transition={{
                          duration: shouldReduceMotion ? 0 : 0.2,
                          ease: 'easeOut',
                        }}
                        className="overflow-hidden bg-[#FDFBF7]"
                      >
                        <div className="space-y-4 px-3 pt-2 pb-5 sm:pr-6 sm:pl-[200px]">
                          {exp.impact_bullets && exp.impact_bullets.length > 0 ? (
                            <ul className="space-y-2 text-sm leading-relaxed text-[#57534E]">
                              {exp.impact_bullets.map((bullet, i) => (
                                <li key={i} className="flex gap-2.5">
                                  <span
                                    aria-hidden="true"
                                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#A42A22]"
                                  />
                                  <span>{bullet}</span>
                                </li>
                              ))}
                            </ul>
                          ) : exp.description ? (
                            <p className="text-sm leading-relaxed text-[#57534E]">
                              {exp.description}
                            </p>
                          ) : null}

                          {exp.metrics && exp.metrics.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {exp.metrics.map((m, i) => (
                                <span
                                  key={`${m.label}-${i}`}
                                  className="rounded-md border border-[#D9D1C1] bg-[#F6F3EC] px-2.5 py-1 font-mono text-xs text-[#151413]"
                                >
                                  <span className="text-[#57534E]">{m.label}: </span>
                                  <span className="font-semibold text-[#151413]">
                                    {m.value}
                                  </span>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* 5. Open Source Contributions — Counter-Parallax 貢献 */}
      <section
        ref={openSourceRef}
        id="open-source"
        aria-labelledby="washi-oss-heading"
        className="relative scroll-mt-16 overflow-x-clip border-t border-[#D9D1C1] bg-[#EAE3D5]/28"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 hidden overflow-hidden select-none lg:block"
        >
          <div className="absolute top-10 right-2 xl:right-6">
            <WashiVerticalPoem
              poem={KANJI_POEMS.openSource}
              align="right"
              size="section"
              yPrimary={openSourceKanjiY}
              yGhost={openSourceGhostY}
              xPrimary={openSourceKanjiX}
              xGhost={openSourceKanjiX}
              shouldReduceMotion={shouldReduceMotion}
            />
          </div>
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:pr-56 xl:pr-68">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#A42A22] uppercase">
                Upstream PRs · Web &amp; Quantum
              </p>
              <h2
                id="washi-oss-heading"
                className="mt-1.5 font-editorial text-4xl leading-none tracking-[-0.02em] text-[#151413] sm:text-5xl"
              >
                Open Source Contributions
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-[#57534E] tabular-nums">
                {openSource.length} contributions
              </span>
              <span aria-hidden="true" className="inline-flex items-center gap-2 lg:hidden">
                <span className="font-kanji text-2xl leading-none font-black text-[#151413]">
                  {KANJI_POEMS.openSource.line1}
                </span>
                <span className="inline-flex h-8 w-8 items-center justify-center bg-[#C8372D] font-kanji text-sm font-black text-[#FDFBF7]">
                  {KANJI_POEMS.openSource.seal}
                </span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {openSource.map((item) => {
              const ecosystemLabel = getOssEcosystemLabel(item)
              const secondaryMetric = item.metrics?.find(
                (m) => !/ecosystem|domain/i.test(m.label),
              )

              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-[#D9D1C1] bg-[#FDFBF7] p-5 shadow-[0_10px_28px_-24px_rgba(21,20,19,0.2)] sm:p-6"
                >
                  <div className="min-w-0">
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-full border border-[#C8372D]/25 bg-[#C8372D]/[0.07] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#A42A22]">
                        {ecosystemLabel}
                      </span>
                      {(secondaryMetric?.value || item.status) && (
                        <span className="rounded-full border border-[#D9D1C1] bg-[#EAE3D5]/75 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#151413]">
                          {secondaryMetric?.value
                            ? /^\d+$/.test(secondaryMetric.value)
                              ? `${secondaryMetric.value} ${secondaryMetric.label}`
                              : secondaryMetric.value
                            : item.status}
                        </span>
                      )}
                    </div>

                    {item.link ? (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                          'group inline-flex items-start gap-1.5 rounded-sm text-base leading-snug font-semibold text-[#151413] underline-offset-4 hover:underline',
                          FOCUS_RING,
                        )}
                      >
                        <span>{item.title}</span>
                        <ExternalLink
                          aria-hidden="true"
                          className="mt-1 h-3.5 w-3.5 shrink-0 text-[#57534E] transition-colors group-hover:text-[#A42A22]"
                        />
                      </a>
                    ) : (
                      <h3 className="text-base leading-snug font-semibold text-[#151413]">
                        {item.title}
                      </h3>
                    )}

                    {item.publication && (
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#57534E] sm:text-sm">
                        {item.publication}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D9D1C1]/70 pt-3">
                    <span className="truncate font-mono text-xs text-[#57534E]">
                      {item.status || 'Open Source'}
                    </span>
                    {item.link && (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                          'inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D9D1C1] bg-[#F6F3EC] px-3 text-xs font-medium text-[#151413] transition-colors hover:bg-[#EAE3D5]',
                          FOCUS_RING,
                        )}
                      >
                        <span>View PR</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {/* 6. Tabbed Research — Counter-Parallax 量子 (Papers & Credentials only) */}
      <section
        ref={researchRef}
        id="research"
        aria-labelledby="washi-research-heading"
        className="relative scroll-mt-16 overflow-x-clip border-t border-[#D9D1C1] bg-[#F6F3EC]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 hidden overflow-hidden select-none lg:block"
        >
          <div className="absolute top-10 right-2 xl:right-6">
            <WashiVerticalPoem
              poem={KANJI_POEMS.research}
              align="right"
              size="section"
              yPrimary={researchKanjiY}
              yGhost={researchGhostY}
              xPrimary={researchKanjiX}
              xGhost={researchKanjiX}
              shouldReduceMotion={shouldReduceMotion}
            />
          </div>
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:pr-56 xl:pr-68">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#A42A22] uppercase">
                Quantum Computing &amp; Credentials
              </p>
              <h2
                id="washi-research-heading"
                className="mt-1.5 font-editorial text-4xl leading-none tracking-[-0.02em] text-[#151413] sm:text-5xl"
              >
                Research
              </h2>
            </div>
            <span aria-hidden="true" className="inline-flex items-center gap-2 lg:hidden">
              <span className="font-kanji text-2xl leading-none font-black text-[#151413]">
                {KANJI_POEMS.research.line1}
              </span>
              <span className="inline-flex h-8 w-8 items-center justify-center bg-[#C8372D] font-kanji text-sm font-black text-[#FDFBF7]">
                {KANJI_POEMS.research.seal}
              </span>
            </span>
          </div>

          {/* Tabbed Archive (Papers & Research | Credentials) */}
          <div>
            <div
              role="tablist"
              aria-label="Research and credentials categories"
              className="flex flex-wrap gap-1 border-b border-[#D9D1C1]"
            >
              {researchTabs.map((tab, index) => {
                const isSelected = activeTab === tab.key
                return (
                  <button
                    key={tab.key}
                    ref={(el) => {
                      tabRefs.current[index] = el
                    }}
                    id={`washi-tab-${tab.key}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls={`washi-tabpanel-${tab.key}`}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setActiveTab(tab.key)}
                    onKeyDown={(e) => handleTabKeyDown(e, index)}
                    className={cn(
                      'relative inline-flex min-h-11 items-center gap-2 rounded-t-md px-3.5 text-sm transition-colors sm:px-4',
                      FOCUS_RING,
                      isSelected
                        ? 'font-medium text-[#151413]'
                        : 'text-[#57534E] hover:text-[#151413]',
                    )}
                  >
                    <span>{tab.label}</span>
                    <span className="font-mono text-xs text-[#57534E] tabular-nums">
                      {tab.items.length}
                    </span>
                    {isSelected &&
                      (shouldReduceMotion ? (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-0 -bottom-px h-[2px] bg-[#C8372D]"
                        />
                      ) : (
                        <motion.span
                          layoutId="washi-research-tab-underline"
                          transition={TAB_INDICATOR_SPRING}
                          aria-hidden="true"
                          className="absolute inset-x-0 -bottom-px h-[2px] bg-[#C8372D]"
                        />
                      ))}
                  </button>
                )
              })}
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={currentTabData.key}
                id={`washi-tabpanel-${currentTabData.key}`}
                role="tabpanel"
                aria-labelledby={`washi-tab-${currentTabData.key}`}
                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.18,
                  ease: 'easeOut',
                }}
                className="divide-y divide-[#D9D1C1] rounded-b-2xl border-x border-b border-[#D9D1C1] bg-[#FDFBF7]"
              >
                {currentTabData.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-2 px-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-4"
                  >
                    <div className="min-w-0">
                      {item.link ? (
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cn(
                            'inline-flex min-h-9 items-center gap-1.5 rounded-sm py-1.5 text-sm leading-snug font-medium text-[#151413] underline-offset-4 hover:underline sm:text-[15px]',
                            FOCUS_RING,
                          )}
                        >
                          <span>{item.title}</span>
                          <ExternalLink
                            aria-hidden="true"
                            className="h-3.5 w-3.5 shrink-0 text-[#57534E]"
                          />
                        </a>
                      ) : (
                        <div className="py-1 text-sm leading-snug font-medium text-[#151413] sm:text-[15px]">
                          {item.title}
                        </div>
                      )}
                      {item.status && (
                        <div className="mt-1 font-mono text-xs text-[#57534E]">
                          {item.status}
                        </div>
                      )}
                    </div>

                    {item.metrics?.[0] && (
                      <span className="w-fit shrink-0 rounded-full border border-[#D9D1C1] bg-[#EAE3D5]/80 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#151413]">
                        {item.metrics[0].value}
                      </span>
                    )}
                  </div>
                ))}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* 7. Education — Counter-Parallax 学歴 */}
      <section
        ref={educationRef}
        id="education"
        aria-labelledby="washi-education-heading"
        className="relative scroll-mt-16 overflow-x-clip border-t border-[#D9D1C1] bg-[#EAE3D5]/28"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 hidden overflow-hidden select-none lg:block"
        >
          <div className="absolute top-10 left-2 xl:left-6">
            <WashiVerticalPoem
              poem={KANJI_POEMS.education}
              align="left"
              size="section"
              yPrimary={educationKanjiY}
              yGhost={educationGhostY}
              xPrimary={educationKanjiX}
              xGhost={educationKanjiX}
              shouldReduceMotion={shouldReduceMotion}
            />
          </div>
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:pl-56 xl:pl-68">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#A42A22] uppercase">
                Academic Foundation
              </p>
              <h2
                id="washi-education-heading"
                className="mt-1.5 font-editorial text-4xl leading-none tracking-[-0.02em] text-[#151413] sm:text-5xl"
              >
                Education
              </h2>
            </div>
            <span aria-hidden="true" className="inline-flex items-center gap-2 lg:hidden">
              <span className="font-kanji text-2xl leading-none font-black text-[#151413]">
                {KANJI_POEMS.education.line1}
              </span>
              <span className="inline-flex h-8 w-8 items-center justify-center bg-[#C8372D] font-kanji text-sm font-black text-[#FDFBF7]">
                {KANJI_POEMS.education.seal}
              </span>
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {educations.map((edu) => (
              <article
                key={edu.id}
                className="rounded-2xl border border-[#D9D1C1] bg-[#FDFBF7] p-5 shadow-[0_10px_28px_-24px_rgba(21,20,19,0.2)] sm:p-6"
              >
                <div className="flex items-start justify-between gap-4">
                  <h3 className="text-base leading-snug font-semibold text-[#151413]">
                    {edu.title}
                  </h3>
                  <span className="shrink-0 font-mono text-xs whitespace-nowrap text-[#57534E] tabular-nums">
                    {formatYear(edu.start)}–{formatYear(edu.end)}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#57534E] sm:text-sm">
                  {edu.institution}
                </p>
                {edu.thesis && (
                  <p className="mt-3 border-t border-[#D9D1C1]/75 pt-3 text-xs leading-relaxed text-[#151413] sm:text-sm">
                    {edu.thesis}
                  </p>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Bespoke Minimal Washi Footer */}
      <footer className="border-t border-[#D9D1C1] bg-[#EAE3D5]/45">
        <div className="mx-auto max-w-6xl space-y-5 px-4 py-12 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
              <span className="font-display text-sm font-semibold tracking-tight text-[#151413]">
                {profile.full_name}
              </span>
              <span
                aria-hidden="true"
                className="hidden text-[#57534E] sm:inline"
              >
                ·
              </span>
              {profile.email && (
                <a
                  href={`mailto:${profile.email}`}
                  className={cn(
                    'inline-flex min-h-9 min-w-9 items-center rounded-sm px-1 text-sm text-[#57534E] underline-offset-4 transition-colors hover:text-[#151413] hover:underline',
                    FOCUS_RING,
                  )}
                >
                  {profile.email}
                </a>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#57534E]">
              {profile.github_url && (
                <a
                  href={profile.github_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    'inline-flex min-h-9 min-w-9 items-center justify-center rounded-sm px-1 underline-offset-4 transition-colors hover:text-[#151413] hover:underline',
                    FOCUS_RING,
                  )}
                >
                  GitHub
                </a>
              )}
              {profile.linkedin_url && (
                <a
                  href={profile.linkedin_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    'inline-flex min-h-9 min-w-9 items-center justify-center rounded-sm px-1 underline-offset-4 transition-colors hover:text-[#151413] hover:underline',
                    FOCUS_RING,
                  )}
                >
                  LinkedIn
                </a>
              )}
              {profile.scholar_url && (
                <a
                  href={profile.scholar_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    'inline-flex min-h-9 min-w-9 items-center justify-center rounded-sm px-1 underline-offset-4 transition-colors hover:text-[#151413] hover:underline',
                    FOCUS_RING,
                  )}
                >
                  Scholar
                </a>
              )}
              <Link
                href={editionHref('/bio')}
                className={cn(
                  'inline-flex min-h-9 min-w-9 items-center justify-center rounded-sm px-1 underline-offset-4 transition-colors hover:text-[#151413] hover:underline',
                  FOCUS_RING,
                )}
              >
                Bio
              </Link>
              <button
                type="button"
                onClick={onOpenBenchmarks}
                className={cn(
                  'inline-flex min-h-9 min-w-9 items-center justify-center rounded-sm px-1 underline-offset-4 transition-colors hover:text-[#166534] hover:underline',
                  FOCUS_RING,
                )}
              >
                Telemetry
              </button>
            </div>
          </div>

          <BmcFooterSupport edition="washi-kanji" variant="editorial" />
        </div>
      </footer>
    </div>
  )
}
