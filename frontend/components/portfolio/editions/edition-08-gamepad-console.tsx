'use client'

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  ArrowLeft,
  Award,
  BookOpen,
  Briefcase,
  Cpu,
  ExternalLink,
  FileCode2,
  Flag,
  FlaskConical,
  GitPullRequest,
  GraduationCap,
  Hexagon,
  Layers,
  Play,
  RotateCcw,
  Server,
  ShieldCheck,
  Sparkles,
  Tag,
  Terminal,
  User,
  Zap,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { blogApi, tagApi, type BlogData, type TagData } from '@/lib/api'
import { formatCompactCount, resolveAppScalingMetrics } from '@/lib/portfolio-data'
import {
  getOssEcosystemLabel,
  splitPortfolioTaxonomy,
  type PortfolioDesignViewProps,
} from '@/components/portfolio/shared/types'
import { useEditionHref } from '@/components/portfolio/shared/edition-context'
import { BmcFooterSupport } from '@/components/portfolio/shared/bmc-footer-support'
import { E2EVideoStage } from '@/components/portfolio/shared/e2e-video-stage'
import { SystemArchitectureDiagram } from '@/components/portfolio/shared/system-architecture-diagram'

type CartridgeId =
  | 'work'
  | 'benchmarks'
  | 'career'
  | 'open-source'
  | 'research'
  | 'education'
  | 'bio'
  | 'blogs'

type PadButtonId =
  | 'L1'
  | 'R1'
  | 'UP'
  | 'DOWN'
  | 'LEFT'
  | 'RIGHT'
  | 'A'
  | 'B'
  | 'X'
  | 'Y'
  | 'SELECT'
  | 'START'

interface CartridgeDef {
  id: CartridgeId
  slot: string
  label: string
  shortLabel: string
}

const CARTRIDGES: readonly CartridgeDef[] = [
  { id: 'work', slot: '01', label: '01:SYSTEMS', shortLabel: '01:SYS' },
  { id: 'benchmarks', slot: '02', label: '02:75MS-RACE', shortLabel: '02:RACE' },
  { id: 'career', slot: '03', label: '03:CAREER', shortLabel: '03:WORK' },
  { id: 'open-source', slot: '04', label: '04:OPEN-SRC', shortLabel: '04:OSS' },
  { id: 'research', slot: '05', label: '05:RESEARCH', shortLabel: '05:LAB' },
  { id: 'education', slot: '06', label: '06:EDU', shortLabel: '06:EDU' },
  { id: 'bio', slot: '07', label: '07:BIO', shortLabel: '07:BIO' },
  { id: 'blogs', slot: '08', label: '08:DEVLOG', shortLabel: '08:LOG' },
] as const

const VALID_CARTRIDGE_IDS = new Set<string>(CARTRIDGES.map((c) => c.id))

const FALLBACK_LIVE_APPS: Array<{
  slug: string
  name: string
  ms: number
  url: string
  containers: number
}> = [
  { slug: 'autohub', name: 'AutoHub', ms: 75, url: 'https://autohub.kodotiq.com', containers: 8 },
  { slug: 'servos', name: 'Servos', ms: 76, url: 'https://servos.kodotiq.com', containers: 6 },
  { slug: 'niro', name: 'Niro', ms: 96, url: 'https://niro.kodotiq.com', containers: 5 },
  { slug: 'qff-26', name: 'QFF 2026', ms: 108, url: 'https://qff-26.kodotiq.com', containers: 2 },
  { slug: 'flashmind', name: 'FlashMind', ms: 129, url: 'https://flashmind.kodotiq.com', containers: 3 },
  { slug: 'gemgym', name: 'GemGym', ms: 140, url: 'https://gemgym.kodotiq.com', containers: 3 },
  { slug: 'kodotiq', name: 'Kodotiq', ms: 162, url: 'https://kodotiq.com', containers: 2 },
  { slug: 'eisenhower-matrix', name: 'Matrix', ms: 172, url: 'https://matrix.kodotiq.com', containers: 1 },
  { slug: 'gcm-clinic', name: 'GCM Clinic', ms: 174, url: 'https://gcm.kodotiq.com', containers: 3 },
  { slug: 'opendesk', name: 'OpenDeskDZ', ms: 252, url: 'https://opendeskdz.com', containers: 10 },
]

interface DevlogEntry {
  id: string
  slug?: string
  title: string
  date: string
  category: string
  tags: string[]
  summary: string
  body: string[]
  isCms: boolean
}

const BUILTIN_FIELD_LOGS: readonly DevlogEntry[] = [
  {
    id: 'log-edge-75ms',
    title: 'Sub-80ms Multi-Cluster Dokploy Edge Architecture',
    date: '2026-03',
    category: 'INFRASTRUCTURE',
    tags: ['Dokploy', 'Traefik TLS 1.3', 'Redis 7', 'FrankenPHP'],
    summary:
      'How 51 production containers across two VPS clusters consistently deliver 75–96ms warm HTTPS p50 latency under real-world traffic.',
    body: [
      'Operating 12+ live SaaS platforms from a lean multi-cluster Dokploy topology requires treating every millisecond between Traefik TLS 1.3 termination and PostgreSQL query execution as a first-class engineering budget.',
      'For high-frequency transactional systems like AutoHub (75ms p50, 8 containers) and Servos (76ms p50, 6 containers), static edge assets, Redis 7 read-through caches, and persistent Laravel Reverb WebSocket workers are isolated onto dedicated container pools so background queues never starve HTTP request latency.',
      'Automated health probes verify warm TTFB, TLS negotiation, and 200 OK availability continuously across every public endpoint without relying on bloated managed PAAS tiers.',
    ],
    isCms: false,
  },
  {
    id: 'log-qcai-2026',
    title: 'IBM Quantum Hardware Validation & Transpilation Telemetry (QCAI 2026)',
    date: '2026-02',
    category: 'QUANTUM LAB',
    tags: ['IBM Qiskit', 'Quantum Computing', 'USTHB RIIMA'],
    summary:
      'Benchmarking hybrid quantum-classical circuit depth, routing overhead, and post-quantum ledger primitives on real IBM Quantum QPUs.',
    body: [
      'Moving variational and optimization circuits from noiseless local statevector simulators onto physical superconducting IBM Quantum backends exposes immediate constraints: coupling-map SWAP inflation, two-qubit gate error accumulation, and shot-budget variance.',
      'Within USTHB RIIMA Lab doctoral research, our compilation harnesses systematically compare transpiler layout passes, gate cancellation ratios, and post-quantum cryptographic verification overhead so every published result is backed by reproducible telemetry.',
    ],
    isCms: false,
  },
  {
    id: 'log-oss-ecosystems',
    title: 'Shipping Upstream Across Two Distinct Open-Source Worlds',
    date: '2026-01',
    category: 'OPEN SOURCE',
    tags: ['Laravel', 'Flock', 'IBM Qiskit', 'iQuantum'],
    summary:
      'Lessons from maintaining clean PR discipline across PHP/web developer tooling and distributed quantum SDK simulators.',
    body: [
      'Upstream contributions demand adapting to radically different maintainer cultures. In web and developer tooling ecosystems like Laravel and Flock, patches prioritize ergonomics, backward compatibility, and zero-overhead developer workflows.',
      'In Quantum SDK repositories such as IBM Qiskit and CloudBus iQuantum, upstream work centers on deterministic simulation backends, resource-scheduling accuracy, and bulletproof GitHub Actions CI pipelines.',
    ],
    isCms: false,
  },
  {
    id: 'log-realtime-pipelines',
    title: 'Event-Driven WebSockets + FastAPI Inference in Production SaaS',
    date: '2025-12',
    category: 'SYSTEMS DESIGN',
    tags: ['Laravel Reverb', 'FastAPI', 'PostgreSQL', 'Next.js'],
    summary:
      'Decoupling camera-based CNN spare-part search and live kitchen display boards from primary CRUD monoliths.',
    body: [
      'Real-time operational apps fail when synchronous HTTP endpoints absorb heavy inference or fan-out workloads. In Servos, table QR orders commit atomically to PostgreSQL 16 and immediately broadcast state diffs over Laravel Reverb WebSockets to Kitchen Display screens.',
      'In AutoHub, image uploads route directly to a dedicated FastAPI + TensorFlow/OpenCV inference container while Reverb synchronizes live roadside TowLink dispatch states across driver and operator portals.',
    ],
    isCms: false,
  },
] as const

function TorxScrew({ className }: { className?: string }) {
  const gradId = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  return (
    <svg
      viewBox="0 0 18 18"
      aria-hidden="true"
      className={cn('h-3.5 w-3.5 shrink-0 drop-shadow-[0_1px_1px_rgba(255,255,255,0.12)]', className)}
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#465268" />
          <stop offset="60%" stopColor="#222938" />
          <stop offset="100%" stopColor="#121721" />
        </radialGradient>
      </defs>
      <circle cx="9" cy="9" r="8" fill="#0B0E14" stroke="#455066" strokeWidth="1" />
      <circle cx="9" cy="9" r="5.6" fill={`url(#${gradId})`} />
      <path
        d="M9 5.0 L10.2 6.7 L12.2 7.1 L11.1 8.9 L12.2 10.8 L10.2 11.1 L9 12.9 L7.8 11.1 L5.8 10.8 L6.9 8.9 L5.8 7.1 L7.8 6.7 Z"
        fill="#080B10"
      />
    </svg>
  )
}

function formatDateRange(start: string, end: string | null): string {
  return `${start} → ${end || 'Present'}`
}

function formatBlogDate(dateStr: string | null): string {
  if (!dateStr) return 'DRAFT'
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr.slice(0, 10)
  return d.toISOString().slice(0, 10)
}

