'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import * as AccordionPrimitive from '@radix-ui/react-accordion'
import * as TabsPrimitive from '@radix-ui/react-tabs'
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion'
import {
  Activity,
  ArrowUpRight,
  ChevronDown,
  ExternalLink,
  Menu,
  Network,
  Pause,
  Play,
  X,
} from 'lucide-react'
import type {
  EducationData,
  ExperienceData,
  ProjectData,
  PublicationData,
} from '@/lib/api'
import {
  buildEditionCssVars,
  EDITION_CATALOG,
  getOssEcosystemLabel,
  PORTFOLIO_NAV_ITEMS,
  splitPortfolioTaxonomy,
  type PortfolioDesignViewProps,
  type ProjectInspectTab,
} from '@/components/portfolio/shared/types'
import {
  useEditionHref,
  usePortfolioProfile,
} from '@/components/portfolio/shared/edition-context'
import { BmcFooterSupport } from '@/components/portfolio/shared/bmc-footer-support'
import { E2EVideoStage } from '@/components/portfolio/shared/e2e-video-stage'
import { ClientBenchmarkShowcase } from '@/components/portfolio/shared/client-benchmark-showcase'
import { cn } from '@/lib/utils'

const ATELIER_CURTAIN_EASE = [0.19, 1, 0.22, 1] as const
const ATELIER_SOFT_EASE = [0.22, 1, 0.36, 1] as const
const ATELIER_PILL_SPRING = { type: 'spring', stiffness: 320, damping: 32, mass: 0.9 } as const
const ATELIER_THEATER_SPRING = { type: 'spring', stiffness: 260, damping: 30, mass: 1.0 } as const
const ATELIER_DRAWER_TRANSITION = { duration: 0.38, ease: ATELIER_CURTAIN_EASE } as const
const CHAPTER_DURATION_MS = 6500

const ATELIER_THEME = EDITION_CATALOG.find((e) => e.id === 'terracotta-atelier')!.themeVars
const ATELIER_CSS_VARS = buildEditionCssVars(ATELIER_THEME)

interface ChapterTarget {
  label: string
  match: (project: ProjectData) => boolean
}

const FLAGSHIP_CHAPTERS: ChapterTarget[] = [
  { label: 'OpenDeskDZ', match: (p) => p.slug === 'opendesk' || p.title.toLowerCase().includes('opendesk') },
  { label: 'Servos', match: (p) => p.slug === 'servos' || p.title.toLowerCase().includes('servos') },
  { label: 'AutoHub', match: (p) => p.slug === 'autohub' || p.title.toLowerCase().includes('autohub') },
  { label: 'Niro', match: (p) => p.slug === 'niro' || p.title.toLowerCase() === 'niro' },
  { label: 'GemGym', match: (p) => p.slug === 'gemgym' || p.title.toLowerCase().includes('gemgym') },
  { label: 'FlashMind', match: (p) => p.slug === 'flashmind' || p.title.toLowerCase().includes('flashmind') },
  { label: 'SGE', match: (p) => p.slug === 'sge' || p.title.toLowerCase().startsWith('sge') },
  { label: 'Qiskit QFF', match: (p) => p.slug === 'qff-26-qtc' || p.title.toLowerCase().includes('qiskit') },
]

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

type ResearchTabKey = 'papers' | 'certs'

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const media = window.matchMedia(query)
    const update = () => setMatches(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [query])

  return matches
}

function formatDateToken(value: string): string {
  const parts = value.split('-')
  if (parts.length >= 2) {
    const year = parts[0]
    const monthIndex = Number(parts[1]) - 1
    if (monthIndex >= 0 && monthIndex < 12) {
      return `${MONTH_NAMES[monthIndex]} ${year}`
    }
  }
  return value
}

function formatPeriod(start: string, end: string | null): string {
  return `${formatDateToken(start)} – ${end ? formatDateToken(end) : 'Present'}`
}

interface StatTile {
  label: string
  value: string
  unit?: string
  verified?: boolean
}

function formatMetricTile(
  label: string,
  rawValue: string,
  rawUnit: string | null | undefined,
  verified: boolean,
): StatTile {
  const value = String(rawValue).trim()
  const unit = rawUnit ? String(rawUnit).trim() : ''
  if (unit && (unit === 'ms' || unit === 'containers')) {
    if (value.toLowerCase().endsWith(unit.toLowerCase())) {
      const numericPart = value.slice(0, value.length - unit.length).trim()
      return {
        label,
        value: numericPart || value,
        unit: numericPart ? unit : undefined,
        verified,
      }
    }
    return { label, value, unit, verified }
  }
  const compact = value.length > 14 ? `${value.slice(0, 13).trim()}…` : value
  return { label, value: compact, verified }
}

function getShowcaseStats(
  project: ProjectData,
  latencyMap: Record<string, number>,
): [StatTile, StatTile] {
  const liveMs = project.slug ? latencyMap[project.slug] : undefined
  const metrics = project.metrics ?? []

  let first: StatTile | null = null
  let usedLatency = false

  if (typeof liveMs === 'number' && liveMs > 0) {
    first = {
      label: 'Warm response',
      value: String(Math.round(liveMs)),
      unit: 'ms',
      verified: true,
    }
    usedLatency = true
  } else if (metrics[0]) {
    const m = metrics[0]
    first = formatMetricTile(m.label, m.value, m.unit, Boolean(m.verified))
  }

  const secondCandidate = metrics.find((m, idx) => {
    if (usedLatency && m.label.toLowerCase().includes('warm response')) return false
    if (!usedLatency && idx === 0) return false
    return true
  })

  const second: StatTile = secondCandidate
    ? formatMetricTile(
        secondCandidate.label,
        secondCandidate.value,
        secondCandidate.unit,
        Boolean(secondCandidate.verified),
      )
    : {
        label: 'Status',
        value: project.is_live ? 'Production' : 'Private build',
        verified: Boolean(project.is_live),
      }

  const resolvedFirst: StatTile = first ?? {
    label: 'Category',
    value: project.category ?? 'System',
    verified: Boolean(project.is_live),
  }

  return [resolvedFirst, second]
}

function getArchiveMetric(project: ProjectData, latencyMap: Record<string, number>): string | null {
  if (project.slug && typeof latencyMap[project.slug] === 'number' && latencyMap[project.slug] > 0) {
    return `${Math.round(latencyMap[project.slug])} ms`
  }
  const first = project.metrics?.[0]
  if (!first) return null
  if (first.unit === 'ms') return `${first.value} ms`
  return first.value
}

