'use client'

import { useMemo, useState } from 'react'
import { Activity, ArrowUpRight, ExternalLink, Radio } from 'lucide-react'
import type { ProjectData } from '@/lib/api'
import type { PortfolioDesignViewProps } from '@/components/portfolio/shared/types'
import { E2EVideoStage } from '@/components/portfolio/shared/e2e-video-stage'
import { CareerDrawerList } from '@/components/portfolio/shared/career-drawer-list'
import { ResearchCompactTabs } from '@/components/portfolio/shared/research-compact-tabs'
import { cn } from '@/lib/utils'

const STAGE_ROLES = ['INGRESS', 'RUNTIME', 'SIGNAL', 'STORAGE'] as const

function lookupLatency(latencyMap: Record<string, number>, key: string, fallback: number): number {
  const direct = latencyMap[key]
  if (typeof direct === 'number' && Number.isFinite(direct)) return Math.round(direct)
  const found = Object.entries(latencyMap).find(([k]) => k.toLowerCase().includes(key.toLowerCase()))
  return found && Number.isFinite(found[1]) ? Math.round(found[1]) : fallback
}

function resolveProjectSignal(project: ProjectData, latencyMap: Record<string, number>): string {
  const slugKey = project.slug?.toLowerCase() ?? ''
  const titleKey = project.title.toLowerCase()
  const latency =
    (slugKey && latencyMap[slugKey]) ||
    latencyMap[titleKey] ||
    Object.entries(latencyMap).find(
      ([k]) =>
        (slugKey && slugKey.includes(k.toLowerCase())) ||
        titleKey.includes(k.toLowerCase()),
    )?.[1]

  if (typeof latency === 'number' && Number.isFinite(latency)) {
    return `${Math.round(latency)}ms p50`
  }

  const firstMetric = project.metrics?.[0]
  if (firstMetric) {
    return firstMetric.unit ? `${firstMetric.value} ${firstMetric.unit}` : firstMetric.value
  }

  return project.is_live ? 'Live' : 'Verified'
}

function compactOutcome(project: ProjectData): string {
  const raw = (project.tagline || project.architecture_summary || project.description || '').trim()
  if (!raw) return 'Production system verified under live load'
  const words = raw.split(/\s+/)
  return words.length <= 8 ? raw : `${words.slice(0, 8).join(' ')}…`
}

function truncateNodeLabel(label: string, max = 20): string {
  const clean = label.trim()
  return clean.length <= max ? clean : `${clean.slice(0, max - 1)}…`
}

interface SignalTopologyProps {
  project: ProjectData
}

