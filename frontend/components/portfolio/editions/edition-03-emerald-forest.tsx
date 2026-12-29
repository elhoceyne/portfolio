'use client'

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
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
  useVelocity,
} from 'framer-motion'
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  ChevronDown,
  ExternalLink,
  Film,
  FlaskConical,
  GitPullRequest,
  GraduationCap,
  LayoutGrid,
  Menu,
  Network,
  X,
} from 'lucide-react'
import type { ProjectData } from '@/lib/api'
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
import { cn } from '@/lib/utils'

type ReelFilter = 'flagship' | 'saas' | 'enterprise' | 'quantum' | 'all'
type ViewMode = 'cinema' | 'grid'
type ResearchTab = 'papers' | 'certs'

const EASE_CINEMA = [0.22, 1, 0.36, 1] as const

function padTwo(n: number): string {
  return String(n).padStart(2, '0')
}

function formatPeriod(start: string, end: string | null) {
  return `${start} — ${end ?? 'Present'}`
}

function formatMetricPill(
  liveMs: number | undefined,
  fallbackValue: string | undefined,
  fallbackUnit: string | undefined,
): string | null {
  if (typeof liveMs === 'number' && liveMs > 0) {
    return `${liveMs}ms`
  }
  if (!fallbackValue) return null
  if (fallbackUnit === 'ms' && /^\d+$/.test(fallbackValue.trim())) {
    return `${fallbackValue.trim()}ms`
  }
  return fallbackValue
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia(query)
    const sync = () => setMatches(mq.matches)
    sync()
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', sync)
      return () => mq.removeEventListener('change', sync)
    }
    mq.addListener(sync)
    return () => mq.removeListener(sync)
  }, [query])

  return matches
}

/**
 * GPU-composited cursor-tracking emerald spotlight aura.
 * Uses MotionValues + Springs (translate3d only, zero React re-renders per frame).
 */
function EmeraldSpotlightAura({ enabled }: { enabled: boolean }) {
  const rawX = useMotionValue(-600)
  const rawY = useMotionValue(-600)
  const rawOpacity = useMotionValue(0)

  const x = useSpring(rawX, { stiffness: 120, damping: 24, mass: 0.45 })
  const y = useSpring(rawY, { stiffness: 120, damping: 24, mass: 0.45 })
  const opacity = useSpring(rawOpacity, { stiffness: 90, damping: 22 })

  useEffect(() => {
    if (!enabled) return

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return
      rawX.set(e.clientX - 340)
      rawY.set(e.clientY - 340)
      rawOpacity.set(1)
    }
    const onLeave = () => rawOpacity.set(0)

    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    window.addEventListener('blur', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('blur', onLeave)
    }
  }, [enabled, rawX, rawY, rawOpacity])

  if (!enabled) return null

  return (
    <motion.div
      aria-hidden="true"
      style={{ x, y, opacity }}
      className="pointer-events-none fixed top-0 left-0 z-[1] h-[680px] w-[680px] rounded-full will-change-transform"
    >
      <div
        className="h-full w-full rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(52,211,153,0.13) 0%, rgba(20,78,58,0.085) 38%, transparent 72%)',
        }}
      />
    </motion.div>
  )
}

interface TiltCinemaPlateProps {
  enabled: boolean
  active?: boolean
  className?: string
  children: ReactNode
}

/**
 * 3D spring perspective tilt frame (±3.5deg rotateX/rotateY) with compositor-only
 * emerald specular sheen. Zero layout thrashing and zero pixel obstruction.
 */
function TiltCinemaPlate({
  enabled,
  active = true,
  className,
  children,
}: TiltCinemaPlateProps) {
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const rawSheen = useMotionValue(0)

  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-4.2, 4.2]), {
    stiffness: 260,
    damping: 24,
    mass: 0.4,
  })
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [4.2, -4.2]), {
    stiffness: 260,
    damping: 24,
    mass: 0.4,
  })
  const sheenOpacity = useSpring(rawSheen, { stiffness: 180, damping: 24 })
  const sheenX = useTransform(mx, [-0.5, 0.5], ['-24%', '24%'])
  const sheenY = useTransform(my, [-0.5, 0.5], ['-24%', '24%'])

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enabled || (e.pointerType !== 'mouse' && e.pointerType !== 'pen')) return
    const rect = e.currentTarget.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    const nx = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5))
    const ny = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5))
    mx.set(nx)
    my.set(ny)
    rawSheen.set(0.55)
  }

  const handlePointerLeave = () => {
    mx.set(0)
    my.set(0)
    rawSheen.set(0)
  }

  return (
    <div style={{ perspective: '1200px' }}>
      <motion.div
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={
          enabled
            ? { rotateX, rotateY, transformStyle: 'preserve-3d' }
            : undefined
        }
        className={cn(
          'relative rounded-[20px] border bg-[#11251F]/92 p-1.5 ring-1 ring-inset ring-white/[0.05] transition-[border-color,box-shadow] duration-300 motion-reduce:transition-none will-change-transform',
          active
            ? 'border-[#34D399]/58 shadow-[0_28px_72px_-32px_rgba(0,0,0,0.94),0_0_44px_-22px_rgba(52,211,153,0.34)]'
            : 'border-[#21453A] shadow-[0_20px_50px_-30px_rgba(0,0,0,0.85)] hover:border-[#34D399]/40',
          className,
        )}
      >
        {/* Top luminous hairline */}
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-x-8 top-0 h-px transition-opacity duration-300',
            active ? 'opacity-100' : 'opacity-30',
          )}
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(110,231,183,0.72) 50%, transparent 100%)',
          }}
        />

        {children}

        {/* Compositor-only specular glass edge sheen */}
        {enabled && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-[19px]"
          >
            <motion.div
              style={{ x: sheenX, y: sheenY, opacity: sheenOpacity }}
              className="absolute -inset-1/2 will-change-transform"
            >
              <div
                className="h-full w-full"
                style={{
                  background:
                    'radial-gradient(circle at 50% 50%, rgba(110,231,183,0.22) 0%, rgba(52,211,153,0.06) 36%, transparent 64%)',
                }}
              />
            </motion.div>
          </div>
        )}
      </motion.div>
    </div>
  )
}

interface ProjectCaptionRowProps {
  project: ProjectData
  liveMs: number | undefined
  indexLabel?: string
  onInspect: () => void
  onInspectArchitecture: () => void
}

