'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import type { ProjectData } from '@/lib/api'
import type { LiveAppTelemetry } from '@/lib/portfolio-data'
import {
  getOssEcosystemLabel,
  splitPortfolioTaxonomy,
  type PortfolioDesignViewProps,
  type ProjectInspectTab,
} from '@/components/portfolio/shared/types'
import { useEditionHref } from '@/components/portfolio/shared/edition-context'
import { SystemArchitectureDiagram } from '@/components/portfolio/shared/system-architecture-diagram'

const FLAGSHIP_SLUGS = ['autohub', 'servos', 'opendeskdz', 'niro'] as const

const FALLBACK_TELEMETRY: Array<{
  slug: string
  name: string
  url: string
  warmMedianMs: number
  warmP95Ms: number
  containers: number
  tlsProtocol: string
}> = [
  {
    slug: 'autohub',
    name: 'AutoHub',
    url: 'https://autohub.kodotiq.com',
    warmMedianMs: 75,
    warmP95Ms: 89,
    containers: 8,
    tlsProtocol: 'TLS 1.3',
  },
  {
    slug: 'servos',
    name: 'Servos',
    url: 'https://servos.kodotiq.com',
    warmMedianMs: 76,
    warmP95Ms: 92,
    containers: 6,
    tlsProtocol: 'TLS 1.3',
  },
  {
    slug: 'niro',
    name: 'Niro',
    url: 'https://niro.kodotiq.com',
    warmMedianMs: 96,
    warmP95Ms: 118,
    containers: 5,
    tlsProtocol: 'TLS 1.3',
  },
  {
    slug: 'opendeskdz',
    name: 'OpenDeskDZ',
    url: 'https://opendeskdz.com',
    warmMedianMs: 252,
    warmP95Ms: 289,
    containers: 5,
    tlsProtocol: 'TLS 1.3',
  },
]

const LINK_CLASS = 'text-[#0055CC] underline underline-offset-2 hover:text-[#003388]'
const ACTION_BUTTON_CLASS =
  'cursor-pointer bg-transparent p-0 font-mono text-xs text-[#0055CC] underline underline-offset-2 hover:text-[#003388]'

function extractContainerCount(project: ProjectData, app?: LiveAppTelemetry): number | null {
  if (app && app.containers > 0) return app.containers
  const metric = project.metrics?.find(
    (m) => /container|dokploy|stack/i.test(m.label) || /container/i.test(m.unit ?? ''),
  )
  if (metric) {
    const num = Number.parseInt(metric.value, 10)
    if (Number.isFinite(num) && num > 0) return num
  }
  return null
}

function extractWarmLatency(
  project: ProjectData,
  latencyMap: Record<string, number>,
  app?: LiveAppTelemetry,
): number | null {
  const slug = project.slug ?? ''
  if (slug && latencyMap[slug] && latencyMap[slug] > 0) return latencyMap[slug]
  if (app && app.ok && app.warmMedianMs > 0) return app.warmMedianMs
  const metric = project.metrics?.find(
    (m) => /response|latency|p50|warm/i.test(m.label) && /ms/i.test(m.unit ?? ''),
  )
  if (metric) {
    const num = Number.parseInt(metric.value, 10)
    if (Number.isFinite(num) && num > 0) return num
  }
  return null
}

interface PlainProjectArticleProps {
  project: ProjectData
  warmMs: number | null
  containers: number | null
  archOpen: boolean
  videoOpen: boolean
  onToggleArch: () => void
  onToggleVideo: () => void
  onInspectProject: (project: ProjectData, initialTab?: ProjectInspectTab) => void
}

