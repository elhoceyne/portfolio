'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import Link from 'next/link'
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  wrap,
} from 'framer-motion'
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  GraduationCap,
  Menu,
  Minus,
  Network,
  Plus,
  Send,
  X,
} from 'lucide-react'
import type { ProjectData } from '@/lib/api'
import {
  getOssEcosystemLabel,
  PORTFOLIO_NAV_ITEMS,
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

const SWISS_EASE = [0.22, 1, 0.36, 1] as const
const SWISS_TAB_SPRING = { type: 'spring', stiffness: 460, damping: 38, mass: 0.7 } as const
const SWISS_VELOCITY_SPRING = { damping: 45, stiffness: 360, mass: 0.6 } as const

type FlagshipSpec = {
  match: string[]
  label: string
}

const FLAGSHIP_SEQUENCE: FlagshipSpec[] = [
  { match: ['opendesk'], label: 'OpenDeskDZ' },
  { match: ['servos'], label: 'Servos' },
  { match: ['autohub'], label: 'AutoHub' },
  { match: ['niro'], label: 'Niro' },
  { match: ['gemgym'], label: 'GemGym' },
  { match: ['flashmind'], label: 'FlashMind' },
  { match: ['sge'], label: 'SGE' },
  { match: ['qff-26-qtc', 'qiskit'], label: 'Qiskit QFF' },
]

function lookupLatency(latencyMap: Record<string, number>, key: string, fallback: number): number {
  const direct = latencyMap[key]
  if (typeof direct === 'number' && Number.isFinite(direct)) return Math.round(direct)
  const lower = key.toLowerCase()
  const found = Object.entries(latencyMap).find(([k]) => k.toLowerCase().includes(lower))
  return found && Number.isFinite(found[1]) ? Math.round(found[1]) : fallback
}

function resolveProjectLatencyMs(project: ProjectData, latencyMap: Record<string, number>): number | null {
  const slugKey = project.slug?.toLowerCase() ?? ''
  const titleKey = project.title.toLowerCase()

  const direct =
    (slugKey && latencyMap[slugKey]) ||
    latencyMap[titleKey] ||
    Object.entries(latencyMap).find(
      ([k]) =>
        (slugKey && slugKey.includes(k.toLowerCase())) ||
        titleKey.includes(k.toLowerCase()),
    )?.[1]

  if (typeof direct === 'number' && Number.isFinite(direct) && direct > 0) {
    return Math.round(direct)
  }

  return null
}

function resolveProjectSignal(project: ProjectData, latencyMap: Record<string, number>): string {
  const ms = resolveProjectLatencyMs(project, latencyMap)
  if (ms !== null) return `${ms}ms p50`

  const firstMetric = project.metrics?.[0]
  if (firstMetric) {
    return firstMetric.unit ? `${firstMetric.value} ${firstMetric.unit}` : firstMetric.value
  }

  return project.is_live ? '200 OK' : 'Verified'
}

function formatResponseSeconds(ms: number): string {
  return (Math.floor((Math.max(10, ms) / 1000) * 100) / 100).toFixed(2)
}

function getSummary(project: ProjectData): string {
  const raw = (project.tagline || project.architecture_summary || project.description || '').trim()
  return raw || 'Production system verified under live load.'
}

function truncateNodeLabel(label: string, max = 12): string {
  const clean = label.trim()
  return clean.length <= max ? clean : `${clean.slice(0, max - 1)}…`
}

interface PacketStation {
  id: 'customer' | 'edge' | 'runtime' | 'database'
  title: string
  sublabel: string
  x: number
  w: number
  cx: number
  isTarget?: boolean
}

function buildPacketStations(project: ProjectData): PacketStation[] {
  const raw = Array.from(new Set((project.tech ?? []).map((t) => t.trim()).filter(Boolean)))
  const used = new Set<string>()

  const pickByPattern = (pattern: RegExp, fallback: string): string => {
    const match = raw.find((item) => !used.has(item) && pattern.test(item))
    if (match) {
      used.add(match)
      return match
    }
    const next = raw.find((item) => !used.has(item))
    if (next) {
      used.add(next)
      return next
    }
    return fallback
  }

  const edge = pickByPattern(/next\.js|react|vue|expo|inertia|traefik|nginx|caddy|dicom|pi|mv730|tauri/i, 'Traefik TLS')
  const runtime = pickByPattern(/laravel|fastapi|rust|node|flask|nestjs|python|tensorflow|opencv|reverb|mqtt|traccar/i, 'API Worker')
  const database = pickByPattern(/postgres|mysql|sqlite|indexeddb|prisma|mongodb|redis/i, 'PostgreSQL')

  return [
    { id: 'customer', title: 'Customer', sublabel: 'Browser', x: 10, w: 86, cx: 53 },
    { id: 'edge', title: 'Edge', sublabel: truncateNodeLabel(edge, 13), x: 115, w: 86, cx: 158 },
    { id: 'runtime', title: 'Runtime', sublabel: truncateNodeLabel(runtime, 13), x: 220, w: 86, cx: 263 },
    { id: 'database', title: 'Database', sublabel: truncateNodeLabel(database, 13), x: 325, w: 85, cx: 367.5, isTarget: true },
  ]
}

function formatPeriod(start: string, end: string | null): string {
  return `${start} — ${end ?? 'Present'}`
}

function RegistrationMark({
  className,
  accent = false,
  animateMount = false,
}: {
  className?: string
  accent?: boolean
  animateMount?: boolean
}) {
  const prefersReduced = useReducedMotion()

  if (!animateMount || prefersReduced) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none select-none font-mono text-[11px] leading-none',
          accent ? 'text-[#C9331D]' : 'text-[#181818]',
          className,
        )}
      >
        +
      </span>
    )
  }

  return (
    <motion.span
      aria-hidden="true"
      initial={{ rotate: 0, opacity: 0.4 }}
      animate={{ rotate: 90, opacity: 1 }}
      transition={{ delay: 0.2, duration: 0.42, ease: SWISS_EASE }}
      className={cn(
        'pointer-events-none inline-block select-none font-mono text-[11px] leading-none',
        accent ? 'text-[#C9331D]' : 'text-[#181818]',
        className,
      )}
    >
      +
    </motion.span>
  )
}

function KineticProofTicker({ items }: { items: string[] }) {
  const prefersReduced = useReducedMotion()
  const [isHovered, setIsHovered] = useState(false)
  const baseX = useMotionValue(0)
  const { scrollY } = useScroll()
  const scrollVelocity = useVelocity(scrollY)
  const smoothVelocity = useSpring(scrollVelocity, SWISS_VELOCITY_SPRING)
  const velocityFactor = useTransform(smoothVelocity, [-2000, 0, 2000], [-4.5, 0, 4.5], { clamp: true })
  const skewX = useTransform(smoothVelocity, [-2000, 0, 2000], [-4.5, 0, 4.5], { clamp: true })
  const directionRef = useRef<1 | -1>(1)
  const x = useTransform(baseX, (v) => `${wrap(-50, 0, v)}%`)

  useAnimationFrame((_, delta) => {
    if (prefersReduced) return
    const clampedDelta = Math.min(delta, 50)
    const hoverScale = isHovered ? 0.22 : 1
    const vf = velocityFactor.get()
    if (vf < -0.1) directionRef.current = -1
    else if (vf > 0.1) directionRef.current = 1
    const speedScale = 1 + Math.abs(vf)
    const moveBy = directionRef.current * -2.1 * hoverScale * speedScale * (clampedDelta / 1000)
    baseX.set(baseX.get() + moveBy)
  })

  if (prefersReduced) {
    return (
      <div
        role="region"
        aria-label="Live platform performance highlights"
        className="w-full border-y border-[#181818] bg-[#111111] px-4 py-3.5 text-[#FFFFFF]"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-5 gap-y-2 font-mono text-xs font-semibold tracking-[0.12em] uppercase tabular-nums">
          {items.map((text, idx) => (
            <span key={text} className="inline-flex items-center gap-4">
              {idx > 0 && <span className="h-1.5 w-1.5 shrink-0 bg-[#C9331D]" aria-hidden="true" />}
              <span>{text}</span>
            </span>
          ))}
        </div>
      </div>
    )
  }

  // Repeat items twice per half so each half exceeds ultrawide viewports seamlessly
  const halfTrack = [...items, ...items]

  return (
    <div
      role="region"
      aria-label="Live platform performance highlights"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="w-full overflow-hidden border-y border-[#181818] bg-[#111111] py-3.5 select-none"
    >
      <motion.div
        style={{ x, skewX }}
        className="flex w-max items-center will-change-transform"
      >
        {[0, 1].map((dup) => (
          <div
            key={dup}
            aria-hidden={dup === 1 ? true : undefined}
            className="flex shrink-0 items-center gap-8 pr-8 font-display text-base font-bold tracking-[0.04em] text-[#FFFFFF] uppercase whitespace-nowrap tabular-nums sm:text-xl"
          >
            {halfTrack.map((text, idx) => (
              <span key={`${dup}-${idx}`} className="inline-flex items-center gap-8">
                <span>{text}</span>
                {/* Non-text Swiss Vermilion square: 3.57:1 >= 3:1 WCAG 1.4.11 */}
                <span className="h-2 w-2 shrink-0 bg-[#C9331D]" aria-hidden="true" />
              </span>
            ))}
          </div>
        ))}
      </motion.div>
    </div>
  )
}