function ProjectCaptionRow({
  project,
  liveMs,
  indexLabel,
  onInspect,
  onInspectArchitecture,
}: ProjectCaptionRowProps) {
  const isLiveLatency = typeof liveMs === 'number' && liveMs > 0
  const metricLabel = formatMetricPill(
    liveMs,
    project.metrics?.[0]?.value,
    project.metrics?.[0]?.unit,
  )
  const liveHref = project.live_url || project.link

  return (
    <div className="mt-3.5 flex flex-col gap-1.5 px-1">
      <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-nowrap sm:gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {indexLabel && (
            <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-[#94B8AA]">
              {indexLabel}
            </span>
          )}
          <h3 className="truncate font-sans text-[15px] font-semibold tracking-[-0.02em] text-[#ECFDF5] sm:text-base">
            {project.title}
          </h3>
          {metricLabel && (
            <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] font-medium tabular-nums text-[#6EE7B7]">
              {isLiveLatency && (
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[#34D399]"
                  aria-hidden="true"
                />
              )}
              {metricLabel}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onInspect}
            aria-label={`Inspect ${project.title}`}
            className="inline-flex h-9 items-center justify-center rounded-full border border-[#244D40] bg-[#163028] px-3 text-xs font-medium text-[#ECFDF5] transition-colors hover:border-[#34D399]/75 hover:text-[#6EE7B7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
          >
            Inspect
          </button>

          <button
            type="button"
            onClick={onInspectArchitecture}
            aria-label={`View ${project.title} architecture`}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#244D40] bg-[#0F221C] px-3 text-xs font-medium text-[#A7C7BA] transition-colors hover:border-[#34D399]/75 hover:text-[#6EE7B7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
          >
            <Network className="h-3.5 w-3.5 shrink-0 text-[#34D399]" aria-hidden="true" />
            <span>Architecture</span>
          </button>

          {liveHref && (
            <a
              href={liveHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Visit ${project.title}`}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-full border border-[#244D40] bg-[#163028] px-3 text-xs font-medium text-[#ECFDF5] transition-colors hover:border-[#34D399]/75 hover:text-[#6EE7B7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
            >
              <span>Visit</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>

      {project.tagline && (
        <p className="line-clamp-2 max-w-2xl text-[13px] leading-snug text-[#A7C7BA] sm:line-clamp-1">
          {project.tagline}
        </p>
      )}
    </div>
  )
}

interface WorkToolbarControlsProps {
  filter: ReelFilter
  filterOptions: Array<{ id: ReelFilter; label: string }>
  onFilterChange: (next: ReelFilter) => void
  viewMode: ViewMode
  onViewModeChange: (next: ViewMode) => void
  prefersReduced: boolean
  compactViewToggle?: boolean
}

function WorkToolbarControls({
  filter,
  filterOptions,
  onFilterChange,
  viewMode,
  onViewModeChange,
  prefersReduced,
  compactViewToggle = false,
}: WorkToolbarControlsProps) {
  const pillTransition = prefersReduced
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 420, damping: 34 }

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div
        role="toolbar"
        aria-label="Filter product reels"
        className={cn(
          'inline-flex items-center border border-[#21453A] bg-[#0F221C] p-1',
          compactViewToggle
            ? 'gap-0.5 rounded-full'
            : 'flex-wrap gap-1 rounded-2xl sm:rounded-full',
        )}
      >
        {filterOptions.map((option) => {
          const isActive = filter === option.id
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onFilterChange(option.id)}
              aria-pressed={isActive}
              className={cn(
                'relative inline-flex h-9 min-w-[44px] items-center justify-center rounded-full px-3 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]',
                isActive
                  ? 'font-semibold text-[#ECFDF5]'
                  : 'font-medium text-[#A7C7BA] hover:text-[#ECFDF5]',
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="cypress-filter-pill"
                  transition={pillTransition}
                  className="absolute inset-0 rounded-full bg-[#163028] ring-1 ring-[#34D399]/55"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10 whitespace-nowrap">{option.label}</span>
            </button>
          )
        })}
      </div>

      <div
        role="group"
        aria-label="Switch reel layout"
        className="inline-flex items-center gap-0.5 rounded-full border border-[#21453A] bg-[#0F221C] p-1"
      >
        <button
          type="button"
          onClick={() => onViewModeChange('cinema')}
          aria-pressed={viewMode === 'cinema'}
          aria-label="Cinema carousel view"
          className={cn(
            'relative inline-flex h-9 min-w-[44px] items-center justify-center gap-1.5 rounded-full px-2.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]',
            viewMode === 'cinema'
              ? 'font-semibold text-[#071712]'
              : 'font-medium text-[#A7C7BA] hover:text-[#ECFDF5]',
          )}
        >
          {viewMode === 'cinema' && (
            <motion.span
              layoutId="cypress-view-pill"
              transition={pillTransition}
              className="absolute inset-0 rounded-full bg-[#34D399]"
              aria-hidden="true"
            />
          )}
          <Film className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
          <span className={cn('relative z-10', compactViewToggle && 'hidden xl:inline')}>
            Cinema
          </span>
        </button>
        <button
          type="button"
          onClick={() => onViewModeChange('grid')}
          aria-pressed={viewMode === 'grid'}
          aria-label="Grid view"
          className={cn(
            'relative inline-flex h-9 min-w-[44px] items-center justify-center gap-1.5 rounded-full px-2.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]',
            viewMode === 'grid'
              ? 'font-semibold text-[#071712]'
              : 'font-medium text-[#A7C7BA] hover:text-[#ECFDF5]',
          )}
        >
          {viewMode === 'grid' && (
            <motion.span
              layoutId="cypress-view-pill"
              transition={pillTransition}
              className="absolute inset-0 rounded-full bg-[#34D399]"
              aria-hidden="true"
            />
          )}
          <LayoutGrid className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
          <span className={cn('relative z-10', compactViewToggle && 'hidden xl:inline')}>
            Grid
          </span>
        </button>
      </div>
    </div>
  )
}

export function Edition03EmeraldForest({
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
  const editionHref = useEditionHref()
  const profile = usePortfolioProfile()
  const prefersReduced = Boolean(useReducedMotion())
  const isDesktopLg = useMediaQuery('(min-width: 1024px)')
  const hasFinePointer = useMediaQuery('(pointer: fine)')
  const motionPointerEnabled = hasFinePointer && !prefersReduced

  const [filter, setFilter] = useState<ReelFilter>('flagship')
  const [viewMode, setViewMode] = useState<ViewMode>('cinema')
  const [activeIdx, setActiveIdx] = useState(0)
  const [mobileActiveIdx, setMobileActiveIdx] = useState(0)
  const [maxOffset, setMaxOffset] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [openExpId, setOpenExpId] = useState<number | null>(null)
  const [researchTab, setResearchTab] = useState<ResearchTab>('papers')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const mobileNavId = useId()
  const accordionPrefix = useId()
  const tabPrefix = useId()
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const heroRef = useRef<HTMLElement>(null)
  const cinemaSectionRef = useRef<HTMLElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const mobileRailRef = useRef<HTMLDivElement>(null)
  const dragStateRef = useRef<{
    active: boolean
    pointerId: number
    startX: number
    startScrollY: number
    moved: boolean
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startScrollY: 0,
    moved: false,
  })

  const edgeLatencyMs = useMemo(() => {
    const values = Object.values(latencyMap).filter(
      (ms): ms is number => typeof ms === 'number' && Number.isFinite(ms) && ms > 0,
    )
    if (values.length === 0) return 75
    return Math.min(...values)
  }, [latencyMap])

  const reqPerSec = useMemo(
    () => Math.round(stressReport?.requestsPerSecond ?? 408),
    [stressReport],
  )

  const totalVideoReels = useMemo(
    () => projects.filter((p) => Boolean(p.video_url)).length,
    [projects],
  )

  const heroProject = useMemo(() => {
    const servosWithVideo = projects.find((p) => p.slug === 'servos' && Boolean(p.video_url))
    if (servosWithVideo) return servosWithVideo
    const firstWithVideo = projects.find((p) => Boolean(p.video_url))
    return firstWithVideo ?? projects[0] ?? null
  }, [projects])

  // Exclude heroProject from default Showcase rail so Hero & Reel 01 never duplicate imagery.
  const flagshipProjects = useMemo(() => {
    const withoutHero = projects.filter((p) => p.id !== heroProject?.id)
    const withVideo = withoutHero.filter((p) => Boolean(p.video_url))
    if (withVideo.length >= 6) return withVideo.slice(0, 6)
    if (withVideo.length > 0) return withVideo
    return withoutHero.slice(0, 6)
  }, [projects, heroProject])

  const displayedProjects = useMemo(() => {
    switch (filter) {
      case 'flagship':
        return flagshipProjects
      case 'saas':
        return projects.filter(
          (p) =>
            p.category === 'Live SaaS' ||
            (p.pillar === 'product' && Boolean(p.is_live)),
        )
      case 'enterprise':
        return projects.filter(
          (p) =>
            p.pillar === 'enterprise' ||
            p.pillar === 'iot' ||
            /industrial|enterprise|iot/i.test(p.category ?? ''),
        )
      case 'quantum':
        return projects.filter(
          (p) =>
            p.pillar === 'research' ||
            /ai|quantum|health/i.test(p.category ?? '') ||
            /quantum|qiskit|qff/i.test(p.slug ?? ''),
        )
      case 'all':
      default:
        return projects
    }
  }, [filter, flagshipProjects, projects])

  const useStickyCinema =
    viewMode === 'cinema' && isDesktopLg && displayedProjects.length > 1

  // Hero scroll parallax (contours + floating corner chips)
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })
  const heroContourY = useTransform(heroScrollProgress, [0, 1], [0, 56])
  const chipLeftY = useTransform(heroScrollProgress, [0, 1], [0, -28])
  const chipRightY = useTransform(heroScrollProgress, [0, 1], [0, 16])

  // #work scroll-linked horizontal widescreen cinema track
  const { scrollYProgress: cinemaScrollProgress } = useScroll({
    target: cinemaSectionRef,
    offset: ['start start', 'end end'],
  })
  const smoothCinemaProgress = useSpring(cinemaScrollProgress, {
    stiffness: 160,
    damping: 28,
    mass: 0.35,
  })
  const progressSource = prefersReduced ? cinemaScrollProgress : smoothCinemaProgress
  const trackX = useTransform(progressSource, [0, 1], [0, -maxOffset])
  const scrollVelocity = useVelocity(smoothCinemaProgress)
  const rawSkewX = useTransform(scrollVelocity, [-1.5, 0, 1.5], [1.4, 0, -1.4])
  const smoothSkewX = useSpring(rawSkewX, {
    stiffness: 220,
    damping: 30,
    mass: 0.35,
  })

  useMotionValueEvent(progressSource, 'change', (latest) => {
    if (!useStickyCinema || displayedProjects.length <= 1) return
    const next = Math.max(
      0,
      Math.min(
        displayedProjects.length - 1,
        Math.round(latest * (displayedProjects.length - 1)),
      ),
    )
    setActiveIdx((prev) => (prev !== next ? next : prev))
  })

  // Dynamic travel measurement via ResizeObserver (never hardcode percentages!)
  const measureTrack = useCallback(() => {
    const track = trackRef.current
    const viewport = viewportRef.current
    if (!track || !viewport) return
    const nextMax = Math.max(0, track.scrollWidth - viewport.clientWidth)
    setMaxOffset((prev) => (Math.abs(prev - nextMax) > 0.5 ? nextMax : prev))
  }, [])

  useEffect(() => {
    if (!useStickyCinema) {
      setMaxOffset(0)
      return
    }
    measureTrack()
    const raf = requestAnimationFrame(measureTrack)
    const ro = new ResizeObserver(() => measureTrack())
    if (trackRef.current) ro.observe(trackRef.current)
    if (viewportRef.current) ro.observe(viewportRef.current)
    window.addEventListener('resize', measureTrack, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('resize', measureTrack)
    }
  }, [useStickyCinema, displayedProjects.length, filter, measureTrack])

  // Keep activeIdx clamped when filters change
  useEffect(() => {
    setActiveIdx((prev) =>
      Math.max(0, Math.min(displayedProjects.length - 1, prev)),
    )
    setMobileActiveIdx((prev) =>
      Math.max(0, Math.min(displayedProjects.length - 1, prev)),
    )
  }, [displayedProjects.length])

  // Single source of truth: filmstrip pills / arrows scroll window.scrollY
  const jumpToCinemaIndex = useCallback(
    (index: number) => {
      const el = cinemaSectionRef.current
      if (!el || displayedProjects.length <= 1) return
      const clamped = Math.max(0, Math.min(displayedProjects.length - 1, index))
      const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight)
      const ratio = clamped / (displayedProjects.length - 1)
      const top = el.getBoundingClientRect().top + window.scrollY + ratio * maxScroll
      window.scrollTo({
        top,
        behavior: (prefersReduced ? 'instant' : 'smooth') as ScrollBehavior,
      })
    },
    [displayedProjects.length, prefersReduced],
  )

  // Mobile horizontal snap rail sync
  const jumpToMobileIndex = useCallback(
    (index: number) => {
      const rail = mobileRailRef.current
      if (!rail) return
      const clamped = Math.max(0, Math.min(displayedProjects.length - 1, index))
      const card = rail.querySelector<HTMLElement>(`[data-mobile-card="${clamped}"]`)
      if (!card) return
      const left = card.offsetLeft - (rail.clientWidth - card.clientWidth) / 2
      rail.scrollTo({
        left: Math.max(0, left),
        behavior: (prefersReduced ? 'instant' : 'smooth') as ScrollBehavior,
      })
      setMobileActiveIdx(clamped)
    },
    [displayedProjects.length, prefersReduced],
  )

  useEffect(() => {
    const rail = mobileRailRef.current
    if (!rail || viewMode !== 'cinema' || isDesktopLg) return
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const center = rail.scrollLeft + rail.clientWidth / 2
        const cards = rail.querySelectorAll<HTMLElement>('[data-mobile-card]')
        let bestIdx = 0
        let bestDist = Infinity
        cards.forEach((card, i) => {
          const cardCenter = card.offsetLeft + card.clientWidth / 2
          const dist = Math.abs(cardCenter - center)
          if (dist < bestDist) {
            bestDist = dist
            bestIdx = i
          }
        })
        setMobileActiveIdx((prev) => (prev !== bestIdx ? bestIdx : prev))
      })
    }
    rail.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      rail.removeEventListener('scroll', onScroll)
    }
  }, [viewMode, isDesktopLg, displayedProjects.length])

  // Pointer horizontal drag -> vertical window.scrollY (single source of truth)
  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!useStickyCinema || e.pointerType !== 'mouse' || e.button !== 0) return
    if (maxOffset <= 0) return
    const target = e.target as HTMLElement | null
    if (target?.closest('button, a, input, [role="button"]')) return
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startScrollY: window.scrollY,
      moved: false,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    setIsDragging(true)
  }

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current
    const el = cinemaSectionRef.current
    if (!state.active || !el || e.pointerId !== state.pointerId) return
    const deltaX = e.clientX - state.startX
    if (Math.abs(deltaX) > 4) state.moved = true
    const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight)
    const sectionTop = el.getBoundingClientRect().top + window.scrollY
    const dragGain = maxScroll / Math.max(1, maxOffset)
    const nextScrollY = Math.max(
      sectionTop,
      Math.min(sectionTop + maxScroll, state.startScrollY - deltaX * dragGain),
    )
    window.scrollTo({
      top: nextScrollY,
      behavior: 'instant' as ScrollBehavior,
    })
  }

  const handleTrackPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current
    if (!state.active || e.pointerId !== state.pointerId) return
    state.active = false
    setIsDragging(false)
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId)
      }
    } catch {
      // Capture may already have been released by browser
    }
  }

  const scrollToWorkTop = useCallback(
    (behavior: ScrollBehavior = 'instant') => {
      const el = cinemaSectionRef.current
      if (!el) return
      const top = el.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top, behavior })
    },
    [],
  )

  const handleFilterChange = (nextFilter: ReelFilter) => {
    setFilter(nextFilter)
    setActiveIdx(0)
    setMobileActiveIdx(0)
    if (mobileRailRef.current) {
      mobileRailRef.current.scrollTo({
        left: 0,
        behavior: (prefersReduced ? 'instant' : 'smooth') as ScrollBehavior,
      })
    }
    if (viewMode === 'cinema' && isDesktopLg && cinemaSectionRef.current) {
      const rect = cinemaSectionRef.current.getBoundingClientRect()
      if (rect.top < 0) {
        scrollToWorkTop(prefersReduced ? 'instant' : 'smooth')
      }
    }
  }

  const handleViewModeChange = (nextMode: ViewMode) => {
    if (nextMode === viewMode) return
    const wasDeepInCinema =
      viewMode === 'cinema' &&
      isDesktopLg &&
      cinemaSectionRef.current &&
      cinemaSectionRef.current.getBoundingClientRect().top < -40
    setViewMode(nextMode)
    if (wasDeepInCinema) {
      requestAnimationFrame(() => scrollToWorkTop('instant'))
    }
  }

  const filterOptions: Array<{ id: ReelFilter; label: string }> = [
    { id: 'flagship', label: `Showcase (${flagshipProjects.length})` },
    { id: 'saas', label: 'Live SaaS' },
    { id: 'enterprise', label: 'Enterprise' },
    { id: 'quantum', label: 'Quantum' },
    { id: 'all', label: `All (${projects.length})` },
  ]

  const { openSource, researchPapers, researchCredentials } = useMemo(
    () => splitPortfolioTaxonomy(publications),
    [publications],
  )

  const researchTabs: Array<{
    id: ResearchTab
    label: string
    items: typeof publications
  }> = [
    {
      id: 'papers',
      label: `Papers & Research (${researchPapers.length})`,
      items: researchPapers,
    },
    {
      id: 'certs',
      label: `Credentials (${researchCredentials.length})`,
      items: researchCredentials,
    },
  ]

  const handleTabKeyDown = (e: React.KeyboardEvent, index: number) => {
    const count = researchTabs.length
    let nextIndex: number | null = null
    if (e.key === 'ArrowRight') nextIndex = (index + 1) % count
    if (e.key === 'ArrowLeft') nextIndex = (index - 1 + count) % count
    if (e.key === 'Home') nextIndex = 0
    if (e.key === 'End') nextIndex = count - 1
    if (nextIndex === null) return

    e.preventDefault()
    const targetTab = researchTabs[nextIndex]
    if (!targetTab) return
    setResearchTab(targetTab.id)
    tabRefs.current[nextIndex]?.focus()
  }

  const currentIdxDisplay = isDesktopLg ? activeIdx : mobileActiveIdx
  const heroLatency = heroProject?.slug ? latencyMap[heroProject.slug] : undefined
  const cinemaHeightStyle = useStickyCinema
    ? {
        height: `${Math.min(460, Math.max(220, displayedProjects.length * 56))}vh`,
      }
    : undefined

  return (
    <div
      id="top"
      className="relative min-h-screen w-full scroll-mt-20 overflow-x-clip bg-[#0B1915] font-sans text-[#ECFDF5] antialiased selection:bg-[#34D399] selection:text-[#071712]"
    >
      {/* Fixed GPU-composited cursor-tracking emerald spotlight aura */}
      <EmeraldSpotlightAura enabled={motionPointerEnabled} />

      {/* Bespoke Sticky Cypress Header */}
      <header className="sticky top-0 z-40 border-b border-[#1E4035] bg-[#0B1915]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <a
            href="#top"
            className="inline-flex min-h-[36px] min-w-[44px] shrink-0 items-center gap-2.5 rounded-md font-display text-sm font-semibold tracking-[-0.02em] text-[#ECFDF5] transition-colors hover:text-[#6EE7B7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1915]"
          >
            <span
              className="h-2 w-2 rounded-full bg-[#34D399] shadow-[0_0_10px_rgba(52,211,153,0.75)]"
              aria-hidden="true"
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
                  className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-full px-2.5 text-xs font-medium text-[#A7C7BA] transition-colors hover:bg-[#163028] hover:text-[#ECFDF5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-full px-2.5 text-xs font-medium text-[#A7C7BA] transition-colors hover:bg-[#163028] hover:text-[#ECFDF5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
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
              aria-label={`${edgeLatencyMs}ms Edge telemetry`}
              className="inline-flex h-9 min-w-[44px] items-center gap-2 rounded-full border border-[#244D40] bg-[#11251F]/92 px-3.5 font-mono text-xs font-medium tabular-nums text-[#ECFDF5] transition-colors hover:border-[#34D399]/70 hover:text-[#6EE7B7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1915]"
            >
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#34D399]/55 motion-reduce:animate-none" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#34D399]" />
              </span>
              <span>{edgeLatencyMs}ms Edge</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls={mobileNavId}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#244D40] bg-[#11251F]/92 text-[#ECFDF5] transition-colors hover:border-[#34D399]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] lg:hidden"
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
              id={mobileNavId}
              aria-label="Mobile navigation"
              initial={prefersReduced ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{ duration: prefersReduced ? 0 : 0.22, ease: EASE_CINEMA }}
              className="overflow-hidden border-t border-[#1E4035] bg-[#0F231D] lg:hidden"
            >
              <div className="flex flex-col gap-1 px-4 py-3">
                {PORTFOLIO_NAV_ITEMS.map((item) =>
                  item.isRoute ? (
                    <Link
                      key={item.href}
                      href={editionHref(item.href)}
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex h-11 min-w-[44px] items-center rounded-xl px-3.5 text-sm font-medium text-[#ECFDF5] transition-colors hover:bg-[#163028] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex h-11 min-w-[44px] items-center rounded-xl px-3.5 text-sm font-medium text-[#ECFDF5] transition-colors hover:bg-[#163028] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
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

      {/* Hero Canopy Stage with Parallax Contours & Floating Telemetry Chips */}
      <section
        ref={heroRef}
        aria-label="Introduction and flagship reel"
        className="relative z-10 overflow-hidden lg:flex lg:min-h-[calc(100svh-4rem)] lg:items-center"
      >
        {/* Layered Nordic Cypress atmospheric wash */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: [
              'radial-gradient(ellipse 68% 72% at 76% 42%, rgba(52, 211, 153, 0.11), rgba(20, 62, 48, 0.24) 44%, transparent 74%)',
              'radial-gradient(ellipse 52% 58% at 10% 18%, rgba(22, 78, 58, 0.28), transparent 68%)',
              'linear-gradient(180deg, rgba(16, 46, 37, 0.22) 0%, rgba(11, 25, 21, 0) 68%)',
            ].join(', '),
          }}
        />

        {/* Scroll-parallax topographic conifer contour lines */}
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 1440 640"
          preserveAspectRatio="xMidYMid slice"
          style={prefersReduced ? undefined : { y: heroContourY }}
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.08] will-change-transform"
        >
          <g fill="none" stroke="#6EE7B7" strokeWidth="1">
            <path d="M980,-40 C1060,120 1240,140 1480,90" />
            <path d="M890,-40 C990,170 1210,210 1480,155" />
            <path d="M800,-40 C920,220 1180,280 1480,225" />
            <path d="M710,-40 C850,280 1140,350 1480,305" />
            <path d="M620,-40 C790,340 1100,425 1480,395" />
            <path d="M-40,460 C210,390 420,450 610,680" strokeOpacity="0.55" />
            <path d="M-40,520 C180,455 360,505 520,680" strokeOpacity="0.4" />
          </g>
        </motion.svg>

        <div className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-4 pt-10 pb-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:py-12">
          <div className="lg:col-span-5">
            <motion.h1
              initial={prefersReduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: prefersReduced ? 0 : 0.55, ease: EASE_CINEMA }}
              className="max-w-lg text-balance font-display text-[clamp(2.25rem,4.4vw,3.65rem)] font-semibold leading-[1.03] tracking-[-0.035em] text-[#ECFDF5]"
            >
              Shipped software, proven by{' '}
              <span className="text-[#6EE7B7]">live telemetry.</span>
            </motion.h1>

            <motion.p
              initial={prefersReduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: prefersReduced ? 0 : 0.55,
                delay: prefersReduced ? 0 : 0.07,
                ease: EASE_CINEMA,
              }}
              className="mt-5 max-w-md text-[15px] leading-relaxed text-[#A7C7BA]"
            >
              Software engineer at Akakus, co-founder of Kodotiq, and quantum computing PhD researcher at USTHB.
            </motion.p>

            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: prefersReduced ? 0 : 0.55,
                delay: prefersReduced ? 0 : 0.14,
                ease: EASE_CINEMA,
              }}
              className="mt-7 flex flex-wrap items-center gap-3"
            >
              <a
                href="#work"
                className="inline-flex h-11 min-w-[44px] items-center justify-center rounded-full bg-[#34D399] px-6 text-sm font-semibold text-[#071712] shadow-[0_6px_18px_-6px_rgba(52,211,153,0.45)] transition-colors hover:bg-[#5BE0B0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1915]"
              >
                Explore Reels
              </a>

              <button
                type="button"
                onClick={onOpenBenchmarks}
                className="inline-flex h-11 min-w-[44px] items-center justify-center gap-2 rounded-full border border-[#244D40] bg-[#11251F]/90 px-5 text-sm font-medium text-[#ECFDF5] backdrop-blur-sm transition-colors hover:border-[#34D399]/70 hover:text-[#6EE7B7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1915]"
              >
                <Activity className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
                <span>Live Benchmarks</span>
              </button>
            </motion.div>

            <motion.dl
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: prefersReduced ? 0 : 0.55,
                delay: prefersReduced ? 0 : 0.21,
                ease: EASE_CINEMA,
              }}
              className="mt-9 grid max-w-sm grid-cols-3 divide-x divide-[#1E4035] border-t border-[#1E4035] pt-5"
            >
              <div className="pr-3">
                <dt className="text-[11px] font-medium text-[#A7C7BA]">Systems</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#ECFDF5]">
                  {projects.length}
                </dd>
              </div>
              <div className="px-3">
                <dt className="text-[11px] font-medium text-[#A7C7BA]">Live Reels</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#ECFDF5]">
                  {totalVideoReels}
                </dd>
              </div>
              <div className="pl-3">
                <dt className="text-[11px] font-medium text-[#A7C7BA]">Fastest Edge</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#6EE7B7]">
                  {edgeLatencyMs}ms
                </dd>
              </div>
            </motion.dl>
          </div>

          {heroProject && (
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 20, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                duration: prefersReduced ? 0 : 0.65,
                delay: prefersReduced ? 0 : 0.1,
                ease: EASE_CINEMA,
              }}
              className="lg:col-span-7"
            >
              <div className="relative">
                {/* Floating parallax telemetry chips positioned cleanly outside video pixels (xl+) */}
                <motion.div
                  aria-hidden="true"
                  style={prefersReduced ? undefined : { y: chipLeftY }}
                  className="pointer-events-none absolute bottom-[calc(100%+12px)] left-3 z-20 hidden items-center gap-2 rounded-full border border-[#244D40] bg-[#0F241D]/92 px-3 py-1 font-mono text-[11px] font-medium text-[#ECFDF5] shadow-[0_12px_30px_-14px_rgba(0,0,0,0.9)] will-change-transform xl:inline-flex"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                  <span>{heroProject.title} · Live Reel</span>
                </motion.div>

                <motion.div
                  aria-hidden="true"
                  style={prefersReduced ? undefined : { y: chipRightY }}
                  className="pointer-events-none absolute bottom-[calc(100%+12px)] right-3 z-20 hidden items-center gap-2 rounded-full border border-[#244D40] bg-[#0F241D]/92 px-3 py-1 font-mono text-[11px] font-medium tabular-nums text-[#6EE7B7] shadow-[0_12px_30px_-14px_rgba(0,0,0,0.9)] will-change-transform xl:inline-flex"
                >
                  <span>{reqPerSec} req/s · 0% Fail</span>
                </motion.div>

                <TiltCinemaPlate enabled={motionPointerEnabled} active>
                  <E2EVideoStage
                    project={heroProject}
                    priority
                    compact
                    onInspect={() => onInspectProject(heroProject, 'overview')}
                    className="rounded-[14px] border-0 bg-[#0B1915] text-[#34D399]"
                  />
                </TiltCinemaPlate>
              </div>

              <ProjectCaptionRow
                project={heroProject}
                liveMs={heroLatency}
                onInspect={() => onInspectProject(heroProject, 'overview')}
                onInspectArchitecture={() =>
                  onInspectProject(heroProject, 'architecture')
                }
              />
            </motion.div>
          )}
        </div>
      </section>

      {/* #work — Scroll-Linked Horizontal Widescreen 16:9 Cinema Track + Grid Toggle */}
      <section
        id="work"
        ref={cinemaSectionRef}
        aria-labelledby="reels-heading"
        style={cinemaHeightStyle}
        className={cn(
          'relative z-10 border-t border-[#1E4035]',
          useStickyCinema ? 'scroll-mt-0' : 'scroll-mt-16 py-14 sm:py-16',
        )}
      >
        {useStickyCinema ? (
          <div
            className="sticky top-0 flex h-[100svh] flex-col justify-between overflow-hidden pt-16"
            style={{
              ['--plate-w' as string]: 'min(64vw, calc((100svh - 310px) * 1.7778), 860px)',
              backgroundImage:
                'radial-gradient(ellipse 72% 48% at 50% 42%, rgba(20, 62, 48, 0.28), transparent 72%)',
            }}
          >
            {/* Top Toolbar Rail */}
            <div className="mx-auto flex h-14 w-full max-w-6xl shrink-0 items-center justify-between gap-4 px-4 sm:px-6">
              <div className="flex shrink-0 items-baseline gap-3">
                <h2
                  id="reels-heading"
                  className="font-display text-2xl font-semibold tracking-[-0.03em] text-[#ECFDF5]"
                >
                  Product Reels
                </h2>
                <span className="font-mono text-xs font-medium tabular-nums text-[#6EE7B7]">
                  {padTwo(activeIdx + 1)} / {padTwo(displayedProjects.length)}
                </span>
              </div>

              <WorkToolbarControls
                filter={filter}
                filterOptions={filterOptions}
                onFilterChange={handleFilterChange}
                viewMode={viewMode}
                onViewModeChange={handleViewModeChange}
                prefersReduced={prefersReduced}
                compactViewToggle
              />
            </div>

            {/* Scroll-Linked Horizontal Widescreen 16:9 Track */}
            <div
              ref={viewportRef}
              onPointerDown={handleTrackPointerDown}
              onPointerMove={handleTrackPointerMove}
              onPointerUp={handleTrackPointerUp}
              onPointerCancel={handleTrackPointerUp}
              className={cn(
                'relative flex flex-1 select-none items-center overflow-hidden',
                isDragging ? 'cursor-grabbing' : 'cursor-grab',
              )}
            >
              {/* Soft optical edge vignettes (outside active center plate) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-[#0B1915] to-transparent sm:w-16"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[#0B1915] to-transparent sm:w-16"
              />

              <motion.div
                ref={trackRef}
                style={{
                  x: trackX,
                  skewX: prefersReduced ? 0 : smoothSkewX,
                  paddingInline: 'max(2rem, calc(50% - var(--plate-w) / 2))',
                }}
                className="flex flex-nowrap items-center gap-8 will-change-transform"
              >
                {displayedProjects.map((project, idx) => {
                  const isActive = idx === activeIdx
                  const shouldDecode = Math.abs(idx - activeIdx) <= 1
                  const liveMs = project.slug ? latencyMap[project.slug] : undefined
                  const coverflowDeg = prefersReduced || isActive ? 0 : idx > activeIdx ? -5.5 : 5.5

                  return (
                    <article
                      key={project.id}
                      style={{
                        width: 'var(--plate-w)',
                        transform:
                          !prefersReduced && !isActive
                            ? `perspective(1600px) rotateY(${coverflowDeg}deg) scale(0.955)`
                            : undefined,
                      }}
                      onClick={(e) => {
                        if (dragStateRef.current.moved || isActive) return
                        const target = e.target as HTMLElement | null
                        if (target?.closest('button, a')) return
                        jumpToCinemaIndex(idx)
                      }}
                      className={cn(
                        'shrink-0 transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none',
                        isActive ? 'opacity-100' : 'opacity-[0.78]',
                      )}
                    >
                      <TiltCinemaPlate
                        enabled={motionPointerEnabled}
                        active={isActive}
                      >
                        <E2EVideoStage
                          project={project}
                          active={shouldDecode}
                          priority={idx === 0}
                          compact
                          onInspect={() => onInspectProject(project, 'overview')}
                          className="rounded-[14px] border-0 bg-[#0B1915] text-[#34D399]"
                        />
                      </TiltCinemaPlate>

                      <ProjectCaptionRow
                        project={project}
                        liveMs={liveMs}
                        indexLabel={padTwo(idx + 1)}
                        onInspect={() => onInspectProject(project, 'overview')}
                        onInspectArchitecture={() =>
                          onInspectProject(project, 'architecture')
                        }
                      />
                    </article>
                  )
                })}
              </motion.div>
            </div>

            {/* Bottom Filmstrip Index & Progress Rail */}
            <div className="mx-auto flex h-14 w-full max-w-6xl shrink-0 items-center justify-between gap-4 border-t border-[#1E4035]/70 px-4 sm:px-6">
              <button
                type="button"
                onClick={() => jumpToCinemaIndex(activeIdx - 1)}
                disabled={activeIdx <= 0}
                aria-label="Previous reel"
                className="inline-flex h-9 min-w-[44px] items-center justify-center rounded-full border border-[#21453A] bg-[#11251F] text-[#ECFDF5] transition-colors hover:border-[#34D399]/70 hover:text-[#6EE7B7] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              {displayedProjects.length > 8 ? (
                <div className="flex min-w-0 flex-1 items-center justify-center gap-3 overflow-hidden">
                  <div
                    role="group"
                    aria-label="Jump to product reel"
                    className="flex shrink-0 items-center gap-1.5"
                  >
                    {displayedProjects.map((project, idx) => {
                      const isActive = idx === activeIdx
                      return (
                        <button
                          key={project.id}
                          type="button"
                          aria-current={isActive ? 'true' : undefined}
                          aria-label={`Jump to reel ${padTwo(idx + 1)}: ${project.title}`}
                          onClick={() => jumpToCinemaIndex(idx)}
                          className="inline-flex h-8 items-center justify-center rounded-full px-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                        >
                          <span
                            className={cn(
                              'block h-2 rounded-full transition-all duration-200',
                              isActive
                                ? 'w-6 bg-[#34D399]'
                                : 'w-2 bg-[#2B5A4C] hover:bg-[#34D399]/60',
                            )}
                          />
                        </button>
                      )
                    })}
                  </div>

                  {displayedProjects[activeIdx] && (
                    <span className="hidden min-w-0 truncate font-mono text-xs font-medium text-[#A7C7BA] sm:inline">
                      <span className="tabular-nums text-[#6EE7B7]">
                        {padTwo(activeIdx + 1)}/{padTwo(displayedProjects.length)}
                      </span>
                      <span className="mx-1.5 text-[#2B5A4C]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#ECFDF5]">
                        {displayedProjects[activeIdx].title}
                      </span>
                    </span>
                  )}
                </div>
              ) : (
                <div className="flex min-w-0 flex-1 items-center justify-center gap-3">
                  <div
                    role="group"
                    aria-label="Jump to product reel"
                    className="flex flex-nowrap items-center gap-1 py-1"
                  >
                    {displayedProjects.map((project, idx) => {
                      const isActive = idx === activeIdx
                      return (
                        <button
                          key={project.id}
                          type="button"
                          aria-current={isActive ? 'true' : undefined}
                          aria-label={`Jump to reel ${padTwo(idx + 1)}: ${project.title}`}
                          onClick={() => jumpToCinemaIndex(idx)}
                          className={cn(
                            'relative inline-flex h-9 min-w-[40px] shrink-0 items-center justify-center rounded-full px-2.5 font-mono text-[11px] tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]',
                            isActive
                              ? 'font-semibold text-[#071712]'
                              : 'font-medium text-[#A7C7BA] hover:bg-[#163028] hover:text-[#ECFDF5]',
                          )}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="cypress-filmstrip-active"
                              transition={
                                prefersReduced
                                  ? { duration: 0 }
                                  : { type: 'spring', stiffness: 440, damping: 36 }
                              }
                              className="absolute inset-0 rounded-full bg-[#34D399]"
                              aria-hidden="true"
                            />
                          )}
                          <span className="relative z-10">{padTwo(idx + 1)}</span>
                        </button>
                      )
                    })}
                  </div>

                  <div
                    aria-hidden="true"
                    className="relative hidden h-[2.5px] w-24 shrink-0 overflow-hidden rounded-full bg-[#163028] xl:block"
                  >
                    <motion.div
                      style={{ scaleX: progressSource }}
                      className="h-full w-full origin-left rounded-full bg-[#34D399]"
                    />
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => jumpToCinemaIndex(activeIdx + 1)}
                disabled={activeIdx >= displayedProjects.length - 1}
                aria-label="Next reel"
                className="inline-flex h-9 min-w-[44px] items-center justify-center rounded-full border border-[#21453A] bg-[#11251F] text-[#ECFDF5] transition-colors hover:border-[#34D399]/70 hover:text-[#6EE7B7] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          /* Non-Pinned Layout: Mobile Snap-X Cinema Rail OR Filterable 2-Up Grid View */
          <div
            className="relative"
            style={{
              backgroundImage:
                'radial-gradient(ellipse 70% 42% at 50% 0%, rgba(20, 62, 48, 0.24), transparent 72%)',
            }}
          >
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div className="flex items-baseline gap-3">
                  <h2
                    id="reels-heading"
                    className="font-display text-2xl font-semibold tracking-[-0.03em] text-[#ECFDF5] sm:text-3xl"
                  >
                    Product Reels
                  </h2>
                  {displayedProjects.length > 0 && (
                    <span className="font-mono text-xs font-medium tabular-nums text-[#6EE7B7]">
                      {viewMode === 'cinema'
                        ? `${padTwo(currentIdxDisplay + 1)} / ${padTwo(displayedProjects.length)}`
                        : `${displayedProjects.length} systems`}
                    </span>
                  )}
                </div>

                <WorkToolbarControls
                  filter={filter}
                  filterOptions={filterOptions}
                  onFilterChange={handleFilterChange}
                  viewMode={viewMode}
                  onViewModeChange={handleViewModeChange}
                  prefersReduced={prefersReduced}
                />
              </div>
            </div>

            <AnimatePresence mode="wait">
              {displayedProjects.length === 0 ? (
                <motion.div
                  key="empty"
                  initial={prefersReduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="mx-auto max-w-6xl px-4 sm:px-6"
                >
                  <div className="rounded-2xl border border-[#21453A] bg-[#11251F] px-6 py-10 text-center">
                    <p className="text-sm text-[#A7C7BA]">
                      No systems match this filter yet.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleFilterChange('all')}
                      className="mt-4 inline-flex h-9 min-w-[44px] items-center rounded-full bg-[#34D399] px-4 text-xs font-semibold text-[#071712] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                    >
                      Show All Systems
                    </button>
                  </div>
                </motion.div>
              ) : viewMode === 'grid' || displayedProjects.length === 1 ? (
                <motion.div
                  key={`grid-${filter}`}
                  initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -6 }}
                  transition={{ duration: prefersReduced ? 0 : 0.24, ease: EASE_CINEMA }}
                  className="mx-auto grid max-w-6xl grid-cols-1 gap-x-7 gap-y-11 px-4 sm:px-6 md:grid-cols-2"
                >
                  {displayedProjects.map((project, idx) => {
                    const liveMs = project.slug ? latencyMap[project.slug] : undefined
                    return (
                      <article key={project.id} className="flex flex-col">
                        <TiltCinemaPlate enabled={motionPointerEnabled} active>
                          <E2EVideoStage
                            project={project}
                            active
                            priority={idx < 2}
                            compact
                            onInspect={() => onInspectProject(project, 'overview')}
                            className="rounded-[14px] border-0 bg-[#0B1915] text-[#34D399]"
                          />
                        </TiltCinemaPlate>
                        <ProjectCaptionRow
                          project={project}
                          liveMs={liveMs}
                          indexLabel={padTwo(idx + 1)}
                          onInspect={() => onInspectProject(project, 'overview')}
                          onInspectArchitecture={() =>
                            onInspectProject(project, 'architecture')
                          }
                        />
                      </article>
                    )
                  })}
                </motion.div>
              ) : (
                /* Mobile / Tablet (< lg) Horizontal Scroll-Snap Cinema Rail */
                <motion.div
                  key={`mobile-rail-${filter}`}
                  initial={prefersReduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
                  transition={{ duration: prefersReduced ? 0 : 0.22, ease: EASE_CINEMA }}
                >
                  <div
                    ref={mobileRailRef}
                    className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:px-6"
                  >
                    {displayedProjects.map((project, idx) => {
                      const isActive = idx === mobileActiveIdx
                      const shouldDecode = Math.abs(idx - mobileActiveIdx) <= 1
                      const liveMs = project.slug ? latencyMap[project.slug] : undefined

                      return (
                        <article
                          key={project.id}
                          data-mobile-card={idx}
                          className="w-[88vw] shrink-0 snap-center sm:w-[74vw]"
                        >
                          <TiltCinemaPlate enabled={false} active={isActive}>
                            <E2EVideoStage
                              project={project}
                              active={shouldDecode}
                              priority={idx === 0}
                              compact
                              onInspect={() => onInspectProject(project, 'overview')}
                              className="rounded-[14px] border-0 bg-[#0B1915] text-[#34D399]"
                            />
                          </TiltCinemaPlate>
                          <ProjectCaptionRow
                            project={project}
                            liveMs={liveMs}
                            indexLabel={padTwo(idx + 1)}
                            onInspect={() => onInspectProject(project, 'overview')}
                            onInspectArchitecture={() =>
                              onInspectProject(project, 'architecture')
                            }
                          />
                        </article>
                      )
                    })}
                  </div>

                  {/* Mobile Prev / Filmstrip Dots / Next */}
                  <div className="mx-auto mt-5 flex max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
                    <button
                      type="button"
                      onClick={() => jumpToMobileIndex(mobileActiveIdx - 1)}
                      disabled={mobileActiveIdx <= 0}
                      aria-label="Previous reel"
                      className="inline-flex h-9 min-w-[44px] items-center justify-center rounded-full border border-[#21453A] bg-[#11251F] text-[#ECFDF5] transition-colors hover:border-[#34D399]/70 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <div className="flex flex-1 flex-wrap items-center justify-center gap-1.5">
                      {displayedProjects.map((project, idx) => {
                        const isActive = idx === mobileActiveIdx
                        return (
                          <button
                            key={project.id}
                            type="button"
                            onClick={() => jumpToMobileIndex(idx)}
                            aria-label={`Jump to reel ${padTwo(idx + 1)}: ${project.title}`}
                            aria-current={isActive ? 'true' : undefined}
                            className="inline-flex h-9 min-w-[32px] items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                          >
                            <span
                              className={cn(
                                'h-1.5 rounded-full transition-all duration-200',
                                isActive ? 'w-5 bg-[#34D399]' : 'w-1.5 bg-[#2B5A4C]',
                              )}
                            />
                          </button>
                        )
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => jumpToMobileIndex(mobileActiveIdx + 1)}
                      disabled={mobileActiveIdx >= displayedProjects.length - 1}
                      aria-label="Next reel"
                      className="inline-flex h-9 min-w-[44px] items-center justify-center rounded-full border border-[#21453A] bg-[#11251F] text-[#ECFDF5] transition-colors hover:border-[#34D399]/70 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                    >
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </section>

      {/* #benchmarks — Dedicated Cypress & Mint Client Speed & Scale Observatory */}
      <section
        id="benchmarks"
        aria-label="Client speed and scale benchmarks"
        className="relative z-10 scroll-mt-16 border-t border-[#1E4035] py-12 sm:py-16"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 65% 40% at 50% 0%, rgba(52,211,153,0.11), transparent 72%)',
        }}
      >
        <span id="speed" className="pointer-events-none absolute -top-16" aria-hidden="true" />
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div
            className="relative overflow-hidden rounded-3xl border border-[#244D40] bg-[#0E1F1A]/95 p-5 shadow-[0_28px_80px_-40px_rgba(0,0,0,0.92)] ring-1 ring-inset ring-white/[0.04] sm:p-8"
            style={{
              ['--card' as string]: '#122922',
              ['--secondary' as string]: '#1A3A30',
              ['--muted' as string]: '#1A3A30',
              ['--border' as string]: '#265345',
              ['--foreground' as string]: '#ECFDF5',
              ['--muted-foreground' as string]: '#A7C7BA',
            }}
          >
            {/* 1px luminous top mint hairline */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-0 h-px"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(52,211,153,0.78) 50%, transparent 100%)',
              }}
            />

            <ClientBenchmarkShowcase
              liveApps={liveApps}
              stressReport={stressReport}
              onOpenFullReport={onOpenBenchmarks}
              accentColor="#6EE7B7"
              verifiedColor="#34D399"
              className="[&_a]:min-h-[34px] [&_button]:min-h-[36px] [&_h2]:font-display [&_h2]:text-[clamp(1.7rem,3vw,2.25rem)] [&_h2]:tracking-[-0.03em] sm:[&_a]:grid-cols-[152px_minmax(0,1fr)_54px]"
            />
          </div>
        </div>
      </section>

      {/* #career — Work Experience (Full-Width Accordion) */}
      <section
        id="career"
        aria-labelledby="career-heading"
        className="relative z-10 scroll-mt-20 border-t border-[#1E4035] py-14 sm:py-16"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 68% 45% at 50% 0%, rgba(20, 62, 48, 0.2), transparent 72%)',
        }}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-7 flex items-baseline justify-between gap-4">
            <h2
              id="career-heading"
              className="font-display text-2xl font-semibold tracking-[-0.03em] text-[#ECFDF5] sm:text-3xl"
            >
              Work Experience
            </h2>
            <span className="font-mono text-xs tabular-nums text-[#A7C7BA]">
              {experiences.length} roles
            </span>
          </div>

          <div className="divide-y divide-[#1E4035] border-y border-[#1E4035]">
            {experiences.map((exp) => {
              const isOpen = openExpId === exp.id
              const triggerId = `${accordionPrefix}-trigger-${exp.id}`
              const panelId = `${accordionPrefix}-panel-${exp.id}`
              const primaryMetric = exp.metrics?.[0]

              return (
                <div
                  key={exp.id}
                  className={cn(
                    'transition-colors',
                    isOpen ? 'bg-[#11251F]/90' : 'bg-transparent',
                  )}
                >
                  <button
                    id={triggerId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenExpId(isOpen ? null : exp.id)}
                    className="flex min-h-[66px] w-full items-center justify-between gap-4 px-3 py-4 text-left transition-colors hover:bg-[#11251F]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#34D399] sm:px-4"
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                      <div className="min-w-0">
                        <span className="block truncate text-[15px] font-semibold text-[#ECFDF5]">
                          {exp.title}
                        </span>
                        <span className="block truncate text-sm text-[#A7C7BA]">
                          {exp.company}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        {primaryMetric && (
                          <span className="hidden font-mono text-[11px] font-medium text-[#6EE7B7] md:inline-flex">
                            {primaryMetric.value} {primaryMetric.label}
                          </span>
                        )}
                        <span className="font-mono text-xs tabular-nums text-[#94B8AA]">
                          {formatPeriod(exp.start, exp.end)}
                        </span>
                      </div>
                    </div>

                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={
                        prefersReduced
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 360, damping: 28 }
                      }
                      className="inline-flex shrink-0"
                      aria-hidden="true"
                    >
                      <ChevronDown
                        className={cn(
                          'h-4 w-4 transition-colors',
                          isOpen ? 'text-[#34D399]' : 'text-[#A7C7BA]',
                        )}
                      />
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={panelId}
                        role="region"
                        aria-labelledby={triggerId}
                        initial={prefersReduced ? false : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={
                          prefersReduced
                            ? { opacity: 0 }
                            : { height: 0, opacity: 0 }
                        }
                        transition={{
                          duration: prefersReduced ? 0 : 0.24,
                          ease: EASE_CINEMA,
                        }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-4 px-3 pb-5 pt-1 sm:px-4">
                          {(exp.location || exp.employment_type) && (
                            <p className="font-mono text-xs text-[#A7C7BA]">
                              {[exp.location, exp.employment_type]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          )}

                          {exp.impact_bullets && exp.impact_bullets.length > 0 ? (
                            <ul className="space-y-2 text-sm leading-relaxed text-[#ECFDF5]/92">
                              {exp.impact_bullets.map((bullet, i) => (
                                <li key={i} className="flex gap-2.5">
                                  <span
                                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#34D399]"
                                    aria-hidden="true"
                                  />
                                  <span>{bullet}</span>
                                </li>
                              ))}
                            </ul>
                          ) : exp.description ? (
                            <p className="text-sm leading-relaxed text-[#ECFDF5]/92">
                              {exp.description}
                            </p>
                          ) : null}

                          {exp.metrics && exp.metrics.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {exp.metrics.map((m, i) => (
                                <span
                                  key={`${m.label}-${i}`}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-[#244D40] bg-[#163028] px-3 py-1 font-mono text-xs text-[#ECFDF5]"
                                >
                                  <span className="text-[#A7C7BA]">{m.label}:</span>
                                  <strong className="font-semibold text-[#ECFDF5]">
                                    {m.value}
                                  </strong>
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

      {/* #open-source — Open Source Contributions */}
      <section
        id="open-source"
        aria-labelledby="open-source-heading"
        className="relative z-10 scroll-mt-20 border-t border-[#1E4035] py-14 sm:py-16"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 64% 40% at 20% 0%, rgba(52, 211, 153, 0.08), transparent 72%)',
        }}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-7 flex items-baseline justify-between gap-4">
            <h2
              id="open-source-heading"
              className="flex items-center gap-2.5 font-display text-2xl font-semibold tracking-[-0.03em] text-[#ECFDF5] sm:text-3xl"
            >
              <GitPullRequest className="h-5 w-5 shrink-0 text-[#34D399]" aria-hidden="true" />
              <span>Open Source Contributions</span>
            </h2>
            <span className="font-mono text-xs tabular-nums text-[#A7C7BA]">
              {openSource.length} PRs
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {openSource.map((item) => {
              const ecosystemLabel = getOssEcosystemLabel(item)
              const repoMetric = item.metrics?.find(
                (m) => !/ecosystem|domain/i.test(m.label),
              )

              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-[#21453A] bg-[#11251F]/90 p-5 shadow-[inset_0_1px_0_rgba(209,250,229,0.04)] transition-colors hover:border-[#34D399]/50"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-full border border-[#244D40] bg-[#163028] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#6EE7B7]">
                        {ecosystemLabel}
                      </span>
                      {item.status && (
                        <span className="font-mono text-[11px] text-[#94B8AA]">
                          {item.status}
                        </span>
                      )}
                    </div>

                    {item.link ? (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex items-start gap-1.5 rounded-sm text-[15px] font-semibold leading-snug text-[#ECFDF5] transition-colors hover:text-[#6EE7B7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                      >
                        <span>{item.title}</span>
                        <ExternalLink
                          className="mt-1 h-3.5 w-3.5 shrink-0 text-[#A7C7BA] transition-colors group-hover:text-[#6EE7B7]"
                          aria-hidden="true"
                        />
                      </a>
                    ) : (
                      <h3 className="text-[15px] font-semibold leading-snug text-[#ECFDF5]">
                        {item.title}
                      </h3>
                    )}

                    {item.publication && (
                      <p className="line-clamp-2 text-xs leading-relaxed text-[#A7C7BA]">
                        {item.publication}
                      </p>
                    )}
                  </div>

                  {repoMetric && (
                    <div className="flex items-center justify-between border-t border-[#1E4035] pt-3 font-mono text-[11px]">
                      <span className="text-[#94B8AA]">{repoMetric.label}</span>
                      <span className="font-medium text-[#ECFDF5]">{repoMetric.value}</span>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {/* #research — Research (Papers & Research / Credentials only) */}
      <section
        id="research"
        aria-labelledby="research-heading"
        className="relative z-10 scroll-mt-20 border-t border-[#1E4035] py-14 sm:py-16"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 64% 40% at 80% 0%, rgba(20, 62, 48, 0.22), transparent 72%)',
        }}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-baseline gap-3">
              <h2
                id="research-heading"
                className="flex items-center gap-2.5 font-display text-2xl font-semibold tracking-[-0.03em] text-[#ECFDF5] sm:text-3xl"
              >
                <FlaskConical className="h-5 w-5 shrink-0 text-[#34D399]" aria-hidden="true" />
                <span>Research</span>
              </h2>
              <span className="font-mono text-xs tabular-nums text-[#A7C7BA]">
                {researchPapers.length + researchCredentials.length} records
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Research publications and credentials"
              className="inline-flex w-fit flex-wrap items-center gap-1 rounded-full border border-[#21453A] bg-[#0F221C] p-1"
            >
              {researchTabs.map((tab, index) => {
                const isSelected = researchTab === tab.id
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[index] = el
                    }}
                    id={`${tabPrefix}-tab-${tab.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls={`${tabPrefix}-panel-${tab.id}`}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setResearchTab(tab.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, index)}
                    className={cn(
                      'relative inline-flex h-9 min-w-[44px] items-center justify-center rounded-full px-3.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]',
                      isSelected
                        ? 'font-semibold text-[#ECFDF5]'
                        : 'font-medium text-[#A7C7BA] hover:text-[#ECFDF5]',
                    )}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="cypress-research-pill"
                        transition={
                          prefersReduced
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 420, damping: 34 }
                        }
                        className="absolute inset-0 rounded-full bg-[#163028] ring-1 ring-[#34D399]/55"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10 whitespace-nowrap">{tab.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            {researchTabs.map((tab) => {
              if (researchTab !== tab.id) return null
              return (
                <motion.div
                  key={tab.id}
                  id={`${tabPrefix}-panel-${tab.id}`}
                  role="tabpanel"
                  aria-labelledby={`${tabPrefix}-tab-${tab.id}`}
                  initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -6 }}
                  transition={{
                    duration: prefersReduced ? 0 : 0.22,
                    ease: EASE_CINEMA,
                  }}
                  className="divide-y divide-[#1E4035] border-y border-[#1E4035]"
                >
                  {tab.items.length > 0 ? (
                    tab.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
                      >
                        <div className="min-w-0 space-y-1">
                          {item.link ? (
                            <a
                              href={item.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-start gap-1.5 rounded-sm text-[15px] font-semibold leading-snug text-[#ECFDF5] transition-colors hover:text-[#6EE7B7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                            >
                              <span>{item.title}</span>
                              <ExternalLink
                                className="mt-1 h-3.5 w-3.5 shrink-0 text-[#A7C7BA]"
                                aria-hidden="true"
                              />
                            </a>
                          ) : (
                            <div className="text-[15px] font-semibold leading-snug text-[#ECFDF5]">
                              {item.title}
                            </div>
                          )}
                          {item.status && (
                            <div className="font-mono text-[11px] text-[#94B8AA]">
                              {item.status}
                            </div>
                          )}
                          {item.publication && (
                            <p className="line-clamp-2 max-w-3xl text-xs leading-relaxed text-[#A7C7BA]">
                              {item.publication}
                            </p>
                          )}
                        </div>

                        {item.metrics?.[0] && (
                          <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-[#244D40] bg-[#163028] px-3 py-1 font-mono text-[11px] font-medium text-[#6EE7B7]">
                            {item.metrics[0].value}
                          </span>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="py-6 text-sm text-[#A7C7BA]">
                      No entries published in this category yet.
                    </p>
                  )}
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      </section>

      {/* #education — Dedicated Education Section */}
      <section
        id="education"
        aria-labelledby="education-heading"
        className="relative z-10 scroll-mt-20 border-t border-[#1E4035] py-14 sm:py-16"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 68% 45% at 50% 0%, rgba(20, 62, 48, 0.2), transparent 72%)',
        }}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-7 flex items-baseline justify-between gap-4">
            <h2
              id="education-heading"
              className="flex items-center gap-2.5 font-display text-2xl font-semibold tracking-[-0.03em] text-[#ECFDF5] sm:text-3xl"
            >
              <GraduationCap className="h-5 w-5 shrink-0 text-[#34D399]" aria-hidden="true" />
              <span>Education</span>
            </h2>
            <span className="font-mono text-xs tabular-nums text-[#A7C7BA]">
              {educations.length} degrees
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {educations.map((edu) => {
              const isPhd = /phd|doctoral|usthb/i.test(`${edu.title} ${edu.institution}`)
              const isEsi = /esi-sba|engineering|isi/i.test(`${edu.title} ${edu.institution}`)
              const periodLabel = `${edu.start.slice(0, 4)}–${
                /^\d{4}/.test(edu.end) ? edu.end.slice(0, 4) : edu.end
              }`

              return (
                <article
                  key={edu.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#21453A] bg-[#11251F]/90 p-6 shadow-[inset_0_1px_0_rgba(209,250,229,0.05)]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="flex items-start gap-2.5 text-[15px] font-semibold leading-snug text-[#ECFDF5]">
                        <GraduationCap
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]"
                          aria-hidden="true"
                        />
                        <span>{edu.title}</span>
                      </h3>
                      <span className="shrink-0 font-mono text-xs tabular-nums text-[#A7C7BA]">
                        {periodLabel}
                      </span>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-[#A7C7BA]">
                      {edu.institution}
                    </p>

                    {edu.thesis && (
                      <p className="mt-3 text-xs leading-relaxed text-[#ECFDF5]/92">
                        <span className="font-mono text-[#6EE7B7]">Thesis: </span>
                        {edu.thesis}
                      </p>
                    )}
                  </div>

                  {(isPhd || isEsi) && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {isPhd && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FBBF24]/45 bg-[#FBBF24]/12 px-2.5 py-1 font-mono text-[11px] font-medium text-[#FCD34D]">
                          <Award className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>USTHB · National Rank #1 / 3,000+</span>
                        </span>
                      )}
                      {isEsi && !isPhd && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34D399]/40 bg-[#163028] px-2.5 py-1 font-mono text-[11px] font-medium text-[#6EE7B7]">
                          <Award className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>ESI-SBA · Top 10 Nationally · 20/20 Architecture</span>
                        </span>
                      )}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {/* Bespoke Cypress Footer */}
      <footer className="relative z-10 border-t border-[#1E4035] bg-[#0B1915] py-10">
        <div className="mx-auto max-w-6xl space-y-5 px-4 text-xs text-[#A7C7BA] sm:px-6">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#34D399]/50 motion-reduce:animate-none" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#34D399]" />
              </span>
              <span className="font-display font-semibold text-[#ECFDF5]">
                {profile.full_name}
              </span>
              <span aria-hidden="true">·</span>
              <span>{profile.location}</span>
            </div>

            <div className="flex flex-wrap items-center gap-1 sm:gap-2">
              {profile.email && (
                <a
                  href={`mailto:${profile.email}`}
                  className="inline-flex min-h-[36px] min-w-[44px] items-center justify-center rounded-md px-2.5 transition-colors hover:text-[#6EE7B7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                >
                  {profile.email}
                </a>
              )}
              {profile.github_url && (
                <a
                  href={profile.github_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] min-w-[44px] items-center justify-center rounded-md px-2.5 transition-colors hover:text-[#6EE7B7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                >
                  GitHub
                </a>
              )}
              {profile.linkedin_url && (
                <a
                  href={profile.linkedin_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] min-w-[44px] items-center justify-center rounded-md px-2.5 transition-colors hover:text-[#6EE7B7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                >
                  LinkedIn
                </a>
              )}
              {profile.scholar_url && (
                <a
                  href={profile.scholar_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] min-w-[44px] items-center justify-center rounded-md px-2.5 transition-colors hover:text-[#6EE7B7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                >
                  Scholar
                </a>
              )}
              <Link
                href={editionHref('/bio')}
                className="inline-flex min-h-[36px] min-w-[44px] items-center justify-center rounded-md px-2.5 transition-colors hover:text-[#6EE7B7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
              >
                Bio
              </Link>
            </div>
          </div>

          <BmcFooterSupport edition="emerald-forest" variant="editorial" />
        </div>
      </footer>
    </div>
  )
}
