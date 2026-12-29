'use client'

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import Link from 'next/link'
import {
  Activity,
  ArrowUpRight,
  Atom,
  BookOpen,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  ExternalLink,
  FileText,
  Film,
  Gauge,
  GitPullRequest,
  GraduationCap,
  Hexagon,
  Layers,
  LayoutGrid,
  Maximize2,
  Minus,
  Network,
  Play,
  Plus,
  RotateCcw,
  Server,
  Sparkles,
  X,
  Zap,
} from 'lucide-react'
import type { ProjectData } from '@/lib/api'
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
import { cn } from '@/lib/utils'

type SpatialZoneId =
  | 'work'
  | 'benchmarks'
  | 'career'
  | 'open-source'
  | 'research'
  | 'education'

interface ZoneConfig {
  id: SpatialZoneId
  label: string
  shortLabel: string
  code: string
  x: number
  y: number
  accent: string
}

const CANVAS_W = 3400
const CANVAS_H = 2200
const ORIGIN_X = 1700
const ORIGIN_Y = 1100
const MIN_ZOOM = 0.35
const MAX_ZOOM = 1.35
const DESKTOP_DEFAULT_ZOOM = 0.88
const FIT_ALL_ZOOM = 0.39
const MOBILE_DEFAULT_ZOOM = 0.52

const SPATIAL_ZONES: readonly ZoneConfig[] = [
  {
    id: 'work',
    label: 'Systems',
    shortLabel: 'Systems',
    code: 'Z-01 · ORIGIN',
    x: 1700,
    y: 1100,
    accent: '#38BDF8',
  },
  {
    id: 'benchmarks',
    label: '75ms Rig',
    shortLabel: '75ms Rig',
    code: 'Z-02 · TELEMETRY',
    x: 2960,
    y: 420,
    accent: '#34D399',
  },
  {
    id: 'career',
    label: 'Career',
    shortLabel: 'Career',
    code: 'Z-03 · PINBOARD',
    x: 440,
    y: 420,
    accent: '#F59E0B',
  },
  {
    id: 'open-source',
    label: 'Open Source',
    shortLabel: 'OSS',
    code: 'Z-04 · SCHEMATICS',
    x: 2960,
    y: 1780,
    accent: '#38BDF8',
  },
  {
    id: 'research',
    label: 'Research',
    shortLabel: 'Research',
    code: 'Z-05 · QUANTUM',
    x: 440,
    y: 1780,
    accent: '#A78BFA',
  },
  {
    id: 'education',
    label: 'Education',
    shortLabel: 'Edu',
    code: 'Z-06 · ARCHIVE',
    x: 1700,
    y: 1920,
    accent: '#F59E0B',
  },
] as const

const ZONE_MAP: Record<SpatialZoneId, ZoneConfig> = {
  work: SPATIAL_ZONES[0],
  benchmarks: SPATIAL_ZONES[1],
  career: SPATIAL_ZONES[2],
  'open-source': SPATIAL_ZONES[3],
  research: SPATIAL_ZONES[4],
  education: SPATIAL_ZONES[5],
}

const DEFAULT_LIVE_APPS: Array<{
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

// Architectural plate geometry for Center Specimen + 14 Surrounding Acetate Cards
const CENTER_PLATE = {
  x: 1430,
  y: 860,
  w: 540,
  h: 480,
}

const CENTER_PLATE_EXPANDED = {
  x: 1280,
  y: 810,
  w: 840,
  h: 580,
}

const WORK_ZONE_LEFT = 1120
const WORK_ZONE_TOP = 810
const WORK_ZONE_W = 1160
const WORK_ZONE_H = 580

const ACETATE_CARD_W = 216
const ACETATE_CARD_H = 64
const ACETATE_GAP = 12
const LEFT_COL_X = WORK_ZONE_LEFT
const RIGHT_COL_X = 2064

const FIDUCIAL_POINTS: Array<{ x: number; y: number; label?: string }> = [
  { x: 110, y: 110, label: 'A1' },
  { x: 1150, y: 110, label: 'B1' },
  { x: 2250, y: 110, label: 'C1' },
  { x: 3290, y: 110, label: 'D1' },
  { x: 110, y: 1100, label: 'A2' },
  { x: 3290, y: 1100, label: 'D2' },
  { x: 110, y: 2090, label: 'A3' },
  { x: 1150, y: 2090, label: 'B3' },
  { x: 2250, y: 2090, label: 'C3' },
  { x: 3290, y: 2090, label: 'D3' },
]

const MACRO_TRUNKS: Array<{
  zone: SpatialZoneId
  path: string
  nodeX: number
  nodeY: number
  label: string
  labelX: number
  labelY: number
  accent: string
  pulseDur: string
}> = [
  {
    zone: 'career',
    path: 'M 1500 860 L 1500 775 L 830 775 L 830 420 L 700 420',
    nodeX: 700,
    nodeY: 420,
    label: '◄── Z-03 CAREER HQ',
    labelX: 1175,
    labelY: 775,
    accent: '#F59E0B',
    pulseDur: '4.2s',
  },
  {
    zone: 'benchmarks',
    path: 'M 1900 860 L 1900 775 L 2570 775 L 2570 420 L 2690 420',
    nodeX: 2690,
    nodeY: 420,
    label: '──► Z-02 75MS RIG',
    labelX: 2225,
    labelY: 775,
    accent: '#34D399',
    pulseDur: '3.6s',
  },
  {
    zone: 'research',
    path: 'M 1500 1340 L 1500 1420 L 830 1420 L 830 1780 L 700 1780',
    nodeX: 700,
    nodeY: 1780,
    label: '◄── Z-05 QUANTUM LAB',
    labelX: 1175,
    labelY: 1420,
    accent: '#A78BFA',
    pulseDur: '4.6s',
  },
  {
    zone: 'open-source',
    path: 'M 1900 1340 L 1900 1420 L 2570 1420 L 2570 1780 L 2690 1780',
    nodeX: 2690,
    nodeY: 1780,
    label: '──► Z-04 OPEN SOURCE',
    labelX: 2145,
    labelY: 1420,
    accent: '#38BDF8',
    pulseDur: '4.0s',
  },
  {
    zone: 'education',
    path: 'M 1700 1340 L 1700 1750',
    nodeX: 1700,
    nodeY: 1750,
    label: '▼ Z-06 EDUCATION',
    labelX: 1700,
    labelY: 1455,
    accent: '#F59E0B',
    pulseDur: '3.1s',
  },
]

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val))
}

function isSpatialZoneId(raw: string): raw is SpatialZoneId {
  return (
    raw === 'work' ||
    raw === 'benchmarks' ||
    raw === 'career' ||
    raw === 'open-source' ||
    raw === 'research' ||
    raw === 'education'
  )
}

function clampPan(
  panX: number,
  panY: number,
  zoom: number,
  vpW: number,
  vpH: number,
): { panX: number; panY: number } {
  const minPanX = vpW * 0.5 - (CANVAS_W - 140) * zoom
  const maxPanX = vpW * 0.5 - 140 * zoom
  const minPanY = vpH * 0.5 - (CANVAS_H - 140) * zoom
  const maxPanY = vpH * 0.5 - 140 * zoom
  return {
    panX: clamp(panX, Math.min(minPanX, maxPanX), Math.max(minPanX, maxPanX)),
    panY: clamp(panY, Math.min(minPanY, maxPanY), Math.max(minPanY, maxPanY)),
  }
}

function getProjectLatency(project: ProjectData, latencyMap: Record<string, number>): number | null {
  if (project.slug && latencyMap[project.slug] && latencyMap[project.slug] > 0) {
    return Math.round(latencyMap[project.slug])
  }
  const metric = project.metrics?.find((m) => /ms/i.test(m.unit ?? '') || /latency|response/i.test(m.label))
  if (metric) {
    const parsed = Number.parseFloat(metric.value)
    if (Number.isFinite(parsed) && parsed > 0) return Math.round(parsed)
  }
  return null
}

function formatDateRange(start: string, end: string | null): string {
  return `${start} — ${end || 'Present'}`
}