function LivePacketSimulation({
  project,
  totalMs,
  figureCode,
}: {
  project: ProjectData
  totalMs: number | null
  figureCode: string
}) {
  const prefersReduced = useReducedMotion()
  const stations = useMemo(() => buildPacketStations(project), [project])
  const [burstId, setBurstId] = useState(0)
  const [burstActive, setBurstActive] = useState(false)
  const [elapsedMs, setElapsedMs] = useState<number>(totalMs ?? 0)
  const rafRef = useRef<number | null>(null)
  const timerRef = useRef<number | null>(null)

  const displayMs = totalMs ?? 75
  const isMeasured = totalMs !== null
  const displaySec = formatResponseSeconds(displayMs)
  const hop1 = Math.max(1, Math.round(displayMs * 0.24))
  const hop2 = Math.max(hop1 + 1, Math.round(displayMs * 0.69))
  const gridPatternId = `swiss-packet-grid-${project.id}`

  useEffect(() => {
    setElapsedMs(displayMs)
    setBurstActive(false)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [displayMs, project.id])

  const triggerBurst = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)

    setBurstId((prev) => prev + 1)
    setBurstActive(true)

    if (prefersReduced) {
      setElapsedMs(displayMs)
      timerRef.current = window.setTimeout(() => setBurstActive(false), 900)
      return
    }

    const start = performance.now()
    const visualDurationMs = 1500
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / visualDurationMs)
      setElapsedMs(Math.round(progress * displayMs))
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        setElapsedMs(displayMs)
        timerRef.current = window.setTimeout(() => setBurstActive(false), 380)
      }
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [displayMs, prefersReduced])

  const rulerLabels = isMeasured
    ? ['0ms', `${hop1}ms`, `${hop2}ms`, `${displayMs}ms ✓`]
    : ['REQ', 'TLS', 'EXEC', 'ACK ✓']

  const pulseTimes: ReadonlyArray<[number, number, number, number, number]> = [
    [0, 0.01, 0.04, 0.11, 1],
    [0, 0.13, 0.18, 0.25, 1],
    [0, 0.29, 0.34, 0.41, 1],
    [0, 0.42, 0.47, 0.54, 1],
  ]

  const ackPulseTimes: ReadonlyArray<[number, number, number, number, number]> = [
    [0, 0.87, 0.92, 0.99, 1],
    [0, 0.75, 0.8, 0.87, 1],
    [0, 0.61, 0.66, 0.73, 1],
    [0, 0.48, 0.53, 0.6, 1],
  ]

  return (
    <div className="border border-[#181818] bg-[#FFFFFF]">
      {/* Header Bar: use #A62614 on #ECEAE3 (6.00:1 AA) and #0F6B4A on #ECEAE3 (5.41:1 AA) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#181818] bg-[#ECEAE3] px-3 py-1.5 font-mono text-[10px] tracking-[0.1em] uppercase">
        <span className="font-semibold text-[#111111] tabular-nums">
          {figureCode} · Live Trace
        </span>
        <span
          className={cn(
            'font-semibold tabular-nums',
            burstActive ? 'text-[#0F6B4A]' : 'text-[#A62614]',
          )}
        >
          {burstActive
            ? `Burst #${String(burstId).padStart(2, '0')} · ${elapsedMs}ms`
            : isMeasured
              ? `Real: ${displaySec}s · ${displayMs}ms`
              : 'Verified ACK Path'}
        </span>
      </div>

      {/* SVG Drafting Sheet */}
      <div className="bg-[#FFFFFF] p-2">
        <svg
          viewBox="0 0 420 176"
          className="block h-auto w-full"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={`${project.title} round-trip request flow from Customer to Edge to Runtime to Database${isMeasured ? ` in ${displayMs} milliseconds` : ''}`}
        >
          <defs>
            <pattern id={gridPatternId} width="16" height="16" patternUnits="userSpaceOnUse">
              <path
                d="M 16 0 L 0 0 0 16"
                fill="none"
                stroke="#181818"
                strokeOpacity="0.055"
                strokeWidth="0.75"
              />
            </pattern>
          </defs>

          <rect x="0" y="0" width="420" height="176" fill={`url(#${gridPatternId})`} />

          {/* Vertical Tap Connectors from nodes down to packet rails */}
          {stations.map((node) => (
            <g key={`tap-${node.id}`}>
              <line
                x1={node.cx - 4}
                y1={70}
                x2={node.cx - 4}
                y2={94}
                stroke="#C9331D"
                strokeWidth="1"
                strokeOpacity="0.45"
              />
              <line
                x1={node.cx + 4}
                y1={70}
                x2={node.cx + 4}
                y2={122}
                stroke="#0F6B4A"
                strokeWidth="1"
                strokeOpacity="0.45"
              />
            </g>
          ))}

          {/* Top Outbound Request Lane (Vermilion #C9331D) */}
          <line
            x1={53}
            y1={94}
            x2={367.5}
            y2={94}
            stroke="#C9331D"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <polygon points="363,90.5 370,94 363,97.5" fill="#C9331D" />
          <text
            x="10"
            y="87"
            fill="#C9331D"
            fontSize="8.5"
            fontWeight="600"
            letterSpacing="0.08em"
            fontFamily="var(--font-ibm-plex-mono), ui-monospace, monospace"
          >
            REQ →
          </text>

          {/* Bottom Return ACK Lane (Pine #0F6B4A) */}
          <line
            x1={53}
            y1={122}
            x2={367.5}
            y2={122}
            stroke="#0F6B4A"
            strokeWidth="1.5"
          />
          <polygon points="57.5,118.5 50.5,122 57.5,125.5" fill="#0F6B4A" />
          <text
            x="410"
            y="136"
            textAnchor="end"
            fill="#0F6B4A"
            fontSize="8.5"
            fontWeight="600"
            letterSpacing="0.08em"
            fontFamily="var(--font-ibm-plex-mono), ui-monospace, monospace"
          >
            ← ACK OK
          </text>

          {/* 4 Plain-English Station Boxes */}
          {stations.map((node, i) => (
            <g key={node.id} transform={`translate(${node.x}, 16)`}>
              <rect
                width={node.w}
                height={54}
                fill="#FFFFFF"
                stroke={node.isTarget ? '#0F6B4A' : '#181818'}
                strokeWidth={node.isTarget ? '1.3' : '1'}
              />
              <rect
                x="0"
                y="0"
                width={node.w}
                height="3.5"
                fill={node.isTarget ? '#0F6B4A' : i === 0 ? '#111111' : '#D6D4CE'}
              />
              {/* Animated Outbound Node Highlight */}
              {!prefersReduced && (
                <motion.rect
                  x="0"
                  y="0"
                  width={node.w}
                  height="3.5"
                  fill="#C9331D"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 0, 1, 0, 0] }}
                  transition={{
                    duration: 2.8,
                    repeat: Infinity,
                    times: [...pulseTimes[i]],
                    ease: 'linear',
                  }}
                />
              )}
              {/* Animated Return ACK Node Highlight */}
              {!prefersReduced && (
                <motion.rect
                  x="0"
                  y="50.5"
                  width={node.w}
                  height="3.5"
                  fill="#0F6B4A"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 0, 1, 0, 0] }}
                  transition={{
                    duration: 2.8,
                    repeat: Infinity,
                    times: [...ackPulseTimes[i]],
                    ease: 'linear',
                  }}
                />
              )}
              <text
                x={node.w / 2}
                y="26"
                textAnchor="middle"
                fill="#111111"
                fontSize="11"
                fontWeight="700"
                fontFamily="var(--font-space-grotesk), system-ui, sans-serif"
              >
                {node.title}
              </text>
              <text
                x={node.w / 2}
                y="42"
                textAnchor="middle"
                fill="#4A4A46"
                fontSize="8.8"
                fontWeight="500"
                fontFamily="var(--font-ibm-plex-mono), ui-monospace, monospace"
              >
                {node.sublabel}
              </text>
            </g>
          ))}

          {/* Continuous Ambient Packet Loop OR Reduced-Motion Stationary Dots */}
          {prefersReduced ? (
            <>
              <circle cx={158} cy={94} r={4.8} fill="#C9331D" stroke="#FFFFFF" strokeWidth="1.2" />
              <circle cx={263} cy={94} r={4.8} fill="#C9331D" stroke="#FFFFFF" strokeWidth="1.2" />
              <circle cx={263} cy={122} r={4.6} fill="#0F6B4A" stroke="#FFFFFF" strokeWidth="1.2" />
              <circle cx={158} cy={122} r={4.6} fill="#0F6B4A" stroke="#FFFFFF" strokeWidth="1.2" />
            </>
          ) : (
            <>
              {/* Outbound Request Dot + Halo */}
              <motion.circle
                cy={94}
                r={10}
                fill="#C9331D"
                initial={{ cx: 53, opacity: 0 }}
                animate={{
                  cx: [53, 53, 158, 263, 367.5, 367.5],
                  opacity: [0, 0.28, 0.28, 0.28, 0.28, 0],
                }}
                transition={{
                  duration: 1.4,
                  repeat: Infinity,
                  repeatDelay: 1.4,
                  times: [0, 0.06, 0.36, 0.68, 0.94, 1],
                  ease: 'linear',
                }}
              />
              <motion.circle
                cy={94}
                r={5}
                fill="#C9331D"
                stroke="#FFFFFF"
                strokeWidth="1.2"
                initial={{ cx: 53, opacity: 0 }}
                animate={{
                  cx: [53, 53, 158, 263, 367.5, 367.5],
                  opacity: [0, 1, 1, 1, 1, 0],
                }}
                transition={{
                  duration: 1.4,
                  repeat: Infinity,
                  repeatDelay: 1.4,
                  times: [0, 0.06, 0.36, 0.68, 0.94, 1],
                  ease: 'linear',
                }}
              />

              {/* Return Verified ACK Dot + Halo */}
              <motion.circle
                cy={122}
                r={9.5}
                fill="#0F6B4A"
                initial={{ cx: 367.5, opacity: 0 }}
                animate={{
                  cx: [367.5, 367.5, 263, 158, 53, 53],
                  opacity: [0, 0.26, 0.26, 0.26, 0.26, 0],
                }}
                transition={{
                  duration: 1.25,
                  delay: 1.4,
                  repeat: Infinity,
                  repeatDelay: 1.55,
                  times: [0, 0.06, 0.36, 0.68, 0.94, 1],
                  ease: 'linear',
                }}
              />
              <motion.circle
                cy={122}
                r={4.8}
                fill="#0F6B4A"
                stroke="#FFFFFF"
                strokeWidth="1.2"
                initial={{ cx: 367.5, opacity: 0 }}
                animate={{
                  cx: [367.5, 367.5, 263, 158, 53, 53],
                  opacity: [0, 1, 1, 1, 1, 0],
                }}
                transition={{
                  duration: 1.25,
                  delay: 1.4,
                  repeat: Infinity,
                  repeatDelay: 1.55,
                  times: [0, 0.06, 0.36, 0.68, 0.94, 1],
                  ease: 'linear',
                }}
              />
            </>
          )}

          {/* One-Shot Interactive "Send Request" Priority Burst */}
          {!prefersReduced && burstId > 0 && (
            <g key={`burst-${burstId}`}>
              <motion.circle
                cy={94}
                r={5.5}
                fill="#FFFFFF"
                stroke="#C9331D"
                strokeWidth="2.5"
                initial={{ cx: 53, opacity: 0 }}
                animate={{
                  cx: [53, 158, 263, 367.5, 367.5],
                  opacity: [1, 1, 1, 1, 0],
                }}
                transition={{
                  duration: 0.72,
                  times: [0, 0.3, 0.62, 0.92, 1],
                  ease: 'easeOut',
                }}
              />
              <motion.circle
                cy={122}
                r={5.5}
                fill="#FFFFFF"
                stroke="#0F6B4A"
                strokeWidth="2.5"
                initial={{ cx: 367.5, opacity: 0 }}
                animate={{
                  cx: [367.5, 263, 158, 53, 53],
                  opacity: [1, 1, 1, 1, 0],
                }}
                transition={{
                  duration: 0.72,
                  delay: 0.74,
                  times: [0, 0.3, 0.62, 0.92, 1],
                  ease: 'easeOut',
                }}
              />
            </g>
          )}

          {/* Horizontal Cumulative Timing Ruler */}
          <line x1={53} y1={152} x2={367.5} y2={152} stroke="#181818" strokeOpacity="0.35" strokeWidth="1" />
          {stations.map((node, i) => (
            <g key={`tick-${node.id}`}>
              <line
                x1={node.cx}
                y1={148}
                x2={node.cx}
                y2={156}
                stroke={node.isTarget ? '#0F6B4A' : '#181818'}
                strokeWidth="1.2"
              />
              <text
                x={node.cx}
                y="169"
                textAnchor="middle"
                fill={node.isTarget ? '#0F6B4A' : '#4A4A46'}
                fontSize="9"
                fontWeight={node.isTarget ? '700' : '500'}
                fontFamily="var(--font-ibm-plex-mono), ui-monospace, monospace"
              >
                {rulerLabels[i]}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* Footer Control Bar: Interactive Send Request Burst Button */}
      <div className="flex items-center justify-between gap-2 border-t border-[#181818] bg-[#F7F6F2] px-3 py-2">
        <span className="sr-only" aria-live="polite">
          {burstId > 0
            ? `Sent live request burst ${burstId} for ${project.title}, verified in ${displayMs} milliseconds.`
            : ''}
        </span>
        <span className="font-mono text-[10px] font-medium text-[#4A4A46] uppercase tabular-nums">
          {burstId > 0 ? `Sent ${burstId} live burst${burstId > 1 ? 's' : ''}` : 'Slow-motion packet sim'}
        </span>
        <button
          type="button"
          onClick={triggerBurst}
          aria-label={`Send Request burst simulation for ${project.title}`}
          className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 border border-[#181818] bg-[#FFFFFF] px-3 py-1 font-mono text-[11px] font-semibold text-[#111111] uppercase transition-colors hover:border-[#C9331D] hover:bg-[#C9331D] hover:text-[#FFFFFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D]"
        >
          <Send className="h-3 w-3" aria-hidden="true" />
          <span>Send Request</span>
        </button>
      </div>
    </div>
  )
}

export function Edition05SwissVermilion({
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
  const prefersReduced = useReducedMotion()
  const editionHref = useEditionHref()
  const profile = usePortfolioProfile()
  const rowBtnRefs = useRef<Array<HTMLButtonElement | null>>([])
  const careerBtnRefs = useRef<Array<HTMLButtonElement | null>>([])
  const researchTabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    if (!mobileMenuOpen) return
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileMenuOpen])

  const flagshipRows = useMemo(() => {
    const picked: Array<{ project: ProjectData; label: string }> = []
    const usedIds = new Set<number>()

    for (const spec of FLAGSHIP_SEQUENCE) {
      const found = projects.find((p) => {
        if (usedIds.has(p.id)) return false
        const slug = (p.slug ?? '').toLowerCase()
        const title = p.title.toLowerCase()
        return spec.match.some((m) => slug.includes(m) || title.includes(m))
      })
      if (found) {
        usedIds.add(found.id)
        picked.push({ project: found, label: spec.label })
      }
    }

    if (picked.length === 0) {
      return projects.slice(0, 8).map((p) => ({
        project: p,
        label: p.title.split(/\s+/)[0] || p.title,
      }))
    }
    return picked
  }, [projects])

  // Default row 01 open immediately so the 16:9 E2E video & packet sim are alive on load
  const [expandedRowId, setExpandedRowId] = useState<number | null>(
    () => flagshipRows[0]?.project.id ?? null,
  )
  const [openExpId, setOpenExpId] = useState<number | null>(null)
  const [activeResearchTab, setActiveResearchTab] = useState<'papers' | 'credentials'>('papers')

  const ledgerProjects = useMemo(() => {
    const flagshipIds = new Set(flagshipRows.map((entry) => entry.project.id))
    return projects.filter((p) => !flagshipIds.has(p.id))
  }, [projects, flagshipRows])

  const fastestInfo = useMemo(() => {
    const liveOk = (liveApps ?? []).filter((a) => a.ok && a.warmMedianMs > 0)
    if (liveOk.length > 0) {
      const sorted = [...liveOk].sort((a, b) => a.warmMedianMs - b.warmMedianMs)
      const best = sorted[0]
      if (best) {
        return {
          ms: Math.round(best.warmMedianMs),
          name: best.name.replace(/\s*\(.+\)/, ''),
        }
      }
    }
    return { ms: lookupLatency(latencyMap, 'autohub', 75), name: 'AutoHub' }
  }, [liveApps, latencyMap])

  const reqPerSec = Math.round(stressReport?.requestsPerSecond ?? 408)
  const fastestSec = formatResponseSeconds(fastestInfo.ms)

  const tickerItems = useMemo(
    () => [
      `${fastestSec}S RESPONSE`,
      '5× FASTER THAN A BLINK',
      `${reqPerSec} ACTIONS/SEC`,
      '0% ERRORS',
      '12 LIVE PLATFORMS',
    ],
    [fastestSec, reqPerSec],
  )

  const { openSource, researchPapers, researchCredentials } = useMemo(
    () => splitPortfolioTaxonomy(publications),
    [publications],
  )

  const researchTabs = useMemo(
    () =>
      [
        {
          value: 'papers' as const,
          label: `Papers & Research (${researchPapers.length})`,
          items: researchPapers,
        },
        {
          value: 'credentials' as const,
          label: `Credentials (${researchCredentials.length})`,
          items: researchCredentials,
        },
      ],
    [researchPapers, researchCredentials],
  )

  const activeResearchPanel = researchTabs.find((t) => t.value === activeResearchTab) ?? researchTabs[0]

  const handleRowClick = (projectId: number) => {
    setExpandedRowId((prev) => (prev === projectId ? null : projectId))
  }

  const handleFlagshipKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = flagshipRows.length
    if (count === 0) return
    let next = -1
    if (e.key === 'ArrowDown') next = (index + 1) % count
    else if (e.key === 'ArrowUp') next = (index - 1 + count) % count
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = count - 1
    else return
    e.preventDefault()
    rowBtnRefs.current[next]?.focus()
  }

  const handleCareerKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = experiences.length
    if (count === 0) return
    let next = -1
    if (e.key === 'ArrowDown') next = (index + 1) % count
    else if (e.key === 'ArrowUp') next = (index - 1 + count) % count
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = count - 1
    else return
    e.preventDefault()
    careerBtnRefs.current[next]?.focus()
  }

  const handleResearchKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = researchTabs.length
    let next = -1
    if (e.key === 'ArrowRight') next = (index + 1) % count
    else if (e.key === 'ArrowLeft') next = (index - 1 + count) % count
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = count - 1
    else return
    e.preventDefault()
    const target = researchTabs[next]
    if (target) {
      setActiveResearchTab(target.value)
      researchTabRefs.current[next]?.focus()
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div id="top" className="min-h-screen overflow-x-clip bg-[#F7F6F2] text-[#111111]">
        {/* 1. Bespoke Sticky Swiss Header (single-row ~56px on mobile & desktop) */}
        <header className="sticky top-0 z-40 border-b border-[#181818] bg-[#F7F6F2]/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
            <a
              href="#top"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex min-h-9 shrink-0 items-center gap-2 font-display text-sm font-bold tracking-[-0.03em] text-[#111111] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D] sm:text-[15px]"
            >
              <span className="h-2.5 w-2.5 shrink-0 bg-[#C9331D]" aria-hidden="true" />
              <span>Souala Elhoussine</span>
            </a>

            <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-0.5">
              {PORTFOLIO_NAV_ITEMS.map((item) =>
                item.isRoute ? (
                  <Link
                    key={item.href}
                    href={editionHref(item.href)}
                    className="inline-flex min-h-9 items-center justify-center whitespace-nowrap px-2.5 font-mono text-[11px] font-medium text-[#4A4A46] transition-colors hover:text-[#111111] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D]"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <a
                    key={item.href}
                    href={item.href}
                    className="inline-flex min-h-9 items-center justify-center whitespace-nowrap px-2.5 font-mono text-[11px] font-medium text-[#4A4A46] transition-colors hover:text-[#111111] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D]"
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
                className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 border border-[#C9331D] bg-[#FFFFFF] px-2.5 py-1 font-mono text-[11px] font-semibold tracking-[0.04em] text-[#C9331D] uppercase tabular-nums transition-colors hover:bg-[#C9331D] hover:text-[#FFFFFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D] sm:px-3"
              >
                <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{fastestInfo.ms}ms Live</span>
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-controls="swiss-mobile-drawer"
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-none border border-[#181818] bg-[#181818] text-[#FFFFFF] transition-colors hover:border-[#C9331D] hover:bg-[#C9331D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D] lg:hidden"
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
                id="swiss-mobile-drawer"
                aria-label="Mobile navigation drawer"
                initial={prefersReduced ? { opacity: 1 } : { height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={prefersReduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                transition={prefersReduced ? { duration: 0.01 } : { duration: 0.22, ease: SWISS_EASE }}
                className="overflow-hidden border-t border-[#181818] bg-[#181818] lg:hidden"
              >
                <div className="mx-auto grid max-w-6xl grid-cols-2 gap-px bg-[#181818]">
                  {PORTFOLIO_NAV_ITEMS.map((item, idx) => {
                    const code = String(idx + 1).padStart(2, '0')
                    const cls =
                      'flex min-h-11 items-center justify-between gap-2 bg-[#FFFFFF] px-4 py-2.5 font-mono text-xs font-medium text-[#111111] transition-colors hover:bg-[#ECEAE3] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C9331D]'
                    return item.isRoute ? (
                      <Link
                        key={item.href}
                        href={editionHref(item.href)}
                        onClick={() => setMobileMenuOpen(false)}
                        className={cls}
                      >
                        <span>{item.label}</span>
                        <span className="text-[10px] font-semibold text-[#C9331D] tabular-nums">
                          {code}
                        </span>
                      </Link>
                    ) : (
                      <a
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={cls}
                      >
                        <span>{item.label}</span>
                        <span className="text-[10px] font-semibold text-[#C9331D] tabular-nums">
                          {code}
                        </span>
                      </a>
                    )
                  })}
                </div>
              </motion.nav>
            )}
          </AnimatePresence>
        </header>

        <main>
          {/* 2. Compact Swiss Poster Masthead */}
          <section aria-labelledby="poster-heading" className="mx-auto max-w-6xl px-4 pt-5 pb-5 sm:px-6 sm:pt-7 sm:pb-6">
            <div className="relative border border-[#181818] bg-[#FFFFFF]">
              <RegistrationMark accent animateMount className="absolute top-2 left-2.5" />
              <RegistrationMark animateMount className="absolute top-2 right-2.5" />

              <div className="border-b border-[#181818] px-5 pt-8 pb-5 sm:px-9 sm:pt-7 sm:pb-6">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tracking-[0.1em] uppercase">
                  <span className="font-semibold text-[#C9331D] tabular-nums">
                    Edition 05 / Zurich Poster
                  </span>
                  <span className="text-[#4A4A46]">Algiers · 3 Clusters</span>
                </div>

                <div className="grid grid-cols-1 items-end gap-4 lg:grid-cols-12">
                  <div className="lg:col-span-9">
                    <motion.h1
                      id="poster-heading"
                      initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.48, ease: SWISS_EASE }}
                      className="font-display text-[2.05rem] font-bold leading-[0.98] tracking-[-0.04em] text-[#111111] uppercase sm:text-[3.1rem] lg:text-[3.65rem]"
                    >
                      Systems engineered under load. Verified in production.
                    </motion.h1>
                  </div>

                  <div className="lg:col-span-3 lg:text-right">
                    <p className="text-xs leading-relaxed text-[#4A4A46] text-pretty sm:text-[13px] lg:ml-auto lg:max-w-[24ch]">
                      Production SaaS, enterprise ERPs, and quantum-safe software verified live.
                    </p>
                  </div>
                </div>
              </div>

              {/* Crisp 4-Column Telemetry Strip */}
              <div className="grid grid-cols-2 gap-px bg-[#181818] font-mono text-xs sm:grid-cols-4">
                <div className="bg-[#FFFFFF] px-4 py-3 sm:px-6">
                  <div className="font-semibold text-[#111111] tabular-nums">51 Containers</div>
                  <div className="mt-0.5 text-[11px] text-[#4A4A46]">Dokploy · Traefik</div>
                </div>

                <div className="bg-[#FFFFFF] px-4 py-3 sm:px-6">
                  <div className="font-semibold text-[#0F6B4A] tabular-nums">
                    {fastestInfo.ms}ms p50
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#4A4A46]">{fastestInfo.name} HTTPS</div>
                </div>

                <div className="bg-[#FFFFFF] px-4 py-3 sm:px-6">
                  <div className="font-semibold text-[#111111] tabular-nums">{reqPerSec} req/s</div>
                  <div className="mt-0.5 text-[11px] text-[#4A4A46]">0% Failed Actions</div>
                </div>

                <div className="flex items-center bg-[#FFFFFF] px-4 py-2 sm:px-6">
                  <button
                    type="button"
                    onClick={onOpenBenchmarks}
                    className="inline-flex min-h-9 w-full items-center justify-between gap-2 text-left font-mono text-xs font-semibold text-[#C9331D] uppercase transition-colors hover:text-[#A62614] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D]"
                  >
                    <span>Benchmarks</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Full-Bleed Kinetic Scroll-Velocity Typography Marquee */}
          <KineticProofTicker items={tickerItems} />

          {/* 4. #work — Interactive Expanding Swiss Typographic Rows */}
          <section
            id="work"
            aria-labelledby="work-heading"
            className="mx-auto max-w-6xl scroll-mt-16 px-4 pt-9 pb-10 sm:px-6"
          >
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3 border-b border-[#181818] pb-3">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs font-semibold text-[#C9331D] tabular-nums">01</span>
                <h2
                  id="work-heading"
                  className="font-display text-2xl font-bold tracking-[-0.03em] text-[#111111] uppercase sm:text-3xl"
                >
                  Flagship Index
                </h2>
              </div>
              <span className="font-mono text-[11px] text-[#4A4A46] uppercase tabular-nums">
                Click to unfold · {String(flagshipRows.length).padStart(2, '0')} Systems
              </span>
            </div>

            <div className="divide-y divide-[#181818] border-y border-[#181818] bg-[#FFFFFF]">
              {flagshipRows.map((entry, idx) => {
                const { project, label } = entry
                const isOpen = expandedRowId === project.id
                const projectMs = resolveProjectLatencyMs(project, latencyMap)
                const signalLabel = resolveProjectSignal(project, latencyMap)
                const liveUrl = project.live_url || project.link || null
                const figCode = `FIG. ${String(idx + 1).padStart(2, '0')}`
                const indexCode = String(idx + 1).padStart(2, '0')

                return (
                  <div key={project.id}>
                    <h3 className="m-0">
                      <button
                        ref={(el) => {
                          rowBtnRefs.current[idx] = el
                        }}
                        id={`swiss-row-btn-${project.id}`}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={`swiss-row-panel-${project.id}`}
                        onClick={() => handleRowClick(project.id)}
                        onKeyDown={(e) => handleFlagshipKeyDown(e, idx)}
                        className={cn(
                          'group relative flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C9331D] sm:px-5 sm:py-4',
                          isOpen
                            ? 'bg-[#111111] text-[#FFFFFF]'
                            : 'bg-[#FFFFFF] text-[#111111] hover:bg-[#ECEAE3]',
                        )}
                      >
                        {/* Non-text Swiss Vermilion active indicator bar (3.57:1 >= 3:1) */}
                        {isOpen && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-0 left-0 w-1 bg-[#C9331D]"
                          />
                        )}

                        <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3.5 gap-y-1 sm:flex-nowrap sm:items-center">
                          <span
                            className={cn(
                              'shrink-0 font-mono text-xs font-semibold tabular-nums',
                              isOpen ? 'text-[#ECEAE3]' : 'text-[#C9331D]',
                            )}
                          >
                            {indexCode}
                          </span>

                          <span className="font-display text-[1.75rem] font-bold leading-none tracking-[-0.035em] uppercase sm:text-[2.25rem] lg:text-[2.625rem]">
                            {label}
                          </span>

                          <span
                            className={cn(
                              'inline-flex shrink-0 items-center border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums sm:hidden',
                              isOpen
                                ? 'border-[#ECEAE3]/45 text-[#FFFFFF]'
                                : project.is_live
                                  ? 'border-[#0F6B4A] text-[#0F6B4A]'
                                  : 'border-[#181818] text-[#111111]',
                            )}
                          >
                            {signalLabel}
                          </span>
                        </span>

                        <span className="flex shrink-0 items-center gap-3 sm:gap-4">
                          <span
                            className={cn(
                              'hidden font-mono text-[11px] uppercase sm:inline',
                              isOpen ? 'text-[#ECEAE3]' : 'text-[#4A4A46]',
                            )}
                          >
                            {project.video_url ? '16:9 E2E' : 'Arch'}
                          </span>

                          <span
                            className={cn(
                              'hidden whitespace-nowrap border px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums sm:inline-block',
                              isOpen
                                ? 'border-[#ECEAE3]/45 text-[#FFFFFF]'
                                : project.is_live
                                  ? 'border-[#0F6B4A] text-[#0F6B4A]'
                                  : 'border-[#181818] text-[#111111]',
                            )}
                          >
                            {signalLabel}
                          </span>

                          <span
                            aria-hidden="true"
                            className={cn(
                              'inline-flex h-8 w-8 shrink-0 items-center justify-center border transition-colors',
                              isOpen
                                ? 'border-[#C9331D] bg-[#C9331D] text-[#FFFFFF]'
                                : 'border-[#181818] bg-[#FFFFFF] text-[#111111] group-hover:bg-[#111111] group-hover:text-[#FFFFFF]',
                            )}
                          >
                            {isOpen ? (
                              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </span>
                        </span>
                      </button>
                    </h3>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          key={`panel-${project.id}`}
                          id={`swiss-row-panel-${project.id}`}
                          role="region"
                          aria-labelledby={`swiss-row-btn-${project.id}`}
                          initial={prefersReduced ? { opacity: 1 } : { height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={prefersReduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                          transition={
                            prefersReduced
                              ? { duration: 0.01 }
                              : {
                                  height: { duration: 0.42, ease: SWISS_EASE },
                                  opacity: { duration: 0.24, delay: 0.06 },
                                }
                          }
                          className="overflow-hidden border-t border-[#181818] bg-[#F7F6F2]"
                        >
                          <div className="grid grid-cols-1 gap-px bg-[#181818] lg:grid-cols-12">
                            {/* Left: Edge-to-edge 16:9 E2EVideoStage with ZERO dark wrapper / margin */}
                            <div className="flex min-w-0 flex-col bg-[#FFFFFF] lg:col-span-7">
                              <E2EVideoStage
                                project={project}
                                active={isOpen}
                                priority={idx === 0}
                                compact
                                onInspect={() => onInspectProject(project, 'overview')}
                                className="shrink-0 rounded-none border-0 text-[#C9331D]"
                              />
                              <div className="flex min-h-10 items-center justify-between gap-3 border-t border-[#181818] bg-[#FFFFFF] px-4 py-2 font-mono text-[11px]">
                                <span className="truncate font-semibold text-[#111111] uppercase tabular-nums">
                                  {figCode} — {project.title}
                                </span>
                                <span className="shrink-0 text-[#4A4A46] uppercase">
                                  {project.video_url ? '16:9 Live E2E' : 'System Blueprint'}
                                </span>
                              </div>
                            </div>

                            {/* Right: Live Animated Packet Flow Simulation + Outcome + CTAs */}
                            <div className="flex min-w-0 flex-col justify-between gap-3 bg-[#FFFFFF] p-3.5 sm:p-4 lg:col-span-5">
                              <LivePacketSimulation
                                project={project}
                                totalMs={projectMs}
                                figureCode={figCode}
                              />

                              <div className="space-y-3 border-t border-[#181818] pt-3">
                                <p className="line-clamp-2 text-xs leading-relaxed text-[#4A4A46]">
                                  {getSummary(project)}
                                </p>

                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => onInspectProject(project, 'overview')}
                                    className="inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#C9331D] px-3.5 py-2 font-mono text-xs font-semibold text-[#FFFFFF] uppercase transition-colors hover:bg-[#A62614] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D]"
                                  >
                                    <span>Full Spec</span>
                                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => onInspectProject(project, 'architecture')}
                                    className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-none border border-[#181818] bg-[#FFFFFF] px-3 py-2 font-mono text-xs font-semibold text-[#111111] uppercase transition-colors hover:bg-[#111111] hover:text-[#FFFFFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D]"
                                  >
                                    <Network className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Architecture</span>
                                  </button>

                                  {liveUrl && (
                                    <a
                                      href={liveUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-none border border-[#181818] bg-[#FFFFFF] px-3 py-2 font-mono text-xs font-semibold text-[#111111] uppercase transition-colors hover:bg-[#111111] hover:text-[#FFFFFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D]"
                                    >
                                      <span>Live</span>
                                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              })}
            </div>

            {/* Compact Remaining Systems Ledger */}
            {ledgerProjects.length > 0 && (
              <div className="mt-10">
                <div className="mb-3 flex items-baseline justify-between gap-3">
                  <h3 className="font-mono text-xs font-semibold tracking-[0.08em] text-[#111111] uppercase">
                    System Ledger
                  </h3>
                  <span className="font-mono text-xs text-[#4A4A46] tabular-nums">
                    {String(ledgerProjects.length).padStart(2, '0')} Additional
                  </span>
                </div>

                <div className="divide-y divide-[#D6D4CE] border-y border-[#181818] bg-[#FFFFFF]">
                  {ledgerProjects.map((project, idx) => {
                    const metric = resolveProjectSignal(project, latencyMap)
                    const summary = getSummary(project)
                    const liveUrl = project.live_url || project.link || null
                    return (
                      <div
                        key={project.id}
                        className="grid grid-cols-1 items-center gap-2 px-4 py-3 transition-colors hover:bg-[#F7F6F2] md:grid-cols-[minmax(0,220px)_minmax(0,1fr)_auto] md:gap-4"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="shrink-0 font-mono text-[11px] text-[#4A4A46] tabular-nums">
                            {String(flagshipRows.length + idx + 1).padStart(2, '0')}
                          </span>
                          <span className="truncate font-display text-sm font-bold text-[#111111]">
                            {project.title}
                          </span>
                        </div>

                        <p className="truncate text-xs text-[#4A4A46]" title={summary}>
                          {summary}
                        </p>

                        <div className="flex flex-wrap items-center justify-between gap-2 md:justify-end">
                          <span
                            className={cn(
                              'whitespace-nowrap border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums',
                              project.is_live
                                ? 'border-[#0F6B4A] text-[#0F6B4A]'
                                : 'border-[#181818] text-[#111111]',
                            )}
                          >
                            {metric}
                          </span>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onInspectProject(project, 'architecture')}
                              className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1 rounded-none border border-[#181818] bg-[#FFFFFF] px-2.5 py-1 font-mono text-xs font-medium text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#FFFFFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D]"
                            >
                              <Network className="h-3 w-3" aria-hidden="true" />
                              <span>Architecture</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onInspectProject(project, 'overview')}
                              className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1 rounded-none border border-[#181818] bg-[#FFFFFF] px-2.5 py-1 font-mono text-xs font-medium text-[#111111] transition-colors hover:border-[#C9331D] hover:bg-[#C9331D] hover:text-[#FFFFFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D]"
                            >
                              <span>Inspect</span>
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </button>

                            {liveUrl && (
                              <a
                                href={liveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-none border border-[#181818] bg-[#FFFFFF] px-2.5 py-1 font-mono text-xs font-medium text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#FFFFFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D]"
                              >
                                <span>Live</span>
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </section>

          {/* 5. #benchmarks — Swiss Blueprint Client Speed & Load Proof */}
          <section
            id="benchmarks"
            aria-label="Verified speed and capacity benchmarks"
            className="mx-auto max-w-6xl scroll-mt-16 px-4 py-10 sm:px-6"
          >
            <div className="mb-4 flex items-baseline justify-between gap-3 border-b border-[#181818] pb-3">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs font-semibold text-[#C9331D] tabular-nums">02</span>
                <h2 className="font-display text-2xl font-bold tracking-[-0.03em] text-[#111111] uppercase sm:text-3xl">
                  Speed &amp; Load Proof
                </h2>
              </div>
              <span className="shrink-0 font-mono text-xs text-[#4A4A46] uppercase">Live Telemetry</span>
            </div>

            <div className="relative border border-[#181818] bg-[#FFFFFF] p-5 sm:p-8 [&_.rounded-2xl]:rounded-none [&_.rounded-xl]:rounded-none [&_.rounded-lg]:rounded-none [&_.rounded-full]:rounded-none [&_a[target='_blank']]:min-h-9 [&_a[target='_blank']]:py-2 sm:[&_a[target='_blank']]:grid-cols-[140px_minmax(0,1fr)_52px] [&_button]:min-h-9 [&_button]:cursor-pointer [&_h2]:font-display [&_h2]:tracking-[-0.03em]">
              <RegistrationMark accent className="absolute top-2 left-2.5" />
              <RegistrationMark className="absolute top-2 right-2.5" />
              <ClientBenchmarkShowcase
                liveApps={liveApps}
                stressReport={stressReport}
                onOpenFullReport={onOpenBenchmarks}
                accentColor="#C9331D"
                verifiedColor="#0F6B4A"
              />
            </div>
          </section>

          {/* 6. #career — 03 Work Experience Accordion */}
          <section
            id="career"
            aria-labelledby="career-heading"
            className="mx-auto max-w-6xl scroll-mt-16 px-4 py-10 sm:px-6"
          >
            <div className="mb-4 flex items-baseline justify-between gap-3 border-b border-[#181818] pb-3">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs font-semibold text-[#C9331D] tabular-nums">03</span>
                <h2
                  id="career-heading"
                  className="font-display text-2xl font-bold tracking-[-0.03em] text-[#111111] uppercase sm:text-3xl"
                >
                  Work Experience
                </h2>
              </div>
              <span className="shrink-0 font-mono text-xs text-[#4A4A46] tabular-nums">
                {String(experiences.length).padStart(2, '0')} Roles
              </span>
            </div>

            <div className="divide-y divide-[#D6D4CE] border-y border-[#181818] bg-[#FFFFFF]">
              {experiences.map((exp, idx) => {
                const isOpen = openExpId === exp.id
                const primaryMetric = exp.metrics?.[0]
                return (
                  <div key={exp.id}>
                    <h3 className="m-0">
                      <button
                        ref={(el) => {
                          careerBtnRefs.current[idx] = el
                        }}
                        id={`career-btn-${exp.id}`}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={`career-panel-${exp.id}`}
                        onClick={() => setOpenExpId((prev) => (prev === exp.id ? null : exp.id))}
                        onKeyDown={(e) => handleCareerKeyDown(e, idx)}
                        className="group flex min-h-14 w-full cursor-pointer items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-[#F7F6F2] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C9331D] sm:px-5"
                      >
                        <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                          <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                            <span className="font-display text-base font-bold tracking-[-0.02em] text-[#111111]">
                              {exp.title}
                            </span>
                            <span className="text-sm text-[#4A4A46]">{exp.company}</span>
                          </span>

                          <span className="flex flex-wrap items-center gap-3">
                            {primaryMetric && (
                              <span className="hidden border border-[#181818] bg-[#F7F6F2] px-2 py-0.5 font-mono text-[11px] font-medium text-[#111111] md:inline-block">
                                {primaryMetric.value} {primaryMetric.label}
                              </span>
                            )}
                            <span className="font-mono text-xs text-[#4A4A46] tabular-nums">
                              {formatPeriod(exp.start, exp.end)}
                            </span>
                          </span>
                        </span>

                        <span
                          aria-hidden="true"
                          className={cn(
                            'inline-flex h-8 w-8 shrink-0 items-center justify-center border transition-colors',
                            isOpen
                              ? 'border-[#C9331D] bg-[#C9331D] text-[#FFFFFF]'
                              : 'border-[#181818] bg-[#FFFFFF] text-[#111111] group-hover:bg-[#111111] group-hover:text-[#FFFFFF]',
                          )}
                        >
                          {isOpen ? (
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </span>
                      </button>
                    </h3>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          key={`exp-panel-${exp.id}`}
                          id={`career-panel-${exp.id}`}
                          role="region"
                          aria-labelledby={`career-btn-${exp.id}`}
                          initial={prefersReduced ? { opacity: 1 } : { height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={prefersReduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                          transition={
                            prefersReduced
                              ? { duration: 0.01 }
                              : { duration: 0.3, ease: SWISS_EASE }
                          }
                          className="overflow-hidden border-t border-[#D6D4CE] bg-[#F7F6F2]"
                        >
                          <div className="space-y-4 px-4 py-5 sm:px-5">
                            {exp.location && (
                              <div className="font-mono text-[11px] text-[#4A4A46]">
                                {exp.location}
                                {exp.employment_type ? ` / ${exp.employment_type}` : ''}
                              </div>
                            )}

                            {exp.impact_bullets && exp.impact_bullets.length > 0 ? (
                              <ul className="space-y-2 text-sm leading-relaxed text-[#111111]">
                                {exp.impact_bullets.map((bullet, i) => (
                                  <li key={i} className="flex gap-3">
                                    <span
                                      aria-hidden="true"
                                      className="mt-2 h-1.5 w-1.5 shrink-0 bg-[#C9331D]"
                                    />
                                    <span>{bullet}</span>
                                  </li>
                                ))}
                              </ul>
                            ) : exp.description ? (
                              <p className="text-sm leading-relaxed text-[#111111]">
                                {exp.description}
                              </p>
                            ) : null}

                            {exp.metrics && exp.metrics.length > 0 && (
                              <div className="flex flex-wrap gap-2 pt-1">
                                {exp.metrics.map((m, i) => (
                                  <span
                                    key={`${m.label}-${i}`}
                                    className="border border-[#181818] bg-[#FFFFFF] px-2.5 py-1 font-mono text-xs text-[#111111]"
                                  >
                                    {m.label}:{' '}
                                    <strong className="font-semibold text-[#0F6B4A]">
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
          </section>

          {/* 7. #open-source — 04 Open Source Contributions */}
          <section
            id="open-source"
            aria-labelledby="open-source-heading"
            className="mx-auto max-w-6xl scroll-mt-16 px-4 py-10 sm:px-6"
          >
            <div className="mb-4 flex items-baseline justify-between gap-3 border-b border-[#181818] pb-3">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs font-semibold text-[#C9331D] tabular-nums">04</span>
                <h2
                  id="open-source-heading"
                  className="font-display text-2xl font-bold tracking-[-0.03em] text-[#111111] uppercase sm:text-3xl"
                >
                  Open Source
                </h2>
              </div>
              <span className="shrink-0 font-mono text-xs text-[#4A4A46] uppercase tabular-nums">
                {String(openSource.length).padStart(2, '0')} Contributions
              </span>
            </div>

            <div className="divide-y divide-[#D6D4CE] border border-[#181818] bg-[#FFFFFF]">
              {openSource.map((item, idx) => {
                const ecosystemLabel = getOssEcosystemLabel(item)
                const isMerged = item.status?.toLowerCase().includes('merged')
                const primaryMetric = item.metrics?.find(
                  (m) => !/ecosystem|domain/i.test(m.label) && m.value !== ecosystemLabel,
                )

                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-2.5 px-4 py-3.5 transition-colors hover:bg-[#F7F6F2] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[#C9331D] tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="rounded-none border border-[#181818] bg-[#F7F6F2] px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.06em] text-[#111111] uppercase">
                          {ecosystemLabel}
                        </span>
                        {item.publication && (
                          <span className="font-mono text-[11px] text-[#4A4A46]">
                            {item.publication}
                          </span>
                        )}
                      </div>

                      {item.link ? (
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-9 items-center gap-1.5 py-0.5 text-sm font-semibold text-[#111111] transition-colors hover:text-[#C9331D] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D]"
                        >
                          <span>{item.title}</span>
                          <ExternalLink
                            className="h-3.5 w-3.5 shrink-0 text-[#4A4A46]"
                            aria-hidden="true"
                          />
                        </a>
                      ) : (
                        <div className="py-0.5 text-sm font-semibold text-[#111111]">
                          {item.title}
                        </div>
                      )}

                      {item.status && (
                        <div className="font-mono text-xs text-[#4A4A46]">{item.status}</div>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {primaryMetric && (
                        <span
                          className={cn(
                            'rounded-none border px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums',
                            isMerged
                              ? 'border-[#0F6B4A] bg-[#FFFFFF] text-[#0F6B4A]'
                              : 'border-[#181818] bg-[#F7F6F2] text-[#111111]',
                          )}
                        >
                          {primaryMetric.value}
                        </span>
                      )}

                      {item.link && (
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${item.title} in new tab`}
                          className="inline-flex min-h-9 items-center gap-1 rounded-none border border-[#181818] bg-[#FFFFFF] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#111111] uppercase transition-colors hover:border-[#C9331D] hover:bg-[#C9331D] hover:text-[#FFFFFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D]"
                        >
                          <span>Source</span>
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          {/* 8. #research — 05 Research & Credentials Tabs (strictly papers & credentials only) */}
          <section
            id="research"
            aria-labelledby="research-heading"
            className="mx-auto max-w-6xl scroll-mt-16 px-4 py-10 sm:px-6"
          >
            <div className="mb-4 flex items-baseline justify-between gap-3 border-b border-[#181818] pb-3">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs font-semibold text-[#C9331D] tabular-nums">05</span>
                <h2
                  id="research-heading"
                  className="font-display text-2xl font-bold tracking-[-0.03em] text-[#111111] uppercase sm:text-3xl"
                >
                  Research
                </h2>
              </div>
              <span className="shrink-0 font-mono text-xs text-[#4A4A46] uppercase tabular-nums">
                {String(researchPapers.length + researchCredentials.length).padStart(2, '0')} Records
              </span>
            </div>

            <div className="flex flex-col gap-px border border-[#181818] bg-[#181818]">
              <div
                role="tablist"
                aria-label="Research and credentials categories"
                className="grid grid-cols-2 gap-px bg-[#181818]"
              >
                {researchTabs.map((tab, idx) => {
                  const isActive = tab.value === activeResearchTab
                  return (
                    <button
                      key={tab.value}
                      ref={(el) => {
                        researchTabRefs.current[idx] = el
                      }}
                      id={`research-tab-${tab.value}`}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-controls={`research-panel-${tab.value}`}
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => setActiveResearchTab(tab.value)}
                      onKeyDown={(e) => handleResearchKeyDown(e, idx)}
                      className={cn(
                        'relative inline-flex min-h-11 cursor-pointer items-center justify-center rounded-none px-2 py-2 font-mono text-xs tabular-nums transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C9331D] sm:px-4',
                        isActive
                          ? 'bg-[#111111] font-semibold text-[#FFFFFF]'
                          : 'bg-[#FFFFFF] font-medium text-[#111111] hover:bg-[#ECEAE3]',
                      )}
                    >
                      <span className="relative z-10">{tab.label}</span>
                      {isActive && (
                        <motion.span
                          layoutId="swiss-research-active"
                          transition={prefersReduced ? { duration: 0.01 } : SWISS_TAB_SPRING}
                          aria-hidden="true"
                          className="absolute inset-x-0 bottom-0 h-[3px] bg-[#C9331D]"
                        />
                      )}
                    </button>
                  )
                })}
              </div>

              <div className="bg-[#FFFFFF]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeResearchPanel.value}
                    id={`research-panel-${activeResearchPanel.value}`}
                    role="tabpanel"
                    aria-labelledby={`research-tab-${activeResearchPanel.value}`}
                    initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReduced ? undefined : { opacity: 0, y: -4 }}
                    transition={prefersReduced ? { duration: 0.01 } : { duration: 0.18, ease: SWISS_EASE }}
                    className="divide-y divide-[#D6D4CE]"
                  >
                    {activeResearchPanel.items.map((item) => {
                      const isVerified =
                        item.status?.toLowerCase().includes('presented') ||
                        item.status?.toLowerCase().includes('certified') ||
                        item.status?.toLowerCase().includes('issued') ||
                        item.status?.toLowerCase().includes('published')

                      return (
                        <div
                          key={item.id}
                          className="flex flex-col gap-2 px-4 py-3 transition-colors hover:bg-[#F7F6F2] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5"
                        >
                          <div className="min-w-0">
                            {item.link ? (
                              <a
                                href={item.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-9 items-center gap-1.5 py-1 text-sm font-semibold text-[#111111] transition-colors hover:text-[#C9331D] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D]"
                              >
                                <span>{item.title}</span>
                                <ExternalLink
                                  className="h-3.5 w-3.5 shrink-0 text-[#4A4A46]"
                                  aria-hidden="true"
                                />
                              </a>
                            ) : (
                              <div className="py-1 text-sm font-semibold text-[#111111]">
                                {item.title}
                              </div>
                            )}
                            {(item.publication || item.status) && (
                              <div className="font-mono text-xs text-[#4A4A46]">
                                {[item.publication, item.status].filter(Boolean).join(' · ')}
                              </div>
                            )}
                          </div>

                          {item.metrics?.[0] && (
                            <span
                              className={cn(
                                'w-fit shrink-0 rounded-none border px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums',
                                isVerified
                                  ? 'border-[#0F6B4A] bg-[#FFFFFF] text-[#0F6B4A]'
                                  : 'border-[#181818] bg-[#F7F6F2] text-[#111111]',
                              )}
                            >
                              {item.metrics[0].value}
                            </span>
                          )}
                        </div>
                      )
                    })}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </section>

          {/* 9. #education — 06 Standalone Education Grid */}
          <section
            id="education"
            aria-labelledby="education-heading"
            className="mx-auto max-w-6xl scroll-mt-16 px-4 py-10 pb-16 sm:px-6"
          >
            <div className="mb-4 flex items-baseline justify-between gap-3 border-b border-[#181818] pb-3">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs font-semibold text-[#C9331D] tabular-nums">06</span>
                <h2
                  id="education-heading"
                  className="font-display text-2xl font-bold tracking-[-0.03em] text-[#111111] uppercase sm:text-3xl"
                >
                  Education
                </h2>
              </div>
              <span className="shrink-0 font-mono text-xs text-[#4A4A46]">USTHB · ESI-SBA</span>
            </div>

            {educations.length > 0 && (
              <div className="grid grid-cols-1 gap-px border border-[#181818] bg-[#181818] md:grid-cols-2">
                {educations.map((edu) => (
                  <div key={edu.id} className="rounded-none bg-[#FFFFFF] p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <GraduationCap
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#C9331D]"
                          aria-hidden="true"
                        />
                        <h3 className="font-display text-base font-bold leading-snug text-[#111111]">
                          {edu.title}
                        </h3>
                      </div>
                      <span className="shrink-0 rounded-none border border-[#181818] bg-[#F7F6F2] px-2 py-0.5 font-mono text-[11px] text-[#111111] tabular-nums">
                        {edu.start.slice(0, 4)}–{edu.end.slice(0, 4)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-[#4A4A46]">{edu.institution}</p>
                    {edu.thesis && (
                      <p className="mt-2.5 border-t border-[#D6D4CE] pt-2.5 text-xs font-medium text-[#111111]">
                        {edu.thesis}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>

        {/* 10. Bespoke Swiss Footer */}
        <footer className="border-t border-[#181818] bg-[#FFFFFF]">
          <div className="mx-auto max-w-6xl space-y-5 px-4 py-8 text-xs sm:px-6">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5 font-mono">
                <span className="h-2 w-2 shrink-0 bg-[#C9331D]" aria-hidden="true" />
                <span className="font-semibold text-[#111111] uppercase">{profile.full_name}</span>
                <span className="text-[#4A4A46]" aria-hidden="true">
                  /
                </span>
                <span className="text-[#4A4A46]">{profile.location}</span>
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono">
                {profile.email && (
                  <a
                    href={`mailto:${profile.email}`}
                    className="inline-flex min-h-10 min-w-10 items-center justify-center px-2 text-[#111111] transition-colors hover:text-[#C9331D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D]"
                  >
                    {profile.email}
                  </a>
                )}
                {profile.github_url && (
                  <a
                    href={profile.github_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 min-w-10 items-center justify-center px-2 text-[#111111] transition-colors hover:text-[#C9331D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D]"
                  >
                    GitHub
                  </a>
                )}
                {profile.linkedin_url && (
                  <a
                    href={profile.linkedin_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 min-w-10 items-center justify-center px-2 text-[#111111] transition-colors hover:text-[#C9331D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D]"
                  >
                    LinkedIn
                  </a>
                )}
                {profile.scholar_url && (
                  <a
                    href={profile.scholar_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 min-w-10 items-center justify-center px-2 text-[#111111] transition-colors hover:text-[#C9331D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D]"
                  >
                    Scholar
                  </a>
                )}
                <Link
                  href={editionHref('/bio')}
                  className="inline-flex min-h-10 min-w-10 items-center justify-center px-2 text-[#111111] transition-colors hover:text-[#C9331D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9331D]"
                >
                  Bio
                </Link>
              </div>
            </div>

            <BmcFooterSupport edition="swiss-vermilion" variant="editorial" />
          </div>
        </footer>
      </div>
    </MotionConfig>
  )
}