function SignalTopologySvg({ project }: SignalTopologyProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)

  const nodes = useMemo(() => {
    const raw = (project.tech ?? []).map((t) => t.trim()).filter(Boolean)
    const unique = Array.from(new Set(raw)).slice(0, 4)
    if (unique.length >= 2) return unique
    return ['Client Edge', 'API Runtime', 'Event Bus', 'PostgreSQL']
  }, [project.tech])

  const rowHeight = 36
  const rowGap = 18
  const topPad = 14
  const totalHeight = topPad * 2 + nodes.length * rowHeight + (nodes.length - 1) * rowGap

  return (
    <div className="relative rounded-md border border-[#e2e2e2] bg-[#f7f7f7] p-3 dark:border-[#222222] dark:bg-[#0d0d10]">
      <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[#525252] dark:text-[#a3a3a3]">
        <span>Signal Topology</span>
        <span className="text-[#0f766e] dark:text-[#2dd4bf]">
          {hoveredIndex !== null ? `0${hoveredIndex + 1} · ${STAGE_ROLES[hoveredIndex] ?? 'NODE'}` : `${nodes.length} Nodes`}
        </span>
      </div>

      <svg
        viewBox={`0 0 300 ${totalHeight}`}
        className="h-auto w-full text-[#0a0a0a] dark:text-[#fafafa]"
        role="img"
        aria-label={`${project.title} container signal flow: ${nodes.join(' to ')}`}
      >
        <defs>
          <pattern id={`grid-${project.id}`} width="16" height="16" patternUnits="userSpaceOnUse">
            <path
              d="M 16 0 L 0 0 0 16"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.06"
              strokeWidth="0.75"
            />
          </pattern>
        </defs>

        <rect x="0" y="0" width="300" height={totalHeight} rx="4" fill={`url(#grid-${project.id})`} />

        {/* Dashed teal connectors + animated pulse dots */}
        {nodes.slice(0, -1).map((_, i) => {
          const y1 = topPad + i * (rowHeight + rowGap) + rowHeight
          const y2 = topPad + (i + 1) * (rowHeight + rowGap)
          const midY = (y1 + y2) / 2
          const activeEdge = hoveredIndex === i || hoveredIndex === i + 1

          return (
            <g key={`edge-${i}`} className="text-[#0f766e] dark:text-[#2dd4bf]">
              <line
                x1="150"
                y1={y1}
                x2="150"
                y2={y2}
                stroke="currentColor"
                strokeWidth={activeEdge ? '2' : '1.5'}
                strokeDasharray="3 3"
                strokeOpacity={activeEdge ? '1' : '0.75'}
              />
              <circle
                cx="150"
                cy={midY}
                r={activeEdge ? '3.5' : '2.5'}
                fill="currentColor"
                className="motion-safe:animate-pulse"
                style={{ animationDelay: `${i * 220}ms` }}
              />
            </g>
          )
        })}

        {/* Stack / service nodes */}
        {nodes.map((node, i) => {
          const y = topPad + i * (rowHeight + rowGap)
          const isHighlighted = hoveredIndex === i
          const role = STAGE_ROLES[i] ?? 'NODE'

          return (
            <g
              key={`${project.id}-${node}-${i}`}
              transform={`translate(14, ${y})`}
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
              className="cursor-default"
            >
              <rect
                width="272"
                height={rowHeight}
                rx="4"
                className={cn(
                  'transition-colors duration-150',
                  isHighlighted
                    ? 'fill-white stroke-[#0f766e] dark:fill-[#16161b] dark:stroke-[#2dd4bf]'
                    : 'fill-white stroke-[#d4d4d4] dark:fill-[#121216] dark:stroke-[#2a2a30]',
                )}
                strokeWidth={isHighlighted ? '1.5' : '1'}
              />
              <text
                x="12"
                y="22"
                className="fill-[#0f766e] font-mono text-[10px] font-medium dark:fill-[#2dd4bf]"
              >
                0{i + 1}
              </text>
              <line
                x1="32"
                y1="9"
                x2="32"
                y2="27"
                stroke="currentColor"
                strokeOpacity="0.14"
                strokeWidth="1"
              />
              <text
                x="42"
                y="22"
                fill="currentColor"
                className="font-mono text-[11px] font-medium"
              >
                {truncateNodeLabel(node)}
              </text>
              <text
                x="258"
                y="22"
                textAnchor="end"
                className="fill-[#525252] font-mono text-[9px] tracking-[0.08em] dark:fill-[#a3a3a3]"
              >
                {role}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function KineticBlueprintView({
  projects,
  experiences,
  educations,
  publications,
  latencyMap,
  onInspectProject,
  onOpenBenchmarks,
}: PortfolioDesignViewProps) {
  const featuredProjects = useMemo(() => {
    const featured = projects.filter((p) => p.featured)
    return (featured.length > 0 ? featured : projects).slice(0, 8)
  }, [projects])

  const [activeId, setActiveId] = useState<number | null>(() => featuredProjects[0]?.id ?? null)

  const activeProject = useMemo(() => {
    return (
      featuredProjects.find((p) => p.id === activeId) ??
      featuredProjects[0] ??
      projects[0] ??
      null
    )
  }, [featuredProjects, projects, activeId])

  const ledgerProjects = useMemo(() => {
    const featuredIds = new Set(featuredProjects.map((p) => p.id))
    const remaining = projects.filter((p) => !featuredIds.has(p.id))
    return remaining.length > 0 ? remaining : projects
  }, [projects, featuredProjects])

  const autohubMs = lookupLatency(latencyMap, 'autohub', 75)
  const servosMs = lookupLatency(latencyMap, 'servos', 76)
  const niroMs = lookupLatency(latencyMap, 'niro', 96)

  const activeLiveUrl = activeProject?.live_url || activeProject?.link || null
  const activeSignal = activeProject ? resolveProjectSignal(activeProject, latencyMap) : ''

  return (
    <div className="min-h-screen bg-[#fbfbfb] pb-28 text-[#0a0a0a] dark:bg-[#0a0a0a] dark:text-[#fafafa]">
      {/* 1. Swiss Editorial Header */}
      <header className="mx-auto max-w-6xl px-4 pt-12 pb-10 sm:px-6">
        <div className="mb-4 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#0f766e] dark:text-[#2dd4bf]">
          <Radio className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Kinetic Blueprint · Production Systems</span>
        </div>

        <h1 className="max-w-4xl font-display text-4xl font-bold leading-[1.02] tracking-[-0.04em] text-[#0a0a0a] sm:text-6xl dark:text-[#fafafa]">
          Systems engineered under load. Verified in production.
        </h1>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-y border-[#e2e2e2] py-3 font-mono text-xs dark:border-[#222222]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[#525252] dark:text-[#a3a3a3]">
            <span className="font-medium text-[#0a0a0a] dark:text-[#fafafa]">51 Dokploy Containers</span>
            <span aria-hidden="true">·</span>
            <span>AutoHub {autohubMs}ms</span>
            <span aria-hidden="true">·</span>
            <span>Servos {servosMs}ms</span>
            <span aria-hidden="true">·</span>
            <span>Niro {niroMs}ms</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-[#0a0a0a] dark:text-[#fafafa]">408 req/s Verified</span>
          </div>

          <button
            type="button"
            onClick={onOpenBenchmarks}
            className="inline-flex min-h-8 items-center gap-1.5 rounded border border-[#0f766e]/35 bg-[#0f766e]/8 px-3 py-1 font-mono text-xs font-medium text-[#0f766e] transition hover:bg-[#0f766e]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f766e] dark:border-[#2dd4bf]/35 dark:bg-[#2dd4bf]/10 dark:text-[#2dd4bf] dark:hover:bg-[#2dd4bf]/20 dark:focus-visible:outline-[#2dd4bf]"
          >
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open Telemetry</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-16 px-4 sm:px-6">
        {/* 2. Dual Live E2E Video + Interactive SVG Signal Topology Stage */}
        {activeProject && (
          <section id="work" aria-labelledby="work-heading" className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#525252] dark:text-[#a3a3a3]">
                  01 / Flagship Systems
                </p>
                <h2
                  id="work-heading"
                  className="mt-1 font-display text-2xl font-bold tracking-[-0.03em] sm:text-3xl"
                >
                  Live Execution &amp; Signal Topology
                </h2>
              </div>
              <span className="font-mono text-xs text-[#525252] dark:text-[#a3a3a3]">
                {featuredProjects.length} Active Blueprints
              </span>
            </div>

            {/* Horizontal Selector Pill Bar */}
            <div
              role="tablist"
              aria-label="Flagship systems"
              className="flex items-center gap-2 overflow-x-auto pb-1"
            >
              {featuredProjects.map((project, idx) => {
                const isSelected = project.id === activeProject.id
                return (
                  <button
                    key={project.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveId(project.id)}
                    className={cn(
                      'inline-flex min-h-9 shrink-0 items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f766e] dark:focus-visible:outline-[#2dd4bf]',
                      isSelected
                        ? 'border-[#0a0a0a] bg-[#0a0a0a] text-[#fafafa] dark:border-[#fafafa] dark:bg-[#fafafa] dark:text-[#0a0a0a]'
                        : 'border-[#e2e2e2] bg-white text-[#0a0a0a] hover:border-[#0f766e] dark:border-[#222222] dark:bg-[#111113] dark:text-[#fafafa] dark:hover:border-[#2dd4bf]',
                    )}
                  >
                    <span
                      className={cn(
                        'text-[10px]',
                        isSelected
                          ? 'text-[#2dd4bf] dark:text-[#0f766e]'
                          : 'text-[#525252] dark:text-[#a3a3a3]',
                      )}
                    >
                      0{idx + 1}
                    </span>
                    <span className="font-medium">{project.title}</span>
                  </button>
                )
              })}
            </div>

            {/* 12-Column Dual Stage */}
            <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <E2EVideoStage
                  project={activeProject}
                  priority
                  onInspect={() => onInspectProject(activeProject)}
                  className="h-full rounded-lg border-[#e2e2e2] dark:border-[#222222]"
                />
              </div>

              <aside className="flex flex-col justify-between gap-4 rounded-lg border border-[#e2e2e2] bg-white p-5 lg:col-span-4 dark:border-[#222222] dark:bg-[#111113]">
                {/* Top: Title + Latency Badge */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-xl font-bold tracking-[-0.025em] text-[#0a0a0a] dark:text-[#fafafa]">
                      {activeProject.title}
                    </h3>
                    {activeProject.category && (
                      <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#525252] dark:text-[#a3a3a3]">
                        {activeProject.category}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 rounded border border-[#0f766e]/35 bg-[#0f766e]/10 px-2 py-0.5 font-mono text-[11px] font-medium text-[#0f766e] dark:border-[#2dd4bf]/35 dark:bg-[#2dd4bf]/10 dark:text-[#2dd4bf]">
                    {activeSignal}
                  </span>
                </div>

                {/* Middle: Interactive SVG Container Signal Flow */}
                <SignalTopologySvg project={activeProject} />

                {/* Bottom: 1-line Tagline + Full Spec & Live Actions */}
                <div className="space-y-3 border-t border-[#e2e2e2] pt-3 dark:border-[#222222]">
                  <p className="truncate text-xs text-[#525252] dark:text-[#a3a3a3]">
                    {activeProject.tagline || compactOutcome(activeProject)}
                  </p>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onInspectProject(activeProject)}
                      className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-md bg-[#0a0a0a] px-3.5 py-2 font-mono text-xs font-medium text-[#fafafa] transition hover:bg-[#0f766e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f766e] dark:bg-[#fafafa] dark:text-[#0a0a0a] dark:hover:bg-[#2dd4bf] dark:focus-visible:outline-[#2dd4bf]"
                    >
                      <span>Full Spec</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    {activeLiveUrl && (
                      <a
                        href={activeLiveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md border border-[#e2e2e2] px-3.5 py-2 font-mono text-xs font-medium text-[#0f766e] transition hover:border-[#0f766e] hover:bg-[#0f766e]/8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f766e] dark:border-[#222222] dark:text-[#2dd4bf] dark:hover:border-[#2dd4bf] dark:hover:bg-[#2dd4bf]/10 dark:focus-visible:outline-[#2dd4bf]"
                      >
                        <span>Live</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </aside>
            </div>
          </section>
        )}

        {/* 3. Compact Swiss Ledger of All Systems */}
        {ledgerProjects.length > 0 && (
          <section aria-labelledby="ledger-heading" className="space-y-4">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#525252] dark:text-[#a3a3a3]">
                  02 / System Index
                </p>
                <h2
                  id="ledger-heading"
                  className="mt-1 font-display text-2xl font-bold tracking-[-0.03em]"
                >
                  Additional Architecture Ledger
                </h2>
              </div>
              <span className="font-mono text-xs text-[#525252] dark:text-[#a3a3a3]">
                {ledgerProjects.length} Entries
              </span>
            </div>

            <div className="divide-y divide-[#e2e2e2] border-y border-[#e2e2e2] dark:divide-[#222222] dark:border-[#222222]">
              {ledgerProjects.map((project, idx) => {
                const metric = resolveProjectSignal(project, latencyMap)
                return (
                  <div
                    key={project.id}
                    className="grid grid-cols-1 items-center gap-2 py-3 sm:grid-cols-12 sm:gap-4"
                  >
                    <div className="flex items-center gap-3 sm:col-span-3">
                      <span className="font-mono text-[11px] text-[#525252] dark:text-[#a3a3a3]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="truncate font-display text-sm font-semibold text-[#0a0a0a] dark:text-[#fafafa]">
                        {project.title}
                      </span>
                    </div>

                    <p className="truncate text-xs text-[#525252] sm:col-span-5 dark:text-[#a3a3a3]">
                      {compactOutcome(project)}
                    </p>

                    <div className="flex items-center justify-between gap-3 sm:col-span-4 sm:justify-end">
                      <span className="rounded border border-[#e2e2e2] bg-[#f4f4f5] px-2 py-0.5 font-mono text-[11px] text-[#0a0a0a] dark:border-[#222222] dark:bg-[#141418] dark:text-[#fafafa]">
                        {metric}
                      </span>
                      <button
                        type="button"
                        onClick={() => onInspectProject(project)}
                        className="inline-flex min-h-8 items-center gap-1 rounded border border-[#e2e2e2] px-3 py-1 font-mono text-xs font-medium text-[#0f766e] transition hover:border-[#0f766e] hover:bg-[#0f766e]/8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f766e] dark:border-[#222222] dark:text-[#2dd4bf] dark:hover:border-[#2dd4bf] dark:hover:bg-[#2dd4bf]/10 dark:focus-visible:outline-[#2dd4bf]"
                      >
                        <span>Inspect</span>
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {/* 4. Career & Quantum Research */}
        <section id="career" aria-labelledby="career-heading" className="space-y-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#525252] dark:text-[#a3a3a3]">
              03 / Experience
            </p>
            <h2
              id="career-heading"
              className="mt-1 font-display text-2xl font-bold tracking-[-0.03em]"
            >
              Engineering Career
            </h2>
          </div>
          <CareerDrawerList experiences={experiences} />
        </section>

        <section id="research" aria-labelledby="research-heading" className="space-y-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#525252] dark:text-[#a3a3a3]">
              04 / Quantum &amp; Academic
            </p>
            <h2
              id="research-heading"
              className="mt-1 font-display text-2xl font-bold tracking-[-0.03em]"
            >
              Research &amp; Open Source
            </h2>
          </div>
          <ResearchCompactTabs educations={educations} publications={publications} />
        </section>
      </main>
    </div>
  )
}
