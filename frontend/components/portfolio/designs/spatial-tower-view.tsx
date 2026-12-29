'use client'

import { useMemo, useState, type KeyboardEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Activity,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  ExternalLink,
  GraduationCap,
  Layers,
  Sparkles,
} from 'lucide-react'
import { E2EVideoStage } from '@/components/portfolio/shared/e2e-video-stage'
import type { PortfolioDesignViewProps } from '@/components/portfolio/shared/types'
import type { ExperienceData, ProjectData, PublicationData } from '@/lib/api'
import { cn } from '@/lib/utils'

type SpatialWing = 'systems' | 'career' | 'quantum'

function formatLevelCode(index: number): string {
  return `L${String(index + 1).padStart(2, '0')}`
}

function getProjectLatency(project: ProjectData, latencyMap: Record<string, number>): number | null {
  const candidates = [project.slug, project.live_url, project.link, String(project.id)]
  for (const key of candidates) {
    if (key && typeof latencyMap[key] === 'number' && Number.isFinite(latencyMap[key])) {
      return Math.round(latencyMap[key])
    }
  }
  return null
}

function getSystemMicroValue(project: ProjectData, latencyMap: Record<string, number>): string {
  const latency = getProjectLatency(project, latencyMap)
  if (latency !== null) return `${latency}ms`
  const firstMetric = project.metrics?.[0]?.value
  if (firstMetric && firstMetric.length <= 10) return firstMetric
  if (project.is_live) return 'LIVE'
  if (project.pillar) return project.pillar.toUpperCase().slice(0, 6)
  return 'SYS'
}

function getCareerMicroValue(exp: ExperienceData): string {
  if (!exp.end || /present|current|now/i.test(exp.end)) return 'NOW'
  const yearMatch = exp.end.match(/\b(20\d{2}|19\d{2})\b/)
  if (yearMatch) return yearMatch[1]
  const startYear = exp.start.match(/\b(20\d{2}|19\d{2})\b/)
  return startYear ? startYear[1] : exp.end.slice(0, 6)
}

function getQuantumMicroValue(pub: PublicationData): string {
  const haystack = `${pub.publication ?? ''} ${pub.title} ${pub.category ?? ''}`
  if (/qcai/i.test(haystack)) return 'QCAI'
  if (/qiskit/i.test(haystack)) return 'Qiskit'
  if (/arxiv/i.test(haystack)) return 'arXiv'
  if (/ieee/i.test(haystack)) return 'IEEE'
  if (/acm/i.test(haystack)) return 'ACM'
  if (/pr|pull request|oss/i.test(pub.category ?? '')) return 'OSS PR'
  if (pub.category === 'thesis') return 'THESIS'
  if (pub.category === 'benchmark') return 'BENCH'
  if (pub.category === 'certification') return 'CERT'
  if (pub.status) return pub.status.slice(0, 8)
  return 'PAPER'
}

function firstSentence(text: string | null | undefined): string {
  if (!text) return ''
  const trimmed = text.trim()
  const match = trimmed.match(/^[^.!?]+[.!?]/)
  return match ? match[0] : trimmed.slice(0, 140)
}

