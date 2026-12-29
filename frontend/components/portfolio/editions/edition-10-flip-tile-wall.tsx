'use client'

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useReducedMotion } from 'framer-motion'
import {
  ArrowUpRight,
  Award,
  BookOpen,
  Briefcase,
  Code2,
  ExternalLink,
  FlaskConical,
  Gauge,
  Github,
  GraduationCap,
  Mail,
  Network,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  User,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react'
import type { EducationData, ExperienceData, ProjectData, PublicationData } from '@/lib/api'
import { formatCompactCount, resolveAppScalingMetrics } from '@/lib/portfolio-data'
import type { PortfolioStressReport } from '@/components/portfolio/benchmark-observatory'
import {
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
import { cn } from '@/lib/utils'

type WallDrawerId = 'benchmarks' | 'career' | 'open-source' | 'research' | 'education' | 'bio'
type MobileTabId = 'stage' | 'tiles' | 'synth'
type FlipTileKey = 'identity' | 'career' | 'oss' | 'benchmarks' | 'research' | 'education'

interface SynthStep {
  slug: string
  label: string
  short: string
  ms: number
  freq: number
}

const DEFAULT_SYNTH_STEPS: Array<{
  slug: string
  label: string
  short: string
  defaultMs: number
  freq: number
}> = [
  { slug: 'autohub', label: 'AutoHub', short: 'AUTO', defaultMs: 75, freq: 523.25 },
  { slug: 'servos', label: 'Servos', short: 'SERV', defaultMs: 76, freq: 493.88 },
  { slug: 'niro', label: 'Niro', short: 'NIRO', defaultMs: 96, freq: 440.0 },
  { slug: 'qff-26', label: 'QFF 26', short: 'QFF', defaultMs: 108, freq: 392.0 },
  { slug: 'flashmind', label: 'FlashMind', short: 'FLSH', defaultMs: 129, freq: 349.23 },
  { slug: 'gemgym', label: 'GemGym', short: 'GGYM', defaultMs: 140, freq: 329.63 },
  { slug: 'gcm-clinic', label: 'GCM Clinic', short: 'GCM', defaultMs: 174, freq: 293.66 },
  { slug: 'opendesk', label: 'OpenDesk', short: 'ODSK', defaultMs: 252, freq: 246.94 },
]

const DEFAULT_BENCHMARK_APPS: Array<{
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

const BARCODE_BARS: readonly number[] = [
  3, 1, 2, 1, 4, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 4, 1, 2, 2, 1, 3, 1, 2, 1, 1, 4, 2, 1, 3, 2, 1, 2,
  1, 3, 1, 2, 4, 1, 2, 1, 3, 1, 1, 2, 3, 2, 1, 2, 1, 3,
]

const DRAWER_META: Record<
  WallDrawerId,
  { title: string; code: string; bg: string; short: string }
> = {
  bio: { title: 'Souala Elhoussine — Biography', code: '01 / IDENTITY', bg: '#FF9CE3', short: 'Bio' },
  benchmarks: { title: '75ms Speed Race & Live Fleet', code: '06 / TELEMETRY', bg: '#FFE14D', short: 'Speed' },
  career: { title: 'Experience 2021 — 2026', code: '03 / CAREER', bg: '#FF5429', short: 'Career' },
  'open-source': { title: 'Open Source Contributions', code: '05 / OSS', bg: '#38D878', short: 'OSS' },
  research: { title: 'Quantum Research & Credentials', code: '07 / RESEARCH', bg: '#F2EFE6', short: 'Research' },
  education: { title: 'Education & Academic Distinction', code: '08 / ACADEMICS', bg: '#6A9BFF', short: 'Education' },
}

const HASH_TO_DRAWER: Record<string, WallDrawerId> = {
  '#bio': 'bio',
  '#benchmarks': 'benchmarks',
  '#career': 'career',
  '#open-source': 'open-source',
  '#research': 'research',
  '#education': 'education',
}

function formatAlgiersTime(date: Date): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Algiers',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date)
  } catch {
    const hh = String((date.getUTCHours() + 1) % 24).padStart(2, '0')
    const mm = String(date.getUTCMinutes()).padStart(2, '0')
    return `${hh}:${mm}`
  }
}

function formatPeriod(start: string, end: string | null): string {
  return `${start} — ${end ?? 'Present'}`
}

function getProjectLatencyMs(project: ProjectData, latencyMap: Record<string, number>): number | null {
  if (project.slug && latencyMap[project.slug] && latencyMap[project.slug] > 0) {
    return Math.round(latencyMap[project.slug])
  }
  const metric = project.metrics?.find((m) => /latency|response/i.test(m.label))
  if (metric) {
    const parsed = parseInt(metric.value.replace(/[^\d]/g, ''), 10)
    if (!Number.isNaN(parsed) && parsed > 0) return parsed
  }
  return null
}

function Asterisk12Spoke({ className, spin }: { className?: string; spin: boolean }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={cn(className, spin && 'animate-[spin_14s_linear_infinite]')}
    >
      {[0, 30, 60, 90, 120, 150].map((deg) => (
        <line
          key={deg}
          x1="32"
          y1="3"
          x2="32"
          y2="61"
          stroke="currentColor"
          strokeWidth="5.4"
          strokeLinecap="butt"
          transform={`rotate(${deg} 32 32)`}
        />
      ))}
    </svg>
  )
}

function DiagonalWedgeAccent({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={className}
    >
      <polygon points="0,0 100,0 100,100" fill="#6A9BFF" />
      <line x1="0" y1="0" x2="100" y2="100" stroke="#111111" strokeWidth="3.5" />
    </svg>
  )
}

function QubitRingsSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 88 88" aria-hidden="true" className={className}>
      <circle cx="44" cy="44" r="39" fill="none" stroke="#111111" strokeWidth="2.4" />
      <circle cx="44" cy="44" r="27" fill="none" stroke="#1D4F91" strokeWidth="2" strokeDasharray="5 3" />
      <circle cx="44" cy="44" r="14" fill="none" stroke="#111111" strokeWidth="2.2" />
      <line x1="44" y1="3" x2="44" y2="85" stroke="#111111" strokeWidth="1.6" strokeOpacity="0.45" />
      <line x1="3" y1="44" x2="85" y2="44" stroke="#111111" strokeWidth="1.6" strokeOpacity="0.45" />
      <circle cx="63" cy="25" r="5" fill="#FF5429" stroke="#111111" strokeWidth="2" />
      <circle cx="44" cy="44" r="4" fill="#111111" />
    </svg>
  )
}

