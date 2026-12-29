'use client'

import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, ChevronDown, Maximize2 } from 'lucide-react'
import type { ProjectData } from '@/lib/api'
import type { PortfolioDesignViewProps } from '@/components/portfolio/shared/types'
import { E2EVideoStage } from '@/components/portfolio/shared/e2e-video-stage'
import { CareerDrawerList } from '@/components/portfolio/shared/career-drawer-list'
import { ResearchCompactTabs } from '@/components/portfolio/shared/research-compact-tabs'
import { cn } from '@/lib/utils'

function HankoSeal({ glyph }: { glyph: string }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-[26px] w-[26px] shrink-0 select-none items-center justify-center rounded-[4px] border border-[#b83221]/60 font-kanji text-sm leading-none text-[#b83221] dark:border-[#e5533d]/60 dark:text-[#e5533d]"
    >
      {glyph}
    </span>
  )
}

function getMetricLabel(project: ProjectData, latencyMap: Record<string, number>): string | null {
  if (project.slug && latencyMap[project.slug] !== undefined) {
    return `${latencyMap[project.slug]}ms`
  }
  return project.metrics?.[0]?.value ?? null
}

export function TokyoMonozukuriView({
  projects,
  experiences,
  educations,
  publications,
  latencyMap,
  onInspectProject,
  onOpenBenchmarks,
}: PortfolioDesignViewProps) {
  const featuredProjects = useMemo(
    () => projects.filter((p) => p.featured).slice(0, 8),
    [projects],
  )

  const remainingProjects = useMemo(() => {
    const featuredIds = new Set(featuredProjects.map((p) => p.id))
    return projects.filter((p) => !featuredIds.has(p.id))
  }, [projects, featuredProjects])

  const [activeId, setActiveId] = useState<number | null>(null)
  const [showAll, setShowAll] = useState(false)

  const activeProject = useMemo(() => {
    if (activeId !== null) {
      const found = projects.find((p) => p.id === activeId)
      if (found) return found
    }
    return featuredProjects[0] ?? projects[0] ?? null
  }, [activeId, projects, featuredProjects])

  const totalSystems = projects.length || 15
  const activeVisitUrl = activeProject?.live_url || activeProject?.link || null

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      {/* 1. Hero — Quiet Editorial Restraint */}
      <section className="mx-auto max-w-6xl px-4 pt-14 pb-16 sm:px-6 sm:pt-20 sm:pb-24">
        <div className="flex items-center gap-3">
          <HankoSeal glyph="匠" />
          <p className="font-mono text-xs tracking-wide text-muted-foreground">
            Souala Elhoussine · Akakus · Kodotiq · USTHB PhD
          </p>
        </div>

        <h1 className="mt-7 max-w-3xl font-editorial text-4xl leading-[1.06] tracking-tight text-foreground sm:text-6xl">
          Production software systems and quantum-safe computing, built to endure.
        </h1>

        <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground">
          Twelve live platforms across multi-container infrastructure, enterprise oil &amp; gas
          logistics, and IBM Quantum research.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border/70 pt-5 text-sm">
          <button
            type="button"
            onClick={onOpenBenchmarks}
            className="inline-flex min-h-9 items-center gap-2 rounded-md text-foreground underline-offset-4 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-[#157347] dark:bg-[#34d399]"
            />
            <span className="font-mono text-xs sm:text-sm">75ms–252ms verified latency</span>
          </button>

          <a
            href="#work"
            className="inline-flex min-h-9 items-center rounded-md font-mono text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:text-sm"
          >
            {totalSystems} shipped systems
          </a>

          <a
            href="#research"
            className="inline-flex min-h-9 items-center rounded-md font-mono text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:text-sm"
          >
            #1 national PhD rank
          </a>
        </div>
      </section>

      {/* 2. Split Sticky Cinema Index */}
      <section
        id="work"
        className="mx-auto max-w-6xl border-t border-border/70 px-4 py-14 sm:px-6 sm:py-20"
      >
        <div className="mb-8 flex items-center gap-3">
          <HankoSeal glyph="造" />
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">
            Selected Systems
          </h2>
        </div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left: Whisper-clean index */}
          <div className="divide-y divide-border/60 border-y border-border/60 lg:col-span-5">
            {featuredProjects.map((project) => {
              const isActive = activeProject?.id === project.id
              const metric = getMetricLabel(project, latencyMap)

              return (
                <button
                  key={project.id}
                  type="button"
                  onMouseEnter={() => setActiveId(project.id)}
                  onFocus={() => setActiveId(project.id)}
                  onClick={() => setActiveId(project.id)}
                  className={cn(
                    'flex w-full items-center justify-between gap-4 rounded-lg px-3 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                    isActive
                      ? 'bg-secondary/80 text-foreground'
                      : 'text-foreground hover:bg-secondary/40',
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={cn(
                          'h-1.5 w-1.5 shrink-0 rounded-full transition-opacity',
                          isActive
                            ? 'bg-[#b83221] opacity-100 dark:bg-[#e5533d]'
                            : 'bg-transparent opacity-0',
                        )}
                      />
                      <span className="truncate text-base font-medium text-foreground">
                        {project.title}
                      </span>
                    </div>
                    {(project.tagline || project.category) && (
                      <p className="mt-0.5 line-clamp-1 pl-3.5 text-xs text-muted-foreground">
                        {project.tagline || project.category}
                      </p>
                    )}
                  </div>

                  {metric && (
                    <span className="shrink-0 font-mono text-xs text-muted-foreground">
                      {metric}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {/* Right: Sticky Cinema Video Stage */}
          <div className="lg:sticky lg:top-24 lg:col-span-7">
            {activeProject && (
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeProject.id}
                  initial={{ opacity: 0.72, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0.72, y: -4 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                >
                  <E2EVideoStage
                    project={activeProject}
                    priority
                    onInspect={() => onInspectProject(activeProject)}
                  />

                  <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-foreground">
                        {activeProject.title}
                      </div>
                      {activeProject.tagline && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                          {activeProject.tagline}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onInspectProject(activeProject)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-secondary/70 px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Inspect</span>
                      </button>

                      {activeVisitUrl && (
                        <a
                          href={activeVisitUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                          <span>Visit</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>

        {/* Collapsible remaining systems */}
        {remainingProjects.length > 0 && (
          <div className="mt-10">
            <button
              type="button"
              aria-expanded={showAll}
              onClick={() => setShowAll((prev) => !prev)}
              className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-border px-3.5 font-mono text-xs text-foreground transition-colors hover:bg-secondary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span>All {totalSystems} systems</span>
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  'h-3.5 w-3.5 text-muted-foreground transition-transform duration-200',
                  showAll && 'rotate-180',
                )}
              />
            </button>

            <AnimatePresence initial={false}>
              {showAll && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="overflow-hidden"
                >
                  <div className="mt-4 grid grid-cols-1 gap-2 border-t border-border/60 pt-4 sm:grid-cols-2">
                    {remainingProjects.map((project) => {
                      const metric = getMetricLabel(project, latencyMap)
                      const isActive = activeProject?.id === project.id

                      return (
                        <button
                          key={project.id}
                          type="button"
                          onClick={() => {
                            setActiveId(project.id)
                            onInspectProject(project)
                          }}
                          className={cn(
                            'flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-border/70 px-3.5 py-2.5 text-left transition-colors hover:bg-secondary/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                            isActive && 'bg-secondary/75',
                          )}
                        >
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium text-foreground">
                              {project.title}
                            </div>
                            {(project.tagline || project.category) && (
                              <div className="line-clamp-1 text-xs text-muted-foreground">
                                {project.tagline || project.category}
                              </div>
                            )}
                          </div>
                          {metric && (
                            <span className="shrink-0 font-mono text-xs text-muted-foreground">
                              {metric}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </section>

      {/* 3. Career Trajectory */}
      <section
        id="career"
        className="mx-auto max-w-6xl border-t border-border/70 px-4 py-14 sm:px-6 sm:py-20"
      >
        <div className="mb-8 flex items-center gap-3">
          <HankoSeal glyph="軌" />
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">Career</h2>
        </div>

        <CareerDrawerList experiences={experiences} />
      </section>

      {/* 4. Quantum Research & Open Source */}
      <section
        id="research"
        className="mx-auto max-w-6xl border-t border-border/70 px-4 py-14 sm:px-6 sm:py-20"
      >
        <div className="mb-8 flex items-center gap-3">
          <HankoSeal glyph="理" />
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">
            Quantum Research &amp; Open Source
          </h2>
        </div>

        <ResearchCompactTabs educations={educations} publications={publications} />
      </section>
    </div>
  )
}