export function SpatialTowerView({
  projects,
  experiences,
  educations,
  publications,
  latencyMap,
  onInspectProject,
  onOpenBenchmarks,
}: PortfolioDesignViewProps) {
  const prefersReducedMotion = useReducedMotion()
  const [wing, setWing] = useState<SpatialWing>('systems')
  const [activeIndex, setActiveIndex] = useState<number>(0)
  const [showAllSystems, setShowAllSystems] = useState<boolean>(false)

  const visibleProjects = useMemo(
    () => (showAllSystems ? projects : projects.slice(0, 10)),
    [projects, showAllSystems],
  )

  const currentCount =
    wing === 'systems'
      ? visibleProjects.length
      : wing === 'career'
        ? experiences.length
        : publications.length

  const safeIndex = currentCount > 0 ? Math.min(activeIndex, currentCount - 1) : 0

  const activeProject = wing === 'systems' ? visibleProjects[safeIndex] ?? null : null
  const activeExperience = wing === 'career' ? experiences[safeIndex] ?? null : null
  const activePublication = wing === 'quantum' ? publications[safeIndex] ?? null : null

  const handleWingChange = (nextWing: SpatialWing) => {
    setWing(nextWing)
    setActiveIndex(0)
  }

  const handleToggleAllSystems = () => {
    setShowAllSystems((prev) => {
      const next = !prev
      if (!next && activeIndex >= 10) {
        setActiveIndex(0)
      }
      return next
    })
  }

  const handleSlabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (currentCount <= 1) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      const next = (index + 1) % currentCount
      setActiveIndex(next)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      const prev = (index - 1 + currentCount) % currentCount
      setActiveIndex(prev)
    }
  }

  const wingTabs: Array<{ id: SpatialWing; label: string; count: number; icon: typeof Layers }> = [
    { id: 'systems', label: 'Systems', count: projects.length, icon: Layers },
    { id: 'career', label: 'Career', count: experiences.length, icon: Building2 },
    { id: 'quantum', label: 'Quantum', count: publications.length, icon: Sparkles },
  ]

  const activeLatency = activeProject ? getProjectLatency(activeProject, latencyMap) : null
  const activeLiveUrl = activeProject?.live_url || activeProject?.link || null

  return (
    <div className="min-h-screen bg-[#eef3f8] text-[#0f243e] transition-colors duration-300 dark:bg-[#090f17] dark:text-[#e8eff7]">
      {/* Subtle architectural elevation grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-[0.35] dark:opacity-[0.18]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(68,89,115,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(68,89,115,0.12) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      <div className="relative mx-auto max-w-6xl px-4 pt-10 pb-28 sm:px-6">
        {/* Top Spatial Mode Bar */}
        <header className="flex flex-col gap-6 pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <h1 className="font-editorial text-4xl leading-[1.03] tracking-tight text-[#0f243e] sm:text-6xl dark:text-[#e8eff7]">
              Hover a level to explore.
            </h1>
            <p className="text-sm font-medium tracking-wide text-[#445973] sm:text-[15px] dark:text-[#94a8c0]">
              Souala Elhoussine · Systems, Career &amp; Quantum Research
            </p>
          </div>

          <nav
            aria-label="Spatial tower wings"
            className="flex flex-wrap items-center gap-2"
          >
            {wingTabs.map(({ id, label, count, icon: Icon }) => {
              const isSelected = wing === id
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleWingChange(id)}
                  className={cn(
                    'inline-flex min-h-10 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold tracking-tight transition-all sm:text-sm',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#eef3f8] dark:focus-visible:ring-[#60a5fa] dark:focus-visible:ring-offset-[#090f17]',
                    isSelected
                      ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white shadow-sm dark:border-[#60a5fa] dark:bg-[#60a5fa] dark:text-[#090f17]'
                      : 'border-[#cbd8e6] bg-white/85 text-[#0f243e] hover:border-[#1d4ed8]/60 hover:bg-white dark:border-[#1f3045] dark:bg-[#111b29]/90 dark:text-[#e8eff7] dark:hover:border-[#60a5fa]/60 dark:hover:bg-[#111b29]',
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {label} ({count})
                  </span>
                </button>
              )
            })}

            <button
              type="button"
              onClick={onOpenBenchmarks}
              className={cn(
                'inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#cbd8e6] bg-white/85 px-3.5 py-2 text-xs font-semibold tracking-tight text-[#0f243e] transition-all hover:border-[#1d4ed8] hover:text-[#1d4ed8] sm:text-sm',
                'dark:border-[#1f3045] dark:bg-[#111b29]/90 dark:text-[#e8eff7] dark:hover:border-[#60a5fa] dark:hover:text-[#60a5fa]',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#eef3f8] dark:focus-visible:ring-[#60a5fa] dark:focus-visible:ring-offset-[#090f17]',
              )}
            >
              <Activity className="h-3.5 w-3.5 shrink-0 text-[#1d4ed8] dark:text-[#60a5fa]" aria-hidden="true" />
              <span>Telemetry</span>
            </button>
          </nav>
        </header>

        {/* 2-Column Interactive Spatial Tower */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left: Architectural Level Stack */}
          <aside className="lg:col-span-4" aria-label="Architectural level stack">
            <div className="mb-3 flex items-center justify-between px-1 text-[11px] font-mono font-medium uppercase tracking-widest text-[#445973] dark:text-[#94a8c0]">
              <span>
                {wing === 'systems'
                  ? 'Elevation · Systems'
                  : wing === 'career'
                    ? 'Elevation · Career'
                    : 'Elevation · Quantum'}
              </span>
              <span>
                {currentCount > 0 ? `${formatLevelCode(safeIndex)} / ${formatLevelCode(currentCount - 1)}` : '00'}
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              {wing === 'systems' &&
                visibleProjects.map((project, index) => {
                  const isActive = index === safeIndex
                  const micro = getSystemMicroValue(project, latencyMap)
                  return (
                    <SlabButton
                      key={project.id}
                      levelCode={formatLevelCode(index)}
                      title={project.title}
                      microValue={micro}
                      active={isActive}
                      reducedMotion={Boolean(prefersReducedMotion)}
                      onSelect={() => setActiveIndex(index)}
                      onKeyDown={(e) => handleSlabKeyDown(e, index)}
                    />
                  )
                })}

              {wing === 'career' &&
                experiences.map((exp, index) => {
                  const isActive = index === safeIndex
                  const micro = getCareerMicroValue(exp)
                  return (
                    <SlabButton
                      key={exp.id}
                      levelCode={formatLevelCode(index)}
                      title={exp.company ? `${exp.title} · ${exp.company}` : exp.title}
                      microValue={micro}
                      active={isActive}
                      reducedMotion={Boolean(prefersReducedMotion)}
                      onSelect={() => setActiveIndex(index)}
                      onKeyDown={(e) => handleSlabKeyDown(e, index)}
                    />
                  )
                })}

              {wing === 'quantum' &&
                publications.map((pub, index) => {
                  const isActive = index === safeIndex
                  const micro = getQuantumMicroValue(pub)
                  return (
                    <SlabButton
                      key={pub.id}
                      levelCode={formatLevelCode(index)}
                      title={pub.title}
                      microValue={micro}
                      active={isActive}
                      reducedMotion={Boolean(prefersReducedMotion)}
                      onSelect={() => setActiveIndex(index)}
                      onKeyDown={(e) => handleSlabKeyDown(e, index)}
                    />
                  )
                })}
            </div>

            {/* Expand/Collapse toggle for Systems wing when > 10 */}
            {wing === 'systems' && projects.length > 10 && (
              <div className="mt-3">
                <button
                  type="button"
                  onClick={handleToggleAllSystems}
                  className={cn(
                    'flex min-h-10 w-full items-center justify-between rounded-xl border border-dashed border-[#b7c9dc] bg-white/70 px-3.5 py-2 text-xs font-semibold text-[#0f243e] transition-colors hover:border-[#1d4ed8] hover:bg-white',
                    'dark:border-[#243750] dark:bg-[#111b29]/70 dark:text-[#e8eff7] dark:hover:border-[#60a5fa] dark:hover:bg-[#111b29]',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#eef3f8] dark:focus-visible:ring-[#60a5fa] dark:focus-visible:ring-offset-[#090f17]',
                  )}
                >
                  <span>
                    {showAllSystems
                      ? 'Show top 10 levels'
                      : `Reveal all ${projects.length} levels`}
                  </span>
                  {showAllSystems ? (
                    <ChevronUp className="h-4 w-4 text-[#1d4ed8] dark:text-[#60a5fa]" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#1d4ed8] dark:text-[#60a5fa]" aria-hidden="true" />
                  )}
                </button>
              </div>
            )}
          </aside>

          {/* Right: Expansive Viewport Stage */}
          <main className="lg:sticky lg:top-24 lg:col-span-8">
            <AnimatePresence mode="wait">
              {wing === 'systems' && activeProject && (
                <motion.article
                  key={`sys-${activeProject.id}`}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="rounded-2xl border border-[#d1dce8] bg-white p-4 shadow-sm sm:p-6 dark:border-[#1f3045] dark:bg-[#111b29]"
                >
                  <E2EVideoStage
                    project={activeProject}
                    priority
                    onInspect={() => onInspectProject(activeProject)}
                  />

                  <div className="mt-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#445973] dark:text-[#94a8c0]">
                        <span className="font-semibold text-[#1d4ed8] dark:text-[#60a5fa]">
                          {formatLevelCode(safeIndex)}
                        </span>
                        {activeProject.category && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{activeProject.category}</span>
                          </>
                        )}
                      </div>

                      {activeLatency !== null && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c7d9ec] bg-[#eef3f8] px-2.5 py-0.5 font-mono text-xs font-medium text-[#0f243e] dark:border-[#243852] dark:bg-[#090f17] dark:text-[#e8eff7]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#15803d] dark:bg-[#34d399]" aria-hidden="true" />
                          {activeLatency}ms live
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <h2 className="font-editorial text-3xl leading-[1.08] text-[#0f243e] sm:text-4xl dark:text-[#e8eff7]">
                        {activeProject.title}
                      </h2>
                      <p className="text-sm leading-relaxed text-[#445973] sm:text-[15px] dark:text-[#94a8c0]">
                        {activeProject.tagline || firstSentence(activeProject.description)}
                      </p>
                    </div>

                    {/* 2 Key Figures */}
                    {activeProject.metrics && activeProject.metrics.length > 0 && (
                      <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                        {activeProject.metrics.slice(0, 2).map((metric) => (
                          <div
                            key={`${metric.label}-${metric.value}`}
                            className="flex items-baseline justify-between gap-3 rounded-xl border border-[#dce6f0] bg-[#f6f9fc] px-4 py-3 dark:border-[#1c2c40] dark:bg-[#0c1420]"
                          >
                            <span className="text-xs font-medium text-[#445973] dark:text-[#94a8c0]">
                              {metric.label}
                            </span>
                            <span className="font-mono text-base font-semibold text-[#0f243e] dark:text-[#e8eff7]">
                              {metric.value}
                              {metric.unit ? ` ${metric.unit}` : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Primary Stage Actions */}
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => onInspectProject(activeProject)}
                        className={cn(
                          'inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#1d4ed8] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1e40af]',
                          'dark:bg-[#60a5fa] dark:text-[#090f17] dark:hover:bg-[#93c5fd]',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-[#60a5fa] dark:focus-visible:ring-offset-[#111b29]',
                        )}
                      >
                        <Cpu className="h-4 w-4" aria-hidden="true" />
                        <span>Enter system</span>
                      </button>

                      {activeLiveUrl && (
                        <a
                          href={activeLiveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cn(
                            'inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#cbd8e6] bg-[#f6f9fc] px-4 py-2.5 text-sm font-semibold text-[#0f243e] transition-colors hover:border-[#1d4ed8] hover:text-[#1d4ed8]',
                            'dark:border-[#243852] dark:bg-[#0c1420] dark:text-[#e8eff7] dark:hover:border-[#60a5fa] dark:hover:text-[#60a5fa]',
                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-[#60a5fa] dark:focus-visible:ring-offset-[#111b29]',
                          )}
                        >
                          <span>Visit live</span>
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </motion.article>
              )}

              {wing === 'career' && activeExperience && (
                <motion.article
                  key={`exp-${activeExperience.id}`}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="rounded-2xl border border-[#d1dce8] bg-white p-5 shadow-sm sm:p-8 dark:border-[#1f3045] dark:bg-[#111b29]"
                >
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono uppercase tracking-wider text-[#445973] dark:text-[#94a8c0]">
                      <span className="font-semibold text-[#1d4ed8] dark:text-[#60a5fa]">
                        {formatLevelCode(safeIndex)}
                        {activeExperience.employment_type ? ` · ${activeExperience.employment_type}` : ''}
                      </span>
                      <span>
                        {activeExperience.start} — {activeExperience.end || 'Present'}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h2 className="font-editorial text-3xl leading-[1.08] text-[#0f243e] sm:text-4xl dark:text-[#e8eff7]">
                        {activeExperience.title}
                      </h2>
                      <p className="text-sm font-semibold text-[#1d4ed8] sm:text-base dark:text-[#60a5fa]">
                        {activeExperience.company}
                        {activeExperience.location ? (
                          <span className="font-normal text-[#445973] dark:text-[#94a8c0]">
                            {' '}
                            · {activeExperience.location}
                          </span>
                        ) : null}
                      </p>
                    </div>

                    {/* Concise impact bullets */}
                    {activeExperience.impact_bullets && activeExperience.impact_bullets.length > 0 ? (
                      <ul className="space-y-2.5 border-t border-[#e1eaf3] pt-5 dark:border-[#1c2c40]">
                        {activeExperience.impact_bullets.slice(0, 4).map((bullet) => (
                          <li
                            key={bullet}
                            className="flex items-start gap-3 text-sm leading-relaxed text-[#0f243e] dark:text-[#e8eff7]"
                          >
                            <span
                              aria-hidden="true"
                              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1d4ed8] dark:bg-[#60a5fa]"
                            />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      (activeExperience.highlight || activeExperience.description) && (
                        <p className="border-t border-[#e1eaf3] pt-5 text-sm leading-relaxed text-[#445973] dark:border-[#1c2c40] dark:text-[#94a8c0]">
                          {activeExperience.highlight || firstSentence(activeExperience.description)}
                        </p>
                      )
                    )}

                    {/* Verified metrics pills */}
                    {activeExperience.metrics && activeExperience.metrics.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-2">
                        {activeExperience.metrics.map((metric) => (
                          <div
                            key={`${metric.label}-${metric.value}`}
                            className="inline-flex items-center gap-2 rounded-full border border-[#cbd8e6] bg-[#f4f8fc] px-3.5 py-1.5 text-xs dark:border-[#243852] dark:bg-[#0c1420]"
                          >
                            {metric.verified && (
                              <CheckCircle2
                                className="h-3.5 w-3.5 shrink-0 text-[#15803d] dark:text-[#34d399]"
                                aria-hidden="true"
                              />
                            )}
                            <span className="font-mono font-semibold text-[#0f243e] dark:text-[#e8eff7]">
                              {metric.value}
                              {metric.unit ? ` ${metric.unit}` : ''}
                            </span>
                            <span className="text-[#445973] dark:text-[#94a8c0]">{metric.label}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.article>
              )}

              {wing === 'quantum' && (
                <motion.div
                  key={`pub-${activePublication?.id ?? 'empty'}`}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="space-y-4"
                >
                  {activePublication && (
                    <article className="rounded-2xl border border-[#d1dce8] bg-white p-5 shadow-sm sm:p-8 dark:border-[#1f3045] dark:bg-[#111b29]">
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono uppercase tracking-wider text-[#445973] dark:text-[#94a8c0]">
                          <span className="font-semibold text-[#1d4ed8] dark:text-[#60a5fa]">
                            {formatLevelCode(safeIndex)}
                            {activePublication.category ? ` · ${activePublication.category.replace('_', ' ')}` : ''}
                          </span>
                          {activePublication.status && (
                            <span className="rounded-full border border-[#cbd8e6] bg-[#eef3f8] px-2.5 py-0.5 text-[11px] font-semibold text-[#0f243e] dark:border-[#243852] dark:bg-[#090f17] dark:text-[#e8eff7]">
                              {activePublication.status}
                            </span>
                          )}
                        </div>

                        <h2 className="font-editorial text-3xl leading-[1.08] text-[#0f243e] sm:text-4xl dark:text-[#e8eff7]">
                          {activePublication.title}
                        </h2>

                        {(activePublication.publication || activePublication.authors) && (
                          <div className="space-y-1 text-sm text-[#445973] dark:text-[#94a8c0]">
                            {activePublication.publication && (
                              <p className="font-medium text-[#0f243e] dark:text-[#e8eff7]">
                                {activePublication.publication}
                              </p>
                            )}
                            {activePublication.authors && <p>{activePublication.authors}</p>}
                          </div>
                        )}

                        {activePublication.metrics && activePublication.metrics.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {activePublication.metrics.map((metric) => (
                              <div
                                key={`${metric.label}-${metric.value}`}
                                className="inline-flex items-center gap-2 rounded-full border border-[#cbd8e6] bg-[#f4f8fc] px-3 py-1 text-xs dark:border-[#243852] dark:bg-[#0c1420]"
                              >
                                <span className="font-mono font-semibold text-[#0f243e] dark:text-[#e8eff7]">
                                  {metric.value}
                                  {metric.unit ? ` ${metric.unit}` : ''}
                                </span>
                                <span className="text-[#445973] dark:text-[#94a8c0]">{metric.label}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {activePublication.link && (
                          <div className="pt-2">
                            <a
                              href={activePublication.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={cn(
                                'inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#1d4ed8] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1e40af]',
                                'dark:bg-[#60a5fa] dark:text-[#090f17] dark:hover:bg-[#93c5fd]',
                                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-[#60a5fa] dark:focus-visible:ring-offset-[#111b29]',
                              )}
                            >
                              <span>Verify proof</span>
                              <ExternalLink className="h-4 w-4" aria-hidden="true" />
                            </a>
                          </div>
                        )}
                      </div>
                    </article>
                  )}

                  {/* 2 Compact Education Cards directly beneath */}
                  {educations.length > 0 && (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {educations.slice(0, 2).map((edu) => (
                        <div
                          key={edu.id}
                          className="rounded-2xl border border-[#d1dce8] bg-white p-4 shadow-sm sm:p-5 dark:border-[#1f3045] dark:bg-[#111b29]"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#445973] dark:text-[#94a8c0]">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[#1d4ed8] dark:text-[#60a5fa]">
                              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Academic</span>
                            </span>
                            <span>
                              {edu.start} – {edu.end}
                            </span>
                          </div>
                          <h3 className="mt-2 font-editorial text-2xl leading-tight text-[#0f243e] dark:text-[#e8eff7]">
                            {edu.title}
                          </h3>
                          <p className="mt-1 text-xs font-semibold text-[#0f243e] dark:text-[#e8eff7]">
                            {edu.institution}
                          </p>
                          {(edu.thesis || edu.details) && (
                            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#445973] dark:text-[#94a8c0]">
                              {edu.thesis || edu.details}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>
  )
}

interface SlabButtonProps {
  levelCode: string
  title: string
  microValue: string
  active: boolean
  reducedMotion: boolean
  onSelect: () => void
  onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void
}

function SlabButton({
  levelCode,
  title,
  microValue,
  active,
  reducedMotion,
  onSelect,
  onKeyDown,
}: SlabButtonProps) {
  return (
    <button
      type="button"
      onMouseEnter={onSelect}
      onFocus={onSelect}
      onClick={onSelect}
      onKeyDown={onKeyDown}
      aria-current={active ? 'true' : undefined}
      className={cn(
        'group relative flex min-h-11 w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all duration-200',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#eef3f8] dark:focus-visible:ring-[#60a5fa] dark:focus-visible:ring-offset-[#090f17]',
        active
          ? 'translate-x-2 border-[#1d4ed8]/60 bg-white text-[#0f243e] shadow-sm dark:border-[#60a5fa]/60 dark:bg-[#111b29] dark:text-[#e8eff7]'
          : 'border-[#d6e0ec] bg-white/65 text-[#0f243e] hover:border-[#b5c7db] hover:bg-white dark:border-[#1a293c] dark:bg-[#111b29]/60 dark:text-[#e8eff7] dark:hover:border-[#2b425e] dark:hover:bg-[#111b29]',
      )}
    >
      {active && (
        <motion.span
          layoutId="spatial-slab-indicator"
          aria-hidden="true"
          transition={
            reducedMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 420, damping: 34 }
          }
          className="absolute inset-y-1.5 left-0 w-1 rounded-full bg-[#1d4ed8] dark:bg-[#60a5fa]"
        />
      )}

      <span
        className={cn(
          'shrink-0 font-mono text-xs font-semibold',
          active
            ? 'text-[#1d4ed8] dark:text-[#60a5fa]'
            : 'text-[#445973] dark:text-[#94a8c0]',
        )}
      >
        {levelCode}
      </span>

      <span className="min-w-0 flex-1 truncate text-sm font-medium">{title}</span>

      <span
        className={cn(
          'shrink-0 font-mono text-[11px] font-medium',
          active
            ? 'text-[#1d4ed8] dark:text-[#60a5fa]'
            : 'text-[#445973] dark:text-[#94a8c0]',
        )}
      >
        {microValue}
      </span>
    </button>
  )
}
