'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowDownRight, ArrowUpRight, CheckCircle2, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { HumanPacePlayer } from '@/components/portfolio/human-pace-player'
import type { ProjectData } from '@/lib/api'

interface HeroSectionProps {
  featuredProjects: ProjectData[]
  latencyMap: Record<string, number>
}

export function HeroSection({ featuredProjects, latencyMap }: HeroSectionProps) {
  const stageProjects = featuredProjects.filter((p) => p.is_live && (p.walkthrough_steps?.length ?? 0) > 0).slice(0, 5)
  const [selectedSlug, setSelectedSlug] = useState(stageProjects[0]?.slug ?? 'servos')

  const activeProject = stageProjects.find((p) => p.slug === selectedSlug) ?? stageProjects[0]
  const activeLatency = activeProject?.slug ? latencyMap[activeProject.slug] : undefined

  return (
    <section id="home" className="relative overflow-hidden border-b border-border">
      <div className="observatory-grid pointer-events-none absolute inset-0 opacity-40" />

      <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:pb-24 lg:pt-16">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Positioning Column */}
          <div className="space-y-6 lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              <span>Software Engineer @ Akakus · Co-Founder @ Kodotiq · PhD @ USTHB</span>
            </div>

            <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl">
              Production systems built, deployed, and measured under real load.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
              I do not pitch framework checklists. I ship multi-container SaaS platforms, industrial operations ledgers, AI medical pipelines, and post-quantum systems — verifiable live in production with real response telemetry.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="#projects">
                <Button size="lg" className="font-semibold">
                  Explore Live Systems <ArrowDownRight className="ml-1.5 h-4 w-4" />
                </Button>
              </Link>
              <Link href="#benchmarks">
                <Button size="lg" variant="outline" className="font-semibold">
                  Verified Benchmarks
                </Button>
              </Link>
              <a href="mailto:e.souala@esi-sba.dz">
                <Button size="lg" variant="ghost" className="font-medium text-muted-foreground hover:text-foreground">
                  <Mail className="mr-1.5 h-4 w-4" /> Get in Touch
                </Button>
              </a>
            </div>

            {/* Verified Core Telemetry Strip */}
            <div className="grid grid-cols-2 gap-3 border-t border-border pt-6 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-card/80 p-3.5">
                <p className="font-mono text-2xl font-bold text-foreground">12+</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Live production web platforms</p>
              </div>
              <div className="rounded-lg border border-border bg-card/80 p-3.5">
                <p className="font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">51</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Active Docker containers on Dokploy</p>
              </div>
              <div className="rounded-lg border border-border bg-card/80 p-3.5">
                <p className="font-mono text-2xl font-bold text-foreground">75 ms</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Fastest flagship warm p50 response</p>
              </div>
              <div className="rounded-lg border border-border bg-card/80 p-3.5">
                <p className="font-mono text-2xl font-bold text-foreground">#1 / 3,000+</p>
                <p className="mt-0.5 text-xs text-muted-foreground">National Quantum PhD exam rank</p>
              </div>
            </div>
          </div>

          {/* Right Signature 16:9 Human-Pace Product Theater */}
          <div className="space-y-3 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Featured live production systems">
                {stageProjects.map((project) => {
                  const isSelected = project.slug === activeProject?.slug
                  return (
                    <button
                      key={project.slug}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setSelectedSlug(project.slug ?? '')}
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                        isSelected
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
                      }`}
                    >
                      {project.title}
                    </button>
                  )
                })}
              </div>

              {activeProject?.live_url && (
                <a
                  href={activeProject.live_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-xs text-accent hover:underline"
                >
                  Visit live <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            {activeProject && (
              <HumanPacePlayer
                title={activeProject.title}
                liveUrl={activeProject.live_url}
                latencyBadge={activeLatency ? `200 OK · ${activeLatency}ms` : '200 OK · Live'}
                steps={activeProject.walkthrough_steps ?? []}
                priorityImage={true}
              />
            )}

            {activeProject && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card/80 px-4 py-2.5 text-xs">
                <p className="max-w-xl text-muted-foreground">
                  <strong className="font-semibold text-foreground">{activeProject.title}:</strong>{' '}
                  {activeProject.tagline}
                </p>
                <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                  Hover stage to pause · Click chapters to scrub
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
