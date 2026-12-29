'use client'

import { useMemo, useState } from 'react'
import { Activity, ArrowUpRight } from 'lucide-react'
import type { PortfolioDesignViewProps } from '@/components/portfolio/shared/types'
import { E2EVideoStage } from '@/components/portfolio/shared/e2e-video-stage'
import { CareerDrawerList } from '@/components/portfolio/shared/career-drawer-list'
import { ResearchCompactTabs } from '@/components/portfolio/shared/research-compact-tabs'
import { cn } from '@/lib/utils'

type ReelFilter = 'flagship' | 'all'

export function MakerCinemaView({
  projects,
  experiences,
  educations,
  publications,
  latencyMap,
  onInspectProject,
  onOpenBenchmarks,
}: PortfolioDesignViewProps) {
  const [filter, setFilter] = useState<ReelFilter>('flagship')

  const flagshipProjects = useMemo(() => {
    const withVideo = projects.filter((p) => Boolean(p.video_url))
    return withVideo.length > 0 ? withVideo.slice(0, 6) : projects.slice(0, 6)
  }, [projects])

  const displayedProjects = filter === 'flagship' ? flagshipProjects : projects

  return (
    <div className="min-h-screen bg-white text-[#0b0d13] pb-28 dark:bg-[#090a0d] dark:text-[#f3f4f6]">
      {/* Compact Maker Header */}
      <header className="mx-auto max-w-6xl px-4 pt-12 pb-10 sm:px-6">
        <h1 className="max-w-2xl text-3xl font-semibold leading-[1.08] tracking-[-0.035em] text-[#0b0d13] sm:text-5xl dark:text-[#f3f4f6]">
          Shipped software, measured in production.
        </h1>

        <p className="mt-3 max-w-xl text-sm text-[#4b5563] sm:text-base dark:text-[#9ca3af]">
          Souala Elhoussine — Software Engineer at Akakus, Co-Founder of Kodotiq, PhD Researcher in
          Quantum Computing at USTHB.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-2" role="toolbar" aria-label="Project reel filters">
          <button
            type="button"
            onClick={() => setFilter('flagship')}
            aria-pressed={filter === 'flagship'}
            className={cn(
              'inline-flex h-9 items-center rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b0d13] dark:focus-visible:ring-[#f3f4f6]',
              filter === 'flagship'
                ? 'border-[#0b0d13] bg-[#0b0d13] text-white dark:border-[#f3f4f6] dark:bg-[#f3f4f6] dark:text-[#090a0d]'
                : 'border-[#e5e7eb] bg-white text-[#0b0d13] hover:bg-[#f3f4f6] dark:border-[#1f2430] dark:bg-[#090a0d] dark:text-[#f3f4f6] dark:hover:bg-[#141720]',
            )}
          >
            Flagship Reels ({flagshipProjects.length})
          </button>

          <button
            type="button"
            onClick={() => setFilter('all')}
            aria-pressed={filter === 'all'}
            className={cn(
              'inline-flex h-9 items-center rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b0d13] dark:focus-visible:ring-[#f3f4f6]',
              filter === 'all'
                ? 'border-[#0b0d13] bg-[#0b0d13] text-white dark:border-[#f3f4f6] dark:bg-[#f3f4f6] dark:text-[#090a0d]'
                : 'border-[#e5e7eb] bg-white text-[#0b0d13] hover:bg-[#f3f4f6] dark:border-[#1f2430] dark:bg-[#090a0d] dark:text-[#f3f4f6] dark:hover:bg-[#141720]',
            )}
          >
            All Systems ({projects.length})
          </button>

          <button
            type="button"
            onClick={onOpenBenchmarks}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#e5e7eb] bg-white px-3.5 font-mono text-xs font-medium text-[#0b0d13] transition-colors hover:bg-[#f3f4f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b0d13] dark:border-[#1f2430] dark:bg-[#090a0d] dark:text-[#f3f4f6] dark:hover:bg-[#141720] dark:focus-visible:ring-[#f3f4f6]"
          >
            <Activity className="h-3.5 w-3.5 text-[#047857] dark:text-[#34d399]" aria-hidden="true" />
            <span>Telemetry · 75ms</span>
          </button>
        </div>
      </header>

      {/* 2-Column Frameless 16:9 E2E Video Reel Grid */}
      <section id="work" aria-label="Selected software reels" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="grid grid-cols-1 gap-x-6 gap-y-10 md:grid-cols-2">
          {displayedProjects.map((project, idx) => {
            const liveMs = project.slug ? latencyMap[project.slug] : undefined
            const metricPill =
              typeof liveMs === 'number'
                ? `${liveMs}ms`
                : project.metrics?.[0]?.value ?? null
            const liveHref = project.live_url || project.link

            return (
              <article key={project.id} className="flex flex-col">
                <E2EVideoStage
                  project={project}
                  priority={idx < 2}
                  onInspect={() => onInspectProject(project)}
                  className="rounded-xl border-[#e5e7eb] shadow-sm dark:border-[#1f2430]"
                />

                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-[#0b0d13] dark:text-[#f3f4f6]">
                      {project.title}
                    </span>
                    {project.tagline && (
                      <p className="truncate text-xs text-[#4b5563] dark:text-[#9ca3af]">
                        {project.tagline}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {metricPill && (
                      <span className="inline-flex h-8 items-center rounded-full border border-[#e5e7eb] bg-[#f9fafb] px-2.5 font-mono text-[11px] font-medium text-[#0b0d13] dark:border-[#1f2430] dark:bg-[#11131a] dark:text-[#f3f4f6]">
                        {metricPill}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => onInspectProject(project)}
                      aria-label={`Inspect ${project.title}`}
                      className="inline-flex h-8 items-center justify-center rounded-full border border-[#e5e7eb] bg-white px-3 text-xs font-medium text-[#0b0d13] transition-colors hover:bg-[#f3f4f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b0d13] dark:border-[#1f2430] dark:bg-[#090a0d] dark:text-[#f3f4f6] dark:hover:bg-[#141720] dark:focus-visible:ring-[#f3f4f6]"
                    >
                      Inspect
                    </button>

                    {liveHref && (
                      <a
                        href={liveHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${project.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e5e7eb] bg-white text-[#0b0d13] transition-colors hover:bg-[#f3f4f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b0d13] dark:border-[#1f2430] dark:bg-[#090a0d] dark:text-[#f3f4f6] dark:hover:bg-[#141720] dark:focus-visible:ring-[#f3f4f6]"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {/* Collapsible Experience */}
      <section
        id="career"
        aria-labelledby="career-heading"
        className="border-t border-[#e5e7eb] py-16 dark:border-[#1f2430]"
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <h2
            id="career-heading"
            className="mb-6 text-xl font-semibold tracking-[-0.025em] text-[#0b0d13] sm:text-2xl dark:text-[#f3f4f6]"
          >
            Experience
          </h2>
          <CareerDrawerList experiences={experiences} />
        </div>
      </section>

      {/* Research & Credentials */}
      <section
        id="research"
        aria-labelledby="research-heading"
        className="border-t border-[#e5e7eb] py-16 dark:border-[#1f2430]"
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <h2
            id="research-heading"
            className="mb-6 text-xl font-semibold tracking-[-0.025em] text-[#0b0d13] sm:text-2xl dark:text-[#f3f4f6]"
          >
            Research &amp; Credentials
          </h2>
          <ResearchCompactTabs educations={educations} publications={publications} />
        </div>
      </section>
    </div>
  )
}