export function Edition11LightTableCanvas({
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
  const viewportRef = useRef<HTMLDivElement>(null)

  const [viewport, setViewport] = useState<{ width: number; height: number }>({
    width: 1366,
    height: 768,
  })
  const [camera, setCamera] = useState<{ panX: number; panY: number; zoom: number }>(() => ({
    panX: 1366 / 2 - ORIGIN_X * DESKTOP_DEFAULT_ZOOM,
    panY: 768 / 2 - ORIGIN_Y * DESKTOP_DEFAULT_ZOOM,
    zoom: DESKTOP_DEFAULT_ZOOM,
  }))
  const [isGliding, setIsGliding] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [activeZone, setActiveZone] = useState<SpatialZoneId>('work')
  const [activeProjectIndex, setActiveProjectIndex] = useState(0)
  const [blueprintExpanded, setBlueprintExpanded] = useState(false)
  const [selectedExpId, setSelectedExpId] = useState<number | null>(
    experiences[0]?.id ?? null,
  )
  const [mobileQuickCardOpen, setMobileQuickCardOpen] = useState(false)

  // Benchmarks race animation state
  const [raceRun, setRaceRun] = useState(1)
  const [raceActive, setRaceActive] = useState(true)

  const dragRef = useRef<{
    tracking: boolean
    dragging: boolean
    pointerId: number
    startX: number
    startY: number
    originPanX: number
    originPanY: number
  }>({
    tracking: false,
    dragging: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    originPanX: 0,
    originPanY: 0,
  })

  const cameraRef = useRef(camera)
  cameraRef.current = camera
  const viewportSizeRef = useRef(viewport)
  viewportSizeRef.current = viewport

  const {
    openSource,
    openSourceWeb,
    openSourceQuantum,
    researchPapers,
    researchCredentials,
  } = useMemo(() => splitPortfolioTaxonomy(publications), [publications])

  const benchApps = useMemo(() => {
    const raw =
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
        : DEFAULT_LIVE_APPS.map((a) => {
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
    return [...raw].sort((a, b) => a.ms - b.ms).slice(0, 12)
  }, [liveApps])

  const fastestMs = benchApps[0]?.ms ?? 75
  const maxAppMs = Math.max(260, ...benchApps.map((a) => a.ms))
  const reqPerSec = Math.round(stressReport?.requestsPerSecond ?? 408)

  const safeProjectIndex = projects.length > 0 ? clamp(activeProjectIndex, 0, projects.length - 1) : 0
  const activeProject = projects[safeProjectIndex] ?? null

  const activeExperience = useMemo(() => {
    return experiences.find((e) => e.id === selectedExpId) ?? experiences[0] ?? null
  }, [experiences, selectedExpId])

  // Compute deterministic coordinates for all surrounding acetate system cards (left & right columns)
  const acetateNodes = useMemo(() => {
    const half = Math.ceil(projects.length / 2)
    const leftCount = half
    const rightCount = Math.max(0, projects.length - half)

    const leftTotalH = leftCount * ACETATE_CARD_H + Math.max(0, leftCount - 1) * ACETATE_GAP
    const rightTotalH = rightCount * ACETATE_CARD_H + Math.max(0, rightCount - 1) * ACETATE_GAP
    const leftStartY = Math.round(ORIGIN_Y - leftTotalH / 2)
    const rightStartY = Math.round(ORIGIN_Y - rightTotalH / 2)

    return projects.map((project, idx) => {
      const isLeft = idx < half
      const colIndex = isLeft ? idx : idx - half
      const x = isLeft ? LEFT_COL_X : RIGHT_COL_X
      const y = (isLeft ? leftStartY : rightStartY) + colIndex * (ACETATE_CARD_H + ACETATE_GAP)

      const startX = isLeft ? x + ACETATE_CARD_W : x
      const startY = y + ACETATE_CARD_H / 2

      const endX = isLeft ? CENTER_PLATE.x : CENTER_PLATE.x + CENTER_PLATE.w
      const colSize = isLeft ? leftCount : rightCount
      const portSpan = CENTER_PLATE.h - 120
      const endY =
        colSize > 1
          ? Math.round(CENTER_PLATE.y + 60 + (colIndex / (colSize - 1)) * portSpan)
          : ORIGIN_Y

      const midX = isLeft
        ? CENTER_PLATE.x - 28 - Math.abs(colIndex - (colSize - 1) / 2) * 7
        : CENTER_PLATE.x + CENTER_PLATE.w + 28 + Math.abs(colIndex - (colSize - 1) / 2) * 7

      const wirePath = `M ${startX} ${startY} L ${midX} ${startY} L ${midX} ${endY} L ${endX} ${endY}`

      return {
        project,
        index: idx,
        side: isLeft ? ('left' as const) : ('right' as const),
        x,
        y,
        startX,
        startY,
        endX,
        endY,
        wirePath,
        latencyMs: getProjectLatency(project, latencyMap),
      }
    })
  }, [projects, latencyMap])

  const glideToCoords = useCallback(
    (vx: number, vy: number, targetZoom?: number, smooth = true) => {
      const vp = viewportSizeRef.current
      const z = clamp(targetZoom ?? cameraRef.current.zoom, MIN_ZOOM, MAX_ZOOM)
      const rawPanX = vp.width / 2 - vx * z
      const rawPanY = vp.height / 2 - vy * z
      const clamped = clampPan(rawPanX, rawPanY, z, vp.width, vp.height)
      setIsGliding(smooth)
      setCamera({ panX: clamped.panX, panY: clamped.panY, zoom: z })
    },
    [],
  )

  const glideToZone = useCallback(
    (
      zone: SpatialZoneId,
      options?: { smooth?: boolean; updateHash?: boolean; openMobileCard?: boolean; zoom?: number },
    ) => {
      const cfg = ZONE_MAP[zone]
      if (!cfg) return
      setActiveZone(zone)
      const vp = viewportSizeRef.current
      const isMobile = vp.width < 768
      const desiredZoom =
        options?.zoom ??
        (isMobile
          ? MOBILE_DEFAULT_ZOOM
          : Math.max(DESKTOP_DEFAULT_ZOOM, Math.min(1.02, cameraRef.current.zoom)))
      glideToCoords(cfg.x, cfg.y, desiredZoom, options?.smooth ?? true)

      if (options?.updateHash !== false && typeof window !== 'undefined') {
        const nextHash = `#${zone}`
        if (window.location.hash !== nextHash) {
          window.history.replaceState(null, '', nextHash)
        }
      }
      if (options?.openMobileCard && isMobile) {
        setMobileQuickCardOpen(true)
      }
    },
    [glideToCoords],
  )

  const zoomAtPoint = useCallback((nextZoomRaw: number, pivotX: number, pivotY: number, smooth = false) => {
    const vp = viewportSizeRef.current
    const prev = cameraRef.current
    const nextZoom = clamp(nextZoomRaw, MIN_ZOOM, MAX_ZOOM)
    if (Math.abs(nextZoom - prev.zoom) < 0.0005) return

    const vx = (pivotX - prev.panX) / prev.zoom
    const vy = (pivotY - prev.panY) / prev.zoom
    const rawPanX = pivotX - vx * nextZoom
    const rawPanY = pivotY - vy * nextZoom
    const clamped = clampPan(rawPanX, rawPanY, nextZoom, vp.width, vp.height)

    setIsGliding(smooth)
    setCamera({ panX: clamped.panX, panY: clamped.panY, zoom: nextZoom })
  }, [])

  const handleResetView = useCallback(() => {
    const vp = viewportSizeRef.current
    const defaultZoom = vp.width < 768 ? MOBILE_DEFAULT_ZOOM : DESKTOP_DEFAULT_ZOOM
    setActiveZone('work')
    glideToCoords(ZONE_MAP.work.x, ZONE_MAP.work.y, defaultZoom, true)
    if (typeof window !== 'undefined' && window.location.hash !== '#work') {
      window.history.replaceState(null, '', '#work')
    }
  }, [glideToCoords])

  const handleFitAll = useCallback(() => {
    const isCurrentlyFitAll = Math.abs(cameraRef.current.zoom - FIT_ALL_ZOOM) < 0.03
    if (isCurrentlyFitAll) {
      handleResetView()
      return
    }
    setBlueprintExpanded(false)
    setActiveZone('work')
    glideToCoords(ORIGIN_X, ORIGIN_Y, FIT_ALL_ZOOM, true)
  }, [glideToCoords, handleResetView])

  // Initial viewport measurement, hash sync, and resize handling
  useEffect(() => {
    const measureAndInit = () => {
      const rect = viewportRef.current?.getBoundingClientRect()
      const w = Math.round(rect?.width || window.innerWidth || 1366)
      const h = Math.round(rect?.height || window.innerHeight || 768)
      viewportSizeRef.current = { width: w, height: h }
      setViewport({ width: w, height: h })

      const isMobile = w < 768
      const initZoom = isMobile ? MOBILE_DEFAULT_ZOOM : DESKTOP_DEFAULT_ZOOM
      const hashZone = window.location.hash.replace(/^#/, '')
      const startZone: SpatialZoneId = isSpatialZoneId(hashZone) ? hashZone : 'work'
      const cfg = ZONE_MAP[startZone]
      const clamped = clampPan(w / 2 - cfg.x * initZoom, h / 2 - cfg.y * initZoom, initZoom, w, h)

      setActiveZone(startZone)
      setIsGliding(false)
      setCamera({ panX: clamped.panX, panY: clamped.panY, zoom: initZoom })
    }

    measureAndInit()

    const handleResize = () => {
      const rect = viewportRef.current?.getBoundingClientRect()
      const w = Math.round(rect?.width || window.innerWidth || 1366)
      const h = Math.round(rect?.height || window.innerHeight || 768)
      const prevVp = viewportSizeRef.current
      const prevCam = cameraRef.current
      const centerVx = (prevVp.width / 2 - prevCam.panX) / prevCam.zoom
      const centerVy = (prevVp.height / 2 - prevCam.panY) / prevCam.zoom

      viewportSizeRef.current = { width: w, height: h }
      setViewport({ width: w, height: h })

      const clamped = clampPan(
        w / 2 - centerVx * prevCam.zoom,
        h / 2 - centerVy * prevCam.zoom,
        prevCam.zoom,
        w,
        h,
      )
      setIsGliding(false)
      setCamera({ panX: clamped.panX, panY: clamped.panY, zoom: prevCam.zoom })
    }

    const handleHashChange = () => {
      const hashZone = window.location.hash.replace(/^#/, '')
      if (isSpatialZoneId(hashZone)) {
        glideToZone(hashZone, { smooth: true, updateHash: false })
      }
    }

    window.addEventListener('resize', handleResize)
    window.addEventListener('hashchange', handleHashChange)
    return () => {
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('hashchange', handleHashChange)
    }
  }, [glideToZone])

  // Non-passive wheel listener for smooth pointer-anchored zoom without browser scroll
  useEffect(() => {
    const el = viewportRef.current
    if (!el) return

    const onWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null
      if (target?.closest('[data-scrollable-card="true"]')) {
        return
      }
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      const pivotX = e.clientX - rect.left
      const pivotY = e.clientY - rect.top
      const deltaFactor = e.deltaMode === 1 ? e.deltaY * 18 : e.deltaY
      const nextZoom = cameraRef.current.zoom * Math.exp(-deltaFactor * 0.0011)
      zoomAtPoint(nextZoom, pivotX, pivotY, false)
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [zoomAtPoint])

  // Keyboard shortcuts for fast light-table navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.metaKey || e.ctrlKey || e.altKey) return

      if (e.key === '+' || e.key === '=') {
        e.preventDefault()
        zoomAtPoint(
          cameraRef.current.zoom + 0.12,
          viewportSizeRef.current.width / 2,
          viewportSizeRef.current.height / 2,
          true,
        )
      } else if (e.key === '-') {
        e.preventDefault()
        zoomAtPoint(
          cameraRef.current.zoom - 0.12,
          viewportSizeRef.current.width / 2,
          viewportSizeRef.current.height / 2,
          true,
        )
      } else if (e.key === '0') {
        e.preventDefault()
        handleResetView()
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault()
        handleFitAll()
      } else if (e.key === '[' && projects.length > 0) {
        setActiveProjectIndex((idx) => (idx - 1 + projects.length) % projects.length)
      } else if (e.key === ']' && projects.length > 0) {
        setActiveProjectIndex((idx) => (idx + 1) % projects.length)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleFitAll, handleResetView, projects.length, zoomAtPoint])

  // Trigger replay race transition cleanly
  const triggerRaceReplay = useCallback(() => {
    setRaceActive(false)
    setRaceRun((r) => r + 1)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setRaceActive(true)
      })
    })
  }, [])

  // Pointer drag handlers for 60 FPS panning
  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    const target = e.target as HTMLElement | null
    if (
      target?.closest('[data-hud="true"]') ||
      target?.closest('button, a, input, video, [data-no-pan="true"]')
    ) {
      return
    }

    dragRef.current = {
      tracking: true,
      dragging: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originPanX: cameraRef.current.panX,
      originPanY: cameraRef.current.panY,
    }
  }

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current
    if (!d.tracking || d.pointerId !== e.pointerId) return

    const dx = e.clientX - d.startX
    const dy = e.clientY - d.startY

    if (!d.dragging) {
      if (Math.hypot(dx, dy) < 3) return
      d.dragging = true
      setIsDragging(true)
      setIsGliding(false)
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        // Ignore capture edge cases on synthetic events
      }
    }

    const vp = viewportSizeRef.current
    const z = cameraRef.current.zoom
    const clamped = clampPan(d.originPanX + dx, d.originPanY + dy, z, vp.width, vp.height)
    setCamera((prev) => ({
      ...prev,
      panX: clamped.panX,
      panY: clamped.panY,
    }))
  }

  const finishDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current
    if (!d.tracking || d.pointerId !== e.pointerId) return
    const wasDragging = d.dragging
    d.tracking = false
    d.dragging = false
    d.pointerId = -1
    if (wasDragging) {
      setIsDragging(false)
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId)
        }
      } catch {
        // Safe cleanup
      }

      // Snap active zone indicator to whichever cluster is closest to viewport center
      const vp = viewportSizeRef.current
      const c = cameraRef.current
      const cx = (vp.width / 2 - c.panX) / c.zoom
      const cy = (vp.height / 2 - c.panY) / c.zoom
      let nearest: SpatialZoneId = activeZone
      let minDist = Infinity
      for (const z of SPATIAL_ZONES) {
        const dist = Math.hypot(cx - z.x, cy - z.y)
        if (dist < minDist) {
          minDist = dist
          nearest = z.id
        }
      }
      setActiveZone(nearest)
    }
  }

  // Mini-map click-to-pan handler
  const handleMinimapClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const relX = clamp((e.clientX - rect.left) / rect.width, 0.05, 0.95)
    const relY = clamp((e.clientY - rect.top) / rect.height, 0.05, 0.95)
    const targetVx = relX * CANVAS_W
    const targetVy = relY * CANVAS_H

    let nearest: SpatialZoneId = activeZone
    let minDist = Infinity
    for (const z of SPATIAL_ZONES) {
      const dist = Math.hypot(targetVx - z.x, targetVy - z.y)
      if (dist < minDist) {
        minDist = dist
        nearest = z.id
      }
    }
    setActiveZone(nearest)
    glideToCoords(targetVx, targetVy, undefined, true)
  }

  // Derived live virtual camera center & mini-map viewport rectangle
  const centerVx = Math.round((viewport.width / 2 - camera.panX) / camera.zoom)
  const centerVy = Math.round((viewport.height / 2 - camera.panY) / camera.zoom)
  const zoomPct = Math.round(camera.zoom * 100)
  const isFitAll = Math.abs(camera.zoom - FIT_ALL_ZOOM) < 0.03

  const vpLeftPct = clamp((-camera.panX / camera.zoom / CANVAS_W) * 100, 0, 96)
  const vpTopPct = clamp((-camera.panY / camera.zoom / CANVAS_H) * 100, 0, 94)
  const vpWidthPct = clamp((viewport.width / camera.zoom / CANVAS_W) * 100, 8, 100 - vpLeftPct)
  const vpHeightPct = clamp((viewport.height / camera.zoom / CANVAS_H) * 100, 8, 100 - vpTopPct)

  const raceRows = useMemo(
    () => [
      {
        id: 'autohub',
        label: `${fastestMs}ms AutoHub`,
        sub: 'Live Dokploy production median',
        ms: fastestMs,
        targetPct: Math.max(9, Math.round((fastestMs / 1400) * 100)),
        durationMs: 240,
        barClass: 'bg-gradient-to-r from-[#38BDF8] to-[#34D399] shadow-[0_0_12px_rgba(56,189,248,0.6)]',
        valueClass: 'text-[#38BDF8]',
      },
      {
        id: 'blink',
        label: '400ms Human Blink',
        sub: 'Natural perception threshold',
        ms: 400,
        targetPct: Math.round((400 / 1400) * 100),
        durationMs: 650,
        barClass: 'bg-[#F59E0B]/75',
        valueClass: 'text-[#F59E0B]',
      },
      {
        id: 'typical',
        label: '1,400ms Typical App',
        sub: 'Standard unoptimized web stack',
        ms: 1400,
        targetPct: 100,
        durationMs: 1250,
        barClass: 'bg-[#475569]/75',
        valueClass: 'text-[#94A3B8]',
      },
    ],
    [fastestMs],
  )

  const activeLatencyMs = activeProject ? getProjectLatency(activeProject, latencyMap) : null

  return (
    <div
      ref={viewportRef}
      data-light-table="true"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      className={cn(
        'relative h-dvh w-screen overflow-hidden select-none bg-[#0D131A] text-[#E2E8F0] touch-none',
        isDragging ? 'cursor-grabbing' : 'cursor-grab',
      )}
    >
      {/* Backlit ambient illumination behind drafting glass */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 72% 64% at 50% 50%, rgba(56,189,248,0.11) 0%, rgba(21,31,43,0.45) 52%, rgba(7,11,16,0.94) 100%)',
        }}
      />

      {/* FLOATING TOP COMPASS & 6 SPATIAL ZONE BEACONS BAR */}
      <header
        data-hud="true"
        className="pointer-events-none absolute inset-x-3 top-3 z-30 flex flex-wrap items-center justify-between gap-1.5 lg:flex-nowrap lg:gap-2"
      >
        {/* Left: Illuminated crosshair brand mark + live (X, Y, Zoom%) readout */}
        <div className="pointer-events-auto order-1 flex items-center gap-2 rounded-xl border border-[#26374B] bg-[#101822]/90 px-2 py-1 shadow-[0_10px_28px_rgba(0,0,0,0.45)] backdrop-blur-md sm:gap-2.5 sm:px-3 sm:py-1.5">
          <span
            className="relative flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[#38BDF8]/40 bg-[#0D1622] text-[#38BDF8] sm:h-6 sm:w-6"
            aria-hidden="true"
          >
            <Crosshair className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span className="absolute h-1 w-1 rounded-full bg-[#F59E0B] shadow-[0_0_6px_#F59E0B]" />
          </span>
          <div className="flex flex-col leading-none">
            <span className="font-mono text-[10px] font-bold tracking-[0.1em] text-[#F1F5F9] sm:text-[11px] sm:tracking-[0.14em]">
              SOUALA LIGHT-TABLE
            </span>
            <span className="mt-1 font-mono text-[9px] tabular-nums text-[#8CA2B8] sm:text-[10px]">
              X:{String(centerVx).padStart(4, '0')} Y:{String(centerVy).padStart(4, '0')} ·{' '}
              <span className="text-[#38BDF8]">{zoomPct}%</span>
            </span>
          </div>
        </div>

        {/* Center (Desktop) / Row 2 (Mobile): Single unified 6 Spatial Zone Beacons nav */}
        <nav
          aria-label="Spatial blueprint zones"
          className="pointer-events-auto order-3 grid w-full grid-cols-3 gap-1 rounded-xl border border-[#26374B] bg-[#101822]/92 p-1 shadow-[0_10px_28px_rgba(0,0,0,0.45)] backdrop-blur-md sm:grid-cols-6 lg:order-2 lg:flex lg:w-auto lg:items-center"
        >
          {SPATIAL_ZONES.map((zone) => {
            const isActive = activeZone === zone.id
            const displayLabel =
              zone.id === 'work'
                ? `Systems (${projects.length})`
                : zone.id === 'benchmarks'
                  ? `${fastestMs}ms Rig`
                  : zone.label
            return (
              <button
                key={zone.id}
                type="button"
                data-spatial-beacon={zone.id}
                aria-pressed={isActive}
                onClick={() => glideToZone(zone.id, { smooth: true, openMobileCard: true })}
                className={cn(
                  'inline-flex h-7 items-center justify-center gap-1 truncate rounded-lg px-1.5 font-mono text-[10px] font-medium transition-all lg:h-8 lg:gap-1.5 lg:px-2.5 lg:text-[11px]',
                  isActive
                    ? 'border border-[#38BDF8]/65 bg-[#38BDF8]/18 text-[#F8FAFC] shadow-[0_0_14px_rgba(56,189,248,0.22)]'
                    : 'border border-transparent bg-[#151F2B]/50 text-[#94A3B8] hover:border-[#26374B] hover:bg-[#162231] hover:text-[#E2E8F0] lg:bg-transparent',
                )}
              >
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: isActive ? zone.accent : '#475569',
                    boxShadow: isActive ? `0 0 8px ${zone.accent}` : 'none',
                  }}
                />
                <span className="truncate">{displayLabel}</span>
              </button>
            )
          })}
        </nav>

        {/* Right: Zoom - / Reset / Fit All / + Controls + /bio & /blogs links */}
        <div className="pointer-events-auto order-2 flex items-center gap-1 sm:gap-1.5 lg:order-3">
          <div className="flex items-center rounded-xl border border-[#26374B] bg-[#101822]/90 p-0.5 shadow-[0_10px_28px_rgba(0,0,0,0.45)] backdrop-blur-md sm:p-1">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() =>
                zoomAtPoint(camera.zoom - 0.14, viewport.width / 2, viewport.height / 2, true)
              }
              className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-[#94A3B8] transition hover:bg-[#1C2938] hover:text-[#F8FAFC] sm:h-7 sm:w-7"
            >
              <Minus className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Reset view to origin"
              onClick={handleResetView}
              className="inline-flex h-6 items-center gap-1 rounded-lg px-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#CBD5E1] transition hover:bg-[#1C2938] hover:text-[#38BDF8] sm:h-7 sm:px-2"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden sm:inline">Reset</span>
            </button>
            <button
              type="button"
              aria-label="Fit all 6 spatial zones"
              aria-pressed={isFitAll}
              onClick={handleFitAll}
              className={cn(
                'inline-flex h-6 items-center gap-1 rounded-lg px-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition sm:h-7 sm:px-2',
                isFitAll
                  ? 'border border-[#38BDF8]/65 bg-[#38BDF8]/20 text-[#38BDF8] shadow-[0_0_12px_rgba(56,189,248,0.28)]'
                  : 'border border-transparent text-[#CBD5E1] hover:bg-[#1C2938] hover:text-[#38BDF8]',
              )}
            >
              <LayoutGrid className="h-3 w-3" />
              <span className="hidden sm:inline">Fit All</span>
            </button>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() =>
                zoomAtPoint(camera.zoom + 0.14, viewport.width / 2, viewport.height / 2, true)
              }
              className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-[#94A3B8] transition hover:bg-[#1C2938] hover:text-[#F8FAFC] sm:h-7 sm:w-7"
            >
              <Plus className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-0.5 rounded-xl border border-[#26374B] bg-[#101822]/90 p-0.5 shadow-[0_10px_28px_rgba(0,0,0,0.45)] backdrop-blur-md sm:gap-1 sm:p-1">
            <Link
              href={editionHref('/bio')}
              className="inline-flex h-6 items-center rounded-lg px-1.5 font-mono text-[10px] font-medium text-[#CBD5E1] transition hover:bg-[#1C2938] hover:text-[#38BDF8] sm:h-7 sm:px-2 sm:text-[11px]"
            >
              /bio
            </Link>
            <Link
              href={editionHref('/blogs')}
              className="inline-flex h-6 items-center rounded-lg px-1.5 font-mono text-[10px] font-medium text-[#CBD5E1] transition hover:bg-[#1C2938] hover:text-[#38BDF8] sm:h-7 sm:px-2 sm:text-[11px]"
            >
              /blogs
            </Link>
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* 3400x2200 VIRTUAL ILLUMINATED BLUEPRINT LIGHT-TABLE CANVAS            */}
      {/* ===================================================================== */}
      <div
        className={cn(
          'absolute top-0 left-0 will-change-transform',
          isGliding && 'transition-transform duration-500 ease-out',
        )}
        style={{
          width: `${CANVAS_W}px`,
          height: `${CANVAS_H}px`,
          transformOrigin: '0 0',
          transform: `translate3d(${camera.panX}px, ${camera.panY}px, 0) scale(${camera.zoom})`,
        }}
      >
        {/* Fine illuminated millimeter drafting glass grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[28px] border border-[#26374B]/90 shadow-[inset_0_0_140px_rgba(56,189,248,0.09)]"
          style={{
            backgroundColor: '#0D131A',
            backgroundImage: [
              'radial-gradient(circle at 50% 50%, rgba(56,189,248,0.11) 0%, rgba(13,19,26,0) 58%)',
              'linear-gradient(to right, rgba(56,189,248,0.11) 1px, transparent 1px)',
              'linear-gradient(to bottom, rgba(56,189,248,0.11) 1px, transparent 1px)',
              'linear-gradient(to right, rgba(148,163,184,0.05) 1px, transparent 1px)',
              'linear-gradient(to bottom, rgba(148,163,184,0.05) 1px, transparent 1px)',
            ].join(', '),
            backgroundSize: '100% 100%, 100px 100px, 100px 100px, 20px 20px, 20px 20px',
          }}
        />

        {/* SVG FIBER-OPTIC TRACE WIRES + REGISTRATION FIDUCIAL CROSSHAIRS */}
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
          width={CANVAS_W}
          height={CANVAS_H}
          className="pointer-events-none absolute inset-0 overflow-visible"
        >
          <defs>
            <filter id="lt-cyan-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Outer blueprint coordinate ruler frame */}
          <rect
            x={48}
            y={48}
            width={CANVAS_W - 96}
            height={CANVAS_H - 96}
            rx={16}
            fill="none"
            stroke="#1E2D3E"
            strokeWidth={1.25}
            strokeDasharray="6 8"
          />

          {/* Axis ruler ticks along top & left */}
          {[200, 700, 1200, 1700, 2200, 2700, 3200].map((tx) => (
            <g key={`rx-${tx}`}>
              <line x1={tx} y1={48} x2={tx} y2={62} stroke="#38BDF8" strokeOpacity={0.35} strokeWidth={1} />
              <text
                x={tx + 6}
                y={60}
                fill="#5E768F"
                fontSize={10}
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {String(tx).padStart(4, '0')}
              </text>
            </g>
          ))}
          {[200, 650, 1100, 1550, 2000].map((ty) => (
            <g key={`ry-${ty}`}>
              <line x1={48} y1={ty} x2={62} y2={ty} stroke="#38BDF8" strokeOpacity={0.35} strokeWidth={1} />
              <text
                x={68}
                y={ty + 3}
                fill="#5E768F"
                fontSize={10}
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {String(ty).padStart(4, '0')}
              </text>
            </g>
          ))}

          {/* Registration Fiducial Crosshairs (+) */}
          {FIDUCIAL_POINTS.map((fp) => (
            <g key={`${fp.x}-${fp.y}`}>
              <line x1={fp.x - 10} y1={fp.y} x2={fp.x + 10} y2={fp.y} stroke="#F59E0B" strokeOpacity={0.55} strokeWidth={1.2} />
              <line x1={fp.x} y1={fp.y - 10} x2={fp.x} y2={fp.y + 10} stroke="#F59E0B" strokeOpacity={0.55} strokeWidth={1.2} />
              <circle cx={fp.x} cy={fp.y} r={3.5} fill="none" stroke="#F59E0B" strokeOpacity={0.45} strokeWidth={1} />
              {fp.label && (
                <text
                  x={fp.x + 12}
                  y={fp.y - 6}
                  fill="#F59E0B"
                  fillOpacity={0.6}
                  fontSize={10}
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {fp.label}
                </text>
              )}
            </g>
          ))}

          {/* Macro Fiber-Optic Trunks connecting Origin to the 5 Satellite Zones */}
          {MACRO_TRUNKS.map((trunk) => {
            const isZoneHot = activeZone === trunk.zone || isFitAll
            return (
              <g key={trunk.zone}>
                {/* Subtle outer glow conduit */}
                <path
                  d={trunk.path}
                  fill="none"
                  stroke={trunk.accent}
                  strokeOpacity={isZoneHot ? 0.28 : 0.14}
                  strokeWidth={isZoneHot ? 7 : 4.5}
                  strokeLinejoin="round"
                />
                {/* Crisp fiber-optic core */}
                <path
                  d={trunk.path}
                  fill="none"
                  stroke={isZoneHot ? trunk.accent : '#2E4966'}
                  strokeOpacity={isZoneHot ? 0.95 : 0.78}
                  strokeWidth={isZoneHot ? 2.5 : 1.75}
                  strokeLinejoin="round"
                  filter={isZoneHot ? 'url(#lt-cyan-glow)' : undefined}
                />
                {/* Continuous traveling optical packet */}
                <circle
                  r={isZoneHot ? 4.2 : 3}
                  fill={isZoneHot ? '#E0F2FE' : trunk.accent}
                  filter="url(#lt-cyan-glow)"
                >
                  <animateMotion dur={trunk.pulseDur} repeatCount="indefinite" path={trunk.path} />
                </circle>
                <circle
                  cx={trunk.nodeX}
                  cy={trunk.nodeY}
                  r={5}
                  fill={isZoneHot ? trunk.accent : '#151F2B'}
                  stroke={isZoneHot ? '#E0F2FE' : trunk.accent}
                  strokeOpacity={isZoneHot ? 1 : 0.7}
                  strokeWidth={1.6}
                />
              </g>
            )
          })}

          {/* 14 Orthogonal Micro Fiber-Optic Wires connecting Acetate Cards to Center Stage */}
          {acetateNodes.map((node) => {
            const isActive = node.index === safeProjectIndex
            return (
              <g key={node.project.slug ?? node.project.id}>
                <path
                  d={node.wirePath}
                  fill="none"
                  stroke={isActive ? '#38BDF8' : '#26374B'}
                  strokeWidth={isActive ? 2.5 : 1.35}
                  strokeLinejoin="round"
                  filter={isActive ? 'url(#lt-cyan-glow)' : undefined}
                />
                {isActive && (
                  <circle r={3.5} fill="#E0F2FE" filter="url(#lt-cyan-glow)">
                    <animateMotion dur="1.7s" repeatCount="indefinite" path={node.wirePath} />
                  </circle>
                )}
                <circle
                  cx={node.startX}
                  cy={node.startY}
                  r={isActive ? 4 : 2.5}
                  fill={isActive ? '#38BDF8' : '#26374B'}
                />
                <circle
                  cx={node.endX}
                  cy={node.endY}
                  r={isActive ? 4 : 2.5}
                  fill={isActive ? '#38BDF8' : '#26374B'}
                />
              </g>
            )
          })}
        </svg>

        {/* CLICKABLE DIRECTIONAL DESTINATION LABELS ON OUTWARD FIBER TRUNKS */}
        {MACRO_TRUNKS.map((trunk) => {
          const isHot = activeZone === trunk.zone
          return (
            <button
              key={`dest-${trunk.zone}`}
              type="button"
              onClick={() => glideToZone(trunk.zone, { smooth: true, openMobileCard: true })}
              style={{
                left: `${trunk.labelX}px`,
                top: `${trunk.labelY}px`,
              }}
              className={cn(
                'group absolute z-10 -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.12em] shadow-[0_8px_22px_rgba(0,0,0,0.5)] backdrop-blur-md transition-all hover:scale-105',
                isHot
                  ? 'border-[#38BDF8]/80 bg-[#142538]/95 text-[#F8FAFC] shadow-[0_0_18px_rgba(56,189,248,0.3)]'
                  : 'border-[#2A3F57] bg-[#0F1824]/92 text-[#CBD5E1] hover:border-[#38BDF8]/70 hover:bg-[#142334] hover:text-[#F8FAFC]',
              )}
            >
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{
                  backgroundColor: trunk.accent,
                  boxShadow: `0 0 8px ${trunk.accent}`,
                }}
              />
              <span>{trunk.label}</span>
            </button>
          )
        })}

        {/* =================================================================== */}
        {/* CLUSTER 1: CENTER ORIGIN — WORK (1700, 1100)                        */}
        {/* =================================================================== */}
        <section
          data-spatial-zone="work"
          aria-label="Production Systems Specimen Cluster"
          style={{
            left: `${WORK_ZONE_LEFT}px`,
            top: `${WORK_ZONE_TOP}px`,
            width: `${WORK_ZONE_W}px`,
            height: `${WORK_ZONE_H}px`,
          }}
          className="pointer-events-none absolute"
        >
          {/* Illuminated Center Specimen Plate (540px default, 840px in Full Blueprint SVG mode) */}
          <div
            style={{
              left: `${(blueprintExpanded ? CENTER_PLATE_EXPANDED.x : CENTER_PLATE.x) - WORK_ZONE_LEFT}px`,
              top: `${(blueprintExpanded ? CENTER_PLATE_EXPANDED.y : CENTER_PLATE.y) - WORK_ZONE_TOP}px`,
              width: `${blueprintExpanded ? CENTER_PLATE_EXPANDED.w : CENTER_PLATE.w}px`,
              minHeight: `${blueprintExpanded ? CENTER_PLATE_EXPANDED.h : CENTER_PLATE.h}px`,
            }}
            className={cn(
              'pointer-events-auto absolute flex flex-col justify-between rounded-2xl border bg-[#121D2A]/94 p-4 backdrop-blur-md transition-[left,top,width,box-shadow] duration-300 ease-out',
              blueprintExpanded
                ? 'z-30 border-[#38BDF8] shadow-[0_0_72px_rgba(56,189,248,0.26),0_28px_64px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(56,189,248,0.4)]'
                : 'z-20 border-[#38BDF8]/65 shadow-[0_0_52px_rgba(56,189,248,0.16),0_22px_50px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(56,189,248,0.28)]',
            )}
          >
            {/* Specimen Plate Top Metadata Strip */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#8CA2B8]">
                  <span className="inline-flex items-center gap-1 text-[#38BDF8]">
                    <Layers className="h-3 w-3" />
                    SPEC-{String(safeProjectIndex + 1).padStart(2, '0')}/{String(projects.length).padStart(2, '0')}
                  </span>
                  <span>·</span>
                  <span className="truncate">{activeProject?.category || 'Production System'}</span>
                </div>
                <h1 className="mt-1 truncate text-xl font-semibold tracking-tight text-[#F8FAFC]">
                  {activeProject?.title ?? 'Production Systems'}
                </h1>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {activeLatencyMs ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#34D399]/45 bg-[#34D399]/12 px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums text-[#34D399]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#34D399] shadow-[0_0_8px_#34D399]" />
                    {activeLatencyMs}ms
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#38BDF8]/40 bg-[#38BDF8]/12 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-[#38BDF8]">
                    Verified
                  </span>
                )}

                {activeProject && (
                  <button
                    type="button"
                    aria-pressed={blueprintExpanded}
                    onClick={() => setBlueprintExpanded((prev) => !prev)}
                    className={cn(
                      'inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition',
                      blueprintExpanded
                        ? 'border-[#38BDF8] bg-[#38BDF8] text-[#081018] shadow-[0_0_16px_rgba(56,189,248,0.4)]'
                        : 'border-[#38BDF8]/55 bg-[#38BDF8]/14 text-[#7DD3FC] hover:border-[#38BDF8] hover:bg-[#38BDF8]/25 hover:text-[#F8FAFC]',
                    )}
                  >
                    {blueprintExpanded ? (
                      <>
                        <Film className="h-3 w-3" />
                        <span>Video Stage</span>
                      </>
                    ) : (
                      <>
                        <Hexagon className="h-3 w-3" />
                        <span>Full Blueprint</span>
                      </>
                    )}
                  </button>
                )}

                {activeProject?.live_url && (
                  <a
                    href={activeProject.live_url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open ${activeProject.title} live`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#26374B] bg-[#162231] text-[#CBD5E1] transition hover:border-[#38BDF8]/60 hover:text-[#38BDF8]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            {/* Stage Body: Crisp 16:9 Live E2E Video Stage OR Expanded Interactive Full Blueprint SVG */}
            {activeProject &&
              (blueprintExpanded ? (
                <div
                  data-no-pan="true"
                  data-scrollable-card="true"
                  className="mt-3 max-h-[440px] overflow-y-auto rounded-xl border border-[#2B4058] bg-[#0F1722] shadow-[inset_0_0_24px_rgba(56,189,248,0.08)]"
                >
                  <SystemArchitectureDiagram
                    slug={activeProject.slug}
                    title={activeProject.title}
                    architectureSummary={activeProject.architecture_summary}
                    edition="light-table-canvas"
                    compact={false}
                  />
                </div>
              ) : (
                <>
                  <div data-no-pan="true" className="mt-3">
                    <E2EVideoStage
                      project={activeProject}
                      priority
                      edition="light-table-canvas"
                      onInspect={() => onInspectProject(activeProject, 'overview')}
                      className="border-[#2B4058] shadow-[0_12px_30px_rgba(0,0,0,0.45)]"
                    />
                  </div>

                  {/* Tagline & Stack Chips */}
                  <div className="mt-3 space-y-2.5">
                    <p className="line-clamp-2 text-xs leading-relaxed text-[#B6C6D8]">
                      {activeProject.tagline || activeProject.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {(activeProject.tech ?? []).slice(0, 5).map((t) => (
                        <span
                          key={t}
                          className="rounded-md border border-[#26374B] bg-[#0D1622]/90 px-2 py-0.5 font-mono text-[10px] text-[#94A3B8]"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </>
              ))}

            {/* Footer Action Strip: Full Architecture + Case Study + Stepper */}
            {activeProject && (
              <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#223246] pt-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectProject(activeProject, 'architecture')}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#38BDF8] px-3 font-mono text-[11px] font-semibold text-[#081018] shadow-[0_0_18px_rgba(56,189,248,0.35)] transition hover:bg-[#7DD3FC]"
                  >
                    <Network className="h-3.5 w-3.5" />
                    <span>Full Architecture</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectProject(activeProject, 'overview')}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#2E435B] bg-[#162333] px-3 font-mono text-[11px] font-medium text-[#E2E8F0] transition hover:border-[#38BDF8]/60 hover:text-[#38BDF8]"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span>Case Study</span>
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Previous system"
                    onClick={() =>
                      setActiveProjectIndex((idx) => (idx - 1 + projects.length) % projects.length)
                    }
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#26374B] bg-[#131E2B] text-[#94A3B8] transition hover:border-[#38BDF8]/60 hover:text-[#F8FAFC]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next system"
                    onClick={() => setActiveProjectIndex((idx) => (idx + 1) % projects.length)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#26374B] bg-[#131E2B] text-[#94A3B8] transition hover:border-[#38BDF8]/60 hover:text-[#F8FAFC]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 14 Surrounding Translucent Acetate System Cards */}
          {acetateNodes.map((node) => {
            const isActive = node.index === safeProjectIndex
            return (
              <button
                key={node.project.slug ?? node.project.id}
                type="button"
                onClick={() => {
                  setActiveProjectIndex(node.index)
                  setActiveZone('work')
                }}
                style={{
                  left: `${node.x - WORK_ZONE_LEFT}px`,
                  top: `${node.y - WORK_ZONE_TOP}px`,
                  width: `${ACETATE_CARD_W}px`,
                  height: `${ACETATE_CARD_H}px`,
                }}
                className={cn(
                  'pointer-events-auto absolute flex flex-col justify-between rounded-xl border px-3 py-2 text-left backdrop-blur-md transition-all duration-200',
                  isActive
                    ? 'border-[#38BDF8] bg-[#16283C]/95 shadow-[0_0_24px_rgba(56,189,248,0.28),inset_0_1px_0_rgba(56,189,248,0.4)]'
                    : 'border-[#26374B] bg-[#131D29]/82 hover:border-[#38BDF8]/55 hover:bg-[#172434]/92',
                )}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-mono text-[9px] font-semibold tracking-wider text-[#8CA2B8]">
                    {String(node.index + 1).padStart(2, '0')} ·{' '}
                    {(node.project.pillar || node.project.category || 'SYS').toUpperCase()}
                  </span>
                  {node.latencyMs ? (
                    <span
                      className={cn(
                        'font-mono text-[10px] font-semibold tabular-nums',
                        isActive ? 'text-[#38BDF8]' : 'text-[#34D399]',
                      )}
                    >
                      {node.latencyMs}ms
                    </span>
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#475569]" />
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'truncate text-xs font-semibold',
                      isActive ? 'text-[#F8FAFC]' : 'text-[#CBD5E1]',
                    )}
                  >
                    {node.project.title}
                  </span>
                  {node.project.video_url && (
                    <span className="shrink-0 rounded bg-[#38BDF8]/15 px-1.5 py-0.5 font-mono text-[8px] font-semibold uppercase text-[#38BDF8]">
                      E2E
                    </span>
                  )}
                </div>
              </button>
            )
          })}
        </section>

        {/* =================================================================== */}
        {/* CLUSTER 2: NORTH-EAST — 75ms TELEMETRY RIG (2960, 420)              */}
        {/* =================================================================== */}
        <section
          data-spatial-zone="benchmarks"
          aria-label="75ms Telemetry Rig"
          style={{ left: '2690px', top: '145px', width: '540px' }}
          className={cn(
            'absolute rounded-2xl border bg-[#121C28]/90 p-4 shadow-[0_18px_45px_rgba(0,0,0,0.48)] backdrop-blur-md transition-colors',
            activeZone === 'benchmarks'
              ? 'border-[#34D399]/75 shadow-[0_0_36px_rgba(52,211,153,0.16)]'
              : 'border-[#26374B]',
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#34D399]">
                <Gauge className="h-3.5 w-3.5" />
                <span>Z-02 · TELEMETRY RIG</span>
              </div>
              <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#F8FAFC]">
                {fastestMs}ms Production Speed Rig
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={triggerRaceReplay}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#38BDF8]/50 bg-[#38BDF8]/15 px-2.5 font-mono text-[11px] font-semibold text-[#38BDF8] transition hover:bg-[#38BDF8]/25"
              >
                <Play className="h-3 w-3" />
                <span>Replay Race</span>
              </button>
              <button
                type="button"
                onClick={onOpenBenchmarks}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#26374B] bg-[#162333] px-2.5 font-mono text-[11px] font-medium text-[#E2E8F0] transition hover:border-[#34D399]/60 hover:text-[#34D399]"
              >
                <span>Raw Benchmarks</span>
                <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* 3 Compact Telemetry KPI Readouts */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-[#223246] bg-[#0D1520]/90 px-3 py-2">
              <div className="flex items-center gap-1 font-mono text-[9px] uppercase text-[#8CA2B8]">
                <Zap className="h-3 w-3 text-[#38BDF8]" />
                <span>Fastest P50</span>
              </div>
              <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#38BDF8]">
                {fastestMs}ms
              </div>
            </div>
            <div className="rounded-xl border border-[#223246] bg-[#0D1520]/90 px-3 py-2">
              <div className="flex items-center gap-1 font-mono text-[9px] uppercase text-[#8CA2B8]">
                <Server className="h-3 w-3 text-[#34D399]" />
                <span>Fleet Scale</span>
              </div>
              <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#34D399]">
                51 containers
              </div>
            </div>
            <div className="rounded-xl border border-[#223246] bg-[#0D1520]/90 px-3 py-2">
              <div className="flex items-center gap-1 font-mono text-[9px] uppercase text-[#8CA2B8]">
                <Activity className="h-3 w-3 text-[#F59E0B]" />
                <span>Throughput</span>
              </div>
              <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#F59E0B]">
                {reqPerSec} req/s
              </div>
            </div>
          </div>

          {/* Interactive Speed Race Bars */}
          <div key={raceRun} className="mt-3.5 space-y-2 rounded-xl border border-[#223246] bg-[#0D1520]/80 p-3">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#8CA2B8]">
              <span>Live Latency Race</span>
              <span className="text-[#34D399]">5× faster than a blink</span>
            </div>
            {raceRows.map((row) => (
              <div key={row.id} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-[#E2E8F0]">{row.label}</span>
                  <span className={cn('font-mono font-semibold tabular-nums', row.valueClass)}>
                    {row.ms.toLocaleString()}ms
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#182536]">
                  <div
                    className={cn('h-full rounded-full transition-[width] ease-out', row.barClass)}
                    style={{
                      width: raceActive ? `${row.targetPct}%` : '0%',
                      transitionDuration: `${row.durationMs}ms`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* 10-App Live Speed Bars */}
          <div className="mt-3 rounded-xl border border-[#223246] bg-[#0D1520]/80 p-3">
            <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#8CA2B8]">
              <span>10 Live Production Probes</span>
              <span>TLS 1.3 · 200 OK</span>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
              {benchApps.map((app) => {
                const widthPct = Math.max(12, Math.round((app.ms / maxAppMs) * 100))
                return (
                  <div key={app.slug} className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="truncate font-medium text-[#CBD5E1]">{app.name}</span>
                      <span className="font-mono tabular-nums text-[#38BDF8]">{app.ms}ms</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#182536]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] to-[#34D399]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <div className="font-mono text-[9px] text-[#8CA2B8]">
                      {formatCompactCount(app.activeUsers)} active · {formatCompactCount(app.totalUsers)}/d · {formatCompactCount(app.dailyRequests)} req/d
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* =================================================================== */}
        {/* CLUSTER 3: NORTH-WEST — CAREER PINBOARD (440, 420)                  */}
        {/* =================================================================== */}
        <section
          data-spatial-zone="career"
          aria-label="Career Pinboard"
          style={{ left: '180px', top: '155px', width: '520px' }}
          className={cn(
            'absolute rounded-2xl border bg-[#121C28]/90 p-4 shadow-[0_18px_45px_rgba(0,0,0,0.48)] backdrop-blur-md transition-colors',
            activeZone === 'career'
              ? 'border-[#F59E0B]/75 shadow-[0_0_36px_rgba(245,158,11,0.16)]'
              : 'border-[#26374B]',
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F59E0B]">
                <Briefcase className="h-3.5 w-3.5" />
                <span>Z-03 · CAREER PINBOARD</span>
              </div>
              <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#F8FAFC]">
                Engineering &amp; Leadership Timeline
              </h2>
            </div>
            <span className="rounded-md border border-[#26374B] bg-[#0D1520] px-2 py-1 font-mono text-[10px] text-[#94A3B8]">
              {experiences.length} roles
            </span>
          </div>

          {/* Focused Role Dossier */}
          {activeExperience && (
            <div className="mt-3 rounded-xl border border-[#F59E0B]/35 bg-[#0D1520]/90 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-[#F8FAFC]">
                    {activeExperience.title}
                  </div>
                  <div className="truncate font-mono text-[11px] text-[#F59E0B]">
                    {activeExperience.company}
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#8CA2B8]">
                  {formatDateRange(activeExperience.start, activeExperience.end)}
                </span>
              </div>
              <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[#B6C6D8]">
                {activeExperience.highlight || activeExperience.description}
              </p>
              {activeExperience.tech && activeExperience.tech.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {activeExperience.tech.slice(0, 6).map((tech) => (
                    <span
                      key={tech}
                      className="rounded border border-[#26374B] bg-[#15202E] px-1.5 py-0.5 font-mono text-[9px] text-[#94A3B8]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Pinned Dynamic Experience Grid */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            {experiences.map((exp) => {
              const isSelected = exp.id === activeExperience?.id
              return (
                <button
                  key={exp.id}
                  type="button"
                  onClick={() => {
                    setSelectedExpId(exp.id)
                    setActiveZone('career')
                  }}
                  className={cn(
                    'flex flex-col justify-between rounded-xl border p-2.5 text-left transition-all',
                    isSelected
                      ? 'border-[#F59E0B]/70 bg-[#1B232E]/95'
                      : 'border-[#223246] bg-[#0F1824]/80 hover:border-[#38BDF8]/45',
                  )}
                >
                  <div className="flex items-center justify-between gap-1 font-mono text-[9px] text-[#8CA2B8]">
                    <span className="truncate">{exp.start}</span>
                    <span className="shrink-0 text-[#F59E0B]/90">{exp.end || 'NOW'}</span>
                  </div>
                  <div className="mt-1 truncate text-xs font-semibold text-[#F1F5F9]">
                    {exp.company}
                  </div>
                  <div className="truncate text-[10px] text-[#94A3B8]">{exp.title}</div>
                </button>
              )
            })}
          </div>
        </section>

        {/* =================================================================== */}
        {/* CLUSTER 4: SOUTH-EAST — OPEN-SOURCE SCHEMATICS (2960, 1780)         */}
        {/* =================================================================== */}
        <section
          data-spatial-zone="open-source"
          aria-label="Open-Source Schematics"
          style={{ left: '2690px', top: '1485px', width: '540px' }}
          className={cn(
            'absolute rounded-2xl border bg-[#121C28]/90 p-4 shadow-[0_18px_45px_rgba(0,0,0,0.48)] backdrop-blur-md transition-colors',
            activeZone === 'open-source'
              ? 'border-[#38BDF8]/80 shadow-[0_0_36px_rgba(56,189,248,0.18)]'
              : 'border-[#26374B]',
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#38BDF8]">
                <GitPullRequest className="h-3.5 w-3.5" />
                <span>Z-04 · OPEN-SOURCE SCHEMATICS</span>
              </div>
              <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#F8FAFC]">
                Upstream Pull Requests
              </h2>
            </div>
            <span className="rounded-md border border-[#26374B] bg-[#0D1520] px-2 py-1 font-mono text-[10px] text-[#38BDF8]">
              {openSource.length} PRs
            </span>
          </div>

          {/* Group 1: Web & Dev Tooling (Laravel + Flock) */}
          <div className="mt-3">
            <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#F59E0B]">
              <span>Web &amp; Dev Tooling</span>
              <span>{openSourceWeb.length} upstream</span>
            </div>
            <div className="space-y-1.5">
              {openSourceWeb.map((item) => {
                const ecosystem = getOssEcosystemLabel(item)
                return (
                  <div
                    key={item.slug ?? item.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-[#F59E0B]/30 bg-[#0D1520]/88 p-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded border border-[#F59E0B]/45 bg-[#F59E0B]/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#F59E0B]">
                          {ecosystem}
                        </span>
                        {item.status && (
                          <span className="font-mono text-[9px] text-[#8CA2B8]">{item.status}</span>
                        )}
                      </div>
                      <div className="mt-1 text-xs font-medium leading-snug text-[#F1F5F9]">
                        {item.title}
                      </div>
                    </div>
                    {item.link && (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Inspect ${item.title}`}
                        className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#26374B] bg-[#15202E] text-[#CBD5E1] transition hover:border-[#F59E0B]/60 hover:text-[#F59E0B]"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Group 2: Quantum SDK (IBM Qiskit + iQuantum) */}
          <div className="mt-3">
            <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#38BDF8]">
              <span>Quantum SDK Ecosystem</span>
              <span>{openSourceQuantum.length} upstream</span>
            </div>
            <div className="space-y-1.5">
              {openSourceQuantum.map((item) => {
                const ecosystem = getOssEcosystemLabel(item)
                return (
                  <div
                    key={item.slug ?? item.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-[#38BDF8]/25 bg-[#0D1520]/88 p-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded border border-[#38BDF8]/45 bg-[#38BDF8]/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#38BDF8]">
                          {ecosystem}
                        </span>
                        {item.status && (
                          <span className="font-mono text-[9px] text-[#8CA2B8]">{item.status}</span>
                        )}
                      </div>
                      <div className="mt-1 text-xs font-medium leading-snug text-[#E2E8F0]">
                        {item.title}
                      </div>
                    </div>
                    {item.link && (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Inspect ${item.title}`}
                        className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#26374B] bg-[#15202E] text-[#CBD5E1] transition hover:border-[#38BDF8]/60 hover:text-[#38BDF8]"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* =================================================================== */}
        {/* CLUSTER 5: SOUTH-WEST — QUANTUM RESEARCH PLATES (440, 1780)         */}
        {/* =================================================================== */}
        <section
          data-spatial-zone="research"
          aria-label="Quantum Research Plates"
          style={{ left: '180px', top: '1495px', width: '520px' }}
          className={cn(
            'absolute rounded-2xl border bg-[#121C28]/90 p-4 shadow-[0_18px_45px_rgba(0,0,0,0.48)] backdrop-blur-md transition-colors',
            activeZone === 'research'
              ? 'border-[#A78BFA]/75 shadow-[0_0_36px_rgba(167,139,250,0.18)]'
              : 'border-[#26374B]',
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#A78BFA]">
                <Atom className="h-3.5 w-3.5" />
                <span>Z-05 · QUANTUM RESEARCH PLATES</span>
              </div>
              <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#F8FAFC]">
                Papers, Benchmarks &amp; Credentials
              </h2>
            </div>
            <span className="rounded-md border border-[#26374B] bg-[#0D1520] px-2 py-1 font-mono text-[10px] text-[#A78BFA]">
              {researchPapers.length + researchCredentials.length} plates
            </span>
          </div>

          {/* Papers, Benchmarks & Theses ONLY */}
          <div className="mt-3 space-y-1.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#8CA2B8]">
              Research Papers &amp; Benchmarks ({researchPapers.length})
            </div>
            {researchPapers.map((paper) => (
              <div
                key={paper.slug ?? paper.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-[#223246] bg-[#0D1520]/88 p-2.5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded border border-[#A78BFA]/40 bg-[#A78BFA]/12 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#C4B5FD]">
                      <FileText className="h-2.5 w-2.5" />
                      {paper.category || 'paper'}
                    </span>
                    {paper.status && (
                      <span className="truncate font-mono text-[9px] text-[#8CA2B8]">
                        {paper.status}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-xs font-medium leading-snug text-[#F1F5F9]">
                    {paper.title}
                  </div>
                </div>
                {paper.link && (
                  <a
                    href={paper.link}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open ${paper.title}`}
                    className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#26374B] bg-[#15202E] text-[#CBD5E1] transition hover:border-[#A78BFA]/60 hover:text-[#C4B5FD]"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            ))}
          </div>

          {/* Quantum Research Credentials ONLY */}
          {researchCredentials.length > 0 && (
            <div className="mt-3 space-y-1.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#8CA2B8]">
                Quantum Credentials ({researchCredentials.length})
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {researchCredentials.map((cred) => (
                  <div
                    key={cred.slug ?? cred.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#223246] bg-[#0D1520]/80 px-2.5 py-2"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[11px] font-medium text-[#E2E8F0]">
                        {cred.title}
                      </div>
                      <div className="truncate font-mono text-[9px] text-[#8CA2B8]">
                        {cred.authors} {cred.status ? `· ${cred.status}` : ''}
                      </div>
                    </div>
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#A78BFA]" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* =================================================================== */}
        {/* CLUSTER 6: SOUTH-CENTER — ACADEMIC ARCHIVE (1700, 1920)             */}
        {/* =================================================================== */}
        <section
          data-spatial-zone="education"
          aria-label="Academic Archive"
          style={{ left: '1360px', top: '1750px', width: '680px' }}
          className={cn(
            'absolute rounded-2xl border bg-[#121C28]/90 p-4 shadow-[0_18px_45px_rgba(0,0,0,0.48)] backdrop-blur-md transition-colors',
            activeZone === 'education'
              ? 'border-[#F59E0B]/75 shadow-[0_0_36px_rgba(245,158,11,0.16)]'
              : 'border-[#26374B]',
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F59E0B]">
                <GraduationCap className="h-3.5 w-3.5" />
                <span>Z-06 · ACADEMIC ARCHIVE</span>
              </div>
              <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#F8FAFC]">
                Doctoral &amp; Engineering Foundations
              </h2>
            </div>
            <span className="rounded-md border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-2 py-1 font-mono text-[10px] font-semibold text-[#F59E0B]">
              USTHB #1 / 3,000+ · ESI-SBA
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3">
            {educations.map((edu) => (
              <article
                key={edu.id}
                className="flex flex-col justify-between rounded-xl border border-[#223246] bg-[#0D1520]/90 p-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[#F59E0B]">
                    <span>{edu.start} — {edu.end}</span>
                    <BookOpen className="h-3 w-3 shrink-0 opacity-75" />
                  </div>
                  <h3 className="mt-1.5 text-sm font-semibold leading-snug text-[#F8FAFC]">
                    {edu.title}
                  </h3>
                  <p className="mt-1 text-[11px] font-medium text-[#94A3B8]">
                    {edu.institution}
                  </p>
                  {edu.thesis && (
                    <p className="mt-2 rounded-lg border border-[#1E2E42] bg-[#131F2E]/80 px-2 py-1.5 text-[10px] leading-relaxed text-[#CBD5E1]">
                      <span className="font-mono uppercase text-[#38BDF8]">Thesis: </span>
                      {edu.thesis}
                    </p>
                  )}
                </div>
                {edu.details && (
                  <p className="mt-2 line-clamp-3 text-[10px] leading-relaxed text-[#8CA2B8]">
                    {edu.details}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      </div>

      {/* ===================================================================== */}
      {/* DESKTOP BOTTOM-LEFT INTERACTION HINT                                  */}
      {/* ===================================================================== */}
      <div
        data-hud="true"
        className="pointer-events-none absolute bottom-3 left-3 z-30 hidden items-center gap-2 rounded-xl border border-[#26374B]/90 bg-[#101822]/86 px-3 py-1.5 font-mono text-[10px] text-[#8CA2B8] backdrop-blur-md md:flex"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8] shadow-[0_0_8px_#38BDF8]" />
        <span>Drag canvas to pan · Wheel to zoom · Press F to Fit All 6 Zones · Click trunks or radar to glide</span>
      </div>

      {/* ===================================================================== */}
      {/* MOBILE FLOATING ZONE QUICK-CARD (opens when tapping any zone beacon)  */}
      {/* ===================================================================== */}
      {mobileQuickCardOpen && (
        <aside
          data-hud="true"
          data-scrollable-card="true"
          aria-label={`${ZONE_MAP[activeZone].label} quick inspector`}
          className="absolute inset-x-3 bottom-3 z-30 max-h-[42dvh] overflow-y-auto rounded-2xl border border-[#38BDF8]/55 bg-[#101822]/95 p-3.5 shadow-[0_18px_45px_rgba(0,0,0,0.65)] backdrop-blur-lg md:hidden"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#223246] pb-2">
            <div>
              <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#38BDF8]">
                {ZONE_MAP[activeZone].code}
              </div>
              <div className="text-sm font-semibold text-[#F8FAFC]">
                {activeZone === 'work'
                  ? activeProject?.title ?? 'Production Systems'
                  : activeZone === 'benchmarks'
                    ? `${fastestMs}ms Telemetry Rig`
                    : ZONE_MAP[activeZone].label}
              </div>
            </div>
            <button
              type="button"
              aria-label="Close zone quick card"
              onClick={() => setMobileQuickCardOpen(false)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#26374B] bg-[#162231] text-[#CBD5E1]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {activeZone === 'work' && activeProject && (
            <div className="mt-2.5 space-y-2.5">
              <p className="text-xs leading-relaxed text-[#B6C6D8]">
                {activeProject.tagline || activeProject.description}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onInspectProject(activeProject, 'architecture')}
                  className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#38BDF8] px-2.5 font-mono text-[11px] font-semibold text-[#081018]"
                >
                  <Network className="h-3.5 w-3.5" />
                  <span>Full Architecture</span>
                </button>
                <button
                  type="button"
                  onClick={() => onInspectProject(activeProject, 'overview')}
                  className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#2E435B] bg-[#162333] px-2.5 font-mono text-[11px] font-medium text-[#E2E8F0]"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>Case Study</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {projects.map((p, idx) => (
                  <button
                    key={p.slug ?? p.id}
                    type="button"
                    onClick={() => setActiveProjectIndex(idx)}
                    className={cn(
                      'rounded-md border px-2 py-1 font-mono text-[10px]',
                      idx === safeProjectIndex
                        ? 'border-[#38BDF8] bg-[#38BDF8]/20 text-[#F8FAFC]'
                        : 'border-[#26374B] bg-[#141E2B] text-[#94A3B8]',
                    )}
                  >
                    {p.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeZone === 'benchmarks' && (
            <div className="mt-2.5 space-y-2.5">
              <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px]">
                <div className="rounded-lg border border-[#223246] bg-[#0D1520] p-2 text-center">
                  <div className="text-[#38BDF8] font-bold">{fastestMs}ms</div>
                  <div className="text-[#8CA2B8]">AutoHub</div>
                </div>
                <div className="rounded-lg border border-[#223246] bg-[#0D1520] p-2 text-center">
                  <div className="text-[#34D399] font-bold">51</div>
                  <div className="text-[#8CA2B8]">Containers</div>
                </div>
                <div className="rounded-lg border border-[#223246] bg-[#0D1520] p-2 text-center">
                  <div className="text-[#F59E0B] font-bold">{reqPerSec}/s</div>
                  <div className="text-[#8CA2B8]">Stress RPS</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={triggerRaceReplay}
                  className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#38BDF8]/50 bg-[#38BDF8]/15 font-mono text-[11px] font-semibold text-[#38BDF8]"
                >
                  <Play className="h-3 w-3" />
                  <span>Replay Race</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenBenchmarks}
                  className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg border border-[#26374B] bg-[#162333] font-mono text-[11px] text-[#E2E8F0]"
                >
                  <span>Raw Benchmarks</span>
                  <ArrowUpRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          )}

          {activeZone === 'career' && (
            <div className="mt-2.5 space-y-1.5">
              {experiences.map((exp) => (
                <div
                  key={exp.id}
                  className="rounded-lg border border-[#223246] bg-[#0D1520] px-2.5 py-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#F1F5F9]">
                    <span className="truncate">{exp.company}</span>
                    <span className="shrink-0 font-mono text-[9px] text-[#F59E0B]">
                      {exp.start}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#94A3B8]">{exp.title}</div>
                </div>
              ))}
            </div>
          )}

          {activeZone === 'open-source' && (
            <div className="mt-2.5 space-y-1.5">
              {openSource.map((item) => (
                <div
                  key={item.slug ?? item.id}
                  className="rounded-lg border border-[#223246] bg-[#0D1520] px-2.5 py-2"
                >
                  <span className="rounded border border-[#38BDF8]/40 bg-[#38BDF8]/12 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#38BDF8]">
                    {getOssEcosystemLabel(item)}
                  </span>
                  <div className="mt-1 text-xs text-[#E2E8F0]">{item.title}</div>
                </div>
              ))}
            </div>
          )}

          {activeZone === 'research' && (
            <div className="mt-2.5 space-y-1.5">
              {[...researchPapers, ...researchCredentials].map((item) => (
                <div
                  key={item.slug ?? item.id}
                  className="rounded-lg border border-[#223246] bg-[#0D1520] px-2.5 py-2"
                >
                  <div className="font-mono text-[9px] uppercase text-[#A78BFA]">
                    {item.category} {item.status ? `· ${item.status}` : ''}
                  </div>
                  <div className="mt-0.5 text-xs text-[#E2E8F0]">{item.title}</div>
                </div>
              ))}
            </div>
          )}

          {activeZone === 'education' && (
            <div className="mt-2.5 space-y-1.5">
              {educations.map((edu) => (
                <div
                  key={edu.id}
                  className="rounded-lg border border-[#223246] bg-[#0D1520] px-2.5 py-2"
                >
                  <div className="font-mono text-[9px] text-[#F59E0B]">
                    {edu.start} — {edu.end}
                  </div>
                  <div className="text-xs font-semibold text-[#F1F5F9]">{edu.title}</div>
                  <div className="text-[11px] text-[#94A3B8]">{edu.institution}</div>
                </div>
              ))}
            </div>
          )}
        </aside>
      )}

      {/* ===================================================================== */}
      {/* BOTTOM-RIGHT INTERACTIVE RADAR MINI-MAP (170x110px)                   */}
      {/* ===================================================================== */}
      <div
        data-hud="true"
        data-minimap="true"
        aria-label="Spatial radar mini-map"
        onClick={handleMinimapClick}
        className={cn(
          'absolute right-3 z-30 h-[110px] w-[170px] cursor-crosshair overflow-hidden rounded-xl border border-[#26374B] bg-[#0D1622]/90 shadow-[0_12px_32px_rgba(0,0,0,0.55)] backdrop-blur-md transition-all',
          mobileQuickCardOpen ? 'top-[116px] md:top-auto md:bottom-3' : 'bottom-3',
        )}
      >
        {/* Radar Header Strip */}
        <div className="pointer-events-none absolute top-1.5 right-2 left-2 z-10 flex items-center justify-between font-mono text-[8px] uppercase tracking-[0.14em] text-[#8CA2B8]">
          <span>RADAR</span>
          <span className="text-[#38BDF8]">{ZONE_MAP[activeZone].shortLabel}</span>
        </div>

        {/* Faint Blueprint Mini-Grid + Fiber Lines */}
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
          className="pointer-events-none absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
        >
          <line x1={ORIGIN_X} y1={0} x2={ORIGIN_X} y2={CANVAS_H} stroke="#1D2C3D" strokeWidth={18} />
          <line x1={0} y1={ORIGIN_Y} x2={CANVAS_W} y2={ORIGIN_Y} stroke="#1D2C3D" strokeWidth={18} />
          {MACRO_TRUNKS.map((trunk) => (
            <path
              key={`mini-${trunk.zone}`}
              d={trunk.path}
              fill="none"
              stroke={activeZone === trunk.zone || isFitAll ? trunk.accent : '#26374B'}
              strokeWidth={activeZone === trunk.zone || isFitAll ? 28 : 16}
            />
          ))}
        </svg>

        {/* 6 Glowing Spatial Zone Dots */}
        {SPATIAL_ZONES.map((zone) => {
          const isActive = activeZone === zone.id
          return (
            <button
              key={`dot-${zone.id}`}
              type="button"
              aria-label={`Glide to ${zone.label}`}
              onClick={(e) => {
                e.stopPropagation()
                glideToZone(zone.id, { smooth: true, openMobileCard: true })
              }}
              style={{
                left: `${(zone.x / CANVAS_W) * 100}%`,
                top: `${(zone.y / CANVAS_H) * 100}%`,
              }}
              className="absolute z-20 -translate-x-1/2 -translate-y-1/2 p-1.5"
            >
              <span
                className="block rounded-full transition-transform"
                style={{
                  width: isActive ? '8px' : '6px',
                  height: isActive ? '8px' : '6px',
                  backgroundColor: isActive ? '#38BDF8' : zone.accent,
                  boxShadow: isActive
                    ? '0 0 10px #38BDF8, 0 0 4px #E0F2FE'
                    : `0 0 6px ${zone.accent}`,
                }}
              />
            </button>
          )
        })}

        {/* Live Cyan Viewport Frame */}
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute z-10 rounded-[3px] border border-[#38BDF8]/85 bg-[#38BDF8]/12 shadow-[0_0_10px_rgba(56,189,248,0.28)]',
            isGliding && 'transition-all duration-500 ease-out',
          )}
          style={{
            left: `${vpLeftPct}%`,
            top: `${vpTopPct}%`,
            width: `${vpWidthPct}%`,
            height: `${vpHeightPct}%`,
          }}
        />
      </div>

      {/* Blended Footer-Only Support Strip (bottom-left of light-table) */}
      <footer
        data-hud="true"
        aria-label="Support footer"
        className="absolute bottom-3 left-3 z-30 hidden rounded-lg border border-[#26374B] bg-[#0D1622]/90 px-2.5 py-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-md sm:block"
      >
        <BmcFooterSupport edition="light-table-canvas" variant="compact-hud" />
      </footer>
    </div>
  )
}