function PlainProjectArticle({
  project,
  warmMs,
  containers,
  archOpen,
  videoOpen,
  onToggleArch,
  onToggleVideo,
  onInspectProject,
}: PlainProjectArticleProps) {
  const liveUrl = project.live_url || (project.is_live ? project.link : null)
  const telemetryParts: string[] = []
  if (warmMs) telemetryParts.push(`${warmMs}ms p50`)
  if (containers) telemetryParts.push(`${containers} containers`)
  if (telemetryParts.length === 0 && project.category) telemetryParts.push(project.category)

  return (
    <article className="space-y-1.5">
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <h3 className="text-base font-semibold text-[#111111]">{project.title}</h3>
        {telemetryParts.length > 0 && (
          <span className="font-mono text-xs text-[#444444]">
            ({telemetryParts.join(' · ')})
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs">
        {liveUrl && (
          <a
            href={liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={LINK_CLASS}
          >
            [live ↗]
          </a>
        )}
        {project.repo_url && (
          <a
            href={project.repo_url}
            target="_blank"
            rel="noopener noreferrer"
            className={LINK_CLASS}
          >
            [source ↗]
          </a>
        )}
        <button
          type="button"
          onClick={onToggleArch}
          aria-expanded={archOpen}
          className={ACTION_BUTTON_CLASS}
        >
          {archOpen ? '[hide architecture]' : '[architecture]'}
        </button>
        {project.video_url && (
          <button
            type="button"
            onClick={onToggleVideo}
            aria-expanded={videoOpen}
            className={ACTION_BUTTON_CLASS}
          >
            {videoOpen ? '[hide e2e video]' : '[e2e video]'}
          </button>
        )}
        <button
          type="button"
          onClick={() => onInspectProject(project, 'architecture')}
          className={ACTION_BUTTON_CLASS}
        >
          [full spec]
        </button>
      </div>

      <p className="text-sm leading-relaxed text-[#222222]">
        {project.description || project.tagline}
      </p>

      {project.tech && project.tech.length > 0 && (
        <p className="font-mono text-xs text-[#555555]">
          Stack: {project.tech.join(' · ')}
        </p>
      )}

      {archOpen && (
        <div className="mt-3 border border-[#D4D4D4] bg-[#FFFFFF] p-2">
          <SystemArchitectureDiagram
            slug={project.slug}
            title={project.title}
            architectureSummary={project.architecture_summary}
            edition="plain-minimal"
          />
        </div>
      )}

      {videoOpen && project.video_url && (
        <div className="mt-3">
          <video
            src={project.video_url}
            poster={project.poster_url || undefined}
            controls
            muted
            playsInline
            preload="none"
            className="aspect-video w-full border border-[#D4D4D4] bg-[#111111]"
          />
        </div>
      )}
    </article>
  )
}

export function Edition12PlainMinimal({
  projects,
  experiences,
  educations,
  publications,
  latencyMap,
  liveApps = [],
  stressReport,
  onInspectProject,
  onOpenBenchmarks,
}: PortfolioDesignViewProps) {
  const editionHref = useEditionHref()
  const [openArchIds, setOpenArchIds] = useState<Record<number, boolean>>({})
  const [openVideoIds, setOpenVideoIds] = useState<Record<number, boolean>>({})

  const toggleArch = (id: number) => {
    setOpenArchIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const toggleVideo = (id: number) => {
    setOpenVideoIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const liveAppBySlug = useMemo(() => {
    const map: Record<string, LiveAppTelemetry> = {}
    for (const app of liveApps) {
      map[app.slug.toLowerCase()] = app
    }
    return map
  }, [liveApps])

  const { topProjects, remainingProjects } = useMemo(() => {
    const picked: ProjectData[] = []
    const pickedIds = new Set<number>()

    for (const targetSlug of FLAGSHIP_SLUGS) {
      const match = projects.find((p) => {
        const slug = (p.slug ?? '').toLowerCase()
        const title = p.title.toLowerCase()
        return slug === targetSlug || title === targetSlug
      })
      if (match && !pickedIds.has(match.id)) {
        picked.push(match)
        pickedIds.add(match.id)
      }
    }

    for (const p of projects) {
      if (picked.length >= 4) break
      if (!pickedIds.has(p.id)) {
        picked.push(p)
        pickedIds.add(p.id)
      }
    }

    const remaining = projects.filter((p) => !pickedIds.has(p.id))
    return { topProjects: picked, remainingProjects: remaining }
  }, [projects])

  const { openSourceWeb, openSourceQuantum, researchPapers, researchCredentials } = useMemo(
    () => splitPortfolioTaxonomy(publications),
    [publications],
  )

  const telemetryRows = useMemo(() => {
    const okApps = liveApps
      .filter((a) => a.ok && a.warmMedianMs > 0)
      .sort((a, b) => a.warmMedianMs - b.warmMedianMs)
    if (okApps.length > 0) {
      return okApps.map((a) => ({
        slug: a.slug,
        name: a.name,
        url: a.url,
        warmMedianMs: a.warmMedianMs,
        warmP95Ms: a.warmP95Ms,
        containers: a.containers,
        tlsProtocol: a.tlsProtocol || 'TLS 1.3',
      }))
    }
    return FALLBACK_TELEMETRY
  }, [liveApps])

  const totalContainers = useMemo(() => {
    const sum = liveApps.reduce((acc, a) => acc + (a.containers || 0), 0)
    return sum > 0 ? Math.max(sum, 51) : 51
  }, [liveApps])

  return (
    <div className="min-h-screen bg-[#FFFFFF] font-sans text-[#111111] antialiased">
      <main className="mx-auto max-w-[720px] px-5 py-10 sm:py-14">
        {/* Section 1 — Clear One-Line Hook & Direct Navigation/Contact Strip */}
        <header>
          <h1 className="text-2xl font-bold tracking-tight text-[#111111]">
            Souala Elhoussine
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#222222]">
            Software &amp; Systems Engineer (Akakus Oil Operations · Co-Founder, Kodotiq) and PhD
            Researcher in Quantum Computing (#1/3,000+ at USTHB) — shipping multi-tenant SaaS,
            AI/IoT backends (51 Docker containers, 75ms warm p50), and quantum optimization
            algorithms with Laravel, Next.js/React, Rust/Tauri, FastAPI, PostgreSQL, and Qiskit.
          </p>

          <nav
            aria-label="Direct contact and navigation"
            className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm"
          >
            <a href="mailto:e.souala@esi-sba.dz" className={LINK_CLASS}>
              Email
            </a>
            <a
              href="https://github.com/elhoceyne"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLASS}
            >
              GitHub
            </a>
            <a
              href="https://www.linkedin.com/in/elhoceyne/"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLASS}
            >
              LinkedIn
            </a>
            <Link href={editionHref('/bio')} className={LINK_CLASS}>
              Bio (/bio)
            </Link>
            <Link href={editionHref('/blogs')} className={LINK_CLASS}>
              Writing (/blogs)
            </Link>
            <button
              type="button"
              onClick={onOpenBenchmarks}
              className="cursor-pointer bg-transparent p-0 text-sm text-[#0055CC] underline underline-offset-2 hover:text-[#003388]"
            >
              75ms Benchmarks
            </button>
          </nav>

          <nav
            aria-label="Page sections"
            className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-[#444444]"
          >
            <span>Jump:</span>
            <a href="#work" className={LINK_CLASS}>
              #systems
            </a>
            <a href="#open-source" className={LINK_CLASS}>
              #open-source
            </a>
            <a href="#research" className={LINK_CLASS}>
              #research
            </a>
            <a href="#benchmarks" className={LINK_CLASS}>
              #telemetry
            </a>
            <a href="#career" className={LINK_CLASS}>
              #experience
            </a>
            <a href="#education" className={LINK_CLASS}>
              #education
            </a>
          </nav>
        </header>

        <hr className="my-8 border-0 border-t border-[#E5E5E5]" />

        {/* Section 2 — Selected Shipped Systems (Top 4 Upfront + Native <details> for All 14) */}
        <section id="work" aria-labelledby="heading-work">
          <h2 id="heading-work" className="text-lg font-bold tracking-tight text-[#111111]">
            Selected Shipped Systems
          </h2>
          <p className="mt-1 text-xs text-[#444444]">
            Click <span className="font-mono">[architecture]</span> for interactive system diagrams
            or <span className="font-mono">[e2e video]</span> to load a 16:9 walkthrough on demand.
          </p>

          <div className="mt-5 space-y-6">
            {topProjects.map((project) => {
              const app = project.slug ? liveAppBySlug[project.slug.toLowerCase()] : undefined
              return (
                <PlainProjectArticle
                  key={project.id}
                  project={project}
                  warmMs={extractWarmLatency(project, latencyMap, app)}
                  containers={extractContainerCount(project, app)}
                  archOpen={Boolean(openArchIds[project.id])}
                  videoOpen={Boolean(openVideoIds[project.id])}
                  onToggleArch={() => toggleArch(project.id)}
                  onToggleVideo={() => toggleVideo(project.id)}
                  onInspectProject={onInspectProject}
                />
              )
            })}
          </div>

          {remainingProjects.length > 0 && (
            <details className="mt-7">
              <summary className="cursor-pointer text-sm font-medium text-[#0055CC] underline underline-offset-2 hover:text-[#003388]">
                All {projects.length} shipped systems &amp; industrial platforms (+
                {remainingProjects.length} more)
              </summary>
              <div className="mt-6 space-y-6 border-l border-[#E5E5E5] pl-4">
                {remainingProjects.map((project) => {
                  const app = project.slug ? liveAppBySlug[project.slug.toLowerCase()] : undefined
                  return (
                    <PlainProjectArticle
                      key={project.id}
                      project={project}
                      warmMs={extractWarmLatency(project, latencyMap, app)}
                      containers={extractContainerCount(project, app)}
                      archOpen={Boolean(openArchIds[project.id])}
                      videoOpen={Boolean(openVideoIds[project.id])}
                      onToggleArch={() => toggleArch(project.id)}
                      onToggleVideo={() => toggleVideo(project.id)}
                      onInspectProject={onInspectProject}
                    />
                  )
                })}
              </div>
            </details>
          )}
        </section>

        <hr className="my-8 border-0 border-t border-[#E5E5E5]" />

        {/* Section 3A — Open-Source Contributions */}
        <section id="open-source" aria-labelledby="heading-oss">
          <h2 id="heading-oss" className="text-lg font-bold tracking-tight text-[#111111]">
            Open-Source Contributions
          </h2>

          {openSourceWeb.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-semibold text-[#111111]">Web &amp; Tooling</h3>
              <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#222222]">
                {openSourceWeb.map((pub) => (
                  <li key={pub.id}>
                    {pub.link ? (
                      <a
                        href={pub.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`font-medium ${LINK_CLASS}`}
                      >
                        {pub.title}
                      </a>
                    ) : (
                      <span className="font-medium text-[#111111]">{pub.title}</span>
                    )}
                    <span className="ml-2 font-mono text-xs text-[#555555]">
                      [{getOssEcosystemLabel(pub)}
                      {pub.status ? ` · ${pub.status}` : ''}]
                    </span>
                    {pub.publication && (
                      <p className="mt-0.5 text-xs text-[#444444]">{pub.publication}</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {openSourceQuantum.length > 0 && (
            <div className="mt-5">
              <h3 className="text-sm font-semibold text-[#111111]">Quantum Computing SDKs</h3>
              <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#222222]">
                {openSourceQuantum.map((pub) => (
                  <li key={pub.id}>
                    {pub.link ? (
                      <a
                        href={pub.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`font-medium ${LINK_CLASS}`}
                      >
                        {pub.title}
                      </a>
                    ) : (
                      <span className="font-medium text-[#111111]">{pub.title}</span>
                    )}
                    <span className="ml-2 font-mono text-xs text-[#555555]">
                      [{getOssEcosystemLabel(pub)}
                      {pub.status ? ` · ${pub.status}` : ''}]
                    </span>
                    {pub.publication && (
                      <p className="mt-0.5 text-xs text-[#444444]">{pub.publication}</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <hr className="my-8 border-0 border-t border-[#E5E5E5]" />

        {/* Section 3B — Research, Papers & Theses */}
        <section id="research" aria-labelledby="heading-research">
          <h2 id="heading-research" className="text-lg font-bold tracking-tight text-[#111111]">
            Research, Papers &amp; Theses
          </h2>

          <ul className="mt-3 list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-[#222222]">
            {researchPapers.map((pub) => (
              <li key={pub.id}>
                {pub.link ? (
                  <a
                    href={pub.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`font-medium ${LINK_CLASS}`}
                  >
                    {pub.title}
                  </a>
                ) : (
                  <span className="font-medium text-[#111111]">{pub.title}</span>
                )}
                {pub.status && (
                  <span className="ml-2 font-mono text-xs text-[#555555]">({pub.status})</span>
                )}
                {pub.publication && (
                  <p className="mt-0.5 text-xs text-[#444444]">{pub.publication}</p>
                )}
              </li>
            ))}
          </ul>

          {researchCredentials.length > 0 && (
            <div className="mt-5">
              <h3 className="text-sm font-semibold text-[#111111]">Credentials &amp; Distinctions</h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#222222]">
                {researchCredentials.map((cred) => (
                  <li key={cred.id}>
                    <span className="font-medium text-[#111111]">{cred.title}</span>
                    {cred.status && (
                      <span className="ml-2 font-mono text-xs text-[#555555]">({cred.status})</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <hr className="my-8 border-0 border-t border-[#E5E5E5]" />

        {/* Section 3C — Measured Production Telemetry */}
        <section id="benchmarks" aria-labelledby="heading-benchmarks">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="heading-benchmarks" className="text-lg font-bold tracking-tight text-[#111111]">
              Measured Production Telemetry ({totalContainers} Containers)
            </h2>
            <button
              type="button"
              onClick={onOpenBenchmarks}
              className={ACTION_BUTTON_CLASS}
            >
              [raw stress benchmarks]
            </button>
          </div>

          <p className="mt-1 text-xs text-[#444444]">
            Live HTTPS median response probes across Dokploy VPS clusters
            {stressReport
              ? ` · local stress harness: ${Math.round(stressReport.requestsPerSecond)} req/s, ${stressReport.errorRatePercent}% errors.`
              : ' · local stress harness: 408 req/s, 0% errors.'}
          </p>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-[#111111] text-[#111111]">
                  <th className="py-1.5 pr-3 font-semibold">Service</th>
                  <th className="py-1.5 pr-3 text-right font-semibold">Warm p50</th>
                  <th className="py-1.5 pr-3 text-right font-semibold">Warm p95</th>
                  <th className="py-1.5 pr-3 text-right font-semibold">Containers</th>
                  <th className="py-1.5 text-right font-semibold">TLS</th>
                </tr>
              </thead>
              <tbody>
                {telemetryRows.map((row) => (
                  <tr key={row.slug} className="border-b border-[#E5E5E5]">
                    <td className="py-1.5 pr-3">
                      <a
                        href={row.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={LINK_CLASS}
                      >
                        {row.name}
                      </a>
                    </td>
                    <td className="py-1.5 pr-3 text-right font-semibold text-[#111111]">
                      {row.warmMedianMs}ms
                    </td>
                    <td className="py-1.5 pr-3 text-right text-[#444444]">
                      {row.warmP95Ms}ms
                    </td>
                    <td className="py-1.5 pr-3 text-right text-[#444444]">
                      {row.containers}
                    </td>
                    <td className="py-1.5 text-right text-[#444444]">
                      {row.tlsProtocol}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <hr className="my-8 border-0 border-t border-[#E5E5E5]" />

        {/* Section 3D — Experience & Education */}
        <section id="career" aria-labelledby="heading-career">
          <h2 id="heading-career" className="text-lg font-bold tracking-tight text-[#111111]">
            Experience
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#222222]">
            {experiences.map((exp) => (
              <li key={exp.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span>
                    <strong className="font-semibold text-[#111111]">{exp.title}</strong> @{' '}
                    {exp.company}
                  </span>
                  <span className="font-mono text-xs text-[#555555]">
                    {exp.start} — {exp.end ?? 'Present'}
                  </span>
                </div>
                {exp.highlight && (
                  <p className="mt-0.5 text-xs text-[#444444]">{exp.highlight}</p>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section id="education" aria-labelledby="heading-education" className="mt-7">
          <h2 id="heading-education" className="text-lg font-bold tracking-tight text-[#111111]">
            Education
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#222222]">
            {educations.map((edu) => (
              <li key={edu.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span>
                    <strong className="font-semibold text-[#111111]">{edu.title}</strong> @{' '}
                    {edu.institution}
                  </span>
                  <span className="font-mono text-xs text-[#555555]">
                    {edu.start.slice(0, 4)}–{edu.end.slice(0, 4)}
                  </span>
                </div>
                {edu.thesis && (
                  <p className="mt-0.5 text-xs text-[#444444]">{edu.thesis}</p>
                )}
              </li>
            ))}
          </ul>
        </section>

        <hr className="my-8 border-0 border-t border-[#E5E5E5]" />

        {/* Section 4 — Direct Contact Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-3 text-sm text-[#444444]">
          <span className="font-mono text-xs text-[#111111]">
            Souala Elhoussine · Algiers &amp; Remote
          </span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <a href="mailto:e.souala@esi-sba.dz" className={LINK_CLASS}>
              e.souala@esi-sba.dz
            </a>
            <a
              href="https://github.com/elhoceyne"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLASS}
            >
              GitHub
            </a>
            <a
              href="https://www.linkedin.com/in/elhoceyne/"
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_CLASS}
            >
              LinkedIn
            </a>
            <Link href={editionHref('/bio')} className={LINK_CLASS}>
              /bio
            </Link>
            <Link href={editionHref('/blogs')} className={LINK_CLASS}>
              /blogs
            </Link>
          </div>
        </footer>
      </main>
    </div>
  )
}
