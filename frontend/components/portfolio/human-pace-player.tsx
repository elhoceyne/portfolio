'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ExternalLink, Maximize2, Pause, Play, ChevronLeft, ChevronRight, Lock, Radio } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { SystemBlueprintStage } from '@/components/portfolio/system-blueprint-stage'
import type { WalkthroughStep } from '@/lib/api'

interface HumanPacePlayerProps {
  title: string
  liveUrl?: string | null
  latencyBadge?: string | null
  steps: WalkthroughStep[]
  priorityImage?: boolean
  compact?: boolean
}

export function HumanPacePlayer({
  title,
  liveUrl,
  latencyBadge,
  steps,
  priorityImage = false,
  compact = false,
}: HumanPacePlayerProps) {
  const prefersReducedMotion = useReducedMotion()
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(!prefersReducedMotion)
  const [isHovered, setIsHovered] = useState(false)
  const [progress, setProgress] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const startTimeRef = useRef<number>(Date.now())

  const safeSteps: WalkthroughStep[] =
    steps.length > 0
      ? steps
      : [{ title, caption: 'Live production deployment', image: '/captures/servos/step-1.webp', cursorX: 50, cursorY: 50, durationMs: 4800 }]

  const currentIndex = activeIndex % safeSteps.length
  const currentStep = safeSteps[currentIndex]
  const duration = currentStep.durationMs ?? 4800
  const isBlueprint = currentStep.image.startsWith('blueprint:')
  const blueprintId = isBlueprint ? currentStep.image.replace('blueprint:', '') : ''

  useEffect(() => {
    if (prefersReducedMotion) {
      setIsPlaying(false)
    }
  }, [prefersReducedMotion])

  useEffect(() => {
    setActiveIndex(0)
    setProgress(0)
    startTimeRef.current = Date.now()
  }, [title])

  useEffect(() => {
    if (!isPlaying || isHovered || safeSteps.length <= 1 || lightboxOpen) {
      return
    }
    startTimeRef.current = Date.now()
    const interval = window.setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current
      const pct = Math.min(100, (elapsed / duration) * 100)
      setProgress(pct)
      if (elapsed >= duration) {
        setActiveIndex((prev) => (prev + 1) % safeSteps.length)
        setProgress(0)
        startTimeRef.current = Date.now()
      }
    }, 60)

    return () => window.clearInterval(interval)
  }, [isPlaying, isHovered, currentIndex, duration, safeSteps.length, lightboxOpen])

  const goTo = (index: number) => {
    setActiveIndex((index + safeSteps.length) % safeSteps.length)
    setProgress(0)
    startTimeRef.current = Date.now()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      goTo(currentIndex + 1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      goTo(currentIndex - 1)
    } else if (e.key === ' ') {
      e.preventDefault()
      setIsPlaying((p) => !p)
    }
  }

  const displayHost = liveUrl ? liveUrl.replace(/^https?:\/\//, '').replace(/\/$/, '') : 'internal-enterprise-cluster'
  const calloutOnLeft = (currentStep.cursorX ?? 50) > 55
  const calloutAbove = (currentStep.cursorY ?? 50) > 42

  const renderViewport = (inModal = false) => (
    <div
      className="relative aspect-video w-full overflow-hidden bg-[#090d16]"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {isBlueprint ? (
        <SystemBlueprintStage blueprintId={blueprintId} title={title} />
      ) : (
        <img
          src={currentStep.image}
          alt={`${title} — ${currentStep.title}`}
          width={1920}
          height={1080}
          loading={priorityImage && currentIndex === 0 && !inModal ? 'eager' : 'lazy'}
          fetchPriority={priorityImage && currentIndex === 0 && !inModal ? 'high' : 'auto'}
          decoding="async"
          className="h-full w-full object-cover object-top transition-opacity duration-300"
        />
      )}

      {/* Subtle bottom vignette for caption legibility */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />

      {/* Human-Pace Guided Cursor & Beacon */}
      {!compact && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute z-20"
          animate={{
            left: `${currentStep.cursorX ?? 50}%`,
            top: `${currentStep.cursorY ?? 50}%`,
          }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 110, damping: 20, mass: 0.9 }
          }
        >
          <span className="absolute -left-4 -top-4 h-8 w-8 rounded-full border border-blue-400/70 bg-blue-500/20 animate-ping" />
          <span className="absolute -left-2 -top-2 h-4 w-4 rounded-full border-2 border-white bg-blue-500 shadow-[0_0_16px_rgba(59,130,246,0.9)]" />
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            className="relative translate-x-1 translate-y-1 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
          >
            <path
              d="M5 3L19 12L12 13.5L9 20L5 3Z"
              fill="#ffffff"
              stroke="#0f172a"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>

          {/* Anchored Outcome Callout */}
          <div
            className={`hidden w-60 rounded-lg border border-white/15 bg-slate-950/92 p-2.5 text-left text-slate-100 shadow-2xl backdrop-blur-md md:block ${
              calloutOnLeft ? '-translate-x-[108%]' : 'translate-x-5'
            } ${calloutAbove ? '-translate-y-[115%]' : 'translate-y-2'}`}
          >
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-blue-400">
              Step {currentIndex + 1}/{safeSteps.length} · Human-Pace Guide
            </p>
            <p className="mt-0.5 text-xs font-semibold text-white">{currentStep.title}</p>
            <p className="mt-0.5 text-[11px] leading-snug text-slate-300">{currentStep.caption}</p>
          </div>
        </motion.div>
      )}

      {/* Bottom Outcome Strip (Mobile caption + Desktop fullscreen button & progress bars) */}
      <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col gap-2 px-4 pb-3 pt-2">
        <div className="flex items-end justify-between gap-3">
          <div className="max-w-xl md:hidden">
            <p className="text-xs font-semibold text-white">{currentStep.title}</p>
            <p className="line-clamp-2 text-[11px] text-slate-200">{currentStep.caption}</p>
          </div>
          <div className="hidden md:block">
            <span className="rounded bg-black/65 px-2 py-0.5 font-mono text-[11px] text-slate-200 backdrop-blur">
              {currentIndex + 1} / {safeSteps.length} · {currentStep.title}
            </span>
          </div>
          {!inModal && (
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label={`Inspect ${title} in fullscreen 16:9 view`}
              className="shrink-0 rounded-md border border-white/20 bg-black/60 p-1.5 text-white transition hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Human-Pace Reading Progress Bars */}
        {safeSteps.length > 1 && (
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${safeSteps.length}, minmax(0, 1fr))` }}>
            {safeSteps.map((step, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => goTo(idx)}
                aria-label={`Jump to step ${idx + 1}: ${step.title}`}
                className="group relative flex h-6 items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              >
                <span className="block h-1.5 w-full overflow-hidden rounded-full bg-white/25">
                  <span
                    className="block h-full rounded-full bg-blue-400 transition-[width] duration-75"
                    style={{
                      width:
                        idx < currentIndex ? '100%' : idx === currentIndex ? `${isPlaying && !isHovered ? progress : 100}%` : '0%',
                    }}
                  />
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )

  return (
    <>
      <div
        tabIndex={0}
        onKeyDown={handleKeyDown}
        role="region"
        aria-label={`${title} 16:9 interactive product walkthrough`}
        className="overflow-hidden rounded-xl border border-border bg-card shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {/* Instrument Browser Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/70 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex items-center gap-1" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-500/50" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-500/50" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-500/50" />
            </span>
            <div className="flex min-w-0 items-center gap-1.5 rounded-md border border-border bg-background/80 px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
              <Lock className="h-3 w-3 shrink-0 text-emerald-500" />
              <span className="truncate">{displayHost}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {latencyBadge && (
              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                <Radio className="h-3 w-3" />
                {latencyBadge}
              </span>
            )}

            {safeSteps.length > 1 && (
              <div className="flex items-center rounded-md border border-border bg-background/80">
                <button
                  type="button"
                  onClick={() => goTo(currentIndex - 1)}
                  aria-label="Previous walkthrough step"
                  className="inline-flex h-7 w-7 items-center justify-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label={isPlaying ? 'Pause human-pace walkthrough' : 'Play human-pace walkthrough'}
                  className="inline-flex h-7 w-7 items-center justify-center border-x border-border text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {isPlaying && !isHovered ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => goTo(currentIndex + 1)}
                  aria-label="Next walkthrough step"
                  className="inline-flex h-7 w-7 items-center justify-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {liveUrl && (
              <a
                href={liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground transition hover:opacity-90"
              >
                Open Live <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>

        {renderViewport(false)}
      </div>

      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-5xl border-border bg-card p-4">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between pr-8 text-base">
              <span>{title} — 16:9 Live Walkthrough</span>
              {liveUrl && (
                <a
                  href={liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  {displayHost} <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </DialogTitle>
          </DialogHeader>
          {renderViewport(true)}
        </DialogContent>
      </Dialog>
    </>
  )
}