function GithubBarcodeSvg({ className }: { className?: string }) {
  let cursor = 4
  const rects: Array<{ x: number; w: number }> = []
  BARCODE_BARS.forEach((width, index) => {
    const scaled = width * 1.9
    if (index % 2 === 0) {
      rects.push({ x: cursor, w: scaled })
    }
    cursor += scaled + 1.15
  })
  const viewWidth = Math.ceil(cursor + 4)

  return (
    <svg
      viewBox={`0 0 ${viewWidth} 34`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className={className}
    >
      {rects.map((bar, i) => (
        <rect key={i} x={bar.x} y={0} width={bar.w} height={34} fill="#111111" />
      ))}
    </svg>
  )
}

interface FlipCardSurfaceProps {
  flipped: boolean
  reducedMotion: boolean
  onToggle: () => void
  ariaLabel: string
  tileId: string
  frontClassName: string
  backClassName: string
  front: React.ReactNode
  back: React.ReactNode
  className?: string
}

function FlipCardSurface({
  flipped,
  reducedMotion,
  onToggle,
  ariaLabel,
  tileId,
  frontClassName,
  backClassName,
  front,
  back,
  className,
}: FlipCardSurfaceProps) {
  return (
    <button
      type="button"
      data-flip-tile="true"
      data-tile-id={tileId}
      aria-pressed={flipped}
      aria-label={ariaLabel}
      onClick={onToggle}
      style={{ perspective: '1200px' }}
      className={cn(
        'group relative block w-full min-h-0 min-w-0 flex-1 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#111111]',
        className,
      )}
    >
      <div
        style={{
          transformStyle: 'preserve-3d',
          transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          transition: reducedMotion ? 'none' : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="relative h-full w-full"
      >
        <div
          style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
          className={cn('absolute inset-0 flex flex-col justify-between overflow-hidden', frontClassName)}
        >
          {front}
        </div>
        <div
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
          className={cn('absolute inset-0 flex flex-col justify-between overflow-hidden', backClassName)}
        >
          {back}
        </div>
      </div>
    </button>
  )
}

interface LatencyWaveformSynthTileProps {
  steps: SynthStep[]
  reducedMotion: boolean
  onSelectProjectSlug?: (slug: string) => void
  className?: string
}

const LatencyWaveformSynthTile = memo(function LatencyWaveformSynthTile({
  steps,
  reducedMotion,
  onSelectProjectSlug,
  className,
}: LatencyWaveformSynthTileProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(!reducedMotion)
  const [soundEnabled, setSoundEnabled] = useState(false)
  const [phase, setPhase] = useState(0)
  const audioCtxRef = useRef<AudioContext | null>(null)

  const currentStep = steps[activeIndex] ?? steps[0]

  const triggerTone = useCallback((freq: number, ms: number) => {
    if (typeof window === 'undefined') return
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx()
      }
      const ctx = audioCtxRef.current
      if (ctx.state === 'suspended') {
        void ctx.resume()
      }
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, now)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(0.05, now + 0.012)
      const release = Math.min(0.24, Math.max(0.08, ms / 900))
      gain.gain.exponentialRampToValueAtTime(0.0001, now + release)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + release + 0.02)
    } catch {
      // Audio playback blocked or unavailable in headless environments
    }
  }, [])

  useEffect(() => {
    if (!isPlaying || reducedMotion) return
    const stepTimer = window.setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % steps.length
        if (soundEnabled && steps[next]) {
          triggerTone(steps[next].freq, steps[next].ms)
        }
        return next
      })
    }, 780)
    return () => window.clearInterval(stepTimer)
  }, [isPlaying, reducedMotion, soundEnabled, steps, triggerTone])

  useEffect(() => {
    if (!isPlaying || reducedMotion) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(64, now - last)
      last = now
      setPhase((p) => (p + dt * 0.0075) % (Math.PI * 200))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [isPlaying, reducedMotion])

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {})
      }
    }
  }, [])

  const wavePath = useMemo(() => {
    const width = 260
    const midY = 30
    const ms = currentStep?.ms ?? 75
    const normalized = Math.max(0, Math.min(1, (260 - ms) / 200))
    const cycles = 2.2 + normalized * 4.4
    const amp = 11 + normalized * 11
    const points: string[] = []
    const samples = 52
    for (let i = 0; i <= samples; i++) {
      const t = i / samples
      const x = t * width
      const env = Math.sin(t * Math.PI)
      const harmonic =
        Math.sin(t * Math.PI * 2 * cycles + phase) * 0.72 +
        Math.sin(t * Math.PI * 4 * cycles - phase * 1.4) * 0.28
      const y = midY + harmonic * amp * (0.35 + env * 0.65)
      points.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
    }
    return points.join(' ')
  }, [currentStep?.ms, phase])

  const ghostPath = useMemo(() => {
    const width = 260
    const midY = 30
    const ms = currentStep?.ms ?? 75
    const normalized = Math.max(0, Math.min(1, (260 - ms) / 200))
    const cycles = 1.6 + normalized * 3.1
    const amp = 8 + normalized * 7
    const points: string[] = []
    const samples = 44
    for (let i = 0; i <= samples; i++) {
      const t = i / samples
      const x = t * width
      const env = Math.sin(t * Math.PI)
      const y = midY + Math.cos(t * Math.PI * 2 * cycles - phase * 0.8) * amp * (0.3 + env * 0.7)
      points.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
    }
    return points.join(' ')
  }, [currentStep?.ms, phase])

  const handlePadClick = (idx: number) => {
    setActiveIndex(idx)
    const step = steps[idx]
    if (step) {
      triggerTone(step.freq, step.ms)
    }
  }

  return (
    <section
      data-waveform-synth="true"
      aria-label="8-Step Latency Waveform Synth"
      className={cn(
        'flex h-full w-full min-h-0 min-w-0 flex-col justify-between overflow-hidden bg-[#1D4F91] p-2.5 text-[#FFFFFF]',
        className,
      )}
    >
      {/* Top Synth Header */}
      <div className="flex shrink-0 items-center justify-between gap-1.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-black tracking-[0.12em] uppercase text-[#FFE14D]">
            <span className="inline-block h-2 w-2 border border-[#111111] bg-[#FF5429]" aria-hidden="true" />
            <span>04 / LATENCY SYNTH</span>
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5 truncate">
            <span className="font-display text-lg font-black leading-none tracking-tight text-white tabular-nums">
              {currentStep?.ms ?? 75}ms
            </span>
            <span className="truncate font-mono text-[10px] font-extrabold uppercase tracking-wider text-white/90">
              {currentStep?.label ?? 'AutoHub'}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Mute sequencer audio' : 'Enable sequencer audio'}
            className={cn(
              'inline-flex h-7 w-7 items-center justify-center border-2 border-[#111111] transition-colors',
              soundEnabled
                ? 'bg-[#FFE14D] text-[#111111]'
                : 'bg-[#133563] text-white/85 hover:bg-[#19447D]',
            )}
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-pressed={isPlaying}
            aria-label={isPlaying ? 'Pause latency synth' : 'Play latency synth'}
            className={cn(
              'inline-flex h-7 items-center gap-1 border-2 border-[#111111] px-2 font-mono text-[10px] font-black uppercase tracking-wider transition-colors',
              isPlaying
                ? 'bg-[#FF5429] text-[#111111]'
                : 'bg-[#F2EFE6] text-[#111111] hover:bg-[#FFE14D]',
            )}
          >
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
        </div>
      </div>

      {/* Live SVG Oscilloscope */}
      <div className="relative my-1.5 flex min-h-0 flex-1 items-center overflow-hidden border-2 border-[#111111] bg-[#0B1D36]">
        <svg
          viewBox="0 0 260 60"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="h-full w-full"
        >
          <line x1="0" y1="30" x2="260" y2="30" stroke="#234A82" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="65" y1="0" x2="65" y2="60" stroke="#183662" strokeWidth="1" />
          <line x1="130" y1="0" x2="130" y2="60" stroke="#183662" strokeWidth="1" />
          <line x1="195" y1="0" x2="195" y2="60" stroke="#183662" strokeWidth="1" />
          <path d={ghostPath} fill="none" stroke="#FFE14D" strokeOpacity="0.5" strokeWidth="1.5" />
          <path d={wavePath} fill="none" stroke="#FF5429" strokeWidth="2.6" strokeLinecap="round" />
        </svg>

        {onSelectProjectSlug && currentStep && (
          <button
            type="button"
            onClick={() => onSelectProjectSlug(currentStep.slug)}
            className="absolute right-1.5 bottom-1 border-[1.5px] border-[#111111] bg-[#FFE14D] px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-[#111111] transition hover:bg-white"
          >
            Load Stage ↗
          </button>
        )}
      </div>

      {/* 8 Clickable Latency Step Pads */}
      <div className="grid shrink-0 grid-cols-4 gap-1" role="group" aria-label="Latency step pads">
        {steps.map((step, idx) => {
          const isCurrent = idx === activeIndex
          return (
            <button
              key={step.slug}
              type="button"
              onClick={() => handlePadClick(idx)}
              aria-pressed={isCurrent}
              title={`${step.label} — ${step.ms}ms`}
              className={cn(
                'flex flex-col items-start justify-between border-2 border-[#111111] px-1.5 py-1 text-left transition-colors',
                isCurrent
                  ? 'bg-[#FF5429] text-[#111111] shadow-[2px_2px_0_#111111]'
                  : 'bg-[#123360] text-white hover:bg-[#194682]',
              )}
            >
              <span className="font-mono text-[9px] font-black leading-none tracking-tight tabular-nums">
                {step.ms}ms
              </span>
              <span
                className={cn(
                  'mt-0.5 w-full truncate font-mono text-[8px] font-bold uppercase leading-none',
                  isCurrent ? 'text-[#111111]' : 'text-white/80',
                )}
              >
                {step.short}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
})

export function Edition10FlipTileWall({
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
  const reducedMotion = Boolean(useReducedMotion())
  const editionHref = useEditionHref()
  const profile = usePortfolioProfile()

  const [activeProjectIndex, setActiveProjectIndex] = useState(0)
  const [activeDrawer, setActiveDrawer] = useState<WallDrawerId | null>(null)
  const [mobileTab, setMobileTab] = useState<MobileTabId>('stage')
  const [algiersTime, setAlgiersTime] = useState('--:--')
  const [ossFilter, setOssFilter] = useState<string>('ALL')
  const [raceRun, setRaceRun] = useState(1)
  const [flipped, setFlipped] = useState<Record<FlipTileKey, boolean>>({
    identity: false,
    career: false,
    oss: false,
    benchmarks: false,
    research: false,
    education: false,
  })

  const { openSource, researchPapers, researchCredentials } = useMemo(
    () => splitPortfolioTaxonomy(publications),
    [publications],
  )

  const activeProject = projects[activeProjectIndex] ?? projects[0]

  const synthSteps: SynthStep[] = useMemo(
    () =>
      DEFAULT_SYNTH_STEPS.map((step) => ({
        slug: step.slug,
        label: step.label,
        short: step.short,
        ms:
          latencyMap[step.slug] && latencyMap[step.slug] > 0
            ? Math.round(latencyMap[step.slug])
            : step.defaultMs,
        freq: step.freq,
      })),
    [latencyMap],
  )

  const benchmarkApps = useMemo(() => {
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
        : DEFAULT_BENCHMARK_APPS.map((a) => {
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
    return [...source].sort((a, b) => a.ms - b.ms)
  }, [liveApps])

  const fastestMs = benchmarkApps[0]?.ms ?? 75
  const reqPerSec = Math.round(stressReport?.requestsPerSecond ?? 408)
  const currentRole = experiences[0]

  const ossEcosystems = useMemo(() => {
    const set = new Set<string>()
    for (const item of openSource) {
      set.add(getOssEcosystemLabel(item))
    }
    return ['ALL', ...Array.from(set)]
  }, [openSource])

  const filteredOss = useMemo(() => {
    if (ossFilter === 'ALL') return openSource
    return openSource.filter((item) => getOssEcosystemLabel(item) === ossFilter)
  }, [openSource, ossFilter])

  const toggleFlip = useCallback((key: FlipTileKey) => {
    setFlipped((prev) => ({ ...prev, [key]: !prev[key] }))
  }, [])

  const openDrawer = useCallback((drawer: WallDrawerId) => {
    setActiveDrawer(drawer)
    if (typeof window !== 'undefined') {
      const targetHash = `#${drawer}`
      if (window.location.hash !== targetHash) {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}${targetHash}`,
        )
      }
    }
  }, [])

  const closeDrawer = useCallback(() => {
    setActiveDrawer(null)
    if (typeof window !== 'undefined' && HASH_TO_DRAWER[window.location.hash]) {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}#work`,
      )
    }
  }, [])

  // Live Algiers clock
  useEffect(() => {
    const updateClock = () => setAlgiersTime(formatAlgiersTime(new Date()))
    updateClock()
    const timer = window.setInterval(updateClock, 30_000)
    return () => window.clearInterval(timer)
  }, [])

  // Sync window.location.hash on mount & hashchange
  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.toLowerCase()
      if (hash === '#work' || hash === '') {
        setActiveDrawer(null)
        return
      }
      const matched = HASH_TO_DRAWER[hash]
      if (matched) {
        setActiveDrawer(matched)
      }
    }

    syncFromHash()
    window.addEventListener('hashchange', syncFromHash)
    return () => window.removeEventListener('hashchange', syncFromHash)
  }, [])

  // Close in-wall drawer on Escape
  useEffect(() => {
    if (!activeDrawer) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeDrawer()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeDrawer, closeDrawer])

  const handleSelectProjectSlug = useCallback(
    (slug: string) => {
      const idx = projects.findIndex((p) => p.slug === slug)
      if (idx >= 0) {
        setActiveProjectIndex(idx)
        setMobileTab('stage')
      }
    },
    [projects],
  )

  const activeLatencyMs = activeProject ? getProjectLatencyMs(activeProject, latencyMap) : null
  const fastestSecondsLabel = (fastestMs / 1000).toFixed(2)
  const speedRatioPct = Math.max(14, Math.min(35, Math.round((fastestMs / 400) * 100)))

  return (
    <div
      data-flip-wall="true"
      className="relative h-dvh w-screen overflow-hidden bg-[#111111] p-[2px] text-[#111111] select-none"
    >
      {/* Unified Responsive Canvas: Mobile 3-Tab Flex Stack | Desktop 12x6 Pop-Bauhaus Poster Grid */}
      <div className="flex h-full w-full flex-col gap-[2px] overflow-hidden lg:grid lg:grid-cols-12 lg:grid-rows-6 lg:gap-[2px]">
        {/* Mobile-Only Compact Masthead + 3-Tab Switcher (< lg) */}
        <header className="flex shrink-0 flex-col gap-[2px] bg-[#111111] lg:hidden">
          <div className="flex items-center justify-between gap-2 bg-[#FF9CE3] px-3 py-1.5">
            <div className="flex min-w-0 items-center gap-2">
              <Asterisk12Spoke className="h-6 w-6 shrink-0 text-[#111111]" spin={!reducedMotion} />
              <div className="min-w-0">
                <div className="truncate font-display text-xs font-black tracking-tight uppercase text-[#111111]">
                  SOUALA ELHOUSSINE
                </div>
                <div className="font-mono text-[9px] font-extrabold uppercase tracking-wider text-[#111111]/85">
                  Algiers, DZ · {algiersTime}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => openDrawer('bio')}
                className="border-2 border-[#111111] bg-[#111111] px-1.5 py-0.5 font-mono text-[10px] font-black uppercase text-[#FF9CE3]"
              >
                Bio
              </button>
              <Link
                href={editionHref('/bio')}
                className="border-2 border-[#111111] bg-[#FFFFFF] px-1.5 py-0.5 font-mono text-[10px] font-black uppercase text-[#111111]"
              >
                /bio
              </Link>
              <Link
                href={editionHref('/blogs')}
                className="border-2 border-[#111111] bg-[#FFE14D] px-1.5 py-0.5 font-mono text-[10px] font-black uppercase text-[#111111]"
              >
                /blogs
              </Link>
            </div>
          </div>

          <nav aria-label="Mobile wall views" className="grid grid-cols-3 gap-[2px] bg-[#111111]">
            {(
              [
                { id: 'stage', label: 'Stage' },
                { id: 'tiles', label: 'Flip Tiles' },
                { id: 'synth', label: 'Synth' },
              ] as const
            ).map((tab) => {
              const active = mobileTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setMobileTab(tab.id)}
                  className={cn(
                    'py-1.5 font-mono text-[11px] font-black uppercase tracking-wider transition-colors',
                    active
                      ? 'bg-[#111111] text-[#FFE14D]'
                      : 'bg-[#F2EFE6] text-[#111111] hover:bg-[#FFE14D]',
                  )}
                >
                  {tab.label}
                </button>
              )
            })}
          </nav>
        </header>

        {/* TILE 2 — Center 6x4 Theatre Tile: ZERO Black Letterbox Bars (#FFFFFF + Exact 16:9 Stage + #FFE14D Pop-Bauhaus Control Deck) */}
        <main
          aria-label="Live System Stage"
          className={cn(
            mobileTab === 'stage' ? 'flex flex-1 min-h-0' : 'hidden',
            'min-w-0 flex-col overflow-hidden bg-[#FFFFFF] lg:col-start-4 lg:col-span-6 lg:row-start-1 lg:row-span-4 lg:flex',
          )}
        >
          {activeProject && (
            <>
              {/* Top Compact Bauhaus Masthead Strip */}
              <div className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-[#111111] bg-[#FFFFFF] px-3 py-1.5">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="inline-flex shrink-0 items-center border-2 border-[#111111] bg-[#111111] px-1.5 py-0.5 font-mono text-[11px] font-black leading-none text-[#FFE14D] tabular-nums">
                    {String(activeProjectIndex + 1).padStart(2, '0')}/
                    {String(projects.length).padStart(2, '0')}
                  </span>
                  <h1 className="truncate font-display text-base font-black leading-none tracking-[-0.03em] uppercase text-[#111111] sm:text-lg">
                    {activeProject.title}
                  </h1>
                  {activeLatencyMs !== null && (
                    <span className="inline-flex shrink-0 items-center gap-1 border-2 border-[#111111] bg-[#38D878] px-1.5 py-0.5 font-mono text-[10px] font-black leading-none text-[#111111] tabular-nums">
                      <Zap className="h-2.5 w-2.5" aria-hidden="true" />
                      {activeLatencyMs}ms
                    </span>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onInspectProject(activeProject, 'architecture')}
                    className="inline-flex h-7 items-center gap-1 border-2 border-[#111111] bg-[#F2EFE6] px-2 font-mono text-[10px] font-black uppercase tracking-wide text-[#111111] transition-colors hover:bg-[#6A9BFF]"
                  >
                    <Network className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">Architecture</span>
                    <span className="sm:hidden">Arch</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectProject(activeProject, 'overview')}
                    className="inline-flex h-7 items-center gap-1 border-2 border-[#111111] bg-[#111111] px-2 font-mono text-[10px] font-black uppercase tracking-wide text-[#FFFFFF] transition-colors hover:bg-[#FF5429] hover:text-[#111111]"
                  >
                    <span>Case Study</span>
                    <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Center Exact 16:9 Stage — ZERO Black Margins Above, Below, or Beside */}
              <div className="aspect-video w-full max-h-[58%] shrink-0 overflow-hidden border-b-2 border-[#111111] bg-[#F2EFE6]">
                <E2EVideoStage
                  project={activeProject}
                  priority
                  edition="flip-tile-wall"
                  onInspect={() => onInspectProject(activeProject, 'overview')}
                  className="h-full w-full rounded-none border-0"
                />
              </div>

              {/* Bottom Bold Pop-Bauhaus Control Deck (#FFE14D) */}
              <div className="flex min-h-0 flex-1 flex-col justify-between gap-2 overflow-hidden bg-[#FFE14D] p-2.5">
                <div className="flex min-h-0 flex-col gap-1.5">
                  {/* Bold 1-line summary + Live link */}
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-display text-xs font-black tracking-tight text-[#111111] sm:text-sm">
                      {activeProject.tagline || activeProject.description}
                    </p>
                    {activeProject.live_url && (
                      <a
                        href={activeProject.live_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 border-2 border-[#111111] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] font-black uppercase text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#FFE14D]"
                      >
                        <span>Live</span>
                        <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  {/* Crisp Bauhaus Tech & Metric Stamps */}
                  <div className="flex flex-wrap items-center gap-1 overflow-hidden max-h-[24px]">
                    {activeProject.metrics?.slice(0, 2).map((m, idx) => (
                      <span
                        key={`${m.label}-${idx}`}
                        className="inline-flex items-center gap-1 border-[1.5px] border-[#111111] bg-[#111111] px-1.5 py-0.5 font-mono text-[9px] font-black uppercase leading-none text-[#FFE14D]"
                      >
                        <span>{m.label}:</span>
                        <span className="text-[#FFFFFF]">{m.value}</span>
                      </span>
                    ))}
                    {activeProject.tech?.slice(0, 4).map((tech) => (
                      <span
                        key={tech}
                        className="inline-flex items-center border-[1.5px] border-[#111111] bg-[#F2EFE6] px-1.5 py-0.5 font-mono text-[9px] font-black uppercase leading-none text-[#111111]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Crisp 14-Project Numbered Bauhaus Selector Bar */}
                <div className="flex shrink-0 flex-col gap-1">
                  <div className="flex items-center justify-between font-mono text-[9px] font-black uppercase tracking-[0.12em] text-[#111111]/80">
                    <span>SHIPPED SYSTEMS INDEX · SELECT 01—{String(projects.length).padStart(2, '0')}</span>
                    <span className="hidden sm:inline">CLICK NUMBER TO SWITCH STAGE</span>
                  </div>
                  <div
                    role="tablist"
                    aria-label="Shipped systems index"
                    className="grid grid-cols-7 gap-[2px] border-2 border-[#111111] bg-[#111111] sm:grid-cols-14"
                  >
                    {projects.map((project, idx) => {
                      const isSelected = idx === activeProjectIndex
                      return (
                        <button
                          key={project.id}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          title={`${String(idx + 1).padStart(2, '0')} · ${project.title}`}
                          onClick={() => setActiveProjectIndex(idx)}
                          className={cn(
                            'flex h-8 items-center justify-center font-mono text-[11px] font-black tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF5429] xl:h-9',
                            isSelected
                              ? 'bg-[#111111] text-[#FFE14D]'
                              : 'bg-[#FFFFFF] text-[#111111] hover:bg-[#FF9CE3]',
                          )}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </>
          )}
        </main>

        {/* TILE 4 — Playable 8-Step Latency Waveform Synth (#1D4F91 + #FF5429, lg:col-span-3 lg:row-span-2) */}
        <div
          className={cn(
            mobileTab === 'synth' ? 'flex flex-1 min-h-0' : 'hidden',
            'min-w-0 overflow-hidden lg:col-start-1 lg:col-span-3 lg:row-start-3 lg:row-span-2 lg:flex',
          )}
        >
          <LatencyWaveformSynthTile
            steps={synthSteps}
            reducedMotion={reducedMotion}
            onSelectProjectSlug={handleSelectProjectSlug}
          />
        </div>

        {/* FLIP-TILE MOSAIC GROUP: 2x4 Grid on Mobile 'Flip Tiles' tab | Direct Grid Children on Desktop via lg:contents */}
        <div
          className={cn(
            mobileTab === 'tiles'
              ? 'grid flex-1 min-h-0 grid-cols-2 grid-rows-4 gap-[2px] bg-[#111111]'
              : 'hidden',
            'lg:contents',
          )}
        >
          {/* TILE 1 — Identity 3D Flip Tile (#FF9CE3, lg:col-span-3 lg:row-span-2) */}
          <div className="col-span-2 flex min-h-0 min-w-0 flex-col overflow-hidden bg-[#FF9CE3] lg:col-start-1 lg:col-span-3 lg:row-start-1 lg:row-span-2">
            <FlipCardSurface
              tileId="identity"
              flipped={flipped.identity}
              reducedMotion={reducedMotion}
              onToggle={() => toggleFlip('identity')}
              ariaLabel="Flip Souala Elhoussine identity tile"
              frontClassName="bg-[#FF9CE3] p-2.5 lg:p-3 text-[#111111]"
              backClassName="bg-[#111111] p-2.5 lg:p-3 text-[#F2EFE6]"
              front={
                <>
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-mono text-[10px] font-black uppercase tracking-[0.08em] text-[#111111]">
                      ALGIERS, DZ · <span className="tabular-nums">{algiersTime}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 border-[1.5px] border-[#111111] bg-[#111111] px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-[#FF9CE3]">
                      <RotateCw className="h-2.5 w-2.5" aria-hidden="true" />
                      3D FLIP
                    </span>
                  </div>

                  <div className="my-auto flex flex-col justify-center">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-[clamp(1.9rem,3.1vw,3.4rem)] font-black leading-[0.86] tracking-[-0.05em] uppercase text-[#111111]">
                        SOUALA
                      </span>
                      <Asterisk12Spoke
                        className="h-12 w-12 shrink-0 text-[#111111] sm:h-14 sm:w-14 xl:h-16 xl:w-16"
                        spin={!reducedMotion}
                      />
                    </div>
                    <div className="font-display text-[clamp(1.9rem,3.1vw,3.4rem)] font-black leading-[0.86] tracking-[-0.05em] uppercase text-[#111111]">
                      ELHOUSSINE
                    </div>
                  </div>
                </>
              }
              back={
                <>
                  <div className="flex items-center justify-between font-mono text-[10px] font-black uppercase tracking-widest text-[#FF9CE3]">
                    <span>01 / PROFILE</span>
                    <RotateCw className="h-3 w-3" aria-hidden="true" />
                  </div>
                  <div className="my-auto space-y-1">
                    <p className="font-display text-xs font-black leading-snug tracking-tight text-white sm:text-sm">
                      Akakus Oil Operations · Kodotiq · #1 Quantum PhD @ USTHB
                    </p>
                    <p className="text-[11px] leading-snug text-[#F2EFE6]/80">
                      Full-stack distributed systems architect &amp; quantum computing researcher shipping
                      sub-100ms production platforms.
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-1 border-t border-[#FF9CE3]/35 pt-1.5 font-mono text-[9px] font-black uppercase text-[#FFE14D]">
                    <span>{projects.length} Systems</span>
                    <span>51 Containers</span>
                    <span>{fastestMs}ms p50</span>
                  </div>
                </>
              }
            />
            <div className="flex shrink-0 items-center justify-between border-t-2 border-[#111111] bg-[#FF9CE3]">
              <button
                type="button"
                data-wall-drawer="bio"
                onClick={() => openDrawer('bio')}
                className="flex flex-1 items-center justify-between px-2.5 py-1.5 font-mono text-[10px] font-black uppercase tracking-wider text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#FF9CE3]"
              >
                <span>Open Bio Drawer</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* TILE 3 — Experience 21—26 Flip + Diagonal Corner Wedge (#FF5429 + #6A9BFF, lg:col-span-3 lg:row-span-2) */}
          <div className="flex min-h-0 min-w-0 flex-col overflow-hidden bg-[#FF5429] lg:col-start-10 lg:col-span-3 lg:row-start-1 lg:row-span-2">
            <FlipCardSurface
              tileId="career"
              flipped={flipped.career}
              reducedMotion={reducedMotion}
              onToggle={() => toggleFlip('career')}
              ariaLabel="Flip Career 21 to 26 experience tile"
              frontClassName="relative bg-[#FF5429] p-2.5 lg:p-3 text-[#111111]"
              backClassName="bg-[#111111] p-2.5 lg:p-3 text-[#F2EFE6]"
              front={
                <>
                  {/* Diagonal two-tone #6A9BFF Bauhaus corner wedge */}
                  <DiagonalWedgeAccent className="pointer-events-none absolute top-0 right-0 h-16 w-16 sm:h-20 sm:w-20 lg:h-24 lg:w-24" />

                  <div className="relative z-10 flex items-center justify-between font-mono text-[10px] font-black uppercase tracking-wider">
                    <span className="border-[1.5px] border-[#111111] bg-[#FFE14D] px-1.5 py-0.5 text-[9px] font-black leading-none">
                      {experiences.length} ROLES
                    </span>
                  </div>

                  <div className="relative z-10 my-auto">
                    <div className="font-display text-[2.2rem] font-black leading-none tracking-[-0.06em] tabular-nums sm:text-[2.6rem] lg:text-[clamp(2.4rem,4vw,4.2rem)]">
                      21—26
                    </div>
                    <p className="mt-1 truncate font-mono text-[10px] font-black uppercase tracking-wide text-[#111111] lg:text-[11px]">
                      EXPERIENCE · {currentRole ? currentRole.company.split(' ')[0] : 'AKAKUS'}
                    </p>
                  </div>
                </>
              }
              back={
                <>
                  <div className="flex items-center justify-between font-mono text-[10px] font-black uppercase text-[#FF5429]">
                    <span>CAREER TIMELINE</span>
                    <Briefcase className="h-3 w-3" aria-hidden="true" />
                  </div>
                  <ul className="my-auto space-y-1 text-[10px] leading-tight">
                    {experiences.slice(0, 4).map((exp) => (
                      <li key={exp.id} className="flex items-baseline justify-between gap-1.5 truncate">
                        <span className="truncate font-bold text-white">{exp.company}</span>
                        <span className="shrink-0 font-mono text-[9px] font-bold text-[#FF5429]">
                          {exp.start.slice(0, 4)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              }
            />
            <div className="flex shrink-0 items-center justify-between border-t-2 border-[#111111] bg-[#FF5429]">
              <button
                type="button"
                data-wall-drawer="career"
                onClick={() => openDrawer('career')}
                className="flex flex-1 items-center justify-between px-2.5 py-1.5 font-mono text-[10px] font-black uppercase tracking-wider text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#FFE14D]"
              >
                <span>Open All Roles</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* TILE 5 — Open Source </> OSS Poster Tile (#38D878, lg:col-span-3 lg:row-span-2) */}
          <div className="flex min-h-0 min-w-0 flex-col overflow-hidden bg-[#38D878] lg:col-start-10 lg:col-span-3 lg:row-start-3 lg:row-span-2">
            <FlipCardSurface
              tileId="oss"
              flipped={flipped.oss}
              reducedMotion={reducedMotion}
              onToggle={() => toggleFlip('oss')}
              ariaLabel="Flip Open Source OSS tile"
              frontClassName="bg-[#38D878] p-2.5 lg:p-3 text-[#111111]"
              backClassName="bg-[#111111] p-2.5 lg:p-3 text-[#F2EFE6]"
              front={
                <>
                  <div className="flex items-center justify-between font-mono text-[10px] font-black uppercase tracking-wider">
                    <span>05 / UPSTREAM</span>
                    <span className="border-[1.5px] border-[#111111] bg-[#111111] px-1.5 py-0.5 text-[9px] font-black leading-none text-[#38D878]">
                      OSS · {openSource.length} PRS
                    </span>
                  </div>

                  <div className="my-auto flex items-baseline gap-2">
                    <span className="font-mono text-[2.2rem] font-black leading-none tracking-[-0.06em] sm:text-[2.6rem] lg:text-[clamp(2.6rem,4.2vw,4.4rem)]">
                      &lt;/&gt;
                    </span>
                    <span className="font-display text-lg font-black leading-none tracking-[-0.04em] uppercase lg:text-2xl">
                      OSS
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1 overflow-hidden max-h-[22px]">
                    <span className="border-[1.5px] border-[#111111] bg-[#FFFFFF] px-1.5 py-0.5 font-mono text-[8.5px] font-black uppercase leading-none text-[#111111]">
                      LARAVEL #62445
                    </span>
                    <span className="border-[1.5px] border-[#111111] bg-[#FFE14D] px-1.5 py-0.5 font-mono text-[8.5px] font-black uppercase leading-none text-[#111111]">
                      FLOCK #164
                    </span>
                    <span className="hidden border-[1.5px] border-[#111111] bg-[#6A9BFF] px-1.5 py-0.5 font-mono text-[8.5px] font-black uppercase leading-none text-[#111111] xl:inline-block">
                      QISKIT
                    </span>
                  </div>
                </>
              }
              back={
                <>
                  <div className="flex items-center justify-between font-mono text-[10px] font-black uppercase text-[#38D878]">
                    <span>ECOSYSTEMS</span>
                    <Code2 className="h-3 w-3" aria-hidden="true" />
                  </div>
                  <div className="my-auto flex flex-wrap gap-1">
                    {ossEcosystems
                      .filter((e) => e !== 'ALL')
                      .map((eco) => {
                        const count = openSource.filter((i) => getOssEcosystemLabel(i) === eco).length
                        return (
                          <span
                            key={eco}
                            className="border border-[#38D878] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#38D878]"
                          >
                            {eco} ({count})
                          </span>
                        )
                      })}
                  </div>
                  <p className="truncate font-mono text-[9px] text-[#F2EFE6]/75">
                    Laravel · Flock CLI · IBM Qiskit · iQuantum
                  </p>
                </>
              }
            />
            <div className="flex shrink-0 items-center justify-between border-t-2 border-[#111111] bg-[#38D878]">
              <button
                type="button"
                data-wall-drawer="open-source"
                onClick={() => openDrawer('open-source')}
                className="flex flex-1 items-center justify-between px-2.5 py-1.5 font-mono text-[10px] font-black uppercase tracking-wider text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#38D878]"
              >
                <span>Open OSS Deck</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* TILE 6 — 75MS Speed Race Poster Tile (#FFE14D, lg:col-span-3 lg:row-span-2) */}
          <div className="flex min-h-0 min-w-0 flex-col overflow-hidden bg-[#FFE14D] lg:col-start-1 lg:col-span-3 lg:row-start-5 lg:row-span-2">
            <FlipCardSurface
              tileId="benchmarks"
              flipped={flipped.benchmarks}
              reducedMotion={reducedMotion}
              onToggle={() => toggleFlip('benchmarks')}
              ariaLabel="Flip 75ms Speed Race tile"
              frontClassName="bg-[#FFE14D] p-2.5 lg:p-3 text-[#111111]"
              backClassName="bg-[#111111] p-2.5 lg:p-3 text-[#F2EFE6]"
              front={
                <>
                  <div className="flex items-center justify-between font-mono text-[10px] font-black uppercase tracking-wider">
                    <span>06 / SPEED RACE</span>
                    <span className="border-[1.5px] border-[#111111] bg-[#111111] px-1.5 py-0.5 text-[9px] font-black leading-none text-[#38D878]">
                      0.0% ERR
                    </span>
                  </div>

                  <div className="my-auto">
                    <div className="font-display text-[2.2rem] font-black leading-none tracking-[-0.06em] tabular-nums sm:text-[2.6rem] lg:text-[clamp(2.5rem,4.2vw,4.5rem)]">
                      {fastestMs}MS
                    </div>

                    {/* Visual mini speed-bar graphic: 0.07s vs 0.40s blink */}
                    <div className="mt-2 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <div className="h-3 flex-1 border-[1.5px] border-[#111111] bg-[#FFFFFF]">
                          <div
                            style={{ width: `${speedRatioPct}%` }}
                            className="h-full border-r-[1.5px] border-[#111111] bg-[#38D878]"
                          />
                        </div>
                        <span className="w-16 shrink-0 font-mono text-[9px] font-black uppercase leading-none tabular-nums">
                          {fastestSecondsLabel}s LIVE
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="h-3 flex-1 border-[1.5px] border-[#111111] bg-[#FF5429]" />
                        <span className="w-16 shrink-0 font-mono text-[9px] font-black uppercase leading-none tabular-nums">
                          0.40s BLINK
                        </span>
                      </div>
                    </div>
                  </div>
                </>
              }
              back={
                <>
                  <div className="flex items-center justify-between font-mono text-[10px] font-black uppercase text-[#FFE14D]">
                    <span>STRESS TELEMETRY</span>
                    <Gauge className="h-3 w-3" aria-hidden="true" />
                  </div>
                  <div className="my-auto space-y-1 font-mono text-[10px]">
                    <div className="font-black text-white">{reqPerSec} REQ/SEC SUSTAINED</div>
                    <div className="font-bold text-[#FFE14D]">5× FASTER THAN EYE BLINK</div>
                    <div className="text-[#F2EFE6]/75">51 CONTAINERS · 3 VPS CLUSTERS</div>
                  </div>
                </>
              }
            />
            <div className="flex shrink-0 divide-x-2 divide-[#111111] border-t-2 border-[#111111] bg-[#FFE14D]">
              <button
                type="button"
                data-wall-drawer="benchmarks"
                onClick={() => openDrawer('benchmarks')}
                className="flex flex-1 items-center justify-between px-2 py-1.5 font-mono text-[10px] font-black uppercase tracking-tight text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#FFE14D]"
              >
                <span className="truncate">Open Speed Race</span>
                <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onOpenBenchmarks}
                aria-label="Open full raw benchmarks report"
                className="shrink-0 px-2.5 py-1.5 font-mono text-[10px] font-black uppercase text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#FFFFFF]"
              >
                Raw
              </button>
            </div>
          </div>

          {/* TILE 7 — Quantum Research #1 / QUANTUM Poster Tile (#F2EFE6, lg:col-span-3 lg:row-span-2) */}
          <div className="flex min-h-0 min-w-0 flex-col overflow-hidden bg-[#F2EFE6] lg:col-start-4 lg:col-span-3 lg:row-start-5 lg:row-span-2">
            <FlipCardSurface
              tileId="research"
              flipped={flipped.research}
              reducedMotion={reducedMotion}
              onToggle={() => toggleFlip('research')}
              ariaLabel="Flip Quantum Research tile"
              frontClassName="relative bg-[#F2EFE6] p-2.5 lg:p-3 text-[#111111]"
              backClassName="bg-[#111111] p-2.5 lg:p-3 text-[#F2EFE6]"
              front={
                <>
                  {/* Concentric qubit rings SVG accent */}
                  <QubitRingsSvg className="pointer-events-none absolute -top-3 -right-3 h-20 w-20 opacity-85 lg:top-1.5 lg:right-1.5 lg:h-24 lg:w-24" />

                  <div className="relative z-10 flex items-center gap-1.5 font-mono text-[10px] font-black uppercase tracking-wider">
                    <span className="border-[1.5px] border-[#111111] bg-[#111111] px-1.5 py-0.5 text-[9px] font-black leading-none text-[#FFE14D]">
                      #1 / 3,000+
                    </span>
                    <span className="hidden sm:inline text-[#111111]/75">07 / LAB</span>
                  </div>

                  <div className="relative z-10 my-auto">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-[1.6rem] font-black leading-[0.9] tracking-[-0.05em] uppercase sm:text-[2rem] lg:text-[clamp(2.1rem,3.4vw,3.6rem)]">
                        #1
                      </span>
                    </div>
                    <div className="font-display text-[1.4rem] font-black leading-[0.9] tracking-[-0.05em] uppercase sm:text-[1.85rem] lg:text-[clamp(2.1rem,3.4vw,3.6rem)]">
                      QUANTUM
                    </div>
                  </div>

                  <p className="relative z-10 truncate font-mono text-[10px] font-black uppercase tracking-wide text-[#1D4F91]">
                    USTHB RIIMA · QCAI 2026
                  </p>
                </>
              }
              back={
                <>
                  <div className="flex items-center justify-between font-mono text-[10px] font-black uppercase text-[#FFE14D]">
                    <span>QUANTUM LAB</span>
                    <FlaskConical className="h-3 w-3" aria-hidden="true" />
                  </div>
                  <div className="my-auto space-y-1 text-[10px] leading-tight">
                    <div className="font-bold text-white">
                      {researchPapers.length} Papers &amp; Benchmarks
                    </div>
                    <div className="font-bold text-[#6A9BFF]">
                      {researchCredentials.length} Quantum Credentials
                    </div>
                    <div className="truncate text-[#F2EFE6]/75">
                      LQR-to-QUBO · Google VQCC · QEC · IBM QGSS
                    </div>
                  </div>
                </>
              }
            />
            <div className="flex shrink-0 items-center justify-between border-t-2 border-[#111111] bg-[#F2EFE6]">
              <button
                type="button"
                data-wall-drawer="research"
                onClick={() => openDrawer('research')}
                className="flex flex-1 items-center justify-between px-2.5 py-1.5 font-mono text-[10px] font-black uppercase tracking-wider text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#F2EFE6]"
              >
                <span>Open Research</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* TILE 8 — Education USTHB / ESI-SBA Poster Tile (#6A9BFF, lg:col-span-3 lg:row-span-2) */}
          <div className="flex min-h-0 min-w-0 flex-col overflow-hidden bg-[#6A9BFF] lg:col-start-7 lg:col-span-3 lg:row-start-5 lg:row-span-2">
            <FlipCardSurface
              tileId="education"
              flipped={flipped.education}
              reducedMotion={reducedMotion}
              onToggle={() => toggleFlip('education')}
              ariaLabel="Flip Education tile"
              frontClassName="bg-[#6A9BFF] p-2.5 lg:p-3 text-[#111111]"
              backClassName="bg-[#111111] p-2.5 lg:p-3 text-[#F2EFE6]"
              front={
                <>
                  <div className="flex items-center justify-between font-mono text-[10px] font-black uppercase tracking-wider">
                    <span>08 / ACADEMICS</span>
                    <span className="border-[1.5px] border-[#111111] bg-[#FFFFFF] px-1.5 py-0.5 text-[9px] font-black leading-none">
                      20/20 ARCH
                    </span>
                  </div>

                  <div className="my-auto">
                    <div className="font-display text-[1.45rem] font-black leading-[0.9] tracking-[-0.05em] uppercase sm:text-[1.9rem] lg:text-[clamp(2rem,3.2vw,3.4rem)]">
                      USTHB
                    </div>
                    <div className="font-display text-[1.45rem] font-black leading-[0.9] tracking-[-0.05em] uppercase sm:text-[1.9rem] lg:text-[clamp(2rem,3.2vw,3.4rem)]">
                      ESI-SBA
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1">
                    <span className="border-[1.5px] border-[#111111] bg-[#FFE14D] px-1.5 py-0.5 font-mono text-[9.5px] font-black uppercase leading-none text-[#111111]">
                      PHD · 2025—2029
                    </span>
                  </div>
                </>
              }
              back={
                <>
                  <div className="flex items-center justify-between font-mono text-[10px] font-black uppercase text-[#6A9BFF]">
                    <span>DEGREES</span>
                    <GraduationCap className="h-3 w-3" aria-hidden="true" />
                  </div>
                  <ul className="my-auto space-y-1 text-[10px] leading-tight">
                    {educations.slice(0, 2).map((edu) => (
                      <li key={edu.id} className="space-y-0.5">
                        <div className="truncate font-bold text-white">{edu.title}</div>
                        <div className="font-mono text-[9px] font-bold text-[#6A9BFF]">
                          {edu.start} — {edu.end}
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              }
            />
            <div className="flex shrink-0 items-center justify-between border-t-2 border-[#111111] bg-[#6A9BFF]">
              <button
                type="button"
                data-wall-drawer="education"
                onClick={() => openDrawer('education')}
                className="flex flex-1 items-center justify-between px-2.5 py-1.5 font-mono text-[10px] font-black uppercase tracking-wider text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#6A9BFF]"
              >
                <span>Open Education</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* TILE 9 — SAY / HELLO. Poster Tile + GitHub Barcode + /BIO & /BLOGS (#FF9CE3, lg:col-span-3 lg:row-span-2) */}
          <footer
            aria-label="Contact and navigation"
            className="flex min-h-0 min-w-0 flex-col justify-between overflow-hidden bg-[#FF9CE3] p-2.5 text-[#111111] lg:col-start-10 lg:col-span-3 lg:row-start-5 lg:row-span-2 lg:p-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="font-display text-[1.45rem] font-black leading-[0.88] tracking-[-0.05em] uppercase sm:text-[1.9rem] lg:text-[clamp(2.1rem,3.3vw,3.5rem)]">
                SAY
                <br />
                HELLO.
              </div>
              <div className="flex w-16 shrink-0 flex-col items-end gap-1 sm:w-20 lg:w-24">
                <GithubBarcodeSvg className="h-7 w-full lg:h-9" />
                <span className="font-mono text-[8.5px] font-black uppercase tracking-widest text-[#111111]">
                  ELHOCEYNE
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1.5">
              <Link
                href={editionHref('/bio')}
                className="inline-flex items-center justify-between border-2 border-[#111111] bg-[#FFFFFF] px-2 py-1 font-mono text-[10px] font-black uppercase text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#FFE14D]"
              >
                <span>/BIO</span>
                <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
              </Link>
              <Link
                href={editionHref('/blogs')}
                className="inline-flex items-center justify-between border-2 border-[#111111] bg-[#FFE14D] px-2 py-1 font-mono text-[10px] font-black uppercase text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#FFE14D]"
              >
                <span>/BLOGS</span>
                <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
              </Link>
              <a
                href={`mailto:${profile.email}`}
                className="inline-flex items-center justify-between border-2 border-[#111111] bg-[#F2EFE6] px-2 py-1 font-mono text-[10px] font-black uppercase text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#FFFFFF]"
              >
                <span className="truncate">EMAIL</span>
                <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
              <a
                href={profile.github_url || 'https://github.com/elhoceyne'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-between border-2 border-[#111111] bg-[#111111] px-2 py-1 font-mono text-[10px] font-black uppercase text-[#FFFFFF] transition-colors hover:bg-[#38D878] hover:text-[#111111]"
              >
                <span className="truncate">GITHUB</span>
                <Github className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
            </div>
            <div className="mt-1.5 flex items-center justify-end">
              <BmcFooterSupport edition="flip-tile-wall" variant="compact-hud" />
            </div>
          </footer>
        </div>
      </div>

      {/* IN-WALL BAUHAUS OVERLAY MODAL */}
      {activeDrawer && (
        <>
          <div
            aria-hidden="true"
            onClick={closeDrawer}
            className="fixed inset-0 z-40 bg-[#111111]/65 backdrop-blur-[2px]"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-label={DRAWER_META[activeDrawer].title}
            data-drawer-panel={activeDrawer}
            className="fixed inset-3 z-50 flex flex-col overflow-hidden border-2 border-[#111111] bg-[#F2EFE6] text-[#111111] shadow-[8px_8px_0_#111111] sm:inset-8"
          >
            {/* Modal Bauhaus Header */}
            <div
              style={{ backgroundColor: DRAWER_META[activeDrawer].bg }}
              className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-2 border-[#111111] px-4 py-3"
            >
              <div className="min-w-0">
                <div className="font-mono text-[10px] font-black uppercase tracking-[0.14em] text-[#111111]/80">
                  {DRAWER_META[activeDrawer].code}
                </div>
                <h2 className="truncate font-display text-lg font-black tracking-tight uppercase text-[#111111] sm:text-2xl">
                  {DRAWER_META[activeDrawer].title}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <div
                  className="hidden items-center gap-1 md:flex"
                  role="tablist"
                  aria-label="Switch wall drawer"
                >
                  {(Object.keys(DRAWER_META) as WallDrawerId[]).map((id) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={activeDrawer === id}
                      onClick={() => openDrawer(id)}
                      className={cn(
                        'border-2 border-[#111111] px-2 py-1 font-mono text-[10px] font-black uppercase transition-colors',
                        activeDrawer === id
                          ? 'bg-[#111111] text-[#FFE14D]'
                          : 'bg-[#FFFFFF]/85 text-[#111111] hover:bg-[#FFFFFF]',
                      )}
                    >
                      {DRAWER_META[id].short}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={closeDrawer}
                  aria-label="Close overlay"
                  className="inline-flex h-8 items-center gap-1 border-2 border-[#111111] bg-[#111111] px-2.5 font-mono text-[11px] font-black uppercase text-[#FFFFFF] transition-colors hover:bg-[#FFFFFF] hover:text-[#111111]"
                >
                  <span>ESC</span>
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Modal Scrollable Interior */}
            <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
              {activeDrawer === 'bio' && (
                <BioDrawerContent
                  projectCount={projects.length}
                  ossCount={openSource.length}
                  fastestMs={fastestMs}
                  algiersTime={algiersTime}
                  bioHref={editionHref('/bio')}
                  blogsHref={editionHref('/blogs')}
                />
              )}

              {activeDrawer === 'benchmarks' && (
                <BenchmarksDrawerContent
                  benchmarkApps={benchmarkApps}
                  fastestMs={fastestMs}
                  reqPerSec={reqPerSec}
                  stressReport={stressReport}
                  raceRun={raceRun}
                  reducedMotion={reducedMotion}
                  onRerunRace={() => setRaceRun((r) => r + 1)}
                  onOpenRawBenchmarks={() => {
                    closeDrawer()
                    onOpenBenchmarks()
                  }}
                />
              )}

              {activeDrawer === 'career' && <CareerDrawerContent experiences={experiences} />}

              {activeDrawer === 'open-source' && (
                <OpenSourceDrawerContent
                  openSource={filteredOss}
                  ecosystems={ossEcosystems}
                  activeFilter={ossFilter}
                  onFilterChange={setOssFilter}
                />
              )}

              {activeDrawer === 'research' && (
                <ResearchDrawerContent
                  researchPapers={researchPapers}
                  researchCredentials={researchCredentials}
                />
              )}

              {activeDrawer === 'education' && <EducationDrawerContent educations={educations} />}
            </div>
          </section>
        </>
      )}
    </div>
  )
}

function BioDrawerContent({
  projectCount,
  ossCount,
  fastestMs,
  algiersTime,
  bioHref,
  blogsHref,
}: {
  projectCount: number
  ossCount: number
  fastestMs: number
  algiersTime: string
  bioHref: string
  blogsHref: string
}) {
  return (
    <div className="space-y-5">
      <div className="border-2 border-[#111111] bg-[#FFFFFF] p-5 shadow-[4px_4px_0_#111111]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111111] pb-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center border-2 border-[#111111] bg-[#FF9CE3]">
              <User className="h-4 w-4 text-[#111111]" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-display text-lg font-black uppercase tracking-tight text-[#111111]">
                Souala Elhoussine
              </h3>
              <p className="font-mono text-[11px] font-bold uppercase text-[#111111]/75">
                Algiers, Algeria · Local Time {algiersTime}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={bioHref}
              className="inline-flex items-center gap-1 border-2 border-[#111111] bg-[#111111] px-3 py-1.5 font-mono text-[11px] font-black uppercase text-[#FFE14D] transition-colors hover:bg-[#FF5429] hover:text-[#111111]"
            >
              <span>Full /bio Page</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href={blogsHref}
              className="inline-flex items-center gap-1 border-2 border-[#111111] bg-[#FFE14D] px-3 py-1.5 font-mono text-[11px] font-black uppercase text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#FFE14D]"
            >
              <span>Read /blogs</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed font-medium text-[#111111]/90">
          Full-stack distributed systems architect, Software Engineer at Akakus Oil Operations, founder
          of Kodotiq, and #1-ranked Quantum Computing PhD candidate at USTHB RIIMA Lab (ESI-SBA
          Computer Systems Engineer). Focused on shipping resilient, sub-100ms web platforms,
          real-time multi-tenant infrastructure, upstream open-source contributions, and
          LQR-to-QUBO quantum optimization research.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="border-2 border-[#111111] bg-[#FFE14D] p-3">
            <div className="font-mono text-[10px] font-black uppercase text-[#111111]/75">
              SHIPPED SYSTEMS
            </div>
            <div className="mt-1 font-display text-2xl font-black tabular-nums">{projectCount}</div>
          </div>
          <div className="border-2 border-[#111111] bg-[#38D878] p-3">
            <div className="font-mono text-[10px] font-black uppercase text-[#111111]/75">
              WARM P50 SPEED
            </div>
            <div className="mt-1 font-display text-2xl font-black tabular-nums">{fastestMs}ms</div>
          </div>
          <div className="border-2 border-[#111111] bg-[#6A9BFF] p-3">
            <div className="font-mono text-[10px] font-black uppercase text-[#111111]/75">
              UPSTREAM OSS
            </div>
            <div className="mt-1 font-display text-2xl font-black tabular-nums">{ossCount} PRs</div>
          </div>
          <div className="border-2 border-[#111111] bg-[#FF5429] p-3">
            <div className="font-mono text-[10px] font-black uppercase text-[#111111]/85">
              CONTAINERS
            </div>
            <div className="mt-1 font-display text-2xl font-black tabular-nums">51 LIVE</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="border-2 border-[#111111] bg-[#FFFFFF] p-4 shadow-[4px_4px_0_#111111]">
          <div className="font-mono text-[10px] font-black uppercase text-[#FF5429]">
            01 / PRODUCTION SYSTEMS
          </div>
          <h4 className="mt-1 font-display text-base font-black uppercase">
            Sub-100ms Engineering
          </h4>
          <p className="mt-1.5 text-xs leading-relaxed text-[#111111]/80">
            End-to-end platforms built with Laravel, Next.js, Go, TypeScript, PostgreSQL, Redis, and
            multi-cluster Docker/Traefik deployments.
          </p>
        </div>

        <div className="border-2 border-[#111111] bg-[#FFFFFF] p-4 shadow-[4px_4px_0_#111111]">
          <div className="font-mono text-[10px] font-black uppercase text-[#1D4F91]">
            02 / QUANTUM RESEARCH
          </div>
          <h4 className="mt-1 font-display text-base font-black uppercase">
            USTHB RIIMA Lab
          </h4>
          <p className="mt-1.5 text-xs leading-relaxed text-[#111111]/80">
            Ranked #1 of 3,000+ candidates. Investigating LQR-to-QUBO formulations, IBM QAOA
            benchmarks, and post-quantum distributed ledgers.
          </p>
        </div>

        <div className="border-2 border-[#111111] bg-[#FFFFFF] p-4 shadow-[4px_4px_0_#111111]">
          <div className="font-mono text-[10px] font-black uppercase text-[#157347]">
            03 / OPEN SOURCE
          </div>
          <h4 className="mt-1 font-display text-base font-black uppercase">
            Upstream Craft
          </h4>
          <p className="mt-1.5 text-xs leading-relaxed text-[#111111]/80">
            Merged and active upstream contributions spanning laravel/framework, Flock CLI tooling,
            IBM Qiskit, and quantum simulation tooling.
          </p>
        </div>
      </div>
    </div>
  )
}

function BenchmarksDrawerContent({
  benchmarkApps,
  fastestMs,
  reqPerSec,
  stressReport,
  raceRun,
  reducedMotion,
  onRerunRace,
  onOpenRawBenchmarks,
}: {
  benchmarkApps: Array<{
    slug: string
    name: string
    ms: number
    url: string
    containers: number
    activeUsers: number
    totalUsers: number
    dailyRequests: number
  }>
  fastestMs: number
  reqPerSec: number
  stressReport?: PortfolioStressReport | null
  raceRun: number
  reducedMotion: boolean
  onRerunRace: () => void
  onOpenRawBenchmarks: () => void
}) {
  const maxMs = Math.max(...benchmarkApps.map((a) => a.ms), 260)
  const raceEntries = [
    {
      label: 'My Live Platforms (AutoHub & Servos)',
      ms: fastestMs,
      widthPct: Math.max(8, Math.round((fastestMs / 1400) * 100)),
      barColor: '#38D878',
      note: 'Finishes 5× before a single human eye blink',
    },
    {
      label: 'Single Human Eye Blink',
      ms: 400,
      widthPct: Math.round((400 / 1400) * 100),
      barColor: '#FFE14D',
      note: 'Human perception threshold (0.40s)',
    },
    {
      label: 'Typical Business Web App',
      ms: 1400,
      widthPct: 100,
      barColor: '#FF5429',
      note: 'Visible wait where users lose focus',
    },
  ]

  return (
    <div className="space-y-6">
      {/* KPI Banner */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="border-2 border-[#111111] bg-[#FFFFFF] p-4 shadow-[4px_4px_0_#111111]">
          <div className="font-mono text-[10px] font-bold uppercase text-[#111111]/70">
            FASTEST WARM P50
          </div>
          <div className="mt-1 font-display text-3xl font-black tabular-nums">{fastestMs}ms</div>
          <p className="mt-1 text-xs font-medium text-[#111111]/80">
            Measured live across Dokploy + Traefik TLS 1.3 clusters.
          </p>
        </div>
        <div className="border-2 border-[#111111] bg-[#38D878] p-4 shadow-[4px_4px_0_#111111]">
          <div className="font-mono text-[10px] font-bold uppercase text-[#111111]/80">
            STRESS THROUGHPUT
          </div>
          <div className="mt-1 font-display text-3xl font-black tabular-nums">{reqPerSec} req/s</div>
          <p className="mt-1 text-xs font-semibold text-[#111111]">
            0.0% failed requests under concurrent load
            {stressReport?.totalRequests ? ` (${stressReport.totalRequests} sampled)` : ''}.
          </p>
        </div>
        <div className="border-2 border-[#111111] bg-[#FFE14D] p-4 shadow-[4px_4px_0_#111111]">
          <div className="font-mono text-[10px] font-bold uppercase text-[#111111]/80">
            ACTIVE CONTAINERS
          </div>
          <div className="mt-1 font-display text-3xl font-black tabular-nums">51 SERVICES</div>
          <p className="mt-1 text-xs font-semibold text-[#111111]">
            12+ live apps across Kodotiq Cloud, OpenDesk &amp; FenTec IoT VPS.
          </p>
        </div>
      </div>

      {/* Interactive Speed Race */}
      <div className="border-2 border-[#111111] bg-[#FFFFFF] p-4 shadow-[4px_4px_0_#111111]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-[1.5px] border-[#111111] pb-3">
          <div>
            <h3 className="font-display text-base font-black uppercase tracking-tight">
              Interactive Latency Speed Race
            </h3>
            <p className="text-xs text-[#111111]/75">
              Real production HTTPS round-trip compared against human perception.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRerunRace}
              className="inline-flex items-center gap-1.5 border-2 border-[#111111] bg-[#FFE14D] px-3 py-1.5 font-mono text-[11px] font-black uppercase text-[#111111] hover:bg-[#111111] hover:text-[#FFE14D]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Re-run Race
            </button>
            <button
              type="button"
              onClick={onOpenRawBenchmarks}
              className="inline-flex items-center gap-1.5 border-2 border-[#111111] bg-[#111111] px-3 py-1.5 font-mono text-[11px] font-black uppercase text-[#FFFFFF] hover:bg-[#FF5429] hover:text-[#111111]"
            >
              <span>Full Observatory</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div key={raceRun} className="mt-4 space-y-3">
          {raceEntries.map((entry) => (
            <div key={entry.label} className="space-y-1">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-black uppercase">{entry.label}</span>
                <span className="font-mono font-black tabular-nums">{entry.ms}ms</span>
              </div>
              <div className="h-6 w-full border-[1.5px] border-[#111111] bg-[#F2EFE6]">
                <div
                  style={{
                    width: `${entry.widthPct}%`,
                    backgroundColor: entry.barColor,
                    transition: reducedMotion ? 'none' : 'width 700ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                  className="flex h-full items-center border-r-[1.5px] border-[#111111] px-2 font-mono text-[10px] font-black text-[#111111]"
                >
                  {(entry.ms / 1000).toFixed(2)}s
                </div>
              </div>
              <p className="text-[11px] text-[#111111]/70">{entry.note}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Live Fleet Latency Table */}
      <div className="border-2 border-[#111111] bg-[#FFFFFF] p-4 shadow-[4px_4px_0_#111111]">
        <h3 className="border-b-[1.5px] border-[#111111] pb-2 text-sm font-black uppercase tracking-wider">
          Measured Live Platforms ({benchmarkApps.length})
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {benchmarkApps.map((app) => {
            const pct = Math.max(12, Math.round((app.ms / maxMs) * 100))
            return (
              <a
                key={app.slug}
                href={app.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col gap-1 border-[1.5px] border-[#111111] bg-[#F2EFE6] p-2.5 transition-colors hover:bg-[#FFE14D]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase text-[#111111]">{app.name}</span>
                  <span className="font-mono text-xs font-black tabular-nums text-[#111111]">
                    {app.ms}ms · {app.containers}c
                  </span>
                </div>
                <div className="h-2 w-full border border-[#111111] bg-[#FFFFFF]">
                  <div
                    style={{ width: `${pct}%` }}
                    className="h-full bg-[#1D4F91] group-hover:bg-[#111111]"
                  />
                </div>
                <div className="font-mono text-[10px] font-bold text-[#111111]/75">
                  {formatCompactCount(app.activeUsers)} active · {formatCompactCount(app.totalUsers)} users/d · {formatCompactCount(app.dailyRequests)} req/d
                </div>
              </a>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function CareerDrawerContent({ experiences }: { experiences: ExperienceData[] }) {
  return (
    <div className="space-y-4">
      {experiences.map((exp, index) => (
        <article
          key={exp.id}
          className="border-2 border-[#111111] bg-[#FFFFFF] p-4 shadow-[4px_4px_0_#111111]"
        >
          <div className="flex flex-wrap items-start justify-between gap-2 border-b-[1.5px] border-[#111111] pb-2.5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-[#111111] px-1.5 py-0.5 font-mono text-[10px] font-black text-[#FFE14D]">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3 className="font-display text-base font-black tracking-tight uppercase text-[#111111]">
                  {exp.title}
                </h3>
                <span className="text-sm font-bold text-[#FF5429]">@ {exp.company}</span>
              </div>
              {(exp.location || exp.employment_type) && (
                <p className="mt-1 font-mono text-[11px] font-semibold text-[#111111]/70">
                  {[exp.employment_type, exp.location].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>

            <span className="border-[1.5px] border-[#111111] bg-[#FFE14D] px-2 py-0.5 font-mono text-xs font-black tabular-nums">
              {formatPeriod(exp.start, exp.end)}
            </span>
          </div>

          {exp.highlight && (
            <div className="mt-2.5 border-l-4 border-[#FF5429] bg-[#F2EFE6] px-3 py-1.5 font-mono text-xs font-bold text-[#111111]">
              {exp.highlight}
            </div>
          )}

          {exp.description && (
            <p className="mt-2.5 text-sm leading-relaxed text-[#111111]/85">{exp.description}</p>
          )}

          {exp.impact_bullets && exp.impact_bullets.length > 0 && (
            <ul className="mt-2.5 space-y-1.5 text-sm leading-relaxed text-[#111111]/90">
              {exp.impact_bullets.map((bullet, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#111111]" aria-hidden="true" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          )}

          {((exp.metrics && exp.metrics.length > 0) || (exp.tech && exp.tech.length > 0)) && (
            <div className="mt-3 flex flex-wrap gap-1.5 pt-1">
              {exp.metrics?.map((m, i) => (
                <span
                  key={`${m.label}-${i}`}
                  className="border border-[#111111] bg-[#38D878]/35 px-2 py-0.5 font-mono text-[11px] font-bold"
                >
                  {m.label}: {m.value}
                </span>
              ))}
              {exp.tech?.map((t) => (
                <span
                  key={t}
                  className="border border-[#111111] bg-[#F2EFE6] px-2 py-0.5 font-mono text-[10px] font-bold uppercase"
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </article>
      ))}
    </div>
  )
}

function OpenSourceDrawerContent({
  openSource,
  ecosystems,
  activeFilter,
  onFilterChange,
}: {
  openSource: PublicationData[]
  ecosystems: string[]
  activeFilter: string
  onFilterChange: (eco: string) => void
}) {
  return (
    <div className="space-y-4">
      {/* Ecosystem Filter Strip — separates PHP / Web & Dev Tooling (Laravel, Flock) from Quantum OSS (Qiskit, iQuantum) */}
      <div
        className="flex flex-wrap items-center gap-1.5"
        role="group"
        aria-label="Filter open source by ecosystem"
      >
        {ecosystems.map((eco) => {
          const active = activeFilter === eco
          return (
            <button
              key={eco}
              type="button"
              aria-pressed={active}
              onClick={() => onFilterChange(eco)}
              className={cn(
                'border-2 border-[#111111] px-3 py-1 font-mono text-[11px] font-black uppercase transition-colors',
                active
                  ? 'bg-[#111111] text-[#38D878]'
                  : 'bg-[#FFFFFF] text-[#111111] hover:bg-[#38D878]',
              )}
            >
              {eco}
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {openSource.map((item) => {
          const ecoLabel = getOssEcosystemLabel(item)
          const badgeBg =
            ecoLabel === 'PHP / Web'
              ? '#FF9CE3'
              : ecoLabel === 'Dev Tooling'
                ? '#FFE14D'
                : '#6A9BFF'

          return (
            <article
              key={item.id}
              className="flex flex-col justify-between border-2 border-[#111111] bg-[#FFFFFF] p-4 shadow-[4px_4px_0_#111111]"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span
                    style={{ backgroundColor: badgeBg }}
                    className="border border-[#111111] px-2 py-0.5 font-mono text-[10px] font-black uppercase text-[#111111]"
                  >
                    {ecoLabel}
                  </span>
                  {item.status && (
                    <span className="border border-[#111111] bg-[#38D878] px-2 py-0.5 font-mono text-[10px] font-black uppercase text-[#111111]">
                      {item.status}
                    </span>
                  )}
                </div>

                <h3 className="mt-2.5 text-sm font-black leading-snug text-[#111111]">
                  {item.title}
                </h3>

                {item.publication && (
                  <p className="mt-1.5 text-xs leading-relaxed text-[#111111]/80">
                    {item.publication}
                  </p>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#111111]/20 pt-2.5">
                <div className="flex flex-wrap gap-1">
                  {item.metrics?.map((m, i) => (
                    <span
                      key={`${m.label}-${i}`}
                      className="bg-[#F2EFE6] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#111111]"
                    >
                      {m.label}: {m.value}
                    </span>
                  ))}
                </div>
                {item.link && (
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[11px] font-black uppercase text-[#1D4F91] underline underline-offset-2 hover:text-[#FF5429]"
                  >
                    <span>View PR</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}

function ResearchDrawerContent({
  researchPapers,
  researchCredentials,
}: {
  researchPapers: PublicationData[]
  researchCredentials: PublicationData[]
}) {
  return (
    <div className="space-y-6">
      {/* Papers, Benchmarks & Theses */}
      <div>
        <div className="mb-3 flex items-center gap-2 border-b-2 border-[#111111] pb-1.5">
          <BookOpen className="h-4 w-4 text-[#111111]" aria-hidden="true" />
          <h3 className="font-mono text-xs font-black uppercase tracking-widest">
            Papers, Benchmarks &amp; Theses ({researchPapers.length})
          </h3>
        </div>

        <div className="space-y-3">
          {researchPapers.map((item) => (
            <article
              key={item.id}
              className="border-2 border-[#111111] bg-[#FFFFFF] p-4 shadow-[4px_4px_0_#111111]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="border border-[#111111] bg-[#FFE14D] px-2 py-0.5 font-mono text-[10px] font-black uppercase">
                  {item.category ?? 'Research'}
                </span>
                {item.status && (
                  <span className="font-mono text-[11px] font-bold text-[#1D4F91]">
                    {item.status}
                  </span>
                )}
              </div>

              <h4 className="mt-2 font-display text-base font-black leading-snug text-[#111111]">
                {item.title}
              </h4>

              {item.authors && (
                <p className="mt-1 font-mono text-xs font-bold text-[#111111]/70">{item.authors}</p>
              )}

              {item.publication && (
                <p className="mt-2 text-sm leading-relaxed text-[#111111]/85">{item.publication}</p>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {item.metrics?.map((m, i) => (
                    <span
                      key={`${m.label}-${i}`}
                      className="border border-[#111111] bg-[#F2EFE6] px-2 py-0.5 font-mono text-[10px] font-bold"
                    >
                      {m.label}: {m.value}
                    </span>
                  ))}
                </div>
                {item.link && (
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 border-2 border-[#111111] bg-[#111111] px-2.5 py-1 font-mono text-[10px] font-black uppercase text-[#FFFFFF] hover:bg-[#FFE14D] hover:text-[#111111]"
                  >
                    <span>Source</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Research Credentials & Honors */}
      <div>
        <div className="mb-3 flex items-center gap-2 border-b-2 border-[#111111] pb-1.5">
          <Award className="h-4 w-4 text-[#111111]" aria-hidden="true" />
          <h3 className="font-mono text-xs font-black uppercase tracking-widest">
            Quantum Credentials &amp; Distinctions ({researchCredentials.length})
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {researchCredentials.map((cred) => (
            <article
              key={cred.id}
              className="flex flex-col justify-between border-2 border-[#111111] bg-[#FFFFFF] p-4 shadow-[4px_4px_0_#111111]"
            >
              <div>
                {cred.status && (
                  <span className="inline-block border border-[#111111] bg-[#FF9CE3] px-2 py-0.5 font-mono text-[10px] font-black uppercase">
                    {cred.status}
                  </span>
                )}
                <h4 className="mt-2 text-sm font-black leading-snug text-[#111111]">
                  {cred.title}
                </h4>
                {cred.authors && (
                  <p className="mt-1 font-mono text-[11px] font-bold text-[#1D4F91]">
                    {cred.authors}
                  </p>
                )}
                {cred.publication && (
                  <p className="mt-1.5 text-xs leading-relaxed text-[#111111]/80">
                    {cred.publication}
                  </p>
                )}
              </div>
              {cred.metrics && cred.metrics.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {cred.metrics.map((m, i) => (
                    <span
                      key={`${m.label}-${i}`}
                      className="bg-[#F2EFE6] px-1.5 py-0.5 font-mono text-[10px] font-bold"
                    >
                      {m.label}: {m.value}
                    </span>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </div>
  )
}

function EducationDrawerContent({ educations }: { educations: EducationData[] }) {
  return (
    <div className="space-y-4">
      {educations.map((edu, index) => (
        <article
          key={edu.id}
          className="border-2 border-[#111111] bg-[#FFFFFF] p-5 shadow-[4px_4px_0_#111111]"
        >
          <div className="flex flex-wrap items-start justify-between gap-2 border-b-[1.5px] border-[#111111] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="border border-[#111111] bg-[#6A9BFF] px-2 py-0.5 font-mono text-[10px] font-black text-[#111111]">
                  DEGREE 0{index + 1}
                </span>
                <span className="font-mono text-xs font-black uppercase text-[#1D4F91]">
                  {edu.start} — {edu.end}
                </span>
              </div>
              <h3 className="mt-2 font-display text-lg font-black tracking-tight text-[#111111]">
                {edu.title}
              </h3>
              <p className="mt-0.5 text-sm font-bold text-[#111111]/80">{edu.institution}</p>
            </div>
          </div>

          {edu.thesis && (
            <div className="mt-3 border-[1.5px] border-[#111111] bg-[#FFE14D]/60 px-3 py-2">
              <span className="font-mono text-[10px] font-black uppercase tracking-wider text-[#111111]/75">
                THESIS / FOCUS
              </span>
              <p className="mt-0.5 text-sm font-extrabold text-[#111111]">{edu.thesis}</p>
            </div>
          )}

          {edu.details && (
            <p className="mt-3 text-sm leading-relaxed text-[#111111]/85">{edu.details}</p>
          )}
        </article>
      ))}
    </div>
  )
}
