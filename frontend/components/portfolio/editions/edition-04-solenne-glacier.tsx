'use client'

import Link from 'next/link'
import { forwardRef, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion'
import {
  Activity,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cpu,
  ExternalLink,
  GitPullRequest,
  GraduationCap,
  Layers,
  Menu,
  Network,
  Sparkles,
  X,
} from 'lucide-react'
import { ClientBenchmarkShowcase } from '@/components/portfolio/shared/client-benchmark-showcase'
import { E2EVideoStage } from '@/components/portfolio/shared/e2e-video-stage'
import {
  useEditionHref,
  usePortfolioProfile,
} from '@/components/portfolio/shared/edition-context'
import { BmcFooterSupport } from '@/components/portfolio/shared/bmc-footer-support'
import {
  PORTFOLIO_NAV_ITEMS,
  getOssEcosystemLabel,
  splitPortfolioTaxonomy,
  type PortfolioDesignViewProps,
  type SectionNavItem,
} from '@/components/portfolio/shared/types'
import type { EducationData, ProjectData, PublicationData } from '@/lib/api'
import type { LiveAppTelemetry } from '@/lib/portfolio-data'
import { cn } from '@/lib/utils'

type SectionId = NonNullable<SectionNavItem['sectionId']>

interface ElevationEntry {
  key: string
  code: string
  shortLabel: string
  fullLabel: string
  microValue: string
}

interface ObservatoryAppChip {
  slug: string
  name: string
  ms: number
  url: string
}

const DEFAULT_OBSERVATORY_APPS: ObservatoryAppChip[] = [
  { slug: 'autohub', name: 'AutoHub', ms: 75, url: 'https://autohub.kodotiq.com' },
  { slug: 'servos', name: 'Servos', ms: 76, url: 'https://servos.kodotiq.com' },
  { slug: 'niro', name: 'Niro', ms: 96, url: 'https://niro.kodotiq.com' },
  { slug: 'qff-26', name: 'QFF 2026', ms: 108, url: 'https://qff-26.kodotiq.com' },
  { slug: 'flashmind', name: 'FlashMind', ms: 129, url: 'https://flashmind.kodotiq.com' },
  { slug: 'gemgym', name: 'GemGym', ms: 140, url: 'https://gemgym.kodotiq.com' },
  { slug: 'kodotiq', name: 'Kodotiq', ms: 162, url: 'https://kodotiq.com' },
  { slug: 'eisenhower-matrix', name: 'Matrix', ms: 172, url: 'https://matrix.kodotiq.com' },
  { slug: 'gcm-clinic', name: 'GCM Clinic', ms: 174, url: 'https://gcm.kodotiq.com' },
  { slug: 'opendesk', name: 'OpenDeskDZ', ms: 252, url: 'https://opendeskdz.com' },
]

const OBSERVED_SECTION_IDS: SectionId[] = [
  'work',
  'benchmarks',
  'career',
  'open-source',
  'research',
  'education',
]

function formatLevelCode(index: number): string {
  return `L${String(index + 1).padStart(2, '0')}`
}

function getProjectLatency(project: ProjectData, latencyMap: Record<string, number>): number | null {
  const candidates = [project.slug, project.live_url, project.link, String(project.id)]
  for (const key of candidates) {
    if (key && typeof latencyMap[key] === 'number' && Number.isFinite(latencyMap[key]) && latencyMap[key] > 0) {
      return Math.round(latencyMap[key])
    }
  }
  return null
}

function getHeadlineLatency(latencyMap: Record<string, number>): number {
  const values = Object.values(latencyMap)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0)
    .sort((a, b) => a - b)

  if (values.length === 0) return 75
  const mid = Math.floor(values.length / 2)
  const median = values.length % 2 === 0 ? (values[mid - 1] + values[mid]) / 2 : values[mid]
  return Math.round(median)
}

const PILLAR_SHORT_LABELS: Record<string, string> = {
  enterprise: 'ERP',
  product: 'PROD',
  iot: 'IoT',
  research: 'R&D',
}

function getSystemMicroValue(project: ProjectData, latencyMap: Record<string, number>): string {
  const latency = getProjectLatency(project, latencyMap)
  if (latency !== null) return `${latency}ms`
  const firstMetric = project.metrics?.[0]
  if (firstMetric) {
    const unit = firstMetric.unit && /^ms$/i.test(firstMetric.unit) ? 'ms' : ''
    const combined = `${firstMetric.value}${unit}`
    if (combined.length <= 7) return combined
  }
  if (project.is_live) return 'LIVE'
  if (project.pillar) {
    const normalized = project.pillar.trim().toLowerCase()
    const mapped = PILLAR_SHORT_LABELS[normalized]
    if (mapped) return mapped
    if (normalized.length <= 5) return normalized.toUpperCase()
  }
  return 'SYS'
}

