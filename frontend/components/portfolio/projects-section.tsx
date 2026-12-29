'use client'

import { useState } from 'react'
import { ExternalLink, PlayCircle, CheckCircle2 } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ProjectCaseCard } from '@/components/portfolio/project-case-card'
import { HumanPacePlayer } from '@/components/portfolio/human-pace-player'
import { SystemBlueprintStage } from '@/components/portfolio/system-blueprint-stage'
import type { ProjectData } from '@/lib/api'

interface ProjectsSectionProps {
  projects: ProjectData[]
  latencyMap: Record<string, number>
}

const DOMAIN_FILTERS = ['All Systems', 'Live SaaS', 'AI & Healthcare', 'Industrial & IoT', 'Ecosystem & Media'] as const

export function ProjectsSection({ projects, latencyMap }: ProjectsSectionProps) {
  const [activeFilter, setActiveFilter] = useState<string>('All Systems')
  const [modalProject, setModalProject] = useState<ProjectData | null>(null)

  const filtered =
    activeFilter === 'All Systems'
      ? projects
      : projects.filter((p) => (p.category ?? '').toLowerCase() === activeFilter.toLowerCase())

  const flagships = filtered.filter((p) => p.featured)
  const secondary = filtered.filter((p) => !p.featured)

  return (
    <section id="projects" className="border-b border-border py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl space-y-3">
            <p className="font-mono text-xs font-semibold text-accent">Section 01 · Shipped Products &amp; Systems</p>
            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Real products running in production, walked through at human pace.
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Every flagship system below is either live on Dokploy infrastructure right now or deployed in private enterprise/IoT environments — presented with real 16:9 captures, guided outcome chapters, and measured latency.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter projects by product domain">
            {DOMAIN_FILTERS.map((filter) => {
              const selected = activeFilter === filter
              return (
                <button
                  key={filter}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveFilter(filter)}
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                    selected
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
                  }`}
                >
                  {filter}
                </button>
              )
            })}
          </div>
        </div>

        {/* Flagship 16:9 Case Studies */}
        {flagships.length > 0 && (
          <div className="mt-12 space-y-8">
            {flagships.map((project, idx) => (
              <ProjectCaseCard
                key={project.slug ?? project.id}
                project={project}
                measuredMs={project.slug ? latencyMap[project.slug] : undefined}
                reverse={idx % 2 === 1}
              />
            ))}
          </div>
        )}

        {/* Secondary Shipped Systems Grid */}
        {secondary.length > 0 && (
          <div className="mt-14 space-y-5">
            <h3 className="text-xl font-bold text-foreground">Additional Production &amp; Specialized Systems</h3>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {secondary.map((project) => {
                const firstImage = project.walkthrough_steps?.[0]?.image ?? project.screenshots?.[0] ?? ''
                const isBlueprint = firstImage.startsWith('blueprint:')
                const latency = project.slug ? latencyMap[project.slug] : undefined

                return (
                  <article
                    key={project.slug ?? project.id}
                    className="flex flex-col overflow-hidden rounded-xl border border-border bg-card transition hover:border-primary/40"
                  >
                    <div className="group relative aspect-video w-full overflow-hidden border-b border-border bg-[#090d16]">
                      {isBlueprint ? (
                        <SystemBlueprintStage blueprintId={firstImage.replace('blueprint:', '')} title={project.title} />
                      ) : firstImage ? (
                        <img
                          src={firstImage}
                          alt={`${project.title} 16:9 preview`}
                          width={1920}
                          height={1080}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.02]"
                        />
                      ) : null}
                      <button
                        type="button"
                        onClick={() => setModalProject(project)}
                        className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-black/80 px-3 py-1.5 text-xs font-medium text-white backdrop-blur transition hover:bg-black"
                      >
                        <PlayCircle className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
                        <span>Walkthrough</span>
                      </button>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-muted-foreground">{project.category}</span>
                          {latency ? (
                            <span className="font-mono text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                              200 OK · {latency}ms
                            </span>
                          ) : null}
                        </div>
                        <h4 className="text-lg font-bold text-foreground">{project.title}</h4>
                        <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                          {project.tagline ?? project.description}
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5">
                        <div className="flex flex-wrap gap-2">
                          {(project.metrics ?? []).slice(0, 2).map((m, idx) => (
                            <span key={idx} className="inline-flex items-center gap-1 font-mono text-[11px] text-foreground">
                              <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                              {m.value} {m.unit ?? ''}
                            </span>
                          ))}
                        </div>
                        {project.live_url && (
                          <a
                            href={project.live_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                          >
                            Live <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        )}
      </div>

      <Dialog open={Boolean(modalProject)} onOpenChange={(open) => !open && setModalProject(null)}>
        <DialogContent className="max-w-4xl border-border bg-card p-5">
          {modalProject && (
            <>
              <DialogHeader>
                <DialogTitle className="text-lg font-bold">{modalProject.title}</DialogTitle>
              </DialogHeader>
              <HumanPacePlayer
                title={modalProject.title}
                liveUrl={modalProject.live_url}
                latencyBadge={
                  modalProject.slug && latencyMap[modalProject.slug]
                    ? `200 OK · ${latencyMap[modalProject.slug]}ms`
                    : modalProject.is_live
                    ? '200 OK · Live'
                    : 'Enterprise / Private'
                }
                steps={modalProject.walkthrough_steps ?? []}
              />
              <p className="text-sm leading-relaxed text-muted-foreground">{modalProject.description}</p>
              {modalProject.architecture_summary && (
                <p className="rounded-lg border border-border bg-secondary/60 p-3 font-mono text-xs text-muted-foreground">
                  {modalProject.architecture_summary}
                </p>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
