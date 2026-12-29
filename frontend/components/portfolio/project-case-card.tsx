'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp, ExternalLink, Github, Layers, CheckCircle2 } from 'lucide-react'
import { HumanPacePlayer } from '@/components/portfolio/human-pace-player'
import type { ProjectData } from '@/lib/api'

interface ProjectCaseCardProps {
  project: ProjectData
  measuredMs?: number
  reverse?: boolean
}

export function ProjectCaseCard({ project, measuredMs, reverse = false }: ProjectCaseCardProps) {
  const [archOpen, setArchOpen] = useState(false)
  const latencyLabel = measuredMs ? `200 OK · ${measuredMs}ms` : project.is_live ? '200 OK · Live' : 'Enterprise / Private'

  return (
    <article className="grid grid-cols-1 items-start gap-8 rounded-2xl border border-border bg-card/60 p-5 sm:p-7 lg:grid-cols-12">
      <div className={`lg:col-span-7 ${reverse ? 'lg:order-2' : ''}`}>
        <HumanPacePlayer
          title={project.title}
          liveUrl={project.live_url}
          latencyBadge={latencyLabel}
          steps={project.walkthrough_steps ?? []}
        />
      </div>

      <div className={`flex flex-col justify-between space-y-5 lg:col-span-5 ${reverse ? 'lg:order-1' : ''}`}>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-border bg-secondary px-2.5 py-0.5 text-xs font-medium text-foreground">
              {project.category ?? 'System'}
            </span>
            {project.is_live ? (
              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                Live Production
              </span>
            ) : (
              <span className="rounded-md border border-border px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                Private / Enterprise
              </span>
            )}
          </div>

          <h3 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {project.title}
          </h3>

          {project.tagline && (
            <p className="text-sm font-medium leading-relaxed text-foreground/90">
              {project.tagline}
            </p>
          )}

          {project.description && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              {project.description}
            </p>
          )}
        </div>

        {/* Quantified Verified Metrics */}
        {(project.metrics?.length ?? 0) > 0 && (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {project.metrics!.slice(0, 3).map((m, idx) => (
              <div key={idx} className="rounded-lg border border-border bg-background/70 p-3">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-medium text-muted-foreground">{m.label}</span>
                  {m.verified && <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-500" aria-label="Verified metric" />}
                </div>
                <p className="mt-1 font-mono text-base font-bold text-foreground">
                  {m.value}
                  {m.unit ? <span className="ml-1 text-xs font-normal text-muted-foreground">{m.unit}</span> : null}
                </p>
                {m.detail && <p className="mt-0.5 truncate text-[10px] text-muted-foreground">{m.detail}</p>}
              </div>
            ))}
          </div>
        )}

        {/* Actions + Quiet Expandable Architecture Drawer (No Framework Selling!) */}
        <div className="space-y-3 border-t border-border pt-4">
          <div className="flex flex-wrap items-center gap-3">
            {project.live_url && (
              <a
                href={project.live_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
              >
                Open Live System <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            {project.repo_url && (
              <a
                href={project.repo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-2 text-xs font-medium text-foreground transition hover:bg-secondary"
              >
                <Github className="h-3.5 w-3.5" /> Source
              </a>
            )}
            <button
              type="button"
              onClick={() => setArchOpen((prev) => !prev)}
              aria-expanded={archOpen}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary/70 px-3 py-2 text-xs font-medium text-muted-foreground transition hover:text-foreground"
            >
              <Layers className="h-3.5 w-3.5" />
              Architecture &amp; Stack
              {archOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </div>

          {archOpen && (
            <div className="space-y-2.5 rounded-lg border border-border bg-background/80 p-3.5 text-xs">
              {project.architecture_summary && (
                <p className="leading-relaxed text-muted-foreground">{project.architecture_summary}</p>
              )}
              {(project.tech?.length ?? 0) > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {project.tech!.map((item) => (
                    <span key={item} className="rounded border border-border bg-secondary px-2 py-0.5 font-mono text-[11px] text-foreground">
                      {item}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