function truncateTagline(text: string | null | undefined, maxWords = 14): string {
  if (!text) return ''
  const trimmed = text.trim()
  const words = trimmed.split(/\s+/)
  if (words.length <= maxWords) return trimmed
  return `${words.slice(0, maxWords).join(' ')}…`
}

function resolveChapters(projects: ProjectData[]): Array<{ label: string; project: ProjectData }> {
  const usedIds = new Set<number>()
  const chapters: Array<{ label: string; project: ProjectData }> = []

  for (const target of FLAGSHIP_CHAPTERS) {
    const found = projects.find((p) => !usedIds.has(p.id) && target.match(p))
    if (found) {
      usedIds.add(found.id)
      chapters.push({ label: target.label, project: found })
    }
  }

  if (chapters.length < 8) {
    for (const p of projects) {
      if (chapters.length >= 8) break
      if (!usedIds.has(p.id)) {
        usedIds.add(p.id)
        const shortLabel = p.title.split('—')[0].trim().split(' ')[0] || p.title
        chapters.push({ label: shortLabel, project: p })
      }
    }
  }

  return chapters
}

function MonographMasthead() {
  const prefersReduced = useReducedMotion()
  const mastheadRef = useRef<HTMLElement>(null)
  const { scrollYProgress: mastheadScroll } = useScroll({
    target: mastheadRef,
    offset: ['start start', 'end start'],
  })

  const mastheadScale = useTransform(mastheadScroll, [0, 1], prefersReduced ? [1, 1] : [1, 0.96])
  const mastheadY = useTransform(mastheadScroll, [0, 1], prefersReduced ? [0, 0] : [0, -28])
  const mastheadOpacity = useTransform(mastheadScroll, [0, 0.9], prefersReduced ? [1, 1] : [1, 0.42])

  return (
    <section
      ref={mastheadRef}
      className="mx-auto max-w-5xl px-4 pt-6 pb-4 text-center sm:px-6 sm:pt-10 sm:pb-6 lg:pt-10 lg:pb-7"
    >
      <motion.div
        style={{ scale: mastheadScale, y: mastheadY, opacity: mastheadOpacity }}
        className="will-change-transform"
      >
        <h1 className="mx-auto max-w-4xl font-editorial text-[2.15rem] font-normal leading-[1.08] tracking-[-0.02em] text-[#1F1713] sm:text-6xl sm:leading-[1.03] lg:text-[4.25rem] lg:leading-[1.01]">
          <span className="-mb-[0.16em] block overflow-hidden px-[0.08em] pb-[0.16em]">
            <motion.span
              className="block text-balance will-change-transform"
              initial={prefersReduced ? false : { y: '108%' }}
              animate={{ y: '0%' }}
              transition={
                prefersReduced
                  ? { duration: 0.01 }
                  : { duration: 0.72, delay: 0.06, ease: ATELIER_CURTAIN_EASE }
              }
            >
              A monograph of shipped systems{' '}
            </motion.span>
          </span>
          <span className="-mb-[0.18em] block overflow-hidden px-[0.08em] pb-[0.18em]">
            <motion.span
              className="block will-change-transform"
              initial={prefersReduced ? false : { y: '108%' }}
              animate={{ y: '0%' }}
              transition={
                prefersReduced
                  ? { duration: 0.01 }
                  : { duration: 0.72, delay: 0.17, ease: ATELIER_CURTAIN_EASE }
              }
            >
              <em className="italic">&amp; quantum research.</em>
            </motion.span>
          </span>
        </h1>

        <motion.p
          initial={prefersReduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            prefersReduced
              ? { duration: 0.01 }
              : { duration: 0.55, delay: 0.34, ease: ATELIER_SOFT_EASE }
          }
          className="mx-auto mt-3 max-w-xl text-balance text-sm leading-relaxed text-[#5C4D43] sm:mt-4 sm:text-[15px]"
        >
          Software Engineer at Akakus Oil Operations, Co&#8209;Founder of Kodotiq,
          and PhD Researcher at USTHB.
        </motion.p>
      </motion.div>
    </section>
  )
}