export function Edition08GamepadConsole({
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

  const [activeCartridge, setActiveCartridge] = useState<CartridgeId>('work')
  const [selectedProjectIndex, setSelectedProjectIndex] = useState(0)
  const [inScreenArchMode, setInScreenArchMode] = useState(false)
  const [selectedExperienceIndex, setSelectedExperienceIndex] = useState(0)
  const [selectedOssIndex, setSelectedOssIndex] = useState(0)
  const [selectedResearchIndex, setSelectedResearchIndex] = useState(0)
  const [selectedEduIndex, setSelectedEduIndex] = useState(0)
  const [selectedDevlogIndex, setSelectedDevlogIndex] = useState(0)

  // Live CMS blogs for 08:DEVLOG cartridge
  const [cmsBlogs, setCmsBlogs] = useState<BlogData[]>([])
  const [cmsTags, setCmsTags] = useState<TagData[]>([])
  const [blogsLoaded, setBlogsLoaded] = useState(false)
  const [blogsLoading, setBlogsLoading] = useState(false)
  const [selectedBlogTag, setSelectedBlogTag] = useState<string | null>(null)

  const [pressedBtn, setPressedBtn] = useState<PadButtonId | null>(null)
  const [stickTilt, setStickTilt] = useState<{ x: number; y: number }>({ x: 0, y: 0 })

  // Arcade 75ms drag-race state
  const [raceElapsedMs, setRaceElapsedMs] = useState(1400)
  const [isRacing, setIsRacing] = useState(false)
  const [raceRunCount, setRaceRunCount] = useState(0)

  const pressTimerRef = useRef<number | null>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const raceRafRef = useRef<number | null>(null)
  const rackItemRefs = useRef<Array<HTMLButtonElement | null>>([])

  const taxonomy = useMemo(() => splitPortfolioTaxonomy(publications), [publications])

  const researchItems = useMemo(
    () => [...taxonomy.researchPapers, ...taxonomy.researchCredentials],
    [taxonomy.researchPapers, taxonomy.researchCredentials],
  )

  const activeProject = projects[selectedProjectIndex] ?? projects[0] ?? null
  const activeExperience = experiences[selectedExperienceIndex] ?? experiences[0] ?? null

  const normalizedApps = useMemo(() => {
    const source =
      liveApps && liveApps.length > 0
        ? liveApps
            .filter((a) => a.ok && a.warmMedianMs > 0)
            .map((a) => {
              const scaling = resolveAppScalingMetrics(a)
              return {
                slug: a.slug,
                name: a.name.replace(/ \(.+\)/, ''),
                ms: Math.round(a.warmMedianMs),
                url: a.url,
                containers: a.containers,
                activeUsers: scaling.activeUsersCapacity,
                totalUsers: scaling.totalUsersCapacity,
                dailyRequests: scaling.dailyRequestsCapacity,
              }
            })
        : FALLBACK_LIVE_APPS.map((a) => {
            const scaling = resolveAppScalingMetrics({
              slug: a.slug,
              name: a.name,
              url: a.url,
              cluster: 'Kodotiq VPS',
              containers: a.containers,
              note: '',
              status: 200,
              ok: true,
              coldMs: a.ms * 2,
              warmTtfbMedianMs: a.ms,
              warmMedianMs: a.ms,
              warmP95Ms: Math.round(a.ms * 1.3),
              payloadBytes: 4096,
              tlsProtocol: 'TLSv1.3',
              encoding: 'gzip',
              checkedAt: '',
            })
            return {
              ...a,
              activeUsers: scaling.activeUsersCapacity,
              totalUsers: scaling.totalUsersCapacity,
              dailyRequests: scaling.dailyRequestsCapacity,
            }
          })
    return [...source].sort((a, b) => a.ms - b.ms).slice(0, 12)
  }, [liveApps])

  const autohubMs = useMemo(
    () => normalizedApps.find((a) => a.slug === 'autohub')?.ms ?? latencyMap.autohub ?? 75,
    [normalizedApps, latencyMap],
  )
  const servosMs = useMemo(
    () => normalizedApps.find((a) => a.slug === 'servos')?.ms ?? latencyMap.servos ?? 76,
    [normalizedApps, latencyMap],
  )
  const fastestMs = normalizedApps[0]?.ms ?? 75
  const throughputRps = Math.round(stressReport?.requestsPerSecond ?? 408)
  const totalContainers = 51

  // Combine live CMS articles (when present) with built-in engineering field logs
  const devlogEntries = useMemo<DevlogEntry[]>(() => {
    if (cmsBlogs.length > 0) {
      const filtered = selectedBlogTag
        ? cmsBlogs.filter((b) => b.tags.some((t) => t.slug === selectedBlogTag))
        : cmsBlogs
      return filtered.map((b) => ({
        id: `cms-${b.id}`,
        slug: b.slug,
        title: b.title,
        date: formatBlogDate(b.published_at || b.created_at),
        category: b.tags[0]?.name?.toUpperCase() || 'ENGINEERING NOTE',
        tags: b.tags.map((t) => t.name),
        summary: b.description || 'Published engineering article from portfolio CMS.',
        body: b.content_markdown
          ? b.content_markdown
              .split(/\n{2,}/)
              .map((p) => p.trim())
              .filter(Boolean)
          : [b.description || 'Open the full /blogs article view to inspect rich interactive blocks.'],
        isCms: true,
      }))
    }
    return [...BUILTIN_FIELD_LOGS]
  }, [cmsBlogs, selectedBlogTag])

  const activeDevlog = devlogEntries[selectedDevlogIndex] ?? devlogEntries[0] ?? null

  // Lazily fetch CMS blog entries when entering 08:DEVLOG
  useEffect(() => {
    if (activeCartridge !== 'blogs' || blogsLoaded || blogsLoading) return
    setBlogsLoading(true)
    Promise.all([blogApi.list({ published: true }), tagApi.list()])
      .then(([blogsRes, tagsRes]) => {
        if (blogsRes.data?.data) setCmsBlogs(blogsRes.data.data)
        if (tagsRes.data?.tags) setCmsTags(tagsRes.data.tags)
      })
      .catch(() => {})
      .finally(() => {
        setBlogsLoaded(true)
        setBlogsLoading(false)
      })
  }, [activeCartridge, blogsLoaded, blogsLoading])

  // Keep selectedDevlogIndex in bounds when filtering
  useEffect(() => {
    if (selectedDevlogIndex >= devlogEntries.length) {
      setSelectedDevlogIndex(0)
    }
  }, [devlogEntries.length, selectedDevlogIndex])

  // Auto-scroll active slot inside the 14-slot arcade rack
  useEffect(() => {
    if (activeCartridge !== 'work' || inScreenArchMode) return
    const el = rackItemRefs.current[selectedProjectIndex]
    if (el) {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  }, [activeCartridge, inScreenArchMode, selectedProjectIndex])

  const raceLanes = useMemo(
    () => [
      {
        id: 'autohub',
        label: 'AutoHub (Live)',
        tag: '8 containers · FastAPI + Laravel',
        ms: autohubMs,
        color: '#38F28D',
        highlight: true,
      },
      {
        id: 'servos',
        label: 'Servos (Live)',
        tag: '6 containers · Reverb KDS',
        ms: servosMs,
        color: '#34D399',
        highlight: true,
      },
      {
        id: 'blink',
        label: 'Human Eye Blink',
        tag: 'Biological perception limit',
        ms: 400,
        color: '#F59E0B',
        highlight: false,
      },
      {
        id: 'typical',
        label: 'Typical Business App',
        tag: 'User attention drop zone',
        ms: 1400,
        color: '#FF3B30',
        highlight: false,
      },
    ],
    [autohubMs, servosMs],
  )

  const triggerButtonFeedback = useCallback((btn: PadButtonId) => {
    setPressedBtn(btn)
    if (btn === 'LEFT') setStickTilt({ x: -8, y: 0 })
    else if (btn === 'RIGHT') setStickTilt({ x: 8, y: 0 })
    else if (btn === 'UP') setStickTilt({ x: 0, y: -8 })
    else if (btn === 'DOWN') setStickTilt({ x: 0, y: 8 })

    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current)
    }
    pressTimerRef.current = window.setTimeout(() => {
      setPressedBtn(null)
      setStickTilt({ x: 0, y: 0 })
    }, 160)
  }, [])

  const selectCartridge = useCallback((next: CartridgeId, syncHash = true) => {
    setActiveCartridge(next)
    if (next !== 'work') {
      setInScreenArchMode(false)
    }
    if (viewportRef.current) {
      viewportRef.current.scrollTo({ top: 0, behavior: 'auto' })
    }
    if (syncHash && typeof window !== 'undefined') {
      const targetUrl = `${window.location.pathname}${window.location.search}#${next}`
      if (window.location.hash !== `#${next}`) {
        window.history.replaceState(null, '', targetUrl)
      }
    }
  }, [])

  const startLatencyRace = useCallback(() => {
    if (raceRafRef.current !== null) {
      cancelAnimationFrame(raceRafRef.current)
    }
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    setRaceRunCount((c) => c + 1)

    if (prefersReduced) {
      setRaceElapsedMs(1400)
      setIsRacing(false)
      return
    }

    setRaceElapsedMs(0)
    setIsRacing(true)
    const startTime = performance.now()
    const totalDuration = 1400

    const step = (now: number) => {
      const elapsed = Math.min(totalDuration, now - startTime)
      setRaceElapsedMs(elapsed)
      if (elapsed < totalDuration) {
        raceRafRef.current = requestAnimationFrame(step)
      } else {
        setIsRacing(false)
        raceRafRef.current = null
      }
    }
    raceRafRef.current = requestAnimationFrame(step)
  }, [])

  // Auto-run race once when entering benchmarks cartridge
  useEffect(() => {
    if (activeCartridge === 'benchmarks' && raceRunCount === 0) {
      startLatencyRace()
    }
  }, [activeCartridge, raceRunCount, startLatencyRace])

  // Clean up timers & animation frames on unmount
  useEffect(() => {
    return () => {
      if (pressTimerRef.current !== null) window.clearTimeout(pressTimerRef.current)
      if (raceRafRef.current !== null) cancelAnimationFrame(raceRafRef.current)
    }
  }, [])

  // Hash synchronization on mount + hashchange
  useEffect(() => {
    const syncFromHash = () => {
      const raw = window.location.hash.replace(/^#/, '')
      if (VALID_CARTRIDGE_IDS.has(raw)) {
        selectCartridge(raw as CartridgeId, false)
      }
    }
    syncFromHash()
    window.addEventListener('hashchange', syncFromHash)
    return () => window.removeEventListener('hashchange', syncFromHash)
  }, [selectCartridge])

  const handlePadAction = useCallback(
    (btn: PadButtonId) => {
      triggerButtonFeedback(btn)

      if (btn === 'L1') {
        const idx = CARTRIDGES.findIndex((c) => c.id === activeCartridge)
        const prev = CARTRIDGES[(idx - 1 + CARTRIDGES.length) % CARTRIDGES.length]
        if (prev) selectCartridge(prev.id)
        return
      }

      if (btn === 'R1') {
        const idx = CARTRIDGES.findIndex((c) => c.id === activeCartridge)
        const next = CARTRIDGES[(idx + 1) % CARTRIDGES.length]
        if (next) selectCartridge(next.id)
        return
      }

      if (btn === 'LEFT' || btn === 'RIGHT') {
        const delta = btn === 'RIGHT' ? 1 : -1
        if (activeCartridge === 'work' && projects.length > 0) {
          setSelectedProjectIndex((i) => (i + delta + projects.length) % projects.length)
        } else if (activeCartridge === 'career' && experiences.length > 0) {
          setSelectedExperienceIndex((i) => (i + delta + experiences.length) % experiences.length)
        } else if (activeCartridge === 'open-source' && taxonomy.openSource.length > 0) {
          setSelectedOssIndex(
            (i) => (i + delta + taxonomy.openSource.length) % taxonomy.openSource.length,
          )
        } else if (activeCartridge === 'research' && researchItems.length > 0) {
          setSelectedResearchIndex((i) => (i + delta + researchItems.length) % researchItems.length)
        } else if (activeCartridge === 'education' && educations.length > 0) {
          setSelectedEduIndex((i) => (i + delta + educations.length) % educations.length)
        } else if (activeCartridge === 'blogs' && devlogEntries.length > 0) {
          setSelectedDevlogIndex((i) => (i + delta + devlogEntries.length) % devlogEntries.length)
        } else if (activeCartridge === 'benchmarks') {
          startLatencyRace()
        }
        return
      }

      if (btn === 'UP' || btn === 'DOWN') {
        const delta = btn === 'DOWN' ? 1 : -1
        if (activeCartridge === 'work' && !inScreenArchMode && projects.length > 0) {
          setSelectedProjectIndex((i) => (i + delta + projects.length) % projects.length)
        } else if (activeCartridge === 'career' && experiences.length > 0) {
          setSelectedExperienceIndex((i) => (i + delta + experiences.length) % experiences.length)
        } else if (activeCartridge === 'open-source' && taxonomy.openSource.length > 0) {
          setSelectedOssIndex(
            (i) => (i + delta + taxonomy.openSource.length) % taxonomy.openSource.length,
          )
        } else if (activeCartridge === 'research' && researchItems.length > 0) {
          setSelectedResearchIndex((i) => (i + delta + researchItems.length) % researchItems.length)
        } else if (activeCartridge === 'education' && educations.length > 0) {
          setSelectedEduIndex((i) => (i + delta + educations.length) % educations.length)
        } else if (activeCartridge === 'blogs' && devlogEntries.length > 0) {
          setSelectedDevlogIndex((i) => (i + delta + devlogEntries.length) % devlogEntries.length)
        } else if (viewportRef.current) {
          viewportRef.current.scrollBy({ top: delta * 140, behavior: 'smooth' })
        }
        return
      }

      if (btn === 'A') {
        if (activeCartridge === 'benchmarks') {
          startLatencyRace()
        } else if (activeProject) {
          onInspectProject(activeProject, 'architecture')
        }
        return
      }

      if (btn === 'B') {
        if (activeCartridge === 'work' && inScreenArchMode) {
          setInScreenArchMode(false)
        } else {
          selectCartridge('work')
        }
        return
      }

      if (btn === 'X') {
        if (activeProject) {
          onInspectProject(activeProject, 'overview')
        }
        return
      }

      if (btn === 'Y') {
        onOpenBenchmarks()
        return
      }

      if (btn === 'SELECT' || btn === 'START') {
        if (activeProject) {
          onInspectProject(activeProject, 'architecture')
        }
      }
    },
    [
      activeCartridge,
      activeProject,
      devlogEntries.length,
      educations.length,
      experiences.length,
      inScreenArchMode,
      onInspectProject,
      onOpenBenchmarks,
      projects.length,
      researchItems.length,
      selectCartridge,
      startLatencyRace,
      taxonomy.openSource.length,
      triggerButtonFeedback,
    ],
  )

  // Real keyboard controls with physical button depression
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }

      const key = e.key
      if (key === 'ArrowLeft') {
        e.preventDefault()
        handlePadAction('LEFT')
      } else if (key === 'ArrowRight') {
        e.preventDefault()
        handlePadAction('RIGHT')
      } else if (key === 'ArrowUp') {
        e.preventDefault()
        handlePadAction('UP')
      } else if (key === 'ArrowDown') {
        e.preventDefault()
        handlePadAction('DOWN')
      } else if (key === 'q' || key === 'Q') {
        e.preventDefault()
        handlePadAction('L1')
      } else if (key === 'e' || key === 'E') {
        e.preventDefault()
        handlePadAction('R1')
      } else if (key === 'z' || key === 'Z') {
        e.preventDefault()
        handlePadAction('A')
      } else if (key === 'Enter') {
        const tag = target?.tagName
        if (tag !== 'BUTTON' && tag !== 'A') {
          e.preventDefault()
          handlePadAction('A')
        }
      } else if (key === 'x' || key === 'X') {
        e.preventDefault()
        handlePadAction('X')
      } else if (key === 'b' || key === 'B') {
        e.preventDefault()
        handlePadAction('B')
      } else if (key === 'y' || key === 'Y') {
        e.preventDefault()
        handlePadAction('Y')
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handlePadAction])

  const getProjectLatencyMs = useCallback(
    (proj: PortfolioDesignViewProps['projects'][number] | null | undefined): number | null => {
      if (!proj) return null
      if (proj.slug && latencyMap[proj.slug]) {
        return Math.round(latencyMap[proj.slug])
      }
      const metric = proj.metrics?.find((m) => /response|latency|p50/i.test(m.label))
      if (metric) {
        const parsed = parseInt(metric.value, 10)
        if (!Number.isNaN(parsed)) return parsed
      }
      return null
    },
    [latencyMap],
  )

  const activeLatencyMs = useMemo(
    () => getProjectLatencyMs(activeProject),
    [activeProject, getProjectLatencyMs],
  )

  const activeCartridgeIndex = CARTRIDGES.findIndex((c) => c.id === activeCartridge)

  return (
    <div
      data-gamepad-console="true"
      className="relative flex h-dvh w-screen flex-col items-center justify-center overflow-hidden select-none bg-[#0D1117] p-1 text-[#F1F5F9] sm:p-2 lg:p-3.5"
    >
      {/* Subtle Studio Desk Surface with Radial Vignette & Micro-Dot Mat Texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_78%_70%_at_50%_46%,rgba(44,58,82,0.34)_0%,rgba(13,17,23,0.92)_66%,#06080D_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.14] [background-image:radial-gradient(rgba(148,163,184,0.45)_1px,transparent_1px)] [background-size:20px_20px]"
      />

      {/* Sculpted Two-Tone Industrial Handheld Shell ("SOUALA-BOY SP") */}
      <div className="relative z-10 flex h-full min-h-0 w-full max-w-[1680px] flex-col overflow-hidden rounded-[22px] border-2 border-[#3E485B] bg-gradient-to-b from-[#2B3342] via-[#212734] to-[#191E29] p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_2px_1px_rgba(255,255,255,0.16),inset_0_-4px_10px_rgba(0,0,0,0.55)] sm:rounded-[28px] sm:p-2 lg:rounded-[36px] lg:p-3">
        {/* Top Machined Aluminum Specular Ridge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-[2px] bg-gradient-to-r from-transparent via-white/30 to-transparent"
        />

        {/* Top Hardware Bezel Header */}
        <header className="mb-1 flex shrink-0 items-center justify-between gap-2 px-1 sm:mb-1.5 sm:px-2 lg:mb-2">
          <div className="flex min-w-0 items-center gap-2">
            <TorxScrew />
            <div className="flex items-center gap-1.5 truncate">
              <span className="font-mono text-[10px] font-extrabold tracking-[0.22em] text-[#E8EEF6] uppercase drop-shadow-[0_1px_0_rgba(0,0,0,0.85)] sm:text-[11px]">
                SOUALA-BOY SP
              </span>
              <span className="hidden rounded border border-[#3C475C] bg-[#131822]/90 px-1.5 py-0.5 font-mono text-[9px] tracking-[0.16em] text-[#94A3B8] shadow-[inset_0_1px_2px_rgba(0,0,0,0.6)] md:inline-block">
                MODEL 08 · MG-AL EDITION
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {/* Direct Top-Bezel /bio & /blogs Hardware Links via useEditionHref() */}
            <div className="flex items-center gap-1">
              <Link
                href={editionHref('/bio')}
                className="inline-flex h-5 items-center rounded border border-[#3E495F] bg-[#161C27] px-1.5 font-mono text-[9px] font-semibold tracking-wider text-[#CBD5E1] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition hover:border-[#38BDF8] hover:text-[#38BDF8] sm:h-6 sm:px-2 sm:text-[10px]"
              >
                /bio
              </Link>
              <Link
                href={editionHref('/blogs')}
                className="inline-flex h-5 items-center rounded border border-[#3E495F] bg-[#161C27] px-1.5 font-mono text-[9px] font-semibold tracking-wider text-[#CBD5E1] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition hover:border-[#38BDF8] hover:text-[#38BDF8] sm:h-6 sm:px-2 sm:text-[10px]"
              >
                /blogs
              </Link>
            </div>

            {/* 75MS LIVE Glowing Phosphor LED */}
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#244032] bg-[#0C1612] px-2 py-0.5 shadow-[inset_0_1px_3px_rgba(0,0,0,0.8)]">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#38F28D] opacity-65" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#38F28D] shadow-[0_0_9px_#38F28D]" />
              </span>
              <span className="font-mono text-[9px] font-bold tracking-wider text-[#38F28D] sm:text-[10px]">
                {fastestMs}MS LIVE
              </span>
            </div>

            {/* Hardware Battery Meter */}
            <div className="hidden items-center gap-1.5 sm:flex" aria-label="Battery 98 percent">
              <span className="font-mono text-[9px] tracking-[0.18em] text-[#8B9BB2]">BAT</span>
              <div className="flex items-center gap-[2px] rounded-[3px] border border-[#434F66] bg-[#0F141D] p-[2px]">
                <span className="h-2 w-1.5 rounded-[1px] bg-[#38F28D] shadow-[0_0_4px_#38F28D]" />
                <span className="h-2 w-1.5 rounded-[1px] bg-[#38F28D]" />
                <span className="h-2 w-1.5 rounded-[1px] bg-[#38F28D]" />
                <span className="h-2 w-1.5 rounded-[1px] bg-[#38F28D]/85" />
              </div>
            </div>

            <TorxScrew />
          </div>
        </header>

        {/* Main Handheld Architecture:
            Desktop (lg+): [Sculpted Left Grip 204/220px] [Machined Chamfer IPS Screen 1fr] [Sculpted Right Grip 204/220px]
            Mobile (<lg):  Row 1 = Full-Width IPS Screen (1fr), Row 2 = Compact Game Boy Deck (Left + Right Grips) */}
        <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-[minmax(0,1fr)_auto] gap-1.5 lg:grid-cols-[204px_minmax(0,1fr)_204px] lg:grid-rows-[minmax(0,1fr)] lg:gap-2.5 xl:grid-cols-[220px_minmax(0,1fr)_220px] xl:gap-3">
          {/* ================= SCULPTED LEFT CONTROLLER GRIP ================= */}
          <aside
            aria-label="Left handheld controls"
            className="relative order-2 flex min-w-0 flex-col items-center justify-between gap-1 rounded-2xl border border-[#343E52] bg-gradient-to-br from-[#232A38] via-[#1B212D] to-[#131822] p-1.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.11),inset_0_-3px_8px_rgba(0,0,0,0.55)] lg:order-1 lg:gap-2.5 lg:rounded-l-[32px] lg:rounded-r-[18px] lg:p-3"
          >
            {/* Subtle ergonomic grip texture ribs (Desktop) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1.5 hidden h-28 w-1 -translate-y-1/2 flex-col justify-between opacity-35 lg:flex"
            >
              {Array.from({ length: 8 }).map((_, i) => (
                <span key={i} className="h-[2px] w-full rounded-full bg-[#090C11]" />
              ))}
            </div>

            {/* Protruding Metallic L1 Shoulder Bumper */}
            <button
              type="button"
              data-pad-btn="L1"
              onClick={() => handlePadAction('L1')}
              aria-label="Previous cartridge (L1)"
              className={cn(
                'group relative flex h-6 w-full items-center justify-between rounded-t-[14px] rounded-b-[6px] border-t-2 border-x border-b border-t-[#6E7E97] border-x-[#434F65] border-b-[#1A202D] bg-gradient-to-b from-[#49556B] via-[#313A4C] to-[#202735] px-2.5 font-mono text-[10px] font-extrabold tracking-widest text-[#F1F5F9] shadow-[0_3px_0_#0A0D13,0_5px_10px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.28)] transition-all hover:brightness-110 active:translate-y-[2px] active:shadow-[0_1px_0_#0A0D13] lg:-mt-1 lg:h-10 lg:rounded-t-[20px] lg:rounded-b-[8px] lg:px-3.5 lg:text-[11px]',
                pressedBtn === 'L1' &&
                  'translate-y-[2px] border-t-[#38F28D] text-[#38F28D] shadow-[0_1px_0_#0A0D13,0_0_14px_rgba(56,242,141,0.35)]',
              )}
            >
              <span>L1</span>
              <span className="hidden h-2 w-8 rounded-full bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.16)_0_2px,transparent_2px_4px)] xl:inline-block" />
              <span className="text-[8px] font-semibold text-[#CBD5E1] group-hover:text-white lg:text-[9px]">
                ◄ CART
              </span>
            </button>

            {/* Glowing 75MS LIVE Telemetry LED Module (Desktop) */}
            <div className="hidden w-full items-center justify-between rounded-lg border border-[#2B3548] bg-[#0B0F17] px-2.5 py-1.5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.88)] lg:flex">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#38F28D] shadow-[0_0_8px_#38F28D]" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8] shadow-[0_0_6px_#38BDF8]" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]/85 shadow-[0_0_5px_#F59E0B]" />
              </div>
              <span className="font-mono text-[8px] font-bold tracking-wider text-[#38F28D]">
                {fastestMs}MS LIVE
              </span>
              <span className="font-mono text-[9px] font-bold text-[#94A3B8]">
                {String(activeCartridgeIndex + 1).padStart(2, '0')}/{String(CARTRIDGES.length).padStart(2, '0')}
              </span>
            </div>

            {/* Sculpted 3D Cross D-Pad (108px×108px seamless molded cross on lg+, compact 80px on mobile) */}
            <div className="relative flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded-full border border-[#2B3446] bg-[radial-gradient(circle_at_50%_55%,#090D14_0%,#131924_100%)] shadow-[inset_0_5px_12px_rgba(0,0,0,0.92),0_1px_0_rgba(255,255,255,0.08)] lg:h-[126px] lg:w-[126px]">
              {/* Seamless Molded Cross Frame */}
              <div className="relative h-[78px] w-[78px] lg:h-[108px] lg:w-[108px]">
                {/* Continuous Vertical Bar Silhouette (no seams between UP / CENTER / DOWN) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-1/3 w-1/3 rounded-[7px] border border-[#3E495E] bg-gradient-to-b from-[#30394A] via-[#212836] to-[#171C26] shadow-[0_4px_0_#07090E,0_7px_14px_rgba(0,0,0,0.75)]"
                />
                {/* Continuous Horizontal Bar Silhouette (no seams between LEFT / CENTER / RIGHT) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-1/3 h-1/3 rounded-[7px] border border-[#3E495E] bg-gradient-to-b from-[#2E3747] via-[#212836] to-[#171C26] shadow-[0_4px_0_#07090E,0_7px_14px_rgba(0,0,0,0.75)]"
                />
                {/* Seamless Hub Bridge to mask internal border overlap */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[calc(33.333%-1px)] left-[calc(33.333%-1px)] h-[calc(33.333%+2px)] w-[calc(33.333%+2px)] bg-[#212836]"
                />

                {/* Interactive 3x3 Cross Arm Triggers */}
                <div className="relative z-10 grid h-full w-full grid-cols-3 grid-rows-3">
                  <div />
                  <button
                    type="button"
                    data-pad-btn="UP"
                    onClick={() => handlePadAction('UP')}
                    aria-label="D-Pad Up"
                    className={cn(
                      'group flex flex-col items-center justify-center rounded-t-[6px] bg-gradient-to-b from-white/10 to-transparent text-[#94A3B8] transition-all hover:text-white active:translate-y-[1px]',
                      pressedBtn === 'UP' && 'translate-y-[1px] bg-[#38F28D]/20 text-[#38F28D]',
                    )}
                  >
                    <span className="text-[9px] leading-none lg:text-[10px]">▲</span>
                    <span className="mt-0.5 hidden h-[2px] w-3 rounded-full bg-black/40 lg:block" />
                  </button>
                  <div />

                  <button
                    type="button"
                    data-pad-btn="LEFT"
                    onClick={() => handlePadAction('LEFT')}
                    aria-label="D-Pad Left — Previous item"
                    className={cn(
                      'group flex items-center justify-center gap-0.5 rounded-l-[6px] bg-gradient-to-r from-white/10 to-transparent text-[#94A3B8] transition-all hover:text-white active:translate-y-[1px]',
                      pressedBtn === 'LEFT' && 'translate-y-[1px] bg-[#38F28D]/20 text-[#38F28D]',
                    )}
                  >
                    <span className="text-[9px] leading-none lg:text-[10px]">◄</span>
                    <span className="hidden h-3 w-[2px] rounded-full bg-black/40 lg:block" />
                  </button>

                  {/* Center Circular Thumb Pivot Dish */}
                  <div className="flex items-center justify-center">
                    <span className="h-4.5 w-4.5 rounded-full border border-[#343E52]/60 bg-[radial-gradient(circle_at_62%_65%,#313A4C_0%,#181E29_55%,#0B0F17_100%)] shadow-[inset_0_2px_5px_rgba(0,0,0,0.92),0_1px_0_rgba(255,255,255,0.08)] lg:h-6.5 lg:w-6.5" />
                  </div>

                  <button
                    type="button"
                    data-pad-btn="RIGHT"
                    onClick={() => handlePadAction('RIGHT')}
                    aria-label="D-Pad Right — Next item"
                    className={cn(
                      'group flex items-center justify-center gap-0.5 rounded-r-[6px] bg-gradient-to-l from-white/10 to-transparent text-[#94A3B8] transition-all hover:text-white active:translate-y-[1px]',
                      pressedBtn === 'RIGHT' && 'translate-y-[1px] bg-[#38F28D]/20 text-[#38F28D]',
                    )}
                  >
                    <span className="hidden h-3 w-[2px] rounded-full bg-black/40 lg:block" />
                    <span className="text-[9px] leading-none lg:text-[10px]">►</span>
                  </button>

                  <div />
                  <button
                    type="button"
                    data-pad-btn="DOWN"
                    onClick={() => handlePadAction('DOWN')}
                    aria-label="D-Pad Down"
                    className={cn(
                      'group flex flex-col items-center justify-center rounded-b-[6px] bg-gradient-to-t from-black/25 to-transparent text-[#94A3B8] transition-all hover:text-white active:translate-y-[1px]',
                      pressedBtn === 'DOWN' && 'translate-y-[1px] bg-[#38F28D]/20 text-[#38F28D]',
                    )}
                  >
                    <span className="mb-0.5 hidden h-[2px] w-3 rounded-full bg-black/40 lg:block" />
                    <span className="text-[9px] leading-none lg:text-[10px]">▼</span>
                  </button>
                  <div />
                </div>
              </div>
            </div>

            {/* Realistic Textured Concentric-Ring Analog Thumbstick (Desktop) */}
            <div className="hidden flex-col items-center gap-1 lg:flex">
              <div
                aria-hidden="true"
                className="relative flex h-[70px] w-[70px] items-center justify-center rounded-full border-2 border-[#2C3648] bg-[radial-gradient(circle_at_50%_50%,#070A0F_0%,#121722_100%)] shadow-[inset_0_6px_14px_rgba(0,0,0,0.95),0_1px_0_rgba(255,255,255,0.08)]"
              >
                {/* Molded Rubber Thumbstick Cap */}
                <div
                  className="flex h-[48px] w-[48px] items-center justify-center rounded-full border-2 border-[#4B5870] bg-[radial-gradient(circle_at_35%_28%,#424D62_0%,#242B39_55%,#141923_100%)] shadow-[0_6px_12px_rgba(0,0,0,0.85),inset_0_1px_1px_rgba(255,255,255,0.22)] transition-transform duration-150"
                  style={{ transform: `translate(${stickTilt.x}px, ${stickTilt.y}px)` }}
                >
                  {/* Concentric Textured Grip Rings */}
                  <div
                    className="flex h-[34px] w-[34px] items-center justify-center rounded-full border border-[#323C4E] shadow-[inset_0_3px_8px_rgba(0,0,0,0.9)]"
                    style={{
                      backgroundImage:
                        'repeating-radial-gradient(circle at 50% 50%, rgba(255,255,255,0.11) 0px, rgba(255,255,255,0.11) 1.2px, rgba(14,18,26,0.95) 1.2px, rgba(14,18,26,0.95) 4px)',
                    }}
                  >
                    <div className="h-3 w-3 rounded-full bg-[#121721] shadow-[inset_0_1px_3px_rgba(0,0,0,0.95)]" />
                  </div>
                </div>
              </div>
              <span className="font-mono text-[8px] font-semibold tracking-[0.22em] text-[#64748B] uppercase">
                L-ANALOG · NAV
              </span>
            </div>

            {/* Tactile SELECT Pill in Recessed Elastomer Trough */}
            <div className="flex w-full flex-col items-center gap-1">
              <div className="w-full max-w-[118px] rounded-full bg-[#0A0E15] p-[2px] shadow-[inset_0_2px_4px_rgba(0,0,0,0.9)]">
                <button
                  type="button"
                  data-pad-btn="SELECT"
                  onClick={() => handlePadAction('SELECT')}
                  aria-label="Select — Open Architecture View"
                  className={cn(
                    'flex h-5 w-full items-center justify-center rounded-full border border-[#434F66] bg-gradient-to-b from-[#333D4F] to-[#202735] font-mono text-[9px] font-bold tracking-[0.2em] text-[#CBD5E1] shadow-[0_2px_0_#090C11,inset_0_1px_0_rgba(255,255,255,0.18)] transition-all hover:text-white active:translate-y-[1px] lg:h-6.5',
                    pressedBtn === 'SELECT' &&
                      'translate-y-[1px] border-[#38F28D] text-[#38F28D]',
                  )}
                >
                  SELECT
                </button>
              </div>
              <span className="hidden font-mono text-[8px] tracking-[0.18em] text-[#64748B] uppercase lg:inline">
                ARCH INSPECTOR
              </span>
            </div>
          </aside>

          {/* ================= MACHINED ANODIZED CHAMFER BEZEL + IPS GLASS SCREEN ================= */}
          <div className="order-1 col-span-2 flex min-h-0 min-w-0 flex-col rounded-[16px] bg-gradient-to-b from-[#49556C] via-[#242C3B] to-[#364154] p-[2px] shadow-[0_12px_30px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.22)] lg:order-2 lg:col-span-1 lg:rounded-[20px]">
            {/* Jet-Black Optical Glass Lens Frame */}
            <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[14px] bg-[#05080D] p-[4px] lg:rounded-[18px] lg:p-[6px]">
              {/* Recessed IPS Display Panel */}
              <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[10px] border border-[#1B2738] bg-[#090E15] lg:rounded-[12px]">
                {/* Subtle Optional CRT/IPS Micro-Scanline & Glass Reflection Sheen */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 opacity-[0.05] [background-image:repeating-linear-gradient(0deg,rgba(255,255,255,0.45)_0px,rgba(255,255,255,0.45)_1px,transparent_1px,transparent_3px)]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 bg-[linear-gradient(128deg,rgba(255,255,255,0.032)_0%,transparent_28%)]"
                />

                {/* Top 8-Cartridge Slot Bar */}
                <nav
                  aria-label="Cartridge slots"
                  className="relative z-10 flex shrink-0 items-center gap-1 overflow-x-auto border-b border-[#192434] bg-[#0C121C] px-2 py-1.5 [scrollbar-width:none] sm:px-2.5 [&::-webkit-scrollbar]:hidden"
                >
                  {CARTRIDGES.map((cart) => {
                    const isActive = activeCartridge === cart.id
                    return (
                      <button
                        key={cart.id}
                        type="button"
                        data-cartridge-tab={cart.id}
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() => selectCartridge(cart.id)}
                        className={cn(
                          'inline-flex shrink-0 items-center gap-1 rounded-md border px-1.5 py-1 font-mono text-[9px] font-semibold tracking-tight transition-all sm:px-2 sm:text-[10px]',
                          isActive
                            ? 'border-[#38F28D]/75 bg-[#112A21] text-[#38F28D] shadow-[0_0_12px_rgba(56,242,141,0.2)]'
                            : 'border-[#1E2A3B] bg-[#101824] text-[#94A3B8] hover:border-[#334155] hover:text-[#F1F5F9]',
                        )}
                      >
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            isActive ? 'bg-[#38F28D] shadow-[0_0_6px_#38F28D]' : 'bg-[#334155]',
                          )}
                        />
                        <span className="hidden xl:inline">{cart.label}</span>
                        <span className="xl:hidden">{cart.shortLabel}</span>
                      </button>
                    )
                  })}
                </nav>

                {/* Active Cartridge Viewport */}
                <div
                  ref={viewportRef}
                  className={cn(
                    'relative z-10 min-h-0 flex-1 p-2 sm:p-2.5 lg:p-3',
                    activeCartridge === 'work' && !inScreenArchMode
                      ? 'overflow-y-auto xl:overflow-hidden'
                      : 'overflow-y-auto',
                  )}
                >
                  {/* -------- CARTRIDGE 01: SYSTEMS (WIDESCREEN 12-COL ARCADE SPLIT + IN-SCREEN FULL IPS ARCH) -------- */}
                  {activeCartridge === 'work' && activeProject && (
                    inScreenArchMode ? (
                      <div className="flex h-full min-h-0 flex-col gap-2">
                        {/* In-Screen Full IPS Architecture Header Bar */}
                        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-[#223548] bg-[#0D1622] px-2.5 py-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setInScreenArchMode(false)}
                              className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#38F28D]/60 bg-[#102920] px-2.5 font-mono text-[10px] font-bold text-[#38F28D] transition hover:bg-[#38F28D] hover:text-[#07150E]"
                            >
                              <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                              <span>STAGE</span>
                            </button>
                            <span className="rounded border border-[#26384F] bg-[#132032] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#38BDF8]">
                              SYS {String(selectedProjectIndex + 1).padStart(2, '0')}/
                              {String(projects.length).padStart(2, '0')}
                            </span>
                            <h1
                              data-console-active-title="true"
                              className="truncate text-xs font-bold tracking-tight text-[#F8FAFC] sm:text-sm"
                            >
                              {activeProject.title}
                            </h1>
                            <span className="hidden rounded border border-[#38F28D]/35 bg-[#0F241C] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#38F28D] sm:inline">
                              FULL IPS ARCH
                            </span>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handlePadAction('LEFT')}
                              aria-label="Previous system"
                              className="inline-flex h-7 items-center rounded-md border border-[#243447] bg-[#111B28] px-2 font-mono text-[10px] text-[#CBD5E1] hover:border-[#38F28D] hover:text-[#38F28D]"
                            >
                              ◄
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePadAction('RIGHT')}
                              aria-label="Next system"
                              className="inline-flex h-7 items-center rounded-md border border-[#243447] bg-[#111B28] px-2 font-mono text-[10px] text-[#CBD5E1] hover:border-[#38F28D] hover:text-[#38F28D]"
                            >
                              ►
                            </button>
                            <button
                              type="button"
                              onClick={() => onInspectProject(activeProject, 'architecture')}
                              className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#FF3B30]/55 bg-[#2A1316] px-2 font-mono text-[10px] font-semibold text-[#FCA5A5] transition hover:bg-[#FF3B30] hover:text-white"
                            >
                              <span>A: Drawer</span>
                            </button>
                          </div>
                        </div>

                        {/* Interactive Full IPS System Architecture Diagram */}
                        <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-[#1E2E42] bg-[#0B1017]">
                          <SystemArchitectureDiagram
                            slug={activeProject.slug}
                            title={activeProject.title}
                            architectureSummary={activeProject.architecture_summary}
                            edition="gamepad-console"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="grid h-full min-h-0 grid-cols-1 gap-2.5 xl:grid-cols-12 xl:gap-3">
                        {/* LEFT 8 COLS: Flush 16:9 Video Stage + Crisp Arcade Command Bar + Telemetry Brief */}
                        <div className="flex min-h-0 flex-col gap-2.5 xl:col-span-8">
                          {/* Flush Full-Width 16:9 Stage (Zero dead side gutters!) */}
                          <div className="w-full shrink-0 overflow-hidden rounded-xl border border-[#1F3044] bg-[#05090F] shadow-[0_10px_28px_rgba(0,0,0,0.55)]">
                            <E2EVideoStage
                              project={activeProject}
                              priority
                              edition="gamepad-console"
                              onInspect={() => onInspectProject(activeProject, 'overview')}
                              className="rounded-xl border-0"
                            />
                          </div>

                          {/* Crisp Arcade Command Bar */}
                          <div className="flex shrink-0 flex-col gap-2 rounded-xl border border-[#1E2D40] bg-[#0D1520] p-2.5 sm:p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 sm:gap-2">
                                <span className="rounded border border-[#25384F] bg-[#132031] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#38BDF8]">
                                  SYS {String(selectedProjectIndex + 1).padStart(2, '0')}/
                                  {String(projects.length).padStart(2, '0')}
                                </span>
                                <h1
                                  data-console-active-title="true"
                                  className="truncate text-sm font-bold tracking-tight text-[#F8FAFC] sm:text-base"
                                >
                                  {activeProject.title}
                                </h1>
                                {activeLatencyMs !== null ? (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-[#38F28D]/45 bg-[#0F271E] px-2 py-0.5 font-mono text-[10px] font-bold text-[#38F28D]">
                                    <Zap className="h-2.5 w-2.5" aria-hidden="true" />
                                    {activeLatencyMs}ms p50
                                  </span>
                                ) : activeProject.category ? (
                                  <span className="rounded-full border border-[#2C3B50] bg-[#15202F] px-2 py-0.5 font-mono text-[10px] text-[#94A3B8]">
                                    {activeProject.category}
                                  </span>
                                ) : null}
                              </div>

                              {/* Arcade Action Triggers + In-Screen Full IPS Arch Toggle */}
                              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setInScreenArchMode(true)}
                                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#38F28D]/60 bg-[#0E261C] px-2 font-mono text-[10px] font-bold text-[#38F28D] shadow-[0_0_12px_rgba(56,242,141,0.14)] transition hover:bg-[#38F28D] hover:text-[#06140D]"
                                >
                                  <Hexagon className="h-3 w-3" aria-hidden="true" />
                                  <span>FULL IPS ARCH</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onInspectProject(activeProject, 'architecture')}
                                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#FF3B30]/55 bg-[#2B1316] px-2 font-mono text-[10px] font-semibold text-[#FCA5A5] transition hover:border-[#FF3B30] hover:bg-[#FF3B30] hover:text-white"
                                >
                                  <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#FF3B30] text-[8px] font-bold text-white">
                                    A
                                  </span>
                                  <span>Full Arch</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onInspectProject(activeProject, 'overview')}
                                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#38BDF8]/55 bg-[#102333] px-2 font-mono text-[10px] font-semibold text-[#BAE6FD] transition hover:border-[#38BDF8] hover:bg-[#38BDF8] hover:text-[#07111A]"
                                >
                                  <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#38BDF8] text-[8px] font-bold text-[#07111A]">
                                    X
                                  </span>
                                  <span>Case Study</span>
                                </button>
                                {activeProject.live_url && (
                                  <a
                                    href={activeProject.live_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label={`Open live ${activeProject.title}`}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#263549] bg-[#131D2B] text-[#94A3B8] transition hover:border-[#38F28D]/60 hover:text-[#38F28D]"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                  </a>
                                )}
                              </div>
                            </div>

                            <p className="line-clamp-2 text-[11px] leading-relaxed text-[#94A3B8] sm:text-xs">
                              {activeProject.tagline || activeProject.description}
                            </p>
                          </div>

                          {/* Live Telemetry & Architecture Brief Bay (fills vertical height cleanly on xl+ with zero dead void) */}
                          <div className="hidden min-h-0 flex-1 flex-col justify-between gap-2 overflow-y-auto rounded-xl border border-[#1B283A] bg-[#0B121C] p-2.5 xl:flex">
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#38BDF8] uppercase">
                                  ARCHITECTURE &amp; TELEMETRY BRIEF
                                </span>
                                {activeProject.category && (
                                  <span className="font-mono text-[9px] text-[#64748B] uppercase">
                                    {activeProject.category}
                                  </span>
                                )}
                              </div>
                              <p className="line-clamp-2 text-[11px] leading-relaxed text-[#CBD5E1]">
                                {activeProject.architecture_summary || activeProject.description}
                              </p>
                            </div>

                            {activeProject.metrics && activeProject.metrics.length > 0 && (
                              <div className="grid grid-cols-3 gap-1.5">
                                {activeProject.metrics.slice(0, 3).map((m, idx) => (
                                  <div
                                    key={idx}
                                    className="rounded-lg border border-[#1A2636] bg-[#080E16] px-2 py-1.5"
                                  >
                                    <p className="truncate font-mono text-[8px] tracking-wider text-[#64748B] uppercase">
                                      {m.label}
                                    </p>
                                    <p className="mt-0.5 truncate font-mono text-xs font-bold text-[#38F28D]">
                                      {m.value}
                                      {m.unit ? ` ${m.unit}` : ''}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}

                            {activeProject.tech && activeProject.tech.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1 border-t border-[#162232] pt-2">
                                {activeProject.tech.slice(0, 7).map((t) => (
                                  <span
                                    key={t}
                                    className="rounded border border-[#223146] bg-[#0E1622] px-1.5 py-0.5 font-mono text-[9px] text-[#CBD5E1]"
                                  >
                                    {t}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* RIGHT 4 COLS: 14-Slot Arcade Cartridge Rack */}
                        <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-[#1E2A3B] bg-[#0E1520] xl:col-span-4">
                          <div className="flex shrink-0 items-center justify-between border-b border-[#192434] bg-[#0B111A] px-2.5 py-1.5">
                            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-[#E2E8F0] uppercase">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#38F28D] shadow-[0_0_6px_#38F28D]" />
                              CARTRIDGE RACK
                            </span>
                            <span className="font-mono text-[9px] text-[#64748B]">
                              {String(projects.length).padStart(2, '0')} SLOTS · ▲▼
                            </span>
                          </div>

                          <div
                            role="listbox"
                            aria-label="System cartridge slots"
                            className="grid min-h-0 flex-1 grid-cols-2 gap-1 overflow-y-auto p-1.5 sm:grid-cols-3 xl:flex xl:flex-col xl:gap-1"
                          >
                            {projects.map((proj, idx) => {
                              const isSelected = idx === selectedProjectIndex
                              const projMs = getProjectLatencyMs(proj)
                              const meterPct = projMs
                                ? Math.max(14, Math.min(100, Math.round((1 - Math.min(projMs, 280) / 320) * 100)))
                                : 56
                              const meterColor =
                                projMs !== null
                                  ? projMs <= 115
                                    ? '#38F28D'
                                    : projMs <= 180
                                      ? '#38BDF8'
                                      : '#F59E0B'
                                  : '#64748B'

                              return (
                                <button
                                  key={proj.id}
                                  ref={(el) => {
                                    rackItemRefs.current[idx] = el
                                  }}
                                  type="button"
                                  role="option"
                                  aria-selected={isSelected}
                                  onClick={() => setSelectedProjectIndex(idx)}
                                  className={cn(
                                    'group relative flex flex-col justify-center gap-1 rounded-lg border px-2 py-1.5 text-left transition-all',
                                    isSelected
                                      ? 'border-[#38F28D] bg-[#10271F] shadow-[0_0_12px_rgba(56,242,141,0.16)]'
                                      : 'border-[#1A2535] bg-[#0B111A] hover:border-[#32435A] hover:bg-[#111A27]',
                                  )}
                                >
                                  {/* Active Left Phosphor Bar */}
                                  {isSelected && (
                                    <span
                                      aria-hidden="true"
                                      className="absolute inset-y-1 left-0.5 w-[3px] rounded-full bg-[#38F28D] shadow-[0_0_8px_#38F28D]"
                                    />
                                  )}

                                  <div className="flex items-center justify-between gap-1.5 pl-1">
                                    <div className="flex min-w-0 items-center gap-1.5">
                                      <span
                                        className={cn(
                                          'shrink-0 font-mono text-[9px] font-bold',
                                          isSelected ? 'text-[#38F28D]' : 'text-[#64748B]',
                                        )}
                                      >
                                        {String(idx + 1).padStart(2, '0')}
                                      </span>
                                      <span
                                        className={cn(
                                          'truncate text-[11px] font-semibold',
                                          isSelected ? 'text-[#F8FAFC]' : 'text-[#CBD5E1]',
                                        )}
                                      >
                                        {proj.title}
                                      </span>
                                    </div>
                                    <span
                                      className="shrink-0 font-mono text-[9px] font-bold tabular-nums"
                                      style={{ color: isSelected ? '#38F28D' : meterColor }}
                                    >
                                      {projMs !== null ? `${projMs}ms` : proj.is_live ? 'LIVE' : 'ARCH'}
                                    </span>
                                  </div>

                                  {/* Live Latency Meter Bar */}
                                  <div className="ml-1 h-1 w-[calc(100%-0.25rem)] overflow-hidden rounded-full bg-[#151F2E]">
                                    <div
                                      className="h-full rounded-full transition-all duration-200"
                                      style={{
                                        width: `${meterPct}%`,
                                        backgroundColor: isSelected ? '#38F28D' : meterColor,
                                        opacity: isSelected ? 1 : 0.72,
                                      }}
                                    />
                                  </div>
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      </div>
                    )
                  )}

                  {/* -------- CARTRIDGE 02: 75MS-RACE (BENCHMARKS) -------- */}
                  {activeCartridge === 'benchmarks' && (
                    <div className="space-y-3">
                      {/* Playable Arcade Latency Drag-Race */}
                      <div className="rounded-xl border border-[#223244] bg-[#0E1622] p-3 sm:p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <Flag className="h-4 w-4 text-[#38F28D]" aria-hidden="true" />
                              <h2 className="font-mono text-xs font-bold tracking-wider text-[#F8FAFC] uppercase sm:text-sm">
                                ARCADE 75MS LATENCY DRAG-RACE
                              </h2>
                            </div>
                            <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                              Real-time 1× speed comparison — live production platforms finish 5× faster than a human eye blink.
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="rounded-lg border border-[#25364A] bg-[#080E16] px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-[#38F28D]">
                              {String(Math.round(raceElapsedMs)).padStart(4, '0')} ms
                            </div>
                            <button
                              type="button"
                              onClick={startLatencyRace}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#FF3B30] bg-[#FF3B30] px-3 font-mono text-[11px] font-bold tracking-wider text-white shadow-[0_0_14px_rgba(255,59,48,0.35)] transition hover:bg-[#ff5147] active:translate-y-[1px]"
                            >
                              {isRacing ? (
                                <RotateCcw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                              ) : (
                                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              <span>{isRacing ? 'RACING...' : 'START RACE [A]'}</span>
                            </button>
                          </div>
                        </div>

                        {/* Neon Track Lanes */}
                        <div className="mt-3.5 space-y-2.5">
                          {raceLanes.map((lane) => {
                            const progress = Math.min(100, (raceElapsedMs / lane.ms) * 100)
                            const finished = raceElapsedMs >= lane.ms
                            return (
                              <div key={lane.id} className="space-y-1">
                                <div className="flex items-center justify-between gap-2 text-[11px]">
                                  <div className="flex min-w-0 items-center gap-2">
                                    <span
                                      className="h-2 w-2 shrink-0 rounded-full"
                                      style={{
                                        backgroundColor: lane.color,
                                        boxShadow: `0 0 8px ${lane.color}`,
                                      }}
                                    />
                                    <span className="truncate font-semibold text-[#F1F5F9]">
                                      {lane.label}
                                    </span>
                                    <span className="hidden text-[10px] text-[#64748B] sm:inline">
                                      · {lane.tag}
                                    </span>
                                  </div>
                                  <div className="flex shrink-0 items-center gap-1.5 font-mono text-[11px]">
                                    {finished && (
                                      <span
                                        className="rounded px-1.5 py-0.5 text-[9px] font-bold uppercase"
                                        style={{
                                          backgroundColor: `${lane.color}22`,
                                          color: lane.color,
                                        }}
                                      >
                                        FINISH
                                      </span>
                                    )}
                                    <span className="font-bold tabular-nums text-[#E2E8F0]">
                                      {lane.ms.toLocaleString()}ms
                                    </span>
                                  </div>
                                </div>

                                <div className="relative h-4 w-full overflow-hidden rounded-md border border-[#1E2A3B] bg-[#070B11]">
                                  <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-y-0 right-0 w-2 bg-[repeating-linear-gradient(180deg,#E2E8F0_0_4px,#0F172A_4px_8px)] opacity-50"
                                  />
                                  <div
                                    className="flex h-full items-center justify-end pr-1.5 transition-[width] duration-75 ease-linear"
                                    style={{
                                      width: `${Math.max(3, progress)}%`,
                                      background: `linear-gradient(90deg, ${lane.color}33 0%, ${lane.color} 100%)`,
                                      boxShadow: lane.highlight ? `0 0 12px ${lane.color}55` : undefined,
                                    }}
                                  >
                                    <span className="h-2 w-2 rounded-full bg-white shadow-sm" />
                                  </div>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>

                      {/* Verified Fleet KPI Strip + Raw Benchmarks Trigger */}
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <div className="rounded-xl border border-[#1E2A3B] bg-[#0E1622] p-2.5">
                          <div className="flex items-center gap-1.5 font-mono text-[10px] text-[#94A3B8]">
                            <Zap className="h-3 w-3 text-[#38F28D]" aria-hidden="true" />
                            <span>FASTEST p50</span>
                          </div>
                          <p className="mt-1 font-mono text-lg font-bold text-[#38F28D]">
                            {fastestMs}ms
                          </p>
                        </div>
                        <div className="rounded-xl border border-[#1E2A3B] bg-[#0E1622] p-2.5">
                          <div className="flex items-center gap-1.5 font-mono text-[10px] text-[#94A3B8]">
                            <Activity className="h-3 w-3 text-[#38BDF8]" aria-hidden="true" />
                            <span>THROUGHPUT</span>
                          </div>
                          <p className="mt-1 font-mono text-lg font-bold text-[#F8FAFC]">
                            {throughputRps.toLocaleString()}{' '}
                            <span className="text-xs text-[#94A3B8]">req/s</span>
                          </p>
                        </div>
                        <div className="rounded-xl border border-[#1E2A3B] bg-[#0E1622] p-2.5">
                          <div className="flex items-center gap-1.5 font-mono text-[10px] text-[#94A3B8]">
                            <Server className="h-3 w-3 text-[#F59E0B]" aria-hidden="true" />
                            <span>LIVE FLEET</span>
                          </div>
                          <p className="mt-1 font-mono text-lg font-bold text-[#F8FAFC]">
                            {totalContainers}{' '}
                            <span className="text-xs text-[#94A3B8]">containers</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={onOpenBenchmarks}
                          className="flex flex-col justify-between rounded-xl border border-[#38F28D]/45 bg-[#10261E] p-2.5 text-left transition hover:border-[#38F28D] hover:bg-[#153429]"
                        >
                          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold text-[#38F28D]">
                            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#38F28D] text-[9px] text-[#09110D]">
                              Y
                            </span>
                            <span>TELEMETRY</span>
                          </span>
                          <span className="mt-1 inline-flex items-center gap-1 font-mono text-xs font-bold text-[#F8FAFC]">
                            <span>Raw Benchmarks</span>
                            <ExternalLink className="h-3 w-3 text-[#38F28D]" aria-hidden="true" />
                          </span>
                        </button>
                      </div>

                      {/* All 10 Live App Latency Bars */}
                      <div className="rounded-xl border border-[#1E2A3B] bg-[#0E1622] p-3">
                        <div className="mb-2 flex items-center justify-between">
                          <span className="font-mono text-[10px] font-bold tracking-wider text-[#94A3B8] uppercase">
                            10 LIVE PRODUCTION HTTPS PROBES (WARM MEDIAN p50)
                          </span>
                          <span className="font-mono text-[10px] text-[#38F28D]">200 OK · TLS 1.3</span>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {normalizedApps.map((app) => {
                            const maxBar = Math.max(
                              260,
                              normalizedApps[normalizedApps.length - 1]?.ms ?? 260,
                            )
                            const pct = Math.max(10, Math.round((app.ms / maxBar) * 100))
                            return (
                              <div
                                key={app.slug}
                                className="rounded-lg border border-[#1C2636] bg-[#091018] px-2.5 py-1.5"
                              >
                                <div className="flex items-center justify-between text-[11px]">
                                  <a
                                    href={app.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="truncate font-medium text-[#E2E8F0] hover:text-[#38F28D]"
                                  >
                                    {app.name}
                                  </a>
                                  <span className="font-mono text-[11px] font-bold tabular-nums text-[#38F28D]">
                                    {app.ms}ms
                                  </span>
                                </div>
                                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#152030]">
                                  <div
                                    className="h-full rounded-full bg-gradient-to-r from-[#38F28D] to-[#38BDF8]"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <div className="mt-1 font-mono text-[9.5px] text-[#94A3B8]">
                                  {formatCompactCount(app.activeUsers)} active · {formatCompactCount(app.totalUsers)} users/d · {formatCompactCount(app.dailyRequests)} req/d
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* -------- CARTRIDGE 03: CAREER (RPG QUEST LOG) -------- */}
                  {activeCartridge === 'career' && (
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                      <div className="space-y-1.5 md:col-span-5">
                        <div className="flex items-center justify-between px-1">
                          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-[#38F28D] uppercase">
                            <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                            QUEST LOG ({experiences.length} ROLES)
                          </span>
                          <span className="font-mono text-[10px] text-[#64748B]">▲▼ SELECT</span>
                        </div>

                        <div className="space-y-1.5">
                          {experiences.map((exp, idx) => {
                            const isSelected = idx === selectedExperienceIndex
                            return (
                              <button
                                key={exp.id}
                                type="button"
                                onClick={() => setSelectedExperienceIndex(idx)}
                                className={cn(
                                  'w-full rounded-xl border p-2.5 text-left transition-all',
                                  isSelected
                                    ? 'border-[#38F28D] bg-[#10261E] shadow-[0_0_12px_rgba(56,242,141,0.16)]'
                                    : 'border-[#1E293B] bg-[#0E1622] hover:border-[#334155]',
                                )}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className={cn(
                                      'font-mono text-[10px] font-bold',
                                      isSelected ? 'text-[#38F28D]' : 'text-[#64748B]',
                                    )}
                                  >
                                    Q-{String(idx + 1).padStart(2, '0')}
                                  </span>
                                  <span className="font-mono text-[10px] text-[#94A3B8]">
                                    {formatDateRange(exp.start, exp.end)}
                                  </span>
                                </div>
                                <p className="mt-0.5 truncate text-xs font-bold text-[#F8FAFC]">
                                  {exp.title}
                                </p>
                                <p className="truncate text-[11px] text-[#94A3B8]">{exp.company}</p>
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      {activeExperience && (
                        <div className="rounded-xl border border-[#223044] bg-[#0E1622] p-3.5 md:col-span-7">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2A3B] pb-2.5">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded bg-[#132C23] px-2 py-0.5 font-mono text-[10px] font-bold text-[#38F28D]">
                                  ACTIVE QUEST
                                </span>
                                {activeExperience.employment_type && (
                                  <span className="rounded border border-[#263447] bg-[#141F2E] px-2 py-0.5 font-mono text-[10px] text-[#CBD5E1]">
                                    {activeExperience.employment_type}
                                  </span>
                                )}
                              </div>
                              <h2 className="mt-1.5 text-base font-bold text-[#F8FAFC]">
                                {activeExperience.title}
                              </h2>
                              <p className="text-xs font-medium text-[#38BDF8]">
                                {activeExperience.company}
                                {activeExperience.location ? ` · ${activeExperience.location}` : ''}
                              </p>
                            </div>
                            <span className="rounded-lg border border-[#253346] bg-[#091018] px-2.5 py-1 font-mono text-[11px] text-[#CBD5E1]">
                              {formatDateRange(activeExperience.start, activeExperience.end)}
                            </span>
                          </div>

                          {activeExperience.highlight && (
                            <div className="mt-3 rounded-lg border border-[#38F28D]/25 bg-[#0E211A] px-3 py-2 text-xs font-medium text-[#A7F3D0]">
                              {activeExperience.highlight}
                            </div>
                          )}

                          {activeExperience.description && (
                            <p className="mt-3 text-xs leading-relaxed text-[#CBD5E1]">
                              {activeExperience.description}
                            </p>
                          )}

                          {activeExperience.impact_bullets &&
                            activeExperience.impact_bullets.length > 0 && (
                              <ul className="mt-3 space-y-1.5">
                                {activeExperience.impact_bullets.map((bullet, i) => (
                                  <li
                                    key={i}
                                    className="flex items-start gap-2 text-xs leading-relaxed text-[#94A3B8]"
                                  >
                                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#38F28D]" />
                                    <span>{bullet}</span>
                                  </li>
                                ))}
                              </ul>
                            )}

                          {activeExperience.metrics && activeExperience.metrics.length > 0 && (
                            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                              {activeExperience.metrics.map((m, i) => (
                                <div
                                  key={i}
                                  className="rounded-lg border border-[#1E2A3B] bg-[#091018] p-2"
                                >
                                  <p className="font-mono text-[9px] text-[#64748B] uppercase">
                                    {m.label}
                                  </p>
                                  <p className="mt-0.5 font-mono text-sm font-bold text-[#38F28D]">
                                    {m.value}
                                    {m.unit ? ` ${m.unit}` : ''}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}

                          {activeExperience.tech && activeExperience.tech.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {activeExperience.tech.map((t) => (
                                <span
                                  key={t}
                                  className="rounded-md border border-[#253347] bg-[#131E2C] px-2 py-0.5 font-mono text-[10px] text-[#CBD5E1]"
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* -------- CARTRIDGE 04: OPEN SOURCE (WEB/TOOLING SEPARATED FROM QUANTUM SDK) -------- */}
                  {activeCartridge === 'open-source' && (
                    <div data-cartridge-panel="open-source" className="space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1E2A3B] bg-[#0E1622] p-3">
                        <div className="flex items-center gap-2">
                          <GitPullRequest className="h-4 w-4 text-[#38F28D]" aria-hidden="true" />
                          <div>
                            <h2 className="font-mono text-xs font-bold tracking-wider text-[#F8FAFC] uppercase">
                              UPSTREAM OPEN-SOURCE CONTRIBUTIONS
                            </h2>
                            <p className="text-[11px] text-[#94A3B8]">
                              Separated cleanly between Web / Dev Tooling and Quantum SDK ecosystems.
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-[10px]">
                          <span className="rounded-md border border-[#38F28D]/40 bg-[#0F261D] px-2 py-1 text-[#38F28D]">
                            WEB / TOOLING: {taxonomy.openSourceWeb.length}
                          </span>
                          <span className="rounded-md border border-[#38BDF8]/40 bg-[#0F2233] px-2 py-1 text-[#38BDF8]">
                            QUANTUM SDK: {taxonomy.openSourceQuantum.length}
                          </span>
                        </div>
                      </div>

                      {/* Group 1: Web & Dev Tooling (Laravel, Flock) */}
                      <section className="space-y-2">
                        <div className="flex items-center gap-2 px-1">
                          <Terminal className="h-3.5 w-3.5 text-[#38F28D]" aria-hidden="true" />
                          <h3 className="font-mono text-[11px] font-bold tracking-wider text-[#38F28D] uppercase">
                            PHP / Web &amp; Dev Tooling (Laravel &amp; Flock)
                          </h3>
                        </div>
                        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                          {taxonomy.openSourceWeb.map((item) => {
                            const globalIdx = taxonomy.openSource.findIndex((o) => o.id === item.id)
                            const isSelected = globalIdx === selectedOssIndex
                            const ecosystem = getOssEcosystemLabel(item)
                            return (
                              <article
                                key={item.id}
                                onClick={() => setSelectedOssIndex(globalIdx)}
                                className={cn(
                                  'cursor-pointer rounded-xl border p-3 transition-all',
                                  isSelected
                                    ? 'border-[#38F28D] bg-[#10261E]'
                                    : 'border-[#1E2A3B] bg-[#0E1622] hover:border-[#334155]',
                                )}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <span className="rounded-md border border-[#38F28D]/40 bg-[#0E271E] px-2 py-0.5 font-mono text-[10px] font-bold text-[#38F28D]">
                                    {ecosystem}
                                  </span>
                                  {item.status && (
                                    <span className="font-mono text-[10px] text-[#94A3B8]">
                                      {item.status}
                                    </span>
                                  )}
                                </div>
                                <h4 className="mt-2 text-xs font-bold leading-snug text-[#F8FAFC]">
                                  {item.title}
                                </h4>
                                {item.publication && (
                                  <p className="mt-1 text-[11px] leading-relaxed text-[#94A3B8]">
                                    {item.publication}
                                  </p>
                                )}
                                {item.link && (
                                  <a
                                    href={item.link}
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#38F28D] hover:underline"
                                  >
                                    <span>Inspect PR</span>
                                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                  </a>
                                )}
                              </article>
                            )
                          })}
                        </div>
                      </section>

                      {/* Group 2: Quantum SDK (IBM Qiskit, iQuantum) */}
                      <section className="space-y-2">
                        <div className="flex items-center gap-2 px-1">
                          <Cpu className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                          <h3 className="font-mono text-[11px] font-bold tracking-wider text-[#38BDF8] uppercase">
                            Quantum SDK Ecosystem (IBM Qiskit &amp; iQuantum)
                          </h3>
                        </div>
                        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                          {taxonomy.openSourceQuantum.map((item) => {
                            const globalIdx = taxonomy.openSource.findIndex((o) => o.id === item.id)
                            const isSelected = globalIdx === selectedOssIndex
                            const ecosystem = getOssEcosystemLabel(item)
                            return (
                              <article
                                key={item.id}
                                onClick={() => setSelectedOssIndex(globalIdx)}
                                className={cn(
                                  'cursor-pointer rounded-xl border p-3 transition-all',
                                  isSelected
                                    ? 'border-[#38BDF8] bg-[#0F2233]'
                                    : 'border-[#1E2A3B] bg-[#0E1622] hover:border-[#334155]',
                                )}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <span className="rounded-md border border-[#38BDF8]/40 bg-[#0D2132] px-2 py-0.5 font-mono text-[10px] font-bold text-[#38BDF8]">
                                    {ecosystem}
                                  </span>
                                  {item.status && (
                                    <span className="font-mono text-[10px] text-[#94A3B8]">
                                      {item.status}
                                    </span>
                                  )}
                                </div>
                                <h4 className="mt-2 text-xs font-bold leading-snug text-[#F8FAFC]">
                                  {item.title}
                                </h4>
                                {item.publication && (
                                  <p className="mt-1 text-[11px] leading-relaxed text-[#94A3B8]">
                                    {item.publication}
                                  </p>
                                )}
                                {item.link && (
                                  <a
                                    href={item.link}
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#38BDF8] hover:underline"
                                  >
                                    <span>Inspect PR</span>
                                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                  </a>
                                )}
                              </article>
                            )
                          })}
                        </div>
                      </section>
                    </div>
                  )}

                  {/* -------- CARTRIDGE 05: RESEARCH (PAPERS + CREDENTIALS ONLY) -------- */}
                  {activeCartridge === 'research' && (
                    <div data-cartridge-panel="research" className="space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1E2A3B] bg-[#0E1622] p-3">
                        <div className="flex items-center gap-2">
                          <FlaskConical className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
                          <div>
                            <h2 className="font-mono text-xs font-bold tracking-wider text-[#F8FAFC] uppercase">
                              QUANTUM &amp; AI RESEARCH ARCHIVE
                            </h2>
                            <p className="text-[11px] text-[#94A3B8]">
                              Peer-reviewed papers, compilation harnesses, theses, and verified quantum credentials.
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-[10px]">
                          <span className="rounded-md border border-[#38BDF8]/40 bg-[#0F2233] px-2 py-1 text-[#38BDF8]">
                            PAPERS: {taxonomy.researchPapers.length}
                          </span>
                          <span className="rounded-md border border-[#F59E0B]/40 bg-[#2A200E] px-2 py-1 text-[#F59E0B]">
                            CREDENTIALS: {taxonomy.researchCredentials.length}
                          </span>
                        </div>
                      </div>

                      {/* Research Papers, Benchmarks & Theses */}
                      <section className="space-y-2">
                        <div className="flex items-center gap-2 px-1">
                          <BookOpen className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                          <h3 className="font-mono text-[11px] font-bold tracking-wider text-[#38BDF8] uppercase">
                            Papers, Benchmarks &amp; Theses
                          </h3>
                        </div>
                        <div className="space-y-2">
                          {taxonomy.researchPapers.map((paper, idx) => {
                            const isSelected = idx === selectedResearchIndex
                            return (
                              <article
                                key={paper.id}
                                onClick={() => setSelectedResearchIndex(idx)}
                                className={cn(
                                  'cursor-pointer rounded-xl border p-3 transition-all',
                                  isSelected
                                    ? 'border-[#38BDF8] bg-[#0F2233]'
                                    : 'border-[#1E2A3B] bg-[#0E1622] hover:border-[#334155]',
                                )}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="rounded-md border border-[#38BDF8]/35 bg-[#0C202F] px-2 py-0.5 font-mono text-[10px] font-bold text-[#38BDF8] uppercase">
                                    {paper.category || 'paper'}
                                  </span>
                                  {paper.status && (
                                    <span className="font-mono text-[10px] text-[#38F28D]">
                                      {paper.status}
                                    </span>
                                  )}
                                </div>
                                <h4 className="mt-1.5 text-xs font-bold leading-snug text-[#F8FAFC] sm:text-sm">
                                  {paper.title}
                                </h4>
                                {paper.publication && (
                                  <p className="mt-1 text-[11px] leading-relaxed text-[#94A3B8]">
                                    {paper.publication}
                                  </p>
                                )}
                                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap gap-1.5">
                                    {paper.metrics?.map((m, i) => (
                                      <span
                                        key={i}
                                        className="rounded border border-[#243245] bg-[#091018] px-2 py-0.5 font-mono text-[10px] text-[#CBD5E1]"
                                      >
                                        {m.label}:{' '}
                                        <strong className="text-[#F8FAFC]">{m.value}</strong>
                                      </span>
                                    ))}
                                  </div>
                                  {paper.link && (
                                    <a
                                      href={paper.link}
                                      target="_blank"
                                      rel="noreferrer"
                                      onClick={(e) => e.stopPropagation()}
                                      className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#38BDF8] hover:underline"
                                    >
                                      <span>Artifact</span>
                                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                    </a>
                                  )}
                                </div>
                              </article>
                            )
                          })}
                        </div>
                      </section>

                      {/* Verified Quantum Credentials */}
                      {taxonomy.researchCredentials.length > 0 && (
                        <section className="space-y-2">
                          <div className="flex items-center gap-2 px-1">
                            <Award className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                            <h3 className="font-mono text-[11px] font-bold tracking-wider text-[#F59E0B] uppercase">
                              Quantum Certifications &amp; Distinctions
                            </h3>
                          </div>
                          <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                            {taxonomy.researchCredentials.map((cred, idx) => {
                              const globalIdx = taxonomy.researchPapers.length + idx
                              const isSelected = globalIdx === selectedResearchIndex
                              return (
                                <article
                                  key={cred.id}
                                  onClick={() => setSelectedResearchIndex(globalIdx)}
                                  className={cn(
                                    'cursor-pointer rounded-xl border p-3 transition-all',
                                    isSelected
                                      ? 'border-[#F59E0B] bg-[#251D10]'
                                      : 'border-[#1E2A3B] bg-[#0E1622] hover:border-[#334155]',
                                  )}
                                >
                                  <div className="flex items-center justify-between gap-1.5">
                                    <ShieldCheck
                                      className="h-3.5 w-3.5 text-[#F59E0B]"
                                      aria-hidden="true"
                                    />
                                    {cred.status && (
                                      <span className="font-mono text-[10px] text-[#F59E0B]">
                                        {cred.status}
                                      </span>
                                    )}
                                  </div>
                                  <h4 className="mt-1.5 text-xs font-bold leading-snug text-[#F8FAFC]">
                                    {cred.title}
                                  </h4>
                                  {cred.authors && (
                                    <p className="mt-0.5 font-mono text-[10px] text-[#38BDF8]">
                                      {cred.authors}
                                    </p>
                                  )}
                                  {cred.publication && (
                                    <p className="mt-1 text-[11px] leading-relaxed text-[#94A3B8]">
                                      {cred.publication}
                                    </p>
                                  )}
                                </article>
                              )
                            })}
                          </div>
                        </section>
                      )}
                    </div>
                  )}

                  {/* -------- CARTRIDGE 06: EDUCATION (ACADEMIC SKILL-TREE) -------- */}
                  {activeCartridge === 'education' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between rounded-xl border border-[#1E2A3B] bg-[#0E1622] p-3">
                        <div className="flex items-center gap-2">
                          <GraduationCap className="h-4 w-4 text-[#38F28D]" aria-hidden="true" />
                          <div>
                            <h2 className="font-mono text-xs font-bold tracking-wider text-[#F8FAFC] uppercase">
                              ACADEMIC SKILL-TREE
                            </h2>
                            <p className="text-[11px] text-[#94A3B8]">
                              Doctoral quantum computing research built atop computer systems engineering mastery.
                            </p>
                          </div>
                        </div>
                        <span className="rounded-md border border-[#38F28D]/40 bg-[#0F261D] px-2 py-1 font-mono text-[10px] font-bold text-[#38F28D]">
                          {educations.length} NODES UNLOCKED
                        </span>
                      </div>

                      <div className="relative space-y-3 pl-4 before:absolute before:top-4 before:bottom-4 before:left-[7px] before:w-[2px] before:bg-gradient-to-b before:from-[#38F28D] before:to-[#38BDF8]">
                        {educations.map((edu, idx) => {
                          const isSelected = idx === selectedEduIndex
                          return (
                            <article
                              key={edu.id}
                              onClick={() => setSelectedEduIndex(idx)}
                              className={cn(
                                'relative cursor-pointer rounded-xl border p-3.5 transition-all',
                                isSelected
                                  ? 'border-[#38F28D] bg-[#10261E] shadow-[0_0_16px_rgba(56,242,141,0.14)]'
                                  : 'border-[#1E2A3B] bg-[#0E1622] hover:border-[#334155]',
                              )}
                            >
                              <span
                                aria-hidden="true"
                                className={cn(
                                  'absolute top-5 -left-[15px] h-3.5 w-3.5 rounded-full border-2 border-[#090E15]',
                                  idx === 0
                                    ? 'bg-[#38F28D] shadow-[0_0_10px_#38F28D]'
                                    : 'bg-[#38BDF8] shadow-[0_0_10px_#38BDF8]',
                                )}
                              />

                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1 rounded bg-[#091018] px-2 py-0.5 font-mono text-[10px] font-bold text-[#38F28D]">
                                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                                  TIER {educations.length - idx} ·{' '}
                                  {idx === 0 ? 'DOCTORAL' : 'ENGINEERING'}
                                </span>
                                <span className="font-mono text-[11px] text-[#94A3B8]">
                                  {edu.start} → {edu.end}
                                </span>
                              </div>

                              <h3 className="mt-2 text-sm font-bold text-[#F8FAFC] sm:text-base">
                                {edu.title}
                              </h3>
                              <p className="mt-0.5 text-xs font-medium text-[#38BDF8]">
                                {edu.institution}
                              </p>

                              {edu.thesis && (
                                <div className="mt-2.5 rounded-lg border border-[#243449] bg-[#091018] px-3 py-2">
                                  <span className="font-mono text-[9px] font-bold tracking-wider text-[#64748B] uppercase">
                                    THESIS / RESEARCH FOCUS
                                  </span>
                                  <p className="mt-0.5 text-xs font-semibold text-[#E2E8F0]">
                                    {edu.thesis}
                                  </p>
                                </div>
                              )}

                              {edu.details && (
                                <p className="mt-2.5 text-xs leading-relaxed text-[#94A3B8]">
                                  {edu.details}
                                </p>
                              )}
                            </article>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {/* -------- CARTRIDGE 07: BIO (EXECUTIVE DOSSIER INSIDE IPS SCREEN) -------- */}
                  {activeCartridge === 'bio' && (
                    <div data-cartridge-panel="bio" className="space-y-3">
                      <div className="rounded-xl border border-[#223448] bg-gradient-to-br from-[#101A28] to-[#0B121C] p-3.5 sm:p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1E2C3E] pb-3">
                          <div className="min-w-0">
                            <div className="inline-flex items-center gap-1.5 rounded border border-[#38F28D]/40 bg-[#0F261D] px-2 py-0.5 font-mono text-[9px] font-bold tracking-wider text-[#38F28D] uppercase">
                              <User className="h-3 w-3" aria-hidden="true" />
                              PILOT DOSSIER · CARTRIDGE 07
                            </div>
                            <h2 className="mt-2 text-lg font-extrabold tracking-tight text-[#F8FAFC] sm:text-xl">
                              Souala Elhoussine
                            </h2>
                            <p className="mt-0.5 text-xs font-medium text-[#38BDF8]">
                              Software Engineer at Akakus Oil Operations · Co-Founder of Kodotiq · PhD Researcher in Quantum Computing (USTHB)
                            </p>
                          </div>

                          <Link
                            href={editionHref('/bio')}
                            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#38BDF8]/55 bg-[#102436] px-3 font-mono text-[10px] font-bold text-[#BAE6FD] transition hover:bg-[#38BDF8] hover:text-[#07111A]"
                          >
                            <span>Full /bio Page</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </Link>
                        </div>

                        <div className="mt-3 space-y-2 text-xs leading-relaxed text-[#CBD5E1]">
                          <p>
                            I build production SaaS, real-time operational systems, and AI platforms — operating 51 active Docker containers across multi-cluster Dokploy infrastructure powering OpenDeskDZ, Servos, AutoHub, Niro, GemGym, and FlashMind.
                          </p>
                          <p>
                            In parallel, I ranked #1 nationally among Quantum Computing candidates (51 selected out of 3,000+) at USTHB&apos;s RIIMA Lab (2025–2029), researching quantum-safe distributed ledgers and hybrid quantum-classical optimization validated on IBM Quantum hardware (QCAI 2026).
                          </p>
                        </div>

                        {/* Executive KPI Chips */}
                        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <div className="rounded-lg border border-[#1E2B3D] bg-[#080E16] p-2">
                            <p className="font-mono text-[9px] text-[#64748B] uppercase">LIVE FLEET</p>
                            <p className="mt-0.5 font-mono text-sm font-bold text-[#38F28D]">
                              {totalContainers} Containers
                            </p>
                          </div>
                          <div className="rounded-lg border border-[#1E2B3D] bg-[#080E16] p-2">
                            <p className="font-mono text-[9px] text-[#64748B] uppercase">SYSTEMS</p>
                            <p className="mt-0.5 font-mono text-sm font-bold text-[#F8FAFC]">
                              {projects.length} Shipped
                            </p>
                          </div>
                          <div className="rounded-lg border border-[#1E2B3D] bg-[#080E16] p-2">
                            <p className="font-mono text-[9px] text-[#64748B] uppercase">PHD RANK</p>
                            <p className="mt-0.5 font-mono text-sm font-bold text-[#38BDF8]">
                              #1 National
                            </p>
                          </div>
                          <div className="rounded-lg border border-[#1E2B3D] bg-[#080E16] p-2">
                            <p className="font-mono text-[9px] text-[#64748B] uppercase">UPSTREAM OSS</p>
                            <p className="mt-0.5 font-mono text-sm font-bold text-[#F59E0B]">
                              {taxonomy.openSource.length} Records
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* 2-Column Executive Summary: Career/Edu & OSS/Research */}
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        <div className="rounded-xl border border-[#1E2A3B] bg-[#0E1622] p-3">
                          <div className="mb-2 flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-[#38F28D] uppercase">
                              <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                              CAREER TRAJECTORY
                            </span>
                            <button
                              type="button"
                              onClick={() => selectCartridge('career')}
                              className="font-mono text-[9px] text-[#38BDF8] hover:underline"
                            >
                              03:CAREER →
                            </button>
                          </div>
                          <div className="divide-y divide-[#182334]">
                            {experiences.slice(0, 5).map((exp) => (
                              <div key={exp.id} className="flex items-baseline justify-between gap-2 py-1.5">
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-semibold text-[#F1F5F9]">
                                    {exp.title}
                                  </p>
                                  <p className="truncate text-[10px] text-[#94A3B8]">{exp.company}</p>
                                </div>
                                <span className="shrink-0 font-mono text-[9px] text-[#64748B]">
                                  {exp.start.slice(0, 4)}–{exp.end ? exp.end.slice(0, 4) : 'Now'}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div className="rounded-xl border border-[#1E2A3B] bg-[#0E1622] p-3">
                            <div className="mb-2 flex items-center justify-between">
                              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-[#38BDF8] uppercase">
                                <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                                ACADEMIC CREDENTIALS
                              </span>
                              <button
                                type="button"
                                onClick={() => selectCartridge('education')}
                                className="font-mono text-[9px] text-[#38BDF8] hover:underline"
                              >
                                06:EDU →
                              </button>
                            </div>
                            <div className="space-y-2">
                              {educations.map((edu) => (
                                <div key={edu.id} className="rounded-lg border border-[#192536] bg-[#091018] p-2">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="truncate text-xs font-bold text-[#F8FAFC]">{edu.title}</p>
                                    <span className="shrink-0 font-mono text-[9px] text-[#38F28D]">
                                      {edu.start.slice(0, 4)}–{edu.end.slice(0, 4)}
                                    </span>
                                  </div>
                                  <p className="mt-0.5 truncate text-[10px] text-[#94A3B8]">
                                    {edu.institution}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#1E2A3B] bg-[#0E1622] p-2.5">
                            <button
                              type="button"
                              onClick={() => selectCartridge('open-source')}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#38F28D]/40 bg-[#0F261D] px-2.5 py-1.5 font-mono text-[10px] font-semibold text-[#38F28D] transition hover:bg-[#38F28D] hover:text-[#07150E]"
                            >
                              <GitPullRequest className="h-3 w-3" aria-hidden="true" />
                              <span>04:OPEN-SRC ({taxonomy.openSource.length})</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => selectCartridge('research')}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#38BDF8]/40 bg-[#0F2233] px-2.5 py-1.5 font-mono text-[10px] font-semibold text-[#38BDF8] transition hover:bg-[#38BDF8] hover:text-[#07111A]"
                            >
                              <FlaskConical className="h-3 w-3" aria-hidden="true" />
                              <span>05:RESEARCH ({researchItems.length})</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* -------- CARTRIDGE 08: DEVLOG (ENGINEERING NOTES & BLOGS INSIDE IPS SCREEN) -------- */}
                  {activeCartridge === 'blogs' && (
                    <div data-cartridge-panel="blogs" className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1E2A3B] bg-[#0E1622] p-3">
                        <div className="flex items-center gap-2">
                          <FileCode2 className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
                          <div>
                            <h2 className="font-mono text-xs font-bold tracking-wider text-[#F8FAFC] uppercase">
                              ENGINEERING NOTES &amp; DEVLOG TERMINAL
                            </h2>
                            <p className="text-[11px] text-[#94A3B8]">
                              {cmsBlogs.length > 0
                                ? `Live CMS feed (${cmsBlogs.length} published notes) — readable directly inside the IPS console.`
                                : 'Architecture field logs, edge telemetry benchmarks, and quantum lab dispatches.'}
                            </p>
                          </div>
                        </div>
                        <Link
                          href={editionHref('/blogs')}
                          className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-[#38BDF8]/50 bg-[#102333] px-2.5 font-mono text-[10px] font-bold text-[#BAE6FD] transition hover:bg-[#38BDF8] hover:text-[#07111A]"
                        >
                          <span>Full /blogs</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      </div>

                      {cmsBlogs.length > 0 && cmsTags.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedBlogTag(null)}
                            className={cn(
                              'rounded-md border px-2 py-0.5 font-mono text-[10px] transition',
                              selectedBlogTag === null
                                ? 'border-[#38F28D] bg-[#10271F] text-[#38F28D]'
                                : 'border-[#1E2A3B] bg-[#0E1622] text-[#94A3B8] hover:text-white',
                            )}
                          >
                            ALL ({cmsBlogs.length})
                          </button>
                          {cmsTags.map((tag) => (
                            <button
                              key={tag.id}
                              type="button"
                              onClick={() => setSelectedBlogTag(tag.slug)}
                              className={cn(
                                'rounded-md border px-2 py-0.5 font-mono text-[10px] transition',
                                selectedBlogTag === tag.slug
                                  ? 'border-[#38BDF8] bg-[#0F2233] text-[#38BDF8]'
                                  : 'border-[#1E2A3B] bg-[#0E1622] text-[#94A3B8] hover:text-white',
                              )}
                            >
                              #{tag.name} ({tag.blogs_count})
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                        {/* Left Devlog Selector Rail */}
                        <div className="space-y-1.5 md:col-span-5">
                          {blogsLoading && cmsBlogs.length === 0 ? (
                            <div className="rounded-xl border border-[#1E2A3B] bg-[#0E1622] p-3 font-mono text-[11px] text-[#94A3B8]">
                              SYNCING DEVLOG FEED...
                            </div>
                          ) : (
                            devlogEntries.map((entry, idx) => {
                              const isSelected = idx === selectedDevlogIndex
                              return (
                                <button
                                  key={entry.id}
                                  type="button"
                                  onClick={() => setSelectedDevlogIndex(idx)}
                                  className={cn(
                                    'w-full rounded-xl border p-2.5 text-left transition-all',
                                    isSelected
                                      ? 'border-[#38F28D] bg-[#10261E] shadow-[0_0_12px_rgba(56,242,141,0.14)]'
                                      : 'border-[#1E2A3B] bg-[#0E1622] hover:border-[#334155]',
                                  )}
                                >
                                  <div className="flex items-center justify-between gap-2 font-mono text-[9px]">
                                    <span
                                      className={cn(
                                        'font-bold uppercase',
                                        isSelected ? 'text-[#38F28D]' : 'text-[#38BDF8]',
                                      )}
                                    >
                                      {entry.category}
                                    </span>
                                    <span className="text-[#64748B]">{entry.date}</span>
                                  </div>
                                  <p className="mt-1 line-clamp-2 text-xs font-bold leading-snug text-[#F8FAFC]">
                                    {entry.title}
                                  </p>
                                </button>
                              )
                            })
                          )}
                        </div>

                        {/* Right In-Console Article Reader */}
                        {activeDevlog && (
                          <article className="rounded-xl border border-[#223246] bg-[#0E1622] p-3.5 md:col-span-7">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1C2838] pb-2.5">
                              <div className="flex items-center gap-2 font-mono text-[10px]">
                                <span className="rounded border border-[#38F28D]/40 bg-[#0F261D] px-2 py-0.5 font-bold text-[#38F28D]">
                                  {activeDevlog.isCms ? 'CMS POST' : 'FIELD LOG'}
                                </span>
                                <span className="text-[#94A3B8]">{activeDevlog.date}</span>
                              </div>
                              {activeDevlog.slug && (
                                <Link
                                  href={editionHref(`/blogs/${activeDevlog.slug}`)}
                                  className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#38BDF8] hover:underline"
                                >
                                  <span>Open Reader</span>
                                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                </Link>
                              )}
                            </div>

                            <h3 className="mt-2.5 text-sm font-bold leading-snug text-[#F8FAFC] sm:text-base">
                              {activeDevlog.title}
                            </h3>
                            <p className="mt-1.5 text-xs font-medium text-[#38BDF8]">
                              {activeDevlog.summary}
                            </p>

                            <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#CBD5E1]">
                              {activeDevlog.body.map((para, i) => (
                                <p key={i}>{para}</p>
                              ))}
                            </div>

                            {activeDevlog.tags.length > 0 && (
                              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#1A2535] pt-2.5">
                                {activeDevlog.tags.map((t) => (
                                  <span
                                    key={t}
                                    className="inline-flex items-center gap-1 rounded border border-[#243245] bg-[#091018] px-2 py-0.5 font-mono text-[9px] text-[#94A3B8]"
                                  >
                                    <Tag className="h-2.5 w-2.5 text-[#38F28D]" aria-hidden="true" />
                                    {t}
                                  </span>
                                ))}
                              </div>
                            )}
                          </article>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Screen Status Footer */}
                <footer className="relative z-10 flex shrink-0 items-center justify-between gap-2 border-t border-[#192434] bg-[#0C121C] px-2.5 py-1 font-mono text-[9px] text-[#94A3B8] sm:px-3 sm:text-[10px]">
                  <span className="truncate">
                    ▲▼/◄► System · L1/R1 Cartridge · A Arch · X Case Study · B Back
                  </span>
                  <div className="flex shrink-0 items-center gap-2">
                    <BmcFooterSupport edition="gamepad-console" variant="compact-hud" />
                    <span className="hidden shrink-0 items-center gap-1.5 sm:inline-flex">
                      <Layers className="h-3 w-3 text-[#38F28D]" aria-hidden="true" />
                      <span
                        className={cn(pressedBtn ? 'font-bold text-[#38F28D]' : 'text-[#64748B]')}
                      >
                        {pressedBtn ? `INPUT:${pressedBtn}` : 'IPS 60Hz · 8 CARTRIDGES'}
                      </span>
                    </span>
                  </div>
                </footer>
              </main>
            </div>
          </div>

          {/* ================= SCULPTED RIGHT CONTROLLER GRIP ================= */}
          <aside
            aria-label="Right handheld action buttons"
            className="relative order-3 flex min-w-0 flex-col items-center justify-between gap-1 rounded-2xl border border-[#343E52] bg-gradient-to-bl from-[#232A38] via-[#1B212D] to-[#131822] p-1.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.11),inset_0_-3px_8px_rgba(0,0,0,0.55)] lg:gap-2.5 lg:rounded-r-[32px] lg:rounded-l-[18px] lg:p-3"
          >
            {/* Subtle ergonomic grip texture ribs (Desktop) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-1.5 hidden h-28 w-1 -translate-y-1/2 flex-col justify-between opacity-35 lg:flex"
            >
              {Array.from({ length: 8 }).map((_, i) => (
                <span key={i} className="h-[2px] w-full rounded-full bg-[#090C11]" />
              ))}
            </div>

            {/* Protruding Metallic R1 Shoulder Bumper */}
            <button
              type="button"
              data-pad-btn="R1"
              onClick={() => handlePadAction('R1')}
              aria-label="Next cartridge (R1)"
              className={cn(
                'group relative flex h-6 w-full items-center justify-between rounded-t-[14px] rounded-b-[6px] border-t-2 border-x border-b border-t-[#6E7E97] border-x-[#434F65] border-b-[#1A202D] bg-gradient-to-b from-[#49556B] via-[#313A4C] to-[#202735] px-2.5 font-mono text-[10px] font-extrabold tracking-widest text-[#F1F5F9] shadow-[0_3px_0_#0A0D13,0_5px_10px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.28)] transition-all hover:brightness-110 active:translate-y-[2px] active:shadow-[0_1px_0_#0A0D13] lg:-mt-1 lg:h-10 lg:rounded-t-[20px] lg:rounded-b-[8px] lg:px-3.5 lg:text-[11px]',
                pressedBtn === 'R1' &&
                  'translate-y-[2px] border-t-[#38F28D] text-[#38F28D] shadow-[0_1px_0_#0A0D13,0_0_14px_rgba(56,242,141,0.35)]',
              )}
            >
              <span className="text-[8px] font-semibold text-[#CBD5E1] group-hover:text-white lg:text-[9px]">
                CART ►
              </span>
              <span className="hidden h-2 w-8 rounded-full bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.16)_0_2px,transparent_2px_4px)] xl:inline-block" />
              <span>R1</span>
            </button>

            {/* Angled Laser-Etched Hardware Legend Plate (Desktop) */}
            <div className="hidden w-full grid-cols-2 gap-x-1.5 gap-y-1 rounded-lg border border-[#2B3548] bg-[#0B0F17] px-2 py-1.5 font-mono text-[8px] font-bold tracking-wider text-[#94A3B8] shadow-[inset_0_2px_6px_rgba(0,0,0,0.88)] lg:grid">
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF3B30] shadow-[0_0_5px_#FF3B30]" />
                {activeCartridge === 'benchmarks' ? 'A·RACE' : 'A·ARCH'}
              </span>
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8] shadow-[0_0_5px_#38BDF8]" />
                X·CASE
              </span>
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B] shadow-[0_0_5px_#F59E0B]" />
                B·HOME
              </span>
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#38F28D] shadow-[0_0_5px_#38F28D]" />
                Y·BENCH
              </span>
            </div>

            {/* Chunky 44px Glossy 3D Beveled Dome Buttons (A / B / X / Y) in Tight Tactile Diamond */}
            <div className="relative flex h-[92px] w-[92px] shrink-0 items-center justify-center rounded-full border border-[#2B3446] bg-[radial-gradient(circle_at_50%_55%,#090D14_0%,#141B27_100%)] shadow-[inset_0_5px_12px_rgba(0,0,0,0.92),0_1px_0_rgba(255,255,255,0.08)] lg:h-[146px] lg:w-[146px]">
              {/* Top Well: X (Cyan #38BDF8) */}
              <div className="absolute top-1 left-1/2 -translate-x-1/2 rounded-full bg-[#070A0F] p-[2.5px] shadow-[inset_0_2px_5px_rgba(0,0,0,0.95)] lg:top-1.5">
                <button
                  type="button"
                  data-pad-btn="X"
                  onClick={() => handlePadAction('X')}
                  aria-label="X button — Open Case Study"
                  className={cn(
                    'relative flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border border-[#BAE6FD]/80 bg-gradient-to-b from-[#67D5FF] via-[#38BDF8] to-[#0284C7] font-mono text-[11px] font-black text-[#04141F] shadow-[0_3px_0_#073552,0_5px_12px_rgba(56,189,248,0.32)] transition-all hover:brightness-110 active:translate-y-[2px] active:shadow-[0_1px_0_#073552] lg:h-[44px] lg:w-[44px] lg:text-sm',
                    'after:pointer-events-none after:absolute after:top-[3px] after:left-[18%] after:h-[34%] after:w-[64%] after:rounded-full after:bg-gradient-to-b after:from-white/55 after:to-transparent',
                    pressedBtn === 'X' &&
                      'translate-y-[2px] scale-95 shadow-[0_1px_0_#073552,0_0_18px_rgba(56,189,248,0.75)]',
                  )}
                >
                  <span className="relative z-10 drop-shadow-[0_1px_0_rgba(255,255,255,0.45)]">X</span>
                </button>
              </div>

              {/* Left Well: Y (Phosphor #38F28D) */}
              <div className="absolute top-1/2 left-1 -translate-y-1/2 rounded-full bg-[#070A0F] p-[2.5px] shadow-[inset_0_2px_5px_rgba(0,0,0,0.95)] lg:left-1.5">
                <button
                  type="button"
                  data-pad-btn="Y"
                  onClick={() => handlePadAction('Y')}
                  aria-label="Y button — Open Raw Benchmarks"
                  className={cn(
                    'relative flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border border-[#BBF7D0]/80 bg-gradient-to-b from-[#6EF9AE] via-[#38F28D] to-[#15803D] font-mono text-[11px] font-black text-[#041A0E] shadow-[0_3px_0_#094320,0_5px_12px_rgba(56,242,141,0.32)] transition-all hover:brightness-110 active:translate-y-[2px] active:shadow-[0_1px_0_#094320] lg:h-[44px] lg:w-[44px] lg:text-sm',
                    'after:pointer-events-none after:absolute after:top-[3px] after:left-[18%] after:h-[34%] after:w-[64%] after:rounded-full after:bg-gradient-to-b after:from-white/55 after:to-transparent',
                    pressedBtn === 'Y' &&
                      'translate-y-[2px] scale-95 shadow-[0_1px_0_#094320,0_0_18px_rgba(56,242,141,0.75)]',
                  )}
                >
                  <span className="relative z-10 drop-shadow-[0_1px_0_rgba(255,255,255,0.45)]">Y</span>
                </button>
              </div>

              {/* Right Well: A (Crimson #FF3B30) */}
              <div className="absolute top-1/2 right-1 -translate-y-1/2 rounded-full bg-[#070A0F] p-[2.5px] shadow-[inset_0_2px_5px_rgba(0,0,0,0.95)] lg:right-1.5">
                <button
                  type="button"
                  data-pad-btn="A"
                  onClick={() => handlePadAction('A')}
                  aria-label={
                    activeCartridge === 'benchmarks'
                      ? 'A button — Launch 75ms Latency Race'
                      : 'A button — Open Architecture Drawer'
                  }
                  className={cn(
                    'relative flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border border-[#FECACA]/75 bg-gradient-to-b from-[#FF6E66] via-[#FF3B30] to-[#B91C1C] font-mono text-[11px] font-black text-white shadow-[0_3px_0_#66100B,0_5px_14px_rgba(255,59,48,0.42)] transition-all hover:brightness-110 active:translate-y-[2px] active:shadow-[0_1px_0_#66100B] lg:h-[44px] lg:w-[44px] lg:text-sm',
                    'after:pointer-events-none after:absolute after:top-[3px] after:left-[18%] after:h-[34%] after:w-[64%] after:rounded-full after:bg-gradient-to-b after:from-white/50 after:to-transparent',
                    pressedBtn === 'A' &&
                      'translate-y-[2px] scale-95 shadow-[0_1px_0_#66100B,0_0_20px_rgba(255,59,48,0.8)]',
                  )}
                >
                  <span className="relative z-10 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">A</span>
                </button>
              </div>

              {/* Bottom Well: B (Amber #F59E0B) */}
              <div className="absolute bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-[#070A0F] p-[2.5px] shadow-[inset_0_2px_5px_rgba(0,0,0,0.95)] lg:bottom-1.5">
                <button
                  type="button"
                  data-pad-btn="B"
                  onClick={() => handlePadAction('B')}
                  aria-label="B button — Return to Systems cartridge"
                  className={cn(
                    'relative flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border border-[#FEF08A]/80 bg-gradient-to-b from-[#FCD34D] via-[#F59E0B] to-[#B45309] font-mono text-[11px] font-black text-[#1E1102] shadow-[0_3px_0_#593400,0_5px_12px_rgba(245,158,11,0.34)] transition-all hover:brightness-110 active:translate-y-[2px] active:shadow-[0_1px_0_#593400] lg:h-[44px] lg:w-[44px] lg:text-sm',
                    'after:pointer-events-none after:absolute after:top-[3px] after:left-[18%] after:h-[34%] after:w-[64%] after:rounded-full after:bg-gradient-to-b after:from-white/55 after:to-transparent',
                    pressedBtn === 'B' &&
                      'translate-y-[2px] scale-95 shadow-[0_1px_0_#593400,0_0_18px_rgba(245,158,11,0.75)]',
                  )}
                >
                  <span className="relative z-10 drop-shadow-[0_1px_0_rgba(255,255,255,0.4)]">B</span>
                </button>
              </div>
            </div>

            {/* Machined Diagonal Speaker Slits (Desktop) */}
            <div
              aria-hidden="true"
              className="hidden flex-col items-center gap-1.5 py-0.5 lg:flex"
            >
              <div className="flex items-center gap-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <span
                    key={i}
                    className="h-7 w-[6px] -rotate-[22deg] rounded-full border-b border-[#3F4B61]/70 bg-[#070A0F] shadow-[inset_0_2px_3px_rgba(0,0,0,0.95)]"
                  />
                ))}
              </div>
              <span className="font-mono text-[8px] font-semibold tracking-[0.22em] text-[#64748B] uppercase">
                STEREO DAC · 24-BIT
              </span>
            </div>

            {/* Tactile START Pill in Recessed Elastomer Trough */}
            <div className="flex w-full flex-col items-center gap-1">
              <div className="w-full max-w-[118px] rounded-full bg-[#0A0E15] p-[2px] shadow-[inset_0_2px_4px_rgba(0,0,0,0.9)]">
                <button
                  type="button"
                  data-pad-btn="START"
                  onClick={() => handlePadAction('START')}
                  aria-label="Start — Open Architecture Drawer"
                  className={cn(
                    'flex h-5 w-full items-center justify-center rounded-full border border-[#434F66] bg-gradient-to-b from-[#333D4F] to-[#202735] font-mono text-[9px] font-bold tracking-[0.2em] text-[#CBD5E1] shadow-[0_2px_0_#090C11,inset_0_1px_0_rgba(255,255,255,0.18)] transition-all hover:text-white active:translate-y-[1px] lg:h-6.5',
                    pressedBtn === 'START' &&
                      'translate-y-[1px] border-[#FF3B30] text-[#FF3B30]',
                  )}
                >
                  START
                </button>
              </div>
              <span className="hidden font-mono text-[8px] tracking-[0.18em] text-[#64748B] uppercase lg:inline">
                OPEN ARCH
              </span>
            </div>
          </aside>
        </div>

        {/* Bottom Corner Torx Screws & Laser-Etched Chassis Legend (Desktop) */}
        <div
          aria-hidden="true"
          className="mt-1.5 hidden shrink-0 items-center justify-between px-2 lg:flex"
        >
          <TorxScrew />
          <span className="font-mono text-[9px] tracking-[0.24em] text-[#5B6982] uppercase">
            SOUALA-BOY SP · ZERO-SCROLL TACTILE HARDWARE · Q/E CARTRIDGE · ARROWS MOVE · Z/X INSPECT
          </span>
          <TorxScrew />
        </div>
      </div>
    </div>
  )
}