function getShortSystemLabel(title: string): string {
  const base = title.split(/[—–·:(]/)[0]?.trim() || title
  const cleaned = base
    .replace(/\bQuantum Technology Club\b/i, 'Quantum Tech Club')
    .replace(/\bMobility IoT\b/i, 'Mobility')
    .replace(/\s+20\d{2}$/, '')
    .trim()
  if (cleaned.length <= 17) return cleaned
  const words = cleaned.split(/\s+/)
  let acc = ''
  for (const word of words) {
    const next = acc ? `${acc} ${word}` : word
    if (next.length > 17) break
    acc = next
  }
  return acc || cleaned.slice(0, 17).trim()
}

function firstSentence(text: string | null | undefined): string {
  if (!text) return ''
  const trimmed = text.trim()
  const match = trimmed.match(/^[^.!?]+[.!?]/)
  return match ? match[0] : trimmed.slice(0, 140)
}

function formatYearSpan(start: string, end: string): string {
  const s = start.match(/\b(20\d{2}|19\d{2})\b/)?.[1] ?? start
  const e = end.match(/\b(20\d{2}|19\d{2})\b/)?.[1] ?? end
  return `${s} – ${e}`
}

function getDegreeHighlight(edu: EducationData): string {
  const text = `${edu.title} ${edu.institution} ${edu.details ?? ''}`
  if (/3,000\+/.test(text) && /#1/.test(text)) return '#1 / 3,000+'
  if (/top 10/i.test(text)) return 'Top 10 National'
  return formatYearSpan(edu.start, edu.end)
}

function formatResearchCategory(category: PublicationData['category']): string {
  if (category === 'thesis') return 'Thesis'
  if (category === 'benchmark') return 'Benchmark'
  if (category === 'certification') return 'Credential'
  return 'Research Paper'
}

function buildObservatoryApps(liveApps?: LiveAppTelemetry[]): ObservatoryAppChip[] {
  const source =
    liveApps && liveApps.length > 0
      ? liveApps
          .filter((a) => a.ok && a.warmMedianMs > 0)
          .map((a) => ({
            slug: a.slug,
            name: a.name.replace(/ \(.+\)/, ''),
            ms: Math.round(a.warmMedianMs),
            url: a.url,
          }))
      : DEFAULT_OBSERVATORY_APPS

  return [...source].sort((a, b) => a.ms - b.ms).slice(0, 10)
}

const SLAB_SPRING = { type: 'spring' as const, stiffness: 240, damping: 24 }
const PILL_SPRING = { type: 'spring' as const, stiffness: 430, damping: 35 }
const WIPE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

export function Edition04SolenneGlacier({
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
  const prefersReducedMotion = useReducedMotion()
  const editionHref = useEditionHref()
  const profile = usePortfolioProfile()

  const [activeIndex, setActiveIndex] = useState<number>(0)
  const [showAllSystems, setShowAllSystems] = useState<boolean>(false)
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false)
  const [activeSection, setActiveSection] = useState<SectionId>('work')
  const [expandedExpId, setExpandedExpId] = useState<number | null>(() => experiences[0]?.id ?? null)

  const railRefs = useRef<Array<HTMLButtonElement | null>>([])
  const plateRefs = useRef<Array<HTMLButtonElement | null>>([])
  const mobileRailRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<HTMLElement | null>(null)
  const explorerRef = useRef<HTMLElement | null>(null)

  // Hardware-accelerated micro-orbit motion values (zero React re-renders on pointer move)
  const rawOrbitX = useMotionValue(0)
  const rawOrbitY = useMotionValue(0)
  const orbitX = useSpring(useTransform(rawOrbitY, [-0.5, 0.5], [59, 51]), { stiffness: 140, damping: 24 })
  const orbitZ = useSpring(useTransform(rawOrbitX, [-0.5, 0.5], [-40, -28]), { stiffness: 140, damping: 24 })
  const dynamicRigTransform = useMotionTemplate`rotateX(${orbitX}deg) rotateZ(${orbitZ}deg)`

  const handleRigPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || e.pointerType === 'touch') return
    const rect = e.currentTarget.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    const nx = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5))
    const ny = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5))
    rawOrbitX.set(nx)
    rawOrbitY.set(ny)
  }

  const handleRigPointerLeave = () => {
    rawOrbitX.set(0)
    rawOrbitY.set(0)
  }

  const { openSource, researchPapers, researchCredentials } = useMemo(
    () => splitPortfolioTaxonomy(publications),
    [publications],
  )

  const visibleProjects = useMemo(
    () => (showAllSystems ? projects : projects.slice(0, 10)),
    [projects, showAllSystems],
  )

  const observatoryApps = useMemo(() => buildObservatoryApps(liveApps), [liveApps])

  const elevationItems = useMemo<ElevationEntry[]>(
    () =>
      visibleProjects.map((project, index) => ({
        key: `sys-${project.id}`,
        code: formatLevelCode(index),
        shortLabel: getShortSystemLabel(project.title),
        fullLabel: project.title,
        microValue: getSystemMicroValue(project, latencyMap),
      })),
    [visibleProjects, latencyMap],
  )

  const currentCount = elevationItems.length
  const safeIndex = currentCount > 0 ? Math.min(activeIndex, currentCount - 1) : 0
  const activeProject = visibleProjects[safeIndex] ?? null
  const headlineLatency = useMemo(() => getHeadlineLatency(latencyMap), [latencyMap])

  // Observe visible sections for clean header active state
  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return
    const elements = OBSERVED_SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null,
    )
    if (elements.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id as SectionId)
        }
      },
      { rootMargin: '-18% 0px -62% 0px', threshold: [0.1, 0.35, 0.6] },
    )

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  // Close mobile nav drawer on Escape
  useEffect(() => {
    if (!mobileNavOpen) return
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setMobileNavOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileNavOpen])

  const scrollToSection = (sectionId: SectionId, hash: string) => {
    setActiveSection(sectionId)
    setMobileNavOpen(false)
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', hash)
      const target = document.getElementById(sectionId)
      target?.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      })
    }
  }

  const jumpToObservatoryProject = (slug: string) => {
    const idx = projects.findIndex((p) => p.slug === slug)
    if (idx === -1) return false
    if (idx >= 10) setShowAllSystems(true)
    setActiveIndex(idx)
    setActiveSection('work')
    window.history.replaceState({}, '', '#work')
    explorerRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    })
    return true
  }

  const handleSetShowAllSystems = (showAll: boolean) => {
    setShowAllSystems(showAll)
    if (!showAll && activeIndex >= 10) {
      setActiveIndex(0)
    }
  }

  const handleStepLevel = (delta: -1 | 1) => {
    if (currentCount <= 1) return
    setActiveIndex((prev) => (prev + delta + currentCount) % currentCount)
  }

  const handleSlabSelect = (index: number, fromClick = false) => {
    setActiveIndex(index)
    if (fromClick && typeof window !== 'undefined' && window.innerWidth < 1024 && stageRef.current) {
      stageRef.current.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'nearest',
      })
    }
  }

  // Explicit keyboard Arrow navigation moves focus; Enter/Space (native button click) selects the level
  const handleKeyNavigate = (
    e: KeyboardEvent<HTMLButtonElement>,
    index: number,
    source: 'rail' | 'plate',
  ) => {
    if (currentCount <= 1) return
    let next: number | null = null
    if (e.key === 'ArrowDown' || (source === 'plate' && e.key === 'ArrowRight')) {
      next = (index + 1) % currentCount
    } else if (e.key === 'ArrowUp' || (source === 'plate' && e.key === 'ArrowLeft')) {
      next = (index - 1 + currentCount) % currentCount
    } else if (e.key === 'Home') {
      next = 0
    } else if (e.key === 'End') {
      next = currentCount - 1
    }

    if (next !== null) {
      e.preventDefault()
      const list = source === 'rail' ? railRefs.current : plateRefs.current
      list[next]?.focus()
    }
  }

  const activeLatency = activeProject ? getProjectLatency(activeProject, latencyMap) : null
  const activeLiveUrl = activeProject?.live_url || activeProject?.link || null
  const activeLevelLabel = currentCount > 0 ? formatLevelCode(safeIndex) : 'L00'
  const totalLevelLabel = currentCount > 0 ? formatLevelCode(currentCount - 1) : 'L00'

  const activeProjectSpecs = useMemo(() => {
    if (!activeProject?.metrics?.length) return []
    const filtered =
      activeLatency !== null
        ? activeProject.metrics.filter((m) => !/(warm\s*)?response|latency/i.test(m.label))
        : activeProject.metrics
    return (filtered.length > 0 ? filtered : activeProject.metrics).slice(0, 2)
  }, [activeProject, activeLatency])

  // Keep mobile horizontal floor chip centered without scrolling page vertically
  useEffect(() => {
    const rail = mobileRailRef.current
    if (!rail) return
    const activeChip = rail.querySelector<HTMLButtonElement>('[data-active-chip="true"]')
    if (!activeChip) return
    const railRect = rail.getBoundingClientRect()
    const chipRect = activeChip.getBoundingClientRect()
    if (chipRect.left < railRect.left || chipRect.right > railRect.right) {
      const targetLeft = activeChip.offsetLeft - rail.clientWidth / 2 + activeChip.offsetWidth / 2
      rail.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      })
    }
  }, [safeIndex, prefersReducedMotion])

  // 3D Tower Vertical Projection Geometry (centered around Z = 0 so stack sits evenly with unclipped front lips)
  const baseGapZ = currentCount > 12 ? 27 : currentCount > 10 ? 31 : 34
  const midZ = currentCount > 1 ? ((currentCount - 1) * baseGapZ) / 2 : 0
  const shadowZ = -midZ - 42
  const axisRodHeight = currentCount > 1 ? (currentCount - 1) * baseGapZ + 92 : 92

  const viewportVariants = prefersReducedMotion
    ? {
        initial: { opacity: 1 },
        animate: { opacity: 1 },
        exit: { opacity: 1 },
      }
    : {
        initial: { opacity: 0.35, clipPath: 'inset(0% 0% 100% 0% round 16px)', y: 12 },
        animate: { opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 16px)', y: 0 },
        exit: { opacity: 0.25, clipPath: 'inset(100% 0% 0% 0% round 16px)', y: -8 },
      }

  const navLinkClass = (active: boolean) =>
    cn(
      'inline-flex h-9 items-center whitespace-nowrap rounded-lg px-2 text-xs font-medium transition-colors xl:px-2.5 xl:text-[13px]',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#E8F0FA]',
      active
        ? 'bg-[#DAE6F5] font-semibold text-[#0B1F3A]'
        : 'text-[#3B5374] hover:bg-[#DAE6F5]/65 hover:text-[#0B1F3A]',
    )

  return (
    <div
      id="top"
      className="relative flex min-h-screen flex-col overflow-x-clip bg-[#E8F0FA] text-[#0B1F3A]"
    >
      {/* Ultra-subtle 64px architectural elevation grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(11,31,58,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(11,31,58,0.045) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      {/* Atmospheric daylight sky wash at crown */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-0 h-80"
        style={{
          background: 'linear-gradient(180deg, rgba(255,255,255,0.6) 0%, rgba(232,240,250,0) 100%)',
        }}
      />

      {/* Crisp Single-Row 56px Sticky Glacier Header */}
      <header className="sticky top-0 z-40 border-b border-[#C3D4EA] bg-[#E8F0FA]/92 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault()
              setMobileNavOpen(false)
              setActiveSection('work')
              window.history.replaceState({}, '', '#top')
              window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' })
            }}
            className="inline-flex h-9 shrink-0 items-center gap-2.5 rounded-lg pr-1 text-[#0B1F3A] transition-colors hover:text-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#E8F0FA]"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true" className="shrink-0">
              <rect x="2" y="2" width="14" height="3" rx="1" fill="#1D4ED8" />
              <rect x="4" y="7.5" width="12" height="3" rx="1" fill="#0B1F3A" />
              <rect x="6" y="13" width="10" height="3" rx="1" fill="#3B5374" />
            </svg>
            <span className="font-display text-sm font-semibold tracking-tight sm:text-[15px]">
              Souala Elhoussine
            </span>
          </a>

          <nav aria-label="Primary navigation" className="hidden lg:flex lg:items-center lg:gap-0.5">
            {PORTFOLIO_NAV_ITEMS.map((item) =>
              item.isRoute ? (
                <Link
                  key={item.href}
                  href={editionHref(item.href)}
                  className={navLinkClass(false)}
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault()
                    if (item.sectionId) {
                      scrollToSection(item.sectionId, item.href)
                    }
                  }}
                  aria-current={activeSection === item.sectionId ? 'location' : undefined}
                  className={navLinkClass(activeSection === item.sectionId)}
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
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#C3D4EA] bg-[#FFFFFF] px-2.5 font-mono text-xs font-medium text-[#0B1F3A] shadow-[0_2px_10px_-4px_rgba(11,31,58,0.14)] transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#E8F0FA] sm:gap-2 sm:px-3.5"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#0C665F]" aria-hidden="true" />
              <Activity className="h-3.5 w-3.5 shrink-0 text-[#0C665F]" aria-hidden="true" />
              <span className="tabular-nums">
                <span className="hidden sm:inline">Telemetry · </span>
                {headlineLatency}ms
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-expanded={mobileNavOpen}
              aria-controls="glacier-mobile-nav"
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#C3D4EA] bg-[#FFFFFF] text-[#0B1F3A] transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#E8F0FA] lg:hidden"
            >
              {mobileNavOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Mobile Nav Drawer */}
        <AnimatePresence initial={false}>
          {mobileNavOpen && (
            <motion.nav
              id="glacier-mobile-nav"
              aria-label="Mobile navigation"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: WIPE_EASE }}
              className="overflow-hidden border-t border-[#C3D4EA] bg-[#FFFFFF]/95 backdrop-blur-md lg:hidden"
            >
              <div className="mx-auto grid max-w-7xl grid-cols-2 gap-1.5 px-4 py-3 sm:grid-cols-4 sm:px-6">
                {PORTFOLIO_NAV_ITEMS.map((item) =>
                  item.isRoute ? (
                    <Link
                      key={`mob-nav-${item.href}`}
                      href={editionHref(item.href)}
                      onClick={() => setMobileNavOpen(false)}
                      className="inline-flex min-h-10 items-center justify-between rounded-xl border border-[#DAE6F5] bg-[#EFF5FC]/70 px-3 text-xs font-semibold text-[#0B1F3A] transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#3B5374]" aria-hidden="true" />
                    </Link>
                  ) : (
                    <a
                      key={`mob-nav-${item.href}`}
                      href={item.href}
                      onClick={(e) => {
                        e.preventDefault()
                        if (item.sectionId) {
                          scrollToSection(item.sectionId, item.href)
                        }
                      }}
                      aria-current={activeSection === item.sectionId ? 'location' : undefined}
                      className={cn(
                        'inline-flex min-h-10 items-center rounded-xl border px-3 text-xs font-semibold transition-colors',
                        activeSection === item.sectionId
                          ? 'border-[#1D4ED8] bg-[#1D4ED8] text-[#FFFFFF]'
                          : 'border-[#DAE6F5] bg-[#EFF5FC]/70 text-[#0B1F3A] hover:border-[#1D4ED8] hover:text-[#1D4ED8]',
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

      {/* SECTION 1 (#work): 3D Isometric Systems Tower Explorer */}
      <section
        id="work"
        ref={explorerRef}
        aria-label="Systems 3D isometric tower explorer"
        className="relative z-10 mx-auto w-full max-w-7xl flex-1 scroll-mt-16 px-4 pt-4 pb-12 sm:px-6 sm:pt-7 lg:pt-8 lg:pb-16"
      >
        {/* Crown Bar: Monumental Instrument Serif H1 + Clean Systems Scope Toggle (Top 10 / All 14) */}
        <div className="flex flex-col gap-3 pb-1 sm:gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
          <div className="max-w-2xl space-y-1 sm:space-y-2">
            <h1 className="font-editorial text-[2rem] leading-[1.03] tracking-[-0.018em] text-[#0B1F3A] sm:text-5xl lg:text-[3.35rem]">
              Choose a level to explore.
            </h1>
            <p className="text-[13px] font-medium text-[#3B5374] sm:text-[15px]">
              Systems Architect &amp; Quantum Computing PhD
            </p>
          </div>

          {projects.length > 10 && (
            <div className="flex items-center gap-3 self-start lg:self-end">
              <span className="hidden items-center gap-1.5 font-mono text-[11px] font-medium tracking-wider text-[#3B5374] uppercase sm:inline-flex">
                <Layers className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                <span>3D Tower · Systems</span>
              </span>
              <div
                role="group"
                aria-label="Visible systems count"
                className="inline-flex items-center gap-1 rounded-full border border-[#C3D4EA] bg-[#DAE6F5]/80 p-1"
              >
                <button
                  type="button"
                  aria-pressed={!showAllSystems}
                  onClick={() => handleSetShowAllSystems(false)}
                  className={cn(
                    'relative inline-flex min-h-9 items-center justify-center rounded-full px-3.5 py-1.5 text-xs font-semibold tracking-tight transition-colors sm:px-4 sm:text-[13px]',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-1 focus-visible:ring-offset-[#DAE6F5]',
                    !showAllSystems ? 'text-[#FFFFFF]' : 'text-[#0B1F3A] hover:text-[#1D4ED8]',
                  )}
                >
                  {!showAllSystems && (
                    <motion.span
                      layoutId="glacier-systems-scope"
                      aria-hidden="true"
                      transition={prefersReducedMotion ? { duration: 0 } : PILL_SPRING}
                      className="absolute inset-0 rounded-full bg-[#1D4ED8] shadow-[0_8px_20px_-8px_rgba(29,78,216,0.58)]"
                    />
                  )}
                  <span className="relative z-10 tabular-nums">Top 10</span>
                </button>
                <button
                  type="button"
                  aria-pressed={showAllSystems}
                  onClick={() => handleSetShowAllSystems(true)}
                  className={cn(
                    'relative inline-flex min-h-9 items-center justify-center rounded-full px-3.5 py-1.5 text-xs font-semibold tracking-tight transition-colors sm:px-4 sm:text-[13px]',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-1 focus-visible:ring-offset-[#DAE6F5]',
                    showAllSystems ? 'text-[#FFFFFF]' : 'text-[#0B1F3A] hover:text-[#1D4ED8]',
                  )}
                >
                  {showAllSystems && (
                    <motion.span
                      layoutId="glacier-systems-scope"
                      aria-hidden="true"
                      transition={prefersReducedMotion ? { duration: 0 } : PILL_SPRING}
                      className="absolute inset-0 rounded-full bg-[#1D4ED8] shadow-[0_8px_20px_-8px_rgba(29,78,216,0.58)]"
                    />
                  )}
                  <span className="relative z-10 tabular-nums">All {projects.length}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Compact Mobile Horizontal Snap Floor-Index Rail (visible < lg, stage sits right below!) */}
        <div className="relative mt-2.5 lg:hidden">
          <div
            ref={mobileRailRef}
            role="group"
            aria-label="Quick floor selector"
            className="flex snap-x snap-mandatory items-center gap-1.5 overflow-x-auto pr-8 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {elevationItems.map((item, index) => {
              const isActive = index === safeIndex
              return (
                <button
                  key={`mob-${item.key}`}
                  type="button"
                  data-active-chip={isActive ? 'true' : undefined}
                  aria-current={isActive ? 'true' : undefined}
                  onClick={() => handleSlabSelect(index)}
                  className={cn(
                    'inline-flex min-h-9 shrink-0 snap-center items-center gap-1.5 rounded-lg border px-2.5 font-mono text-xs font-semibold tabular-nums transition-colors',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#E8F0FA]',
                    isActive
                      ? 'border-[#1D4ED8] bg-[#FFFFFF] text-[#1D4ED8] shadow-[0_4px_12px_-6px_rgba(11,31,58,0.28)]'
                      : 'border-[#C3D4EA] bg-[#DAE6F5]/75 text-[#3B5374] hover:border-[#1D4ED8]/60 hover:text-[#0B1F3A]',
                  )}
                >
                  <span>{item.code}</span>{' '}
                  <span className="font-sans text-[11px] font-medium text-[#0B1F3A]">{item.shortLabel}</span>
                </button>
              )
            })}
          </div>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#E8F0FA] via-[#E8F0FA]/80 to-transparent"
          />
        </div>

        {/* Main 2-Zone Architectural Layout:
            - Mobile (< lg): Arctic White 16:9 Stage FIRST (order-1), flat directory below (order-2)
            - Desktop (lg+): Elevation Rail + 3D Isometric Tower Rig (left), Floating Arctic White 16:9 Stage (right) */}
        <div className="mt-2.5 grid grid-cols-1 items-start gap-6 lg:mt-6 lg:grid-cols-[minmax(456px,1.04fr)_minmax(0,1.16fr)] lg:gap-7 xl:grid-cols-[minmax(564px,1.05fr)_minmax(0,1.15fr)] xl:gap-8">
          {/* LEFT ZONE (lg+): Companion Elevation Index Rail + True 3D-CSS Isometric Glass-Plate Tower */}
          <aside className="order-2 min-w-0 lg:order-1" aria-label="Systems tower elevation explorer">
            <div className="mb-2.5 flex items-center justify-between px-1 font-mono text-[11px] font-medium tracking-wider text-[#3B5374]">
              <span className="uppercase">Systems elevation</span>
              <span className="tabular-nums text-[#0B1F3A]">
                {activeLevelLabel} / {totalLevelLabel}
              </span>
            </div>

            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:gap-3 xl:gap-4">
              {/* Crisp Non-Overlapping Elevation Index Rail (click / Arrow+Enter selection only) */}
              <div className="w-full shrink-0 lg:w-[184px] xl:w-[228px]">
                <div className="relative flex flex-col gap-1.5 pl-3">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-2 bottom-2 left-0 w-px bg-[#C3D4EA]"
                  />

                  {elevationItems.map((item, index) => (
                    <TowerLevelSlab
                      key={`rail-${item.key}`}
                      ref={(el) => {
                        railRefs.current[index] = el
                      }}
                      levelCode={item.code}
                      title={item.shortLabel}
                      fullTitle={item.fullLabel}
                      microValue={item.microValue}
                      active={index === safeIndex}
                      reducedMotion={Boolean(prefersReducedMotion)}
                      onClick={() => handleSlabSelect(index, true)}
                      onKeyDown={(e) => handleKeyNavigate(e, index, 'rail')}
                    />
                  ))}
                </div>

                {projects.length > 10 && (
                  <div className="mt-2.5 pl-3">
                    <button
                      type="button"
                      onClick={() => handleSetShowAllSystems(!showAllSystems)}
                      className="flex min-h-10 w-full items-center justify-between rounded-xl border border-dashed border-[#C3D4EA] bg-[#DAE6F5]/70 px-3 py-2 text-xs font-semibold text-[#0B1F3A] transition-colors hover:border-[#1D4ED8] hover:bg-[#FFFFFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#E8F0FA]"
                    >
                      <span>{showAllSystems ? 'Top 10' : `All ${projects.length}`}</span>
                      {showAllSystems ? (
                        <ChevronUp className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                )}

                <p className="mt-2.5 hidden pl-3 font-mono text-[10.5px] leading-snug text-[#3B5374] lg:block">
                  Click or press Arrow + Enter to select.
                </p>
              </div>

              {/* True Hardware-Accelerated 3D-CSS Isometric Stacked Architectural Tower (lg+)
                  CRITICAL: ZERO overflow:hidden, ZERO backdrop-filter, ZERO opacity<1 on scene or rig
                  so Chromium & WebKit keep preserve-3d depth sorting rock-solid. */}
              <div
                role="region"
                onPointerMove={handleRigPointerMove}
                onPointerLeave={handleRigPointerLeave}
                aria-label="Interactive 3D isometric architectural tower"
                className={cn(
                  'relative hidden min-w-0 flex-1 select-none lg:flex lg:items-center lg:justify-center',
                  currentCount > 10 ? 'lg:h-[540px] xl:h-[580px]' : 'lg:h-[470px] xl:h-[510px]',
                )}
                style={{
                  perspective: '1400px',
                  perspectiveOrigin: '50% 44%',
                }}
              >
                {/* Faint planar base datum compass stamp (outside preserve-3d rig) */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2 bottom-2 font-mono text-[10px] font-medium tracking-widest text-[#3B5374] uppercase"
                >
                  ISO 55° / −34°
                </span>

                {/* 3D Camera Rig */}
                <motion.div
                  className="relative h-[98px] w-[176px] xl:h-[116px] xl:w-[216px]"
                  style={{
                    transformStyle: 'preserve-3d',
                    transform: prefersReducedMotion ? 'rotateX(55deg) rotateZ(-34deg)' : dynamicRigTransform,
                  }}
                >
                  {/* Ground footprint shadow hovering beneath foundation */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-6 rounded-[24px]"
                    style={{
                      background:
                        'radial-gradient(ellipse at center, rgba(11,31,58,0.19) 0%, rgba(11,31,58,0.08) 46%, rgba(11,31,58,0) 75%)',
                      transform: `translateZ(${shadowZ}px) translateX(-4px) translateY(8px)`,
                    }}
                  />

                  {/* Ground blueprint perimeter ring */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-3.5 rounded-[12px] border border-dashed border-[#3B5374]/28"
                    style={{
                      transform: `translateZ(${shadowZ + 2}px)`,
                    }}
                  />

                  {/* Exterior vertical steel tension mast flanking left side */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-[-6px] left-[-12px] w-[2px] origin-top bg-[#3B5374]/45"
                    style={{
                      height: `${axisRodHeight}px`,
                      transform: `translateZ(${-midZ - 40}px) rotateX(90deg)`,
                    }}
                  />

                  {/* Foundation anchor socket for vertical steel mast */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-[-10px] left-[-15px] h-[8px] w-[8px] rounded-full border border-[#C3D4EA] bg-[#0B1F3A]"
                    style={{
                      transform: `translateZ(${shadowZ + 2}px)`,
                    }}
                  />

                  {/* Crown finial dot capping vertical steel mast */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-[-10px] left-[-15px] h-[8px] w-[8px] rounded-full border border-[#FFFFFF] bg-[#1D4ED8] shadow-[0_0_0_2px_rgba(29,78,216,0.22)]"
                    style={{
                      transform: `translateZ(${-midZ - 40 + axisRodHeight}px)`,
                    }}
                  />

                  {/* Layered Translucent Beveled Glass Floor Plates (click / Arrow+Enter selection) */}
                  {elevationItems.map((item, index) => (
                    <IsometricGlassPlate
                      key={`plate-${item.key}`}
                      ref={(el) => {
                        plateRefs.current[index] = el
                      }}
                      levelCode={item.code}
                      label={item.shortLabel}
                      microValue={item.microValue}
                      index={index}
                      count={currentCount}
                      activeIndex={safeIndex}
                      baseGapZ={baseGapZ}
                      midZ={midZ}
                      reducedMotion={Boolean(prefersReducedMotion)}
                      onSelect={() => handleSlabSelect(index)}
                      onKeyDown={(e) => handleKeyNavigate(e, index, 'plate')}
                    />
                  ))}
                </motion.div>
              </div>
            </div>
          </aside>

          {/* RIGHT ZONE (lg+) / FIRST ABOVE THE FOLD (mobile): Floating Arctic White 16:9 Stage */}
          <main ref={stageRef} className="order-1 min-w-0 lg:sticky lg:top-20 lg:order-2">
            <AnimatePresence mode="wait">
              {activeProject && (
                <motion.article
                  key={`sys-${activeProject.id}`}
                  variants={viewportVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  transition={{ duration: prefersReducedMotion ? 0 : 0.32, ease: WIPE_EASE }}
                  className="relative overflow-hidden rounded-2xl border border-[#C3D4EA] bg-[#FFFFFF] p-3.5 shadow-[0_24px_60px_-28px_rgba(11,31,58,0.2)] sm:p-6"
                >
                  <ViewportTopRule reducedMotion={Boolean(prefersReducedMotion)} />

                  <E2EVideoStage
                    project={activeProject}
                    active
                    priority
                    compact
                    onInspect={() => onInspectProject(activeProject, 'overview')}
                    className="rounded-xl border-[#C3D4EA] text-[#1D4ED8]"
                  />

                  <div className="mt-3 space-y-2.5 sm:mt-5 sm:space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#3B5374]">
                        <span className="font-semibold text-[#1D4ED8]">{activeLevelLabel}</span>
                        {activeProject.category && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{activeProject.category}</span>
                          </>
                        )}
                        {activeLatency !== null && (
                          <span className="ml-0.5 inline-flex items-center gap-1.5 rounded-full border border-[#0C665F]/30 bg-[#0C665F]/[0.07] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0C665F]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#0C665F]" aria-hidden="true" />
                            <span className="tabular-nums">{activeLatency}ms live</span>
                          </span>
                        )}
                      </div>

                      <LevelStepControls
                        onPrev={() => handleStepLevel(-1)}
                        onNext={() => handleStepLevel(1)}
                        disabled={currentCount <= 1}
                      />
                    </div>

                    <div className="space-y-1">
                      <h2 className="font-editorial text-[1.95rem] leading-[1.05] text-[#0B1F3A] sm:text-[2.35rem]">
                        {activeProject.title}
                      </h2>
                      <p className="line-clamp-2 max-w-2xl text-sm leading-relaxed text-[#3B5374] sm:line-clamp-1 sm:text-[15px]">
                        {activeProject.tagline || firstSentence(activeProject.description)}
                      </p>
                    </div>

                    {activeProjectSpecs.length > 0 && (
                      <dl className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#DAE6F5] pt-3 text-xs">
                        {activeProjectSpecs.map((metric) => (
                          <div key={`${metric.label}-${metric.value}`} className="inline-flex items-center gap-1.5">
                            {metric.verified && (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0C665F]" aria-hidden="true" />
                            )}
                            <dt className="text-[#3B5374]">{metric.label}</dt>
                            <dd className="font-mono text-[13px] font-semibold tabular-nums text-[#0B1F3A]">
                              {metric.value}
                              {metric.unit ? ` ${metric.unit}` : ''}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => onInspectProject(activeProject, 'architecture')}
                        className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] shadow-[0_8px_18px_-8px_rgba(29,78,216,0.55)] transition-colors hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFFFF] sm:px-5"
                      >
                        <Network className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>System Architecture</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onInspectProject(activeProject, 'overview')}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#C3D4EA] bg-[#EFF5FC] px-4 py-2.5 text-sm font-semibold text-[#0B1F3A] transition-colors hover:border-[#1D4ED8] hover:bg-[#FFFFFF] hover:text-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFFFF]"
                      >
                        <Cpu className="h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
                        <span>Details</span>
                      </button>

                      {activeLiveUrl && (
                        <a
                          href={activeLiveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#C3D4EA] bg-[#FFFFFF] px-4 py-2.5 text-sm font-semibold text-[#0B1F3A] transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFFFF]"
                        >
                          <span>Visit live</span>
                          <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </motion.article>
              )}
            </AnimatePresence>
          </main>
        </div>
      </section>

      {/* SECTION 2 (#benchmarks): Glacier Observatory Live Speed Telemetry */}
      <section
        id="benchmarks"
        aria-label="Glacier Observatory live benchmarks and speed telemetry"
        className="relative z-10 scroll-mt-16 border-t border-[#C3D4EA] bg-[#E8F0FA]/65 py-14 sm:py-16 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl border border-[#C3D4EA] bg-[#FFFFFF] p-5 shadow-[0_24px_60px_-28px_rgba(11,31,58,0.18)] sm:p-8 lg:p-10">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#1D4ED8] via-[#0C665F] to-transparent"
            />

            {/* Observatory Plan-View Elevation Telemetry Strip */}
            <div className="mb-7 space-y-3 border-b border-[#DAE6F5] pb-6">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] font-medium tracking-wider text-[#3B5374]">
                <span className="inline-flex items-center gap-2 uppercase">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0C665F]" aria-hidden="true" />
                  <span>Glacier Observatory · Live Elevation Latency</span>
                </span>
                <span className="tabular-nums text-[#0C665F]">100% Online</span>
              </div>

              <div className="relative">
                <div className="flex items-center gap-2 overflow-x-auto pr-8 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:grid sm:grid-cols-2 sm:overflow-visible sm:pr-0 sm:pb-0 md:grid-cols-5">
                  {observatoryApps.map((app, index) => {
                    const matchedProject = projects.find((p) => p.slug === app.slug)
                    const isFast = app.ms <= 150
                    const shortName = getShortSystemLabel(app.name)
                    const chipClasses =
                      'inline-flex min-h-9 shrink-0 items-center justify-between gap-1.5 rounded-xl border border-[#C3D4EA] bg-[#EFF5FC] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#0B1F3A] transition-colors hover:border-[#1D4ED8] hover:bg-[#FFFFFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] sm:w-full'
                    return matchedProject ? (
                      <button
                        key={`obs-${app.slug}`}
                        type="button"
                        title={`${app.name} — ${app.ms}ms median`}
                        onClick={() => jumpToObservatoryProject(app.slug)}
                        className={chipClasses}
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <span className="shrink-0 font-semibold text-[#1D4ED8]">{formatLevelCode(index)}</span>
                          <span className="truncate font-sans text-xs font-semibold text-[#0B1F3A]">{shortName}</span>
                        </span>
                        <span
                          className={cn('shrink-0 font-semibold tabular-nums', isFast ? 'text-[#0C665F]' : 'text-[#1D4ED8]')}
                        >
                          {app.ms}ms
                        </span>
                      </button>
                    ) : (
                      <a
                        key={`obs-${app.slug}`}
                        href={app.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`${app.name} — ${app.ms}ms median`}
                        className={chipClasses}
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <span className="shrink-0 font-semibold text-[#1D4ED8]">{formatLevelCode(index)}</span>
                          <span className="truncate font-sans text-xs font-semibold text-[#0B1F3A]">{shortName}</span>
                        </span>
                        <span
                          className={cn('shrink-0 font-semibold tabular-nums', isFast ? 'text-[#0C665F]' : 'text-[#1D4ED8]')}
                        >
                          {app.ms}ms
                        </span>
                      </a>
                    )
                  })}
                </div>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#FFFFFF] via-[#FFFFFF]/80 to-transparent sm:hidden"
                />
              </div>
            </div>

            <ClientBenchmarkShowcase
              liveApps={liveApps}
              stressReport={stressReport}
              onOpenFullReport={onOpenBenchmarks}
              accentColor="#1D4ED8"
              verifiedColor="#0C665F"
            />
          </div>
        </div>
      </section>

      {/* SECTION 3 (#career): Work Experience Collapsible Glacier Accordion */}
      <section
        id="career"
        aria-label="Work experience"
        className="relative z-10 scroll-mt-16 border-t border-[#C3D4EA] bg-[#E8F0FA] py-14 sm:py-16 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-[#1D4ED8] uppercase">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Career Trajectory</span>
              </p>
              <h2 className="font-editorial text-3xl leading-[1.06] text-[#0B1F3A] sm:text-4xl lg:text-[2.65rem]">
                Work Experience
              </h2>
            </div>
            <p className="font-mono text-xs text-[#3B5374] tabular-nums">
              {experiences.length} roles · Click any row to expand impact
            </p>
          </div>

          <div className="space-y-3">
            {experiences.map((exp, index) => {
              const isOpen = expandedExpId === exp.id
              const conciseSummary =
                exp.highlight || exp.impact_bullets?.[0] || firstSentence(exp.description) || exp.location || ''
              const dateRange = `${exp.start} – ${exp.end || 'Present'}`

              return (
                <article
                  key={exp.id}
                  className={cn(
                    'overflow-hidden rounded-2xl border bg-[#FFFFFF] transition-colors',
                    isOpen
                      ? 'border-[#1D4ED8]/55 shadow-[0_18px_42px_-26px_rgba(11,31,58,0.22)]'
                      : 'border-[#C3D4EA] hover:border-[#1D4ED8]/50',
                  )}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedExpId(isOpen ? null : exp.id)}
                    className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors hover:bg-[#EFF5FC]/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8] sm:px-6"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <span className="font-mono text-[11px] font-semibold text-[#1D4ED8] tabular-nums">
                          {formatLevelCode(index)}
                        </span>
                        <h3 className="font-editorial text-xl leading-snug text-[#0B1F3A] sm:text-2xl">
                          {exp.title}
                        </h3>
                        <span className="text-xs font-semibold text-[#1D4ED8] sm:text-sm">
                          {exp.company}
                        </span>
                      </div>

                      {!isOpen && conciseSummary && (
                        <p className="truncate text-xs text-[#3B5374] sm:text-[13px]">
                          {conciseSummary}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <span className="hidden rounded-full border border-[#DAE6F5] bg-[#EFF5FC] px-2.5 py-1 font-mono text-[11px] font-medium text-[#3B5374] tabular-nums sm:inline-flex">
                        {dateRange}
                      </span>
                      <span
                        className={cn(
                          'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#C3D4EA] bg-[#FFFFFF] text-[#0B1F3A] transition-transform duration-200',
                          isOpen && 'rotate-180 border-[#1D4ED8] text-[#1D4ED8]',
                        )}
                      >
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
                        animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.24, ease: WIPE_EASE }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-4 border-t border-[#DAE6F5] px-4 pt-4 pb-5 sm:px-6 sm:pb-6">
                          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#3B5374]">
                            <span className="tabular-nums sm:hidden">{dateRange}</span>
                            {exp.employment_type && (
                              <span className="rounded-full border border-[#C3D4EA] bg-[#EFF5FC] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B1F3A]">
                                {exp.employment_type}
                              </span>
                            )}
                            {exp.location && <span>{exp.location}</span>}
                          </div>

                          {exp.impact_bullets && exp.impact_bullets.length > 0 ? (
                            <ul className="space-y-2.5">
                              {exp.impact_bullets.map((bullet) => (
                                <li
                                  key={bullet}
                                  className="flex items-start gap-2.5 text-sm leading-relaxed text-[#0B1F3A]"
                                >
                                  <span
                                    aria-hidden="true"
                                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1D4ED8]"
                                  />
                                  <span>{bullet}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            (exp.highlight || exp.description) && (
                              <p className="text-sm leading-relaxed text-[#3B5374]">
                                {exp.highlight || exp.description}
                              </p>
                            )
                          )}

                          {exp.metrics && exp.metrics.length > 0 && (
                            <dl className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#DAE6F5] pt-3.5 text-xs">
                              {exp.metrics.map((metric) => (
                                <div
                                  key={`${metric.label}-${metric.value}`}
                                  className="inline-flex items-center gap-1.5"
                                >
                                  {metric.verified && (
                                    <CheckCircle2
                                      className="h-3.5 w-3.5 shrink-0 text-[#0C665F]"
                                      aria-hidden="true"
                                    />
                                  )}
                                  <dd className="font-mono text-[13px] font-semibold tabular-nums text-[#0B1F3A]">
                                    {metric.value}
                                    {metric.unit ? ` ${metric.unit}` : ''}
                                  </dd>
                                  <dt className="text-[#3B5374]">{metric.label}</dt>
                                </div>
                              ))}
                            </dl>
                          )}

                          {exp.tech && exp.tech.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              {exp.tech.slice(0, 8).map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-md border border-[#C3D4EA] bg-[#EFF5FC] px-2 py-0.5 font-mono text-[11px] font-medium text-[#3B5374]"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4 (#open-source): Open Source Contributions */}
      {openSource.length > 0 && (
        <section
          id="open-source"
          aria-label="Open source contributions"
          className="relative z-10 scroll-mt-16 border-t border-[#C3D4EA] bg-[#E8F0FA]/65 py-14 sm:py-16 lg:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1.5">
                <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-[#0C665F] uppercase">
                  <GitPullRequest className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Upstream Contributions</span>
                </p>
                <h2 className="font-editorial text-3xl leading-[1.06] text-[#0B1F3A] sm:text-4xl lg:text-[2.65rem]">
                  Open Source Contributions
                </h2>
              </div>
              <p className="font-mono text-xs text-[#3B5374] tabular-nums">
                {openSource.length} pull requests &amp; ecosystem patches
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {openSource.map((item) => {
                const ecosystemLabel = getOssEcosystemLabel(item)
                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-[#C3D4EA] bg-[#FFFFFF] p-5 shadow-[0_16px_40px_-28px_rgba(11,31,58,0.18)] transition-colors hover:border-[#1D4ED8]/55 sm:p-6"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1D4ED8]/25 bg-[#1D4ED8]/[0.07] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#1D4ED8]">
                          <GitPullRequest className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>{ecosystemLabel}</span>
                        </span>
                        {item.status && (
                          <span className="rounded-full border border-[#0C665F]/30 bg-[#0C665F]/[0.07] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0C665F]">
                            {item.status}
                          </span>
                        )}
                      </div>

                      <h3 className="font-editorial text-2xl leading-[1.12] text-[#0B1F3A]">
                        {item.title}
                      </h3>

                      {item.publication && (
                        <p className="text-sm leading-relaxed text-[#3B5374]">
                          {item.publication}
                        </p>
                      )}
                    </div>

                    <div className="space-y-3 border-t border-[#DAE6F5] pt-3.5">
                      {item.metrics && item.metrics.length > 0 && (
                        <dl className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                          {item.metrics
                            .filter((m) => !/ecosystem|domain/i.test(m.label))
                            .slice(0, 3)
                            .map((metric) => (
                              <div
                                key={`${metric.label}-${metric.value}`}
                                className="inline-flex items-center gap-1.5"
                              >
                                <dt className="text-[#3B5374]">{metric.label}</dt>
                                <dd className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                                  {metric.value}
                                  {metric.unit ? ` ${metric.unit}` : ''}
                                </dd>
                              </div>
                            ))}
                        </dl>
                      )}

                      {item.link && (
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] transition-colors hover:text-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-md"
                        >
                          <span>Inspect PR &amp; diff</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 5 (#research): Research Papers & Credentials ONLY (Zero OSS PRs, Zero Education Cards) */}
      {(researchPapers.length > 0 || researchCredentials.length > 0) && (
        <section
          id="research"
          aria-label="Research publications and credentials"
          className="relative z-10 scroll-mt-16 border-t border-[#C3D4EA] bg-[#E8F0FA] py-14 sm:py-16 lg:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1.5">
                <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-[#1D4ED8] uppercase">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Quantum &amp; Systems Research</span>
                </p>
                <h2 className="font-editorial text-3xl leading-[1.06] text-[#0B1F3A] sm:text-4xl lg:text-[2.65rem]">
                  Research
                </h2>
              </div>
              <p className="font-mono text-xs text-[#3B5374] tabular-nums">
                {researchPapers.length} publications
                {researchCredentials.length > 0 ? ` · ${researchCredentials.length} credentials` : ''}
              </p>
            </div>

            {researchPapers.length > 0 && (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {researchPapers.map((paper) => (
                  <article
                    key={paper.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-[#C3D4EA] bg-[#FFFFFF] p-5 shadow-[0_16px_40px_-28px_rgba(11,31,58,0.18)] transition-colors hover:border-[#1D4ED8]/55 sm:p-6"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                        <span className="font-semibold text-[#1D4ED8] uppercase">
                          {formatResearchCategory(paper.category)}
                        </span>
                        {paper.status && (
                          <span className="rounded-full border border-[#C3D4EA] bg-[#EFF5FC] px-2.5 py-0.5 font-semibold text-[#0B1F3A]">
                            {paper.status}
                          </span>
                        )}
                      </div>

                      <h3 className="font-editorial text-2xl leading-[1.12] text-[#0B1F3A]">
                        {paper.title}
                      </h3>

                      {paper.publication && (
                        <p className="text-sm leading-relaxed text-[#0B1F3A]">{paper.publication}</p>
                      )}
                      {paper.authors && (
                        <p className="text-xs font-medium text-[#3B5374]">{paper.authors}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DAE6F5] pt-3.5">
                      {paper.metrics && paper.metrics.length > 0 ? (
                        <dl className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                          {paper.metrics.slice(0, 3).map((metric) => (
                            <div
                              key={`${metric.label}-${metric.value}`}
                              className="inline-flex items-center gap-1.5"
                            >
                              <dd className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                                {metric.value}
                                {metric.unit ? ` ${metric.unit}` : ''}
                              </dd>
                              <dt className="text-[#3B5374]">{metric.label}</dt>
                            </div>
                          ))}
                        </dl>
                      ) : (
                        <span />
                      )}

                      {paper.link && (
                        <a
                          href={paper.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#C3D4EA] bg-[#EFF5FC] px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] transition-colors hover:border-[#1D4ED8] hover:bg-[#FFFFFF] hover:text-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                        >
                          <span>Verify proof</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}

            {researchCredentials.length > 0 && (
              <div className="mt-8 space-y-3">
                <h3 className="font-mono text-[11px] font-semibold tracking-wider text-[#3B5374] uppercase">
                  Research Credentials &amp; Recognition
                </h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {researchCredentials.map((cred) => (
                    <article
                      key={cred.id}
                      className="flex items-start justify-between gap-4 rounded-2xl border border-[#C3D4EA] bg-[#FFFFFF] px-5 py-4 shadow-[0_12px_28px_-24px_rgba(11,31,58,0.16)]"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#0C665F]">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{cred.status || 'Verified Credential'}</span>
                          </span>
                        </div>
                        <h4 className="font-editorial text-xl leading-snug text-[#0B1F3A]">
                          {cred.title}
                        </h4>
                        {cred.publication && (
                          <p className="text-xs leading-relaxed text-[#3B5374]">{cred.publication}</p>
                        )}
                      </div>

                      {cred.link && (
                        <a
                          href={cred.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Verify ${cred.title}`}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#C3D4EA] bg-[#EFF5FC] text-[#0B1F3A] transition-colors hover:border-[#1D4ED8] hover:bg-[#FFFFFF] hover:text-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                        >
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                      )}
                    </article>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* SECTION 6 (#education): Standalone 2-Column Arctic White Education Cards */}
      {educations.length > 0 && (
        <section
          id="education"
          aria-label="Academic education"
          className="relative z-10 scroll-mt-16 border-t border-[#C3D4EA] bg-[#E8F0FA]/65 py-14 sm:py-16 lg:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1.5">
                <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-[#1D4ED8] uppercase">
                  <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Academic Foundations</span>
                </p>
                <h2 className="font-editorial text-3xl leading-[1.06] text-[#0B1F3A] sm:text-4xl lg:text-[2.65rem]">
                  Education
                </h2>
              </div>
              <p className="font-mono text-xs text-[#3B5374]">
                USTHB · ESI-SBA
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {educations.map((edu) => {
                const highlight = getDegreeHighlight(edu)
                const years = formatYearSpan(edu.start, edu.end)
                return (
                  <article
                    key={edu.id}
                    className="relative overflow-hidden rounded-2xl border border-[#C3D4EA] bg-[#FFFFFF] p-6 shadow-[0_18px_44px_-28px_rgba(11,31,58,0.18)]"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-[#1D4ED8] via-[#0C665F]/65 to-transparent"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1D4ED8]/25 bg-[#1D4ED8]/[0.07] px-2.5 py-0.5 font-semibold text-[#1D4ED8]">
                        <GraduationCap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{highlight}</span>
                      </span>
                      <span className="font-medium text-[#3B5374] tabular-nums">{years}</span>
                    </div>

                    <h3 className="mt-3.5 font-editorial text-2xl leading-[1.12] text-[#0B1F3A] sm:text-[1.75rem]">
                      {edu.title}
                    </h3>
                    <p className="mt-1.5 text-sm font-semibold text-[#0B1F3A]">{edu.institution}</p>

                    {edu.thesis && (
                      <p className="mt-3 border-t border-[#DAE6F5] pt-3 text-xs leading-relaxed text-[#3B5374]">
                        <span className="font-semibold text-[#0B1F3A]">Thesis: </span>
                        {edu.thesis}
                      </p>
                    )}

                    {edu.details && (
                      <p
                        className={cn(
                          'text-xs leading-relaxed text-[#3B5374]',
                          edu.thesis ? 'mt-2' : 'mt-3 border-t border-[#DAE6F5] pt-3',
                        )}
                      >
                        {edu.details}
                      </p>
                    )}
                  </article>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {/* Bespoke Glacier Footer */}
      <footer className="relative z-10 border-t border-[#C3D4EA] bg-[#E8F0FA] py-9">
        <div className="mx-auto max-w-7xl space-y-5 px-4 text-xs text-[#3B5374] sm:px-6">
          <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#0B1F3A]">{profile.full_name}</span>
              <span aria-hidden="true">·</span>
              <span>{profile.location}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#0C665F]">Edition 04</span>
            </div>

            <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
              {PORTFOLIO_NAV_ITEMS.map((item) =>
                item.isRoute ? (
                  <Link
                    key={`footer-${item.href}`}
                    href={editionHref(item.href)}
                    className="inline-flex min-h-9 items-center justify-center rounded-md px-2.5 font-medium text-[#3B5374] transition-colors hover:bg-[#DAE6F5] hover:text-[#0B1F3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <a
                    key={`footer-${item.href}`}
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault()
                      if (item.sectionId) {
                        scrollToSection(item.sectionId, item.href)
                      }
                    }}
                    className="inline-flex min-h-9 items-center justify-center rounded-md px-2.5 font-medium text-[#3B5374] transition-colors hover:bg-[#DAE6F5] hover:text-[#0B1F3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                  >
                    {item.label}
                  </a>
                ),
              )}

              <span aria-hidden="true" className="mx-1 text-[#C3D4EA]">
                |
              </span>
              {profile.email && (
                <a
                  href={`mailto:${profile.email}`}
                  className="inline-flex min-h-9 items-center rounded-md px-2.5 font-medium text-[#0B1F3A] transition-colors hover:bg-[#DAE6F5] hover:text-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  {profile.email}
                </a>
              )}
              {profile.github_url && (
                <a
                  href={profile.github_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center rounded-md px-2.5 font-medium text-[#3B5374] transition-colors hover:bg-[#DAE6F5] hover:text-[#0B1F3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  GitHub
                </a>
              )}
              {profile.linkedin_url && (
                <a
                  href={profile.linkedin_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center rounded-md px-2.5 font-medium text-[#3B5374] transition-colors hover:bg-[#DAE6F5] hover:text-[#0B1F3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  LinkedIn
                </a>
              )}
              {profile.scholar_url && (
                <a
                  href={profile.scholar_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center rounded-md px-2.5 font-medium text-[#3B5374] transition-colors hover:bg-[#DAE6F5] hover:text-[#0B1F3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  Scholar
                </a>
              )}
            </div>
          </div>

          <BmcFooterSupport edition="solenne-glacier" variant="editorial" />
        </div>
      </footer>
    </div>
  )
}

function ViewportTopRule({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <motion.span
      aria-hidden="true"
      initial={reducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
      animate={{ scaleX: 1 }}
      transition={reducedMotion ? { duration: 0 } : { duration: 0.45, ease: WIPE_EASE }}
      className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] origin-left bg-gradient-to-r from-[#1D4ED8] via-[#1D4ED8]/50 to-transparent"
    />
  )
}

interface IsometricGlassPlateProps {
  levelCode: string
  label: string
  microValue: string
  index: number
  count: number
  activeIndex: number
  baseGapZ: number
  midZ: number
  reducedMotion: boolean
  onSelect: () => void
  onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void
}

const IsometricGlassPlate = forwardRef<HTMLButtonElement, IsometricGlassPlateProps>(
  function IsometricGlassPlate(
    { levelCode, label, microValue, index, count, activeIndex, baseGapZ, midZ, reducedMotion, onSelect, onKeyDown },
    ref,
  ) {
    const isActive = index === activeIndex
    const baseZ = (count - 1 - index) * baseGapZ - midZ
    // Symmetric architectural cutaway explosion: active slab slides outward cleanly into the daylight bay
    const partZ = isActive ? 0 : index < activeIndex ? 26 : -26
    const targetZ = baseZ + partZ
    const targetX = isActive ? 24 : 0
    const targetY = isActive ? -5 : 0

    return (
      <motion.button
        ref={ref}
        type="button"
        tabIndex={isActive ? 0 : -1}
        onClick={onSelect}
        onKeyDown={onKeyDown}
        aria-current={isActive ? 'true' : undefined}
        animate={{
          z: reducedMotion ? baseZ : targetZ,
          x: reducedMotion ? (isActive ? 14 : 0) : targetX,
          y: reducedMotion ? 0 : targetY,
        }}
        transition={reducedMotion ? { duration: 0 } : SLAB_SPRING}
        style={{
          transformStyle: 'preserve-3d',
        }}
        className="group absolute inset-0 cursor-pointer text-left focus-visible:outline-none"
      >
        {/* Top Frosted Architectural Glass Face — ZERO backdrop-filter to preserve true 3D sorting */}
        <div
          className={cn(
            'absolute inset-0 flex flex-col rounded-[5px] border px-2.5 pt-2 pb-1.5 transition-colors duration-200 xl:px-3 xl:pt-2.5 xl:pb-2',
            isActive
              ? 'justify-between border-[2px] border-[#1D4ED8] shadow-[0_0_0_1px_rgba(29,78,216,0.45),0_0_26px_rgba(29,78,216,0.28),inset_0_1px_0_#FFFFFF] group-focus-visible:shadow-[0_0_0_3px_rgba(29,78,216,0.34),0_0_26px_rgba(29,78,216,0.32)]'
              : 'justify-end border-[#B9CCE4] shadow-[inset_0_1px_0_rgba(255,255,255,0.95)] group-hover:border-[#1D4ED8]/85 group-hover:shadow-[0_0_0_1px_rgba(29,78,216,0.32),inset_0_1px_0_rgba(255,255,255,0.98)] group-focus-visible:border-[2px] group-focus-visible:border-[#1D4ED8]',
          )}
          style={{
            backgroundImage: isActive
              ? 'linear-gradient(to right, rgba(29,78,216,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(29,78,216,0.08) 1px, transparent 1px), linear-gradient(135deg, rgba(255,255,255,0.99) 0%, rgba(239,245,252,0.95) 100%)'
              : 'linear-gradient(to right, rgba(11,31,58,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(11,31,58,0.05) 1px, transparent 1px), linear-gradient(135deg, rgba(255,255,255,0.92) 0%, rgba(218,230,245,0.78) 100%)',
            backgroundSize: '20px 20px, 20px 20px, 100% 100%',
          }}
        >
          {/* Minimal architectural floorplan mullion accent — strictly clear of top & bottom text bands */}
          <svg
            aria-hidden="true"
            viewBox="0 0 180 96"
            className="pointer-events-none absolute inset-0 h-full w-full"
            preserveAspectRatio="none"
          >
            <line
              x1="60"
              y1="26"
              x2="60"
              y2="68"
              stroke={isActive ? 'rgba(29,78,216,0.22)' : 'rgba(11,31,58,0.09)'}
              strokeWidth="1"
            />
            <line
              x1="60"
              y1="47"
              x2="164"
              y2="47"
              stroke={isActive ? 'rgba(29,78,216,0.18)' : 'rgba(11,31,58,0.08)'}
              strokeWidth="1"
            />
            <rect
              x="126"
              y="30"
              width="34"
              height="18"
              rx="2"
              fill="none"
              stroke={isActive ? 'rgba(12,102,95,0.38)' : 'rgba(11,31,58,0.09)'}
              strokeWidth="1"
            />
          </svg>

          {isActive ? (
            <>
              <div className="relative flex items-center justify-between font-mono text-[10px] leading-none font-semibold xl:text-[11px]">
                <span className="text-[#1D4ED8]">{levelCode}</span>{' '}
                <span className="text-[#0C665F] tabular-nums">{microValue}</span>
              </div>
              <span className="relative truncate font-sans text-[11px] leading-none font-semibold text-[#0B1F3A] xl:text-[12px]">
                {label}
              </span>
            </>
          ) : (
            <div className="relative flex items-center justify-between gap-2 leading-none">
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <span className="shrink-0 font-mono text-[9.5px] font-semibold text-[#3B5374] tabular-nums xl:text-[10px]">
                  {levelCode}
                </span>{' '}
                <span className="truncate font-sans text-[10px] font-semibold text-[#0B1F3A] xl:text-[11px]">
                  {label}
                </span>
              </span>{' '}
              <span className="shrink-0 font-mono text-[9px] font-semibold text-[#3B5374] tabular-nums xl:text-[9.5px]">
                {microValue}
              </span>
            </div>
          )}
        </div>

        {/* Extruded Glass Thickness Rim — all 4 faces fold DOWNWARD into -Z (watertight CSS 3D solid prism) */}
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-x-[2px] bottom-0 h-[7px] origin-bottom transition-colors duration-200',
            isActive
              ? 'bg-gradient-to-b from-[#1E3A8A] to-[#2563EB]'
              : 'bg-gradient-to-b from-[#98B2D1] to-[#C7D7EA]',
          )}
          style={{ transform: 'rotateX(90deg)' }}
        />

        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-y-[2px] left-0 w-[7px] origin-left transition-colors duration-200',
            isActive
              ? 'bg-gradient-to-r from-[#2563EB] to-[#1E3A8A]'
              : 'bg-gradient-to-r from-[#C7D7EA] to-[#93ADC9]',
          )}
          style={{ transform: 'rotateY(90deg)' }}
        />

        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-y-[2px] right-0 w-[7px] origin-right transition-colors duration-200',
            isActive
              ? 'bg-gradient-to-l from-[#2563EB] to-[#1E3A8A]'
              : 'bg-gradient-to-l from-[#CEDDEC] to-[#A6BDD8]',
          )}
          style={{ transform: 'rotateY(-90deg)' }}
        />

        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-x-[2px] top-0 h-[7px] origin-top transition-colors duration-200',
            isActive ? 'bg-[#1D4ED8]' : 'bg-[#BDD0E6]',
          )}
          style={{ transform: 'rotateX(-90deg)' }}
        />

        {/* Subtle underside glass glow cap beneath the active extruded plate */}
        {isActive && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[2px] rounded-[4px]"
            style={{
              background: 'rgba(29, 78, 216, 0.24)',
              boxShadow: '0 0 22px 4px rgba(29, 78, 216, 0.28)',
              transform: 'translateZ(-7px)',
            }}
          />
        )}
      </motion.button>
    )
  },
)

interface LevelStepControlsProps {
  onPrev: () => void
  onNext: () => void
  disabled: boolean
}

function LevelStepControls({ onPrev, onNext, disabled }: LevelStepControlsProps) {
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        disabled={disabled}
        onClick={onPrev}
        aria-label="Previous level"
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#C3D4EA] bg-[#FFFFFF] text-[#0B1F3A] transition-colors hover:border-[#1D4ED8] hover:bg-[#DAE6F5]/55 hover:text-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={onNext}
        aria-label="Next level"
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#C3D4EA] bg-[#FFFFFF] text-[#0B1F3A] transition-colors hover:border-[#1D4ED8] hover:bg-[#DAE6F5]/55 hover:text-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  )
}

interface TowerLevelSlabProps {
  levelCode: string
  title: string
  fullTitle: string
  microValue: string
  active: boolean
  reducedMotion: boolean
  onClick: () => void
  onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void
}

const TowerLevelSlab = forwardRef<HTMLButtonElement, TowerLevelSlabProps>(function TowerLevelSlab(
  { levelCode, title, fullTitle, microValue, active, reducedMotion, onClick, onKeyDown },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      onKeyDown={onKeyDown}
      title={fullTitle}
      aria-current={active ? 'true' : undefined}
      className={cn(
        'relative flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-xl border py-2 pr-2.5 pl-3.5 text-left transition-all duration-200',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#E8F0FA]',
        active
          ? 'border-[#1D4ED8]/65 bg-[#FFFFFF] text-[#0B1F3A] shadow-[0_12px_28px_-14px_rgba(11,31,58,0.24)] lg:translate-x-1'
          : 'border-[#C3D4EA] bg-[#DAE6F5]/65 text-[#0B1F3A] hover:border-[#1D4ED8]/75 hover:bg-[#FFFFFF]/90',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute top-1/2 h-px -translate-y-1/2 transition-all',
          active ? '-left-3 w-3 bg-[#1D4ED8] lg:-left-4 lg:w-4' : '-left-3 w-2 bg-[#C3D4EA]',
        )}
      />

      {active && (
        <motion.span
          layoutId="glacier-level-plate"
          aria-hidden="true"
          transition={reducedMotion ? { duration: 0 } : PILL_SPRING}
          className="absolute inset-y-2 left-1.5 w-[3px] rounded-full bg-[#1D4ED8]"
        />
      )}

      <span
        className={cn(
          'shrink-0 font-mono text-[11px] font-semibold tabular-nums',
          active ? 'text-[#1D4ED8]' : 'text-[#3B5374]',
        )}
      >
        {levelCode}
      </span>

      <span className="min-w-0 flex-1 truncate text-xs font-semibold">{title}</span>

      <span
        className={cn(
          'shrink-0 font-mono text-[10.5px] font-semibold tabular-nums',
          active ? 'text-[#0C665F]' : 'text-[#3B5374]',
        )}
      >
        {microValue}
      </span>
    </button>
  )
})