function BenchmarkParallaxBand({
  liveApps,
  stressReport,
  onOpenBenchmarks,
  enableParallax,
}: {
  liveApps?: PortfolioDesignViewProps['liveApps']
  stressReport?: PortfolioDesignViewProps['stressReport']
  onOpenBenchmarks: () => void
  enableParallax: boolean
}) {
  const proofRef = useRef<HTMLElement>(null)
  const { scrollYProgress: proofScroll } = useScroll({
    target: proofRef,
    offset: ['start end', 'end start'],
  })
  const proofY = useTransform(proofScroll, [0, 1], enableParallax ? [20, -20] : [0, 0])

  return (
    <section
      id="benchmarks"
      ref={proofRef}
      aria-label="Verified speed and capacity benchmarks"
      className="mx-auto max-w-6xl scroll-mt-20 border-t border-[#CFC3AE] px-4 py-12 sm:px-6 sm:py-16"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-mono text-xs text-[#7A2842]">Speed &amp; scale monograph</span>
        <span className="font-mono text-xs text-[#5C4D43]">Live production measurements</span>
      </div>

      <motion.div
        style={{ y: proofY }}
        className="will-change-transform [&_h2]:font-serif [&_h2]:text-[2.25rem] [&_h2]:font-normal [&_h2]:leading-[1.06] [&_h2]:tracking-[-0.02em] sm:[&_h2]:text-[2.85rem] [&_h3]:font-serif [&_h3]:text-[1.6rem] [&_h3]:font-normal [&_h3]:leading-[1.12] [&_h3]:tracking-[-0.01em] [&_.font-mono.text-3xl]:font-serif [&_.font-mono.text-3xl]:text-[2.45rem] [&_.font-mono.text-3xl]:font-normal [&_.font-mono.text-3xl]:leading-[1.05] [&_.font-mono.text-3xl]:tracking-[-0.02em] [&_.rounded-2xl]:shadow-[0_14px_34px_-26px_rgba(31,23,19,0.2)] [&_.rounded-2xl]:ring-1 [&_.rounded-2xl]:ring-inset [&_.rounded-2xl]:ring-white/60 sm:[&_.flex-wrap.items-center.justify-between]:flex-nowrap sm:[&_.flex-wrap.items-center.justify-between]:items-start sm:[&_.flex-wrap.items-center.justify-between]:gap-3 [&_button]:min-h-9 [&_button]:shrink-0 [&_button]:whitespace-nowrap [&_button]:focus-visible:outline-2 [&_button]:focus-visible:outline-offset-2 [&_button]:focus-visible:outline-[#7A2842] [&_a]:min-h-9 [&_a]:grid-cols-[112px_minmax(0,1fr)_44px] [&_a]:py-2 [&_a]:focus-visible:outline-2 [&_a]:focus-visible:outline-offset-2 [&_a]:focus-visible:outline-[#7A2842] sm:[&_a]:grid-cols-[164px_minmax(0,1fr)_52px]"
      >
        <ClientBenchmarkShowcase
          liveApps={liveApps}
          stressReport={stressReport}
          onOpenFullReport={onOpenBenchmarks}
          accentColor="#7A2842"
          verifiedColor="#246347"
        />
      </motion.div>
    </section>
  )
}

function ArchivePlateCard({
  project,
  latencyMap,
  onInspect,
  prefersReduced,
}: {
  project: ProjectData
  latencyMap: Record<string, number>
  onInspect: (project: ProjectData) => void
  prefersReduced: boolean
}) {
  const poster = project.poster_url || project.screenshots?.[0] || null
  const metric = getArchiveMetric(project, latencyMap)
  const isLive = Boolean(project.is_live)

  return (
    <motion.button
      type="button"
      onClick={() => onInspect(project)}
      initial={prefersReduced ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={
        prefersReduced
          ? { duration: 0.01 }
          : { duration: 0.48, ease: ATELIER_CURTAIN_EASE }
      }
      className="group flex w-full flex-col rounded-2xl border border-[#CFC3AE] bg-[#FAF6EF] p-3.5 text-left transition-shadow duration-300 hover:shadow-[0_18px_40px_-24px_rgba(31,23,19,0.22)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A2842] sm:p-4"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#CFC3AE]/80 bg-[#EFE8DC]">
        {poster ? (
          <img
            src={poster}
            alt={`${project.title} preview`}
            loading="lazy"
            decoding="async"
            className="block h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col justify-between bg-[#EFE8DC] p-4 sm:p-5">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#5C4D43]">
              <span>{project.category || 'Architecture'}</span>
              <span>{isLive ? 'Live' : 'Private'}</span>
            </div>
            <div className="font-editorial text-3xl leading-none text-[#1F1713] sm:text-4xl">
              {project.title}
            </div>
            <div className="h-[1px] w-12 bg-[#7A2842]" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="mt-4 flex items-start justify-between gap-3 px-0.5">
        <div className="min-w-0">
          <h3 className="font-editorial text-2xl font-normal leading-[1.1] text-[#1F1713] transition-colors group-hover:text-[#7A2842]">
            {project.title}
          </h3>
          {(project.tagline || project.category) && (
            <p className="mt-1 line-clamp-1 text-xs text-[#5C4D43]">
              {truncateTagline(project.tagline || project.category, 10)}
            </p>
          )}
        </div>
        {isLive && (
          <span
            aria-hidden="true"
            className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#246347]"
          />
        )}
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#CFC3AE]/60 px-0.5 pt-3">
        {metric ? (
          <span className="inline-flex items-center whitespace-nowrap rounded-full bg-[#EFE8DC] px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#1F1713]">
            {metric}
          </span>
        ) : (
          <span className="font-mono text-[11px] text-[#5C4D43]">
            {isLive ? 'Production' : 'System dossier'}
          </span>
        )}
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#7A2842]">
          <span>Inspect</span>
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
        </span>
      </div>
    </motion.button>
  )
}

function ParallaxArchiveGallery({
  projects,
  chapterIds,
  latencyMap,
  onInspect,
  enableParallax,
  prefersReduced,
}: {
  projects: ProjectData[]
  chapterIds: Set<number>
  latencyMap: Record<string, number>
  onInspect: (project: ProjectData) => void
  enableParallax: boolean
  prefersReduced: boolean
}) {
  const [showComplete, setShowComplete] = useState(false)
  const galleryRef = useRef<HTMLDivElement>(null)

  const remaining = useMemo(
    () => projects.filter((p) => !chapterIds.has(p.id)),
    [projects, chapterIds],
  )

  const hasToggle = remaining.length > 0 && remaining.length < projects.length
  const visibleProjects = showComplete || remaining.length === 0 ? projects : remaining

  const { colA, colB } = useMemo(() => {
    const a: ProjectData[] = []
    const b: ProjectData[] = []
    visibleProjects.forEach((proj, idx) => {
      if (idx % 2 === 0) a.push(proj)
      else b.push(proj)
    })
    return { colA: a, colB: b }
  }, [visibleProjects])

  const { scrollYProgress: galleryScroll } = useScroll({
    target: galleryRef,
    offset: ['start end', 'end start'],
  })

  const colAY = useTransform(galleryScroll, [0, 1], enableParallax ? [-10, 10] : [0, 0])
  const colBY = useTransform(galleryScroll, [0, 1], enableParallax ? [10, -10] : [0, 0])

  if (projects.length === 0) return null

  return (
    <section
      id="archive"
      aria-label="Selected archive gallery"
      className="mx-auto max-w-6xl scroll-mt-20 border-t border-[#CFC3AE] px-4 pt-14 pb-16 sm:px-6 sm:pt-16 sm:pb-20"
    >
      <div className="mb-8 flex flex-col gap-3 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-editorial text-4xl font-normal leading-none text-[#1F1713] sm:text-5xl">
            Selected Archive
          </h2>
          <p className="mt-2 text-sm text-[#5C4D43]">
            Additional deployments, hardware prototypes, and enterprise deliveries.
          </p>
        </div>

        {hasToggle && (
          <button
            type="button"
            onClick={() => setShowComplete((prev) => !prev)}
            aria-pressed={showComplete}
            className="inline-flex min-h-9 w-fit shrink-0 items-center rounded-full border border-[#CFC3AE] bg-[#FAF6EF] px-4 text-xs font-medium text-[#1F1713] transition-colors hover:bg-[#E3D9C7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A2842]"
          >
            {showComplete
              ? `Show archive additions (${remaining.length})`
              : `View complete index (${projects.length})`}
          </button>
        )}
      </div>

      {/* Single column on mobile; tightly clamped 2-speed parallax columns on md+ contained via overflow-hidden */}
      <div ref={galleryRef} className="overflow-hidden py-4">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
          <motion.div
            style={{ y: colAY }}
            className="flex flex-col gap-6 will-change-transform lg:gap-8"
          >
            {colA.map((project) => (
              <ArchivePlateCard
                key={project.id}
                project={project}
                latencyMap={latencyMap}
                onInspect={onInspect}
                prefersReduced={prefersReduced}
              />
            ))}
          </motion.div>

          {colB.length > 0 && (
            <motion.div
              style={{ y: colBY }}
              className="flex flex-col gap-6 will-change-transform md:mt-10 lg:gap-8"
            >
              {colB.map((project) => (
                <ArchivePlateCard
                  key={project.id}
                  project={project}
                  latencyMap={latencyMap}
                  onInspect={onInspect}
                  prefersReduced={prefersReduced}
                />
              ))}
            </motion.div>
          )}
        </div>
      </div>
    </section>
  )
}

function OpenSourceRows({ items }: { items: PublicationData[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-[#CFC3AE] bg-[#FAF6EF] px-5 py-6 text-sm text-[#5C4D43]">
        No open source contributions recorded yet.
      </div>
    )
  }

  return (
    <div className="divide-y divide-[#CFC3AE] rounded-2xl border border-[#CFC3AE] bg-[#FAF6EF]">
      {items.map((item) => {
        const ecosystemLabel = getOssEcosystemLabel(item)
        const secondaryMetric =
          item.metrics?.find(
            (m) => !/ecosystem|domain/i.test(m.label) && m.value !== ecosystemLabel,
          )?.value ?? null

        return (
          <div
            key={item.id}
            className="flex flex-col gap-2.5 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
          >
            <div className="min-w-0">
              {item.link ? (
                <a
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-sm py-1.5 text-sm font-medium leading-snug text-[#1F1713] underline-offset-4 transition-colors hover:text-[#7A2842] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A2842]"
                >
                  <span>{item.title}</span>
                  <ExternalLink
                    className="h-3.5 w-3.5 shrink-0 text-[#5C4D43]"
                    aria-hidden="true"
                  />
                </a>
              ) : (
                <div className="py-1.5 text-sm font-medium leading-snug text-[#1F1713]">
                  {item.title}
                </div>
              )}
              {(item.publication || item.status) && (
                <p className="mt-0.5 text-xs text-[#5C4D43]">
                  {[item.publication, item.status].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <span className="inline-flex w-fit items-center whitespace-nowrap rounded-full border border-[#7A2842]/30 bg-[#7A2842]/10 px-3 py-1 font-mono text-[11px] font-medium text-[#7A2842]">
                {ecosystemLabel}
              </span>
              {secondaryMetric && (
                <span className="inline-flex w-fit items-center whitespace-nowrap rounded-full border border-[#CFC3AE] bg-[#EFE8DC] px-3 py-1 font-mono text-[11px] font-medium text-[#1F1713]">
                  {secondaryMetric}
                </span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function PublicationRows({ items }: { items: PublicationData[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-[#CFC3AE] bg-[#FAF6EF] px-5 py-6 text-sm text-[#5C4D43]">
        No entries recorded in this section yet.
      </div>
    )
  }

  return (
    <div className="divide-y divide-[#CFC3AE] rounded-2xl border border-[#CFC3AE] bg-[#FAF6EF]">
      {items.map((item) => {
        const badge = item.metrics?.[0]?.value ?? null
        return (
          <div
            key={item.id}
            className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
          >
            <div className="min-w-0">
              {item.link ? (
                <a
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-sm py-1.5 text-sm font-medium leading-snug text-[#1F1713] underline-offset-4 transition-colors hover:text-[#7A2842] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A2842]"
                >
                  <span>{item.title}</span>
                  <ExternalLink
                    className="h-3.5 w-3.5 shrink-0 text-[#5C4D43]"
                    aria-hidden="true"
                  />
                </a>
              ) : (
                <div className="py-1.5 text-sm font-medium leading-snug text-[#1F1713]">
                  {item.title}
                </div>
              )}
              {item.status && (
                <p className="mt-0.5 text-xs text-[#5C4D43]">{item.status}</p>
              )}
            </div>

            {badge && (
              <span className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-full border border-[#CFC3AE] bg-[#EFE8DC] px-3 py-1 font-mono text-[11px] font-medium text-[#1F1713]">
                {badge}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}

function EducationCards({ educations }: { educations: EducationData[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {educations.map((edu) => (
        <article
          key={edu.id}
          className="flex flex-col justify-between rounded-2xl border border-[#CFC3AE] bg-[#FAF6EF] p-5 sm:p-6"
        >
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-editorial text-2xl leading-[1.12] text-[#1F1713]">
                {edu.title}
              </h3>
              <span className="shrink-0 font-mono text-xs tabular-nums text-[#5C4D43]">
                {edu.start.slice(0, 4)}–{edu.end.slice(0, 4)}
              </span>
            </div>
            <p className="mt-2 text-sm text-[#5C4D43]">{edu.institution}</p>
          </div>
          {edu.thesis && (
            <p className="mt-4 border-t border-[#CFC3AE]/80 pt-3 text-xs leading-relaxed text-[#1F1713]">
              {edu.thesis}
            </p>
          )}
        </article>
      ))}
    </div>
  )
}

function CareerAccordion({
  experiences,
  prefersReduced,
}: {
  experiences: ExperienceData[]
  prefersReduced: boolean
}) {
  const [openValue, setOpenValue] = useState<string>('')

  return (
    <AccordionPrimitive.Root
      type="single"
      collapsible
      value={openValue}
      onValueChange={setOpenValue}
      className="divide-y divide-[#CFC3AE] rounded-2xl border border-[#CFC3AE] bg-[#FAF6EF]"
    >
      {experiences.map((exp) => {
        const itemValue = `exp-${exp.id}`
        const isOpen = openValue === itemValue
        const primaryMetric = exp.metrics?.[0]
        return (
          <AccordionPrimitive.Item
            key={exp.id}
            value={itemValue}
            className="first:rounded-t-2xl last:rounded-b-2xl"
          >
            <AccordionPrimitive.Header>
              <AccordionPrimitive.Trigger className="group flex min-h-14 w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#E3D9C7]/50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#7A2842] sm:px-6">
                <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                  <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    <span className="text-base font-medium text-[#1F1713]">
                      {exp.title}
                    </span>
                    <span className="text-sm text-[#5C4D43]">{exp.company}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    {primaryMetric && (
                      <span className="hidden whitespace-nowrap rounded-full border border-[#CFC3AE] bg-[#EFE8DC] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#1F1713] md:inline-flex">
                        {primaryMetric.value}
                      </span>
                    )}
                    <span className="font-mono text-xs tabular-nums text-[#5C4D43]">
                      {formatPeriod(exp.start, exp.end)}
                    </span>
                  </div>
                </div>
                <ChevronDown
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-[#5C4D43] transition-transform duration-300 group-data-[state=open]:rotate-180 group-data-[state=open]:text-[#7A2842]"
                />
              </AccordionPrimitive.Trigger>
            </AccordionPrimitive.Header>

            <AccordionPrimitive.Content
              forceMount
              aria-hidden={!isOpen}
              className="overflow-hidden"
            >
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={prefersReduced ? { opacity: 1 } : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={prefersReduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={
                      prefersReduced ? { duration: 0.01 } : ATELIER_DRAWER_TRANSITION
                    }
                    className="overflow-hidden"
                  >
                    <div className="space-y-4 border-t border-[#CFC3AE]/60 bg-[#EFE8DC]/45 px-5 py-5 sm:px-6">
                      {exp.impact_bullets && exp.impact_bullets.length > 0 ? (
                        <ul className="max-w-3xl space-y-2 text-sm leading-relaxed text-[#5C4D43]">
                          {exp.impact_bullets.map((bullet, idx) => (
                            <li key={idx} className="flex gap-3">
                              <span
                                aria-hidden="true"
                                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7A2842]"
                              />
                              <span className="text-[#1F1713]">{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      ) : exp.description ? (
                        <p className="max-w-3xl text-sm leading-relaxed text-[#1F1713]">
                          {exp.description}
                        </p>
                      ) : null}

                      {exp.metrics && exp.metrics.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {exp.metrics.map((metric, idx) => (
                            <span
                              key={`${metric.label}-${idx}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CFC3AE] bg-[#FAF6EF] px-3 py-1.5 text-xs text-[#5C4D43]"
                            >
                              <span>{metric.label}</span>
                              <span className="font-mono font-medium text-[#1F1713]">
                                {metric.value}
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </AccordionPrimitive.Content>
          </AccordionPrimitive.Item>
        )
      })}
    </AccordionPrimitive.Root>
  )
}

export function Edition06TerracottaAtelier({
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
  const prefersReduced = Boolean(useReducedMotion())
  const isDesktop = useMediaQuery('(min-width: 768px)')
  const enableParallax = isDesktop && !prefersReduced
  const editionHref = useEditionHref()
  const profile = usePortfolioProfile()

  const chapters = useMemo(() => resolveChapters(projects), [projects])
  const chapterIds = useMemo(
    () => new Set(chapters.map((c) => c.project.id)),
    [chapters],
  )

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [researchTab, setResearchTab] = useState<ResearchTabKey>('papers')

  // Chapter auto-advance state (progress itself lives in a MotionValue for zero 60fps re-renders)
  const deckRef = useRef<HTMLElement>(null)
  const pillRailRef = useRef<HTMLDivElement>(null)
  const isDeckInView = useInView(deckRef, { amount: 0.25 })
  const [isUserPaused, setIsUserPaused] = useState(false)
  const [isDeckHovered, setIsDeckHovered] = useState(false)
  const [isDeckFocused, setIsDeckFocused] = useState(false)
  const [isTabHidden, setIsTabHidden] = useState(false)

  const cycleProgress = useMotionValue(0)

  useEffect(() => {
    if (typeof document === 'undefined') return
    const handleVisibility = () => setIsTabHidden(document.hidden)
    handleVisibility()
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  const activeChapter = useMemo(() => {
    if (selectedId !== null) {
      const match = chapters.find((c) => c.project.id === selectedId)
      if (match) return match
    }
    return chapters[0] ?? null
  }, [chapters, selectedId])

  const activeProject = activeChapter?.project ?? projects[0] ?? null

  const activeChapterIndex = useMemo(() => {
    if (!activeProject) return 0
    const idx = chapters.findIndex((c) => c.project.id === activeProject.id)
    return idx >= 0 ? idx : 0
  }, [chapters, activeProject])

  const shouldTick =
    chapters.length > 1 &&
    !prefersReduced &&
    !isUserPaused &&
    !isDeckHovered &&
    !isDeckFocused &&
    !isTabHidden &&
    isDeckInView

  // Keep active pill visible inside the horizontal mobile rail WITHOUT calling scrollIntoView (zero vertical hijack)
  const alignPillHorizontally = useCallback((projectId: number) => {
    const rail = pillRailRef.current
    if (!rail || rail.scrollWidth <= rail.clientWidth + 4) return
    const tab = document.getElementById(`chapter-tab-${projectId}`)
    if (!tab) return
    const tabLeft = tab.offsetLeft
    const tabWidth = tab.offsetWidth
    const railWidth = rail.clientWidth
    const targetLeft = Math.max(0, tabLeft - (railWidth - tabWidth) / 2)
    rail.scrollTo({ left: targetLeft, behavior: 'smooth' })
  }, [])

  const advanceToNextChapter = useCallback(() => {
    if (chapters.length <= 1) return
    const nextIdx = (activeChapterIndex + 1) % chapters.length
    const nextId = chapters[nextIdx].project.id
    setSelectedId(nextId)
    alignPillHorizontally(nextId)
  }, [chapters, activeChapterIndex, alignPillHorizontally])

  useAnimationFrame((_, delta) => {
    if (!shouldTick) return
    const elapsed = Math.min(delta, 50)
    const next = cycleProgress.get() + elapsed / CHAPTER_DURATION_MS
    if (next >= 1) {
      cycleProgress.set(0)
      advanceToNextChapter()
    } else {
      cycleProgress.set(next)
    }
  })

  const handleManualSelect = useCallback(
    (projectId: number) => {
      setSelectedId(projectId)
      cycleProgress.set(0)
      setIsUserPaused(true)
      alignPillHorizontally(projectId)
    },
    [cycleProgress, alignPillHorizontally],
  )

  const handleToggleAutoPlay = useCallback(() => {
    setIsUserPaused((prev) => {
      if (prev) cycleProgress.set(0)
      return !prev
    })
  }, [cycleProgress])

  const handleInspect = useCallback(
    (project: ProjectData, tab: ProjectInspectTab = 'overview') => {
      setIsUserPaused(true)
      onInspectProject(project, tab)
    },
    [onInspectProject],
  )

  const handleChapterKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (chapters.length === 0) return
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % chapters.length
    else if (event.key === 'ArrowLeft')
      nextIndex = (index - 1 + chapters.length) % chapters.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = chapters.length - 1

    if (nextIndex === null) return
    event.preventDefault()
    const target = chapters[nextIndex]
    handleManualSelect(target.project.id)
    document.getElementById(`chapter-tab-${target.project.id}`)?.focus()
  }

  const activeStats = useMemo(
    () => (activeProject ? getShowcaseStats(activeProject, latencyMap) : null),
    [activeProject, latencyMap],
  )

  const activeLiveUrl = activeProject?.live_url || activeProject?.link || null

  const taxonomy = useMemo(
    () => splitPortfolioTaxonomy(publications),
    [publications],
  )

  const researchTabs: Array<{ key: ResearchTabKey; label: string; items: PublicationData[] }> = [
    {
      key: 'papers',
      label: `Papers & Research (${taxonomy.researchPapers.length})`,
      items: taxonomy.researchPapers,
    },
    {
      key: 'certs',
      label: `Credentials (${taxonomy.researchCredentials.length})`,
      items: taxonomy.researchCredentials,
    },
  ]

  const currentResearchItems =
    researchTabs.find((t) => t.key === researchTab)?.items ?? taxonomy.researchPapers

  return (
    <MotionConfig reducedMotion="user">
      <div
        style={ATELIER_CSS_VARS}
        className="min-h-screen overflow-x-clip bg-[#EFE8DC] text-[#1F1713] selection:bg-[#7A2842] selection:text-[#FAF6EF]"
      >
        {/* Bespoke Sticky Sand Header */}
        <header className="sticky top-0 z-40 border-b border-[#CFC3AE] bg-[#EFE8DC]/90 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <Link
              href={editionHref('/')}
              className="inline-flex min-h-9 shrink-0 items-center rounded-sm font-editorial text-[19px] leading-none tracking-[-0.01em] text-[#1F1713] transition-colors hover:text-[#7A2842] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A2842] sm:text-[22px]"
            >
              Souala Elhoussine
            </Link>

            <nav aria-label="Primary navigation" className="hidden items-center gap-0.5 lg:flex">
              {PORTFOLIO_NAV_ITEMS.map((item) =>
                item.isRoute ? (
                  <Link
                    key={item.href}
                    href={editionHref(item.href)}
                    className="inline-flex min-h-9 items-center justify-center rounded-full px-2.5 text-xs whitespace-nowrap text-[#5C4D43] transition-colors hover:bg-[#E3D9C7] hover:text-[#1F1713] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A2842]"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <a
                    key={item.href}
                    href={item.href}
                    className="inline-flex min-h-9 items-center justify-center rounded-full px-2.5 text-xs whitespace-nowrap text-[#5C4D43] transition-colors hover:bg-[#E3D9C7] hover:text-[#1F1713] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A2842]"
                  >
                    {item.label}
                  </a>
                ),
              )}
            </nav>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenBenchmarks}
                className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#7A2842]/30 bg-[#7A2842]/10 px-3 text-sm font-medium whitespace-nowrap text-[#7A2842] transition-colors hover:border-[#7A2842] hover:bg-[#7A2842] hover:text-[#FAF6EF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A2842] sm:px-3.5"
              >
                <Activity className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Telemetry</span>
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#CFC3AE] bg-[#FAF6EF] text-[#1F1713] transition-colors hover:bg-[#E3D9C7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A2842] lg:hidden"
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
                aria-label="Mobile navigation"
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                transition={prefersReduced ? { duration: 0.01 } : ATELIER_DRAWER_TRANSITION}
                className="overflow-hidden border-t border-[#CFC3AE] bg-[#FAF6EF] lg:hidden"
              >
                <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3">
                  {PORTFOLIO_NAV_ITEMS.map((item) =>
                    item.isRoute ? (
                      <Link
                        key={item.href}
                        href={editionHref(item.href)}
                        onClick={() => setMobileMenuOpen(false)}
                        className="inline-flex min-h-11 items-center rounded-xl px-3.5 text-sm font-medium text-[#1F1713] transition-colors hover:bg-[#E3D9C7]"
                      >
                        {item.label}
                      </Link>
                    ) : (
                      <a
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className="inline-flex min-h-11 items-center rounded-xl px-3.5 text-sm font-medium text-[#1F1713] transition-colors hover:bg-[#E3D9C7]"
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

        <main>
          {/* Staggered Typographic Curtain Reveal Masthead */}
          <MonographMasthead />

          {/* Floating Cream Showcase Deck with Auto-Advancing Progress Chapter Scrubber */}
          <section
            id="work"
            ref={deckRef}
            aria-label="Selected systems monograph"
            onMouseEnter={() => setIsDeckHovered(true)}
            onMouseLeave={() => setIsDeckHovered(false)}
            onFocus={() => setIsDeckFocused(true)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setIsDeckFocused(false)
              }
            }}
            className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-12 sm:px-6 sm:pb-16"
          >
            {/* Chapter Scrubber Pill Bar + Pinned Auto-Advance Toggle */}
            {chapters.length > 0 && (
              <div className="mb-3.5 flex items-center justify-center gap-2 sm:mb-5">
                <div
                  ref={pillRailRef}
                  role="tablist"
                  aria-label="Featured systems"
                  className="flex min-w-0 flex-1 snap-x snap-mandatory flex-nowrap items-center justify-start gap-2 overflow-x-auto py-1 pr-5 [mask-image:linear-gradient(to_right,black_0%,black_86%,transparent_100%)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-none sm:flex-wrap sm:justify-center sm:overflow-visible sm:py-0 sm:pr-0 sm:[mask-image:none]"
                >
                  {chapters.map(({ label, project }, index) => {
                    const isActive = activeProject?.id === project.id
                    return (
                      <button
                        key={project.id}
                        id={`chapter-tab-${project.id}`}
                        type="button"
                        role="tab"
                        tabIndex={isActive ? 0 : -1}
                        aria-selected={isActive}
                        aria-controls={`chapter-panel-${project.id}`}
                        onClick={() => handleManualSelect(project.id)}
                        onKeyDown={(e) => handleChapterKeyDown(e, index)}
                        className={cn(
                          'relative inline-flex h-9 shrink-0 snap-start items-center justify-center overflow-hidden rounded-full border bg-[#FAF6EF] text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A2842]',
                          isActive
                            ? 'border-[#7A2842] text-[#FAF6EF]'
                            : 'border-[#CFC3AE] text-[#1F1713] hover:bg-[#E3D9C7]',
                        )}
                      >
                        {isActive && (
                          <>
                            {/* Shared-element solid Aubergine capsule (8.82:1 AAA with Cream text) */}
                            <motion.span
                              layoutId="atelier-active-chapter-bg"
                              transition={prefersReduced ? { duration: 0.01 } : ATELIER_PILL_SPRING}
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 rounded-full bg-[#7A2842]"
                            />
                            {/* Zero-glitch wine progress sweep behind crisp Cream text (12.33:1 AAA) */}
                            {shouldTick && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 z-[1] overflow-hidden rounded-full"
                              >
                                <motion.span
                                  style={{ scaleX: cycleProgress, transformOrigin: '0% 50%' }}
                                  className="block h-full w-full bg-[#561A2D]"
                                />
                                <span className="absolute inset-x-3.5 bottom-[3px] block h-[2px] overflow-hidden rounded-full bg-[#FAF6EF]/25">
                                  <motion.span
                                    style={{ scaleX: cycleProgress, transformOrigin: '0% 50%' }}
                                    className="block h-full w-full rounded-full bg-[#FAF6EF]"
                                  />
                                </span>
                              </span>
                            )}
                          </>
                        )}
                        <span className="relative z-10 whitespace-nowrap px-3.5 sm:px-4">
                          {label}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {!prefersReduced && chapters.length > 1 && (
                  <button
                    type="button"
                    onClick={handleToggleAutoPlay}
                    aria-pressed={isUserPaused}
                    aria-label={
                      isUserPaused
                        ? 'Resume chapter auto-advance'
                        : 'Pause chapter auto-advance'
                    }
                    title={
                      isUserPaused
                        ? 'Resume chapter auto-advance'
                        : 'Pause chapter auto-advance'
                    }
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#CFC3AE] bg-[#FAF6EF] text-[#1F1713] transition-colors hover:border-[#7A2842] hover:bg-[#E3D9C7] hover:text-[#7A2842] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A2842]"
                  >
                    {isUserPaused ? (
                      <Play className="h-3.5 w-3.5 translate-x-[0.5px]" aria-hidden="true" />
                    ) : (
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>
            )}

            {/* Shared-Element layoutId Morphing Cream Showcase Theater */}
            {activeProject && activeStats && (
              <motion.div
                layout={!prefersReduced}
                transition={prefersReduced ? { duration: 0.01 } : ATELIER_THEATER_SPRING}
                className="rounded-3xl border border-[#CFC3AE] bg-[#FAF6EF] p-3.5 shadow-[0_24px_60px_-28px_rgba(31,23,19,0.16)] ring-1 ring-inset ring-white/65 sm:p-6 lg:p-7"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeProject.id}
                    id={`chapter-panel-${activeProject.id}`}
                    role="tabpanel"
                    aria-labelledby={
                      activeChapter ? `chapter-tab-${activeChapter.project.id}` : undefined
                    }
                    initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.99 }}
                    transition={
                      prefersReduced
                        ? { duration: 0.01 }
                        : { duration: 0.28, ease: ATELIER_CURTAIN_EASE }
                    }
                    className="grid grid-cols-1 items-center gap-4 lg:grid-cols-[minmax(0,1.62fr)_minmax(0,1fr)] lg:gap-7"
                  >
                    <div className="min-w-0">
                      <E2EVideoStage
                        project={activeProject}
                        priority
                        compact
                        onInspect={() => handleInspect(activeProject)}
                        className="rounded-2xl border-[#CFC3AE] bg-[#EFE8DC] text-[#7A2842] ring-1 ring-[#1F1713]/8"
                      />
                    </div>

                    <div className="min-w-0 space-y-4 sm:space-y-5">
                      <div>
                        <motion.div
                          layoutId="atelier-theater-accent-bar"
                          transition={prefersReduced ? { duration: 0.01 } : ATELIER_PILL_SPRING}
                          aria-hidden="true"
                          className="mb-2.5 h-[2.5px] w-10 rounded-full bg-[#7A2842] sm:mb-3"
                        />

                        <div className="mb-2 flex items-center justify-between gap-3 text-xs text-[#5C4D43] sm:mb-2.5">
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              aria-hidden="true"
                              className={cn(
                                'h-2 w-2 shrink-0 rounded-full',
                                activeProject.is_live ? 'bg-[#246347]' : 'bg-[#7A2842]',
                              )}
                            />
                            <span className="truncate">
                              {activeProject.is_live
                                ? 'Live production system'
                                : 'Enterprise & research system'}
                            </span>
                          </div>
                          {chapters.length > 0 && (
                            <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#5C4D43]">
                              {String(activeChapterIndex + 1).padStart(2, '0')} /{' '}
                              {String(chapters.length).padStart(2, '0')}
                            </span>
                          )}
                        </div>

                        <h2 className="font-editorial text-3xl font-normal leading-[1.06] text-[#1F1713] sm:text-4xl">
                          {activeProject.title}
                        </h2>

                        {activeProject.tagline && (
                          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#5C4D43] sm:mt-2">
                            {truncateTagline(activeProject.tagline, 14)}
                          </p>
                        )}
                      </div>

                      {/* Strict Single-Line Metric Tiles */}
                      <div className="grid grid-cols-2 gap-3">
                        {activeStats.map((stat, idx) => (
                          <div
                            key={`${stat.label}-${idx}`}
                            className="min-w-0 overflow-hidden rounded-xl bg-[#EFE8DC] px-3.5 py-3"
                          >
                            <div className="flex items-center gap-1.5 text-[11px] text-[#5C4D43]">
                              {stat.verified && (
                                <span
                                  aria-hidden="true"
                                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#246347]"
                                />
                              )}
                              <span className="truncate">{stat.label}</span>
                            </div>
                            <div className="mt-1 flex items-baseline gap-1 overflow-hidden whitespace-nowrap font-mono leading-tight tabular-nums">
                              <span
                                className={cn(
                                  'font-medium text-[#1F1713]',
                                  stat.unit ? 'text-[17px] sm:text-xl' : 'text-[13px] sm:text-[15px]',
                                )}
                              >
                                {stat.value}
                              </span>
                              {stat.unit && (
                                <span className="text-[11px] font-normal text-[#5C4D43] sm:text-xs">
                                  {stat.unit}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => handleInspect(activeProject, 'overview')}
                          className="inline-flex h-10 items-center justify-center rounded-full bg-[#7A2842] px-5 text-sm font-medium text-[#FAF6EF] transition-colors hover:bg-[#611F34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A2842]"
                        >
                          Inspect dossier
                        </button>

                        <button
                          type="button"
                          onClick={() => handleInspect(activeProject, 'architecture')}
                          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#7A2842]/35 bg-[#7A2842]/10 px-4 text-sm font-medium text-[#7A2842] transition-colors hover:border-[#7A2842] hover:bg-[#7A2842] hover:text-[#FAF6EF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A2842]"
                        >
                          <Network className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Architecture</span>
                        </button>

                        {activeLiveUrl && (
                          <a
                            href={activeLiveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#CFC3AE] bg-[#EFE8DC]/60 px-4 text-sm font-medium text-[#1F1713] transition-colors hover:bg-[#E3D9C7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A2842]"
                          >
                            <span>Visit live</span>
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </motion.div>
            )}
          </section>

          {/* Editorial Monograph Client Speed & Scale Section */}
          <BenchmarkParallaxBand
            liveApps={liveApps}
            stressReport={stressReport}
            onOpenBenchmarks={onOpenBenchmarks}
            enableParallax={enableParallax}
          />

          {/* 2-Speed Scroll-Parallax Archive Gallery */}
          <ParallaxArchiveGallery
            projects={projects}
            chapterIds={chapterIds}
            latencyMap={latencyMap}
            onInspect={handleInspect}
            enableParallax={enableParallax}
            prefersReduced={prefersReduced}
          />

          {/* Work Experience Accordion Section */}
          <section
            id="career"
            className="mx-auto max-w-6xl scroll-mt-20 border-t border-[#CFC3AE] px-4 py-14 sm:px-6 sm:py-16"
          >
            <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <h2 className="font-editorial text-4xl font-normal leading-none text-[#1F1713] sm:text-5xl">
                Work Experience
              </h2>
              <p className="text-sm text-[#5C4D43]">
                Industry delivery, research internships, and systems operations.
              </p>
            </div>

            <CareerAccordion experiences={experiences} prefersReduced={prefersReduced} />
          </section>

          {/* Open Source Contributions Section */}
          <section
            id="open-source"
            className="mx-auto max-w-6xl scroll-mt-20 border-t border-[#CFC3AE] px-4 py-14 sm:px-6 sm:py-16"
          >
            <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <h2 className="font-editorial text-4xl font-normal leading-none text-[#1F1713] sm:text-5xl">
                Open Source Contributions
              </h2>
              <p className="text-sm text-[#5C4D43]">
                Upstream pull requests across web frameworks, tooling, and quantum SDKs.
              </p>
            </div>

            <OpenSourceRows items={taxonomy.openSource} />
          </section>

          {/* Research Section (Papers & Credentials only) */}
          <section
            id="research"
            className="mx-auto max-w-6xl scroll-mt-20 border-t border-[#CFC3AE] px-4 py-14 sm:px-6 sm:py-16"
          >
            <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <h2 className="font-editorial text-4xl font-normal leading-none text-[#1F1713] sm:text-5xl">
                Research
              </h2>
              <p className="text-sm text-[#5C4D43]">
                Doctoral papers, benchmarks, and technical credentials.
              </p>
            </div>

            <TabsPrimitive.Root
              value={researchTab}
              onValueChange={(value) => setResearchTab(value as ResearchTabKey)}
            >
              <TabsPrimitive.List
                aria-label="Research categories"
                className="inline-flex max-w-full flex-wrap gap-1 rounded-2xl border border-[#CFC3AE] bg-[#E3D9C7]/65 p-1 sm:rounded-full"
              >
                {researchTabs.map((tab) => {
                  const isActive = researchTab === tab.key
                  return (
                    <TabsPrimitive.Trigger
                      key={tab.key}
                      value={tab.key}
                      className={cn(
                        'relative inline-flex min-h-9 items-center justify-center rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A2842]',
                        isActive
                          ? 'text-[#FAF6EF]'
                          : 'text-[#5C4D43] hover:text-[#1F1713]',
                      )}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="atelier-research-tab-pill"
                          transition={prefersReduced ? { duration: 0.01 } : ATELIER_PILL_SPRING}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-full bg-[#7A2842]"
                        />
                      )}
                      <span className="relative z-10 whitespace-nowrap">{tab.label}</span>
                    </TabsPrimitive.Trigger>
                  )
                })}
              </TabsPrimitive.List>

              <div className="mt-5">
                <AnimatePresence mode="wait" initial={false}>
                  <TabsPrimitive.Content
                    key={researchTab}
                    value={researchTab}
                    forceMount
                    asChild
                  >
                    <motion.div
                      initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                      transition={
                        prefersReduced
                          ? { duration: 0.01 }
                          : { duration: 0.22, ease: ATELIER_SOFT_EASE }
                      }
                      className="focus-visible:outline-none"
                    >
                      <PublicationRows items={currentResearchItems} />
                    </motion.div>
                  </TabsPrimitive.Content>
                </AnimatePresence>
              </div>
            </TabsPrimitive.Root>
          </section>

          {/* Education Section */}
          <section
            id="education"
            className="mx-auto max-w-6xl scroll-mt-20 border-t border-[#CFC3AE] px-4 py-14 sm:px-6 sm:py-16"
          >
            <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <h2 className="font-editorial text-4xl font-normal leading-none text-[#1F1713] sm:text-5xl">
                Education
              </h2>
              <p className="text-sm text-[#5C4D43]">
                Doctoral research and computer science engineering degree.
              </p>
            </div>

            <EducationCards educations={educations} />
          </section>
        </main>

        {/* Bespoke Sand Footer */}
        <footer className="border-t border-[#CFC3AE] bg-[#EFE8DC] py-10 sm:py-12">
          <div className="mx-auto max-w-6xl space-y-5 px-4 sm:px-6">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex flex-col gap-0.5">
                <span className="font-editorial text-xl text-[#1F1713]">
                  {profile.full_name}
                </span>
                <span className="text-xs text-[#5C4D43]">{profile.location}</span>
              </div>

              <div className="-ml-2.5 flex flex-wrap items-center gap-x-1.5 gap-y-1.5 text-sm text-[#5C4D43] sm:ml-0 sm:-mr-2.5">
                {profile.email && (
                  <a
                    href={`mailto:${profile.email}`}
                    className="inline-flex min-h-9 min-w-10 items-center justify-center rounded-full px-2.5 transition-colors hover:bg-[#E3D9C7]/70 hover:text-[#7A2842] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A2842]"
                  >
                    {profile.email}
                  </a>
                )}
                {profile.github_url && (
                  <a
                    href={profile.github_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 min-w-10 items-center justify-center rounded-full px-2.5 transition-colors hover:bg-[#E3D9C7]/70 hover:text-[#7A2842] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A2842]"
                  >
                    GitHub
                  </a>
                )}
                {profile.linkedin_url && (
                  <a
                    href={profile.linkedin_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 min-w-10 items-center justify-center rounded-full px-2.5 transition-colors hover:bg-[#E3D9C7]/70 hover:text-[#7A2842] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A2842]"
                  >
                    LinkedIn
                  </a>
                )}
                {profile.scholar_url && (
                  <a
                    href={profile.scholar_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 min-w-10 items-center justify-center rounded-full px-2.5 transition-colors hover:bg-[#E3D9C7]/70 hover:text-[#7A2842] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A2842]"
                  >
                    Scholar
                  </a>
                )}
                <Link
                  href={editionHref('/bio')}
                  className="inline-flex min-h-9 min-w-10 items-center justify-center rounded-full px-2.5 transition-colors hover:bg-[#E3D9C7]/70 hover:text-[#7A2842] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A2842]"
                >
                  Bio
                </Link>
              </div>
            </div>

            <BmcFooterSupport edition="terracotta-atelier" variant="editorial" />
          </div>
        </footer>
      </div>
    </MotionConfig>
  )
}
