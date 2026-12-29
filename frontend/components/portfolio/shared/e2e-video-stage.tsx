'use client'

import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Maximize2, Network, Film } from 'lucide-react'
import type { ProjectData } from '@/lib/api'
import { cn } from '@/lib/utils'
import { SystemArchitectureDiagram } from '@/components/portfolio/shared/system-architecture-diagram'
import { useActiveEdition } from '@/components/portfolio/shared/edition-context'
import type { EditionId } from '@/components/portfolio/shared/types'

interface E2EVideoStageProps {
  project: ProjectData
  active?: boolean
  priority?: boolean
  onInspect?: () => void
  className?: string
  compact?: boolean
  edition?: EditionId | 'hub'
  allowArchitectureToggle?: boolean
}

export function E2EVideoStage({
  project,
  active = true,
  priority = false,
  onInspect,
  className,
  compact = false,
  edition,
  allowArchitectureToggle = true,
}: E2EVideoStageProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const contextEdition = useActiveEdition()
  const activeEdition = edition ?? contextEdition

  const videoUrl = project.video_url || null
  const posterUrl = project.poster_url || project.screenshots?.[0] || null

  const [viewMode, setViewMode] = useState<'video' | 'architecture'>(videoUrl ? 'video' : 'architecture')
  const [inView, setInView] = useState(priority)
  const [pausedByUser, setPausedByUser] = useState(false)
  const [progress, setProgress] = useState(0)
  const [isPlayingFrame, setIsPlayingFrame] = useState(false)

  useEffect(() => {
    setViewMode(videoUrl ? 'video' : 'architecture')
    setIsPlayingFrame(false)
    setProgress(0)
    setPausedByUser(false)
  }, [videoUrl, project.slug])

  useEffect(() => {
    const el = containerRef.current
    if (!el || !videoUrl) return
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry) setInView(entry.isIntersecting)
      },
      { threshold: 0.2, rootMargin: '160px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [videoUrl])

  useEffect(() => {
    const vid = videoRef.current
    if (!vid || !videoUrl) return
    const prefersReduced =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (viewMode === 'video' && inView && active && !pausedByUser && !prefersReduced) {
      const p = vid.play()
      if (p && typeof p.catch === 'function') p.catch(() => {})
    } else {
      vid.pause()
    }
  }, [viewMode, inView, active, pausedByUser, videoUrl])

  const isSharp =
    activeEdition === 'swiss-vermilion' ||
    activeEdition === 'flip-tile-wall' ||
    activeEdition === 'table-workbench'

  return (
    <div
      ref={containerRef}
      className={cn(
        'group relative aspect-video w-full overflow-hidden border border-border/70',
        isSharp ? 'rounded-none' : 'rounded-xl',
        videoUrl && viewMode === 'video' ? 'bg-transparent' : 'bg-card',
        className,
      )}
    >
      {/* Clean top-right Video | Architecture switcher on video projects */}
      {videoUrl && allowArchitectureToggle && (
        <div
          role="group"
          aria-label={`View mode for ${project.title}`}
          onClick={(e) => e.stopPropagation()}
          className={cn(
            'absolute top-2.5 right-2.5 z-20 inline-flex items-center border border-white/20 bg-black/72 p-0.5 text-[11px] font-medium text-white shadow-sm backdrop-blur-md',
            isSharp ? 'rounded-none' : 'rounded-full',
          )}
        >
          <button
            type="button"
            aria-pressed={viewMode === 'video'}
            onClick={() => setViewMode('video')}
            className={cn(
              'inline-flex h-6 items-center gap-1 px-2.5 transition-colors',
              isSharp ? 'rounded-none' : 'rounded-full',
              viewMode === 'video' ? 'bg-white text-black font-semibold' : 'text-white/80 hover:text-white',
            )}
          >
            <Film className="h-3 w-3" aria-hidden="true" />
            <span>Reel</span>
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'architecture'}
            onClick={() => setViewMode('architecture')}
            className={cn(
              'inline-flex h-6 items-center gap-1 px-2.5 transition-colors',
              isSharp ? 'rounded-none' : 'rounded-full',
              viewMode === 'architecture' ? 'bg-white text-black font-semibold' : 'text-white/80 hover:text-white',
            )}
          >
            <Network className="h-3 w-3" aria-hidden="true" />
            <span>Architecture</span>
          </button>
        </div>
      )}

      {videoUrl && viewMode === 'video' ? (
        <>
          {posterUrl && (
            <img
              src={posterUrl}
              alt={`${project.title} live walkthrough preview`}
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              fetchPriority={priority ? 'high' : 'auto'}
              className="block h-full w-full object-cover object-top"
            />
          )}

          {(inView || priority) && (
            <video
              key={videoUrl}
              ref={videoRef}
              src={videoUrl}
              poster={posterUrl ?? undefined}
              muted
              loop
              playsInline
              preload={priority ? 'auto' : 'metadata'}
              onPlaying={() => setIsPlayingFrame(true)}
              onTimeUpdate={(e) => {
                const v = e.currentTarget
                if (v.duration > 0) setProgress((v.currentTime / v.duration) * 100)
              }}
              aria-label={`${project.title} interactive walkthrough video`}
              className={cn(
                'absolute inset-0 block h-full w-full object-cover object-top transition-opacity duration-200',
                isPlayingFrame ? 'opacity-100' : 'opacity-0',
              )}
            />
          )}

          {/* Subtle progress hairline */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] bg-black/15">
            <div
              className="h-full bg-current opacity-80 transition-[width] duration-150 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Minimal hover/focus controls */}
          <div className="absolute right-3 bottom-3 flex items-center gap-1.5 opacity-95 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            <button
              type="button"
              onClick={() => setPausedByUser((prev) => !prev)}
              aria-label={pausedByUser ? `Play ${project.title} video` : `Pause ${project.title} video`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/75 text-white backdrop-blur-sm transition hover:bg-black"
            >
              {pausedByUser ? (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
            {onInspect && !compact && (
              <button
                type="button"
                onClick={onInspect}
                aria-label={`Inspect ${project.title}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-black/75 px-3 text-xs font-medium text-white backdrop-blur-sm transition hover:bg-black"
              >
                <Maximize2 className="h-3 w-3" aria-hidden="true" />
                <span>Inspect</span>
              </button>
            )}
          </div>
        </>
      ) : (
        <SystemArchitectureDiagram
          slug={project.slug}
          title={project.title}
          architectureSummary={project.architecture_summary}
          edition={activeEdition}
          compact
        />
      )}
    </div>
  )
}
