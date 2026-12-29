'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import type { ProjectData } from '@/lib/api'
import {
  formatCompactCount,
  resolveAppScalingMetrics,
  type LiveAppTelemetry,
} from '@/lib/portfolio-data'
import {
  getOssEcosystemLabel,
  splitPortfolioTaxonomy,
  type PortfolioDesignViewProps,
} from '@/components/portfolio/shared/types'
import {
  useEditionHref,
  usePortfolioProfile,
} from '@/components/portfolio/shared/edition-context'
import { SystemArchitectureDiagram } from '@/components/portfolio/shared/system-architecture-diagram'
import { BmcFooterSupport } from '@/components/portfolio/shared/bmc-footer-support'

const FLAGSHIP_SLUGS = ['autohub', 'servos', 'opendesk', 'opendeskdz', 'niro'] as const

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
    warmMedianMs: 46,
    warmP95Ms: 65,
    containers: 8,
    tlsProtocol: 'TLS 1.3',
  },
  {
    slug: 'niro',
    name: 'Niro',
    url: 'https://niro.kodotiq.com',
    warmMedianMs: 46,
    warmP95Ms: 64,
    containers: 5,
    tlsProtocol: 'TLS 1.3',
  },
  {
    slug: 'gemgym',
    name: 'GemGym',
    url: 'https://gemgym.kodotiq.com',
    warmMedianMs: 51,
    warmP95Ms: 72,
    containers: 3,
    tlsProtocol: 'TLS 1.3',
  },
  {
    slug: 'servos',
    name: 'Servos',
    url: 'https://servos.kodotiq.com',
    warmMedianMs: 54,
    warmP95Ms: 78,
    containers: 6,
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

function toSinglePhrase(project: ProjectData): string {
  const raw = (project.tagline || project.description || '').trim()
  if (!raw) return ''
  const firstSentence = raw.match(/^[^.!?]+[.!?]?/)?.[0]?.trim() ?? raw
  return firstSentence
}

interface PlainProjectArticleProps {
  project: ProjectData
  warmMs: number | null
  containers: number | null
  archOpen: boolean
  videoOpen: boolean
  onToggleArch: () => void
  onToggleVideo: () => void
}

function PlainProjectArticle({
  project,
  warmMs,
  containers,
  archOpen,
  videoOpen,
  onToggleArch,
  onToggleVideo,
}: PlainProjectArticleProps) {
  const liveUrl = project.live_url || (project.is_live ? project.link : null)
  const telemetryParts: string[] = []
  if (warmMs) telemetryParts.push(`${warmMs}ms p50`)
  if (containers) telemetryParts.push(`${containers} containers`)
  const phrase = toSinglePhrase(project)

  return (
    <article className="space-y-1">
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <h3 className="text-base font-semibold text-[#111111]">{project.title}</h3>
        {telemetryParts.length > 0 && (
          <span className="font-mono text-xs text-[#444444]">
            ({telemetryParts.join(' · ')})
          </span>
        )}
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs">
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
              {videoOpen ? '[hide video]' : '[video]'}
            </button>
          )}
        </span>
      </div>

      {phrase && <p className="text-sm leading-relaxed text-[#222222]">{phrase}</p>}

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
  onOpenBenchmarks,
}: PortfolioDesignViewProps) {
  const editionHref = useEditionHref()
  const profile = usePortfolioProfile()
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
      if (picked.length >= 4) break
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

  const openSourceEntries = useMemo(
    () => [...openSourceWeb, ...openSourceQuantum],
    [openSourceWeb, openSourceQuantum],
  )

  const telemetryRows = useMemo(() => {
    const okApps = liveApps
      .filter((a) => a.ok && a.warmMedianMs > 0)
      .sort((a, b) => a.warmMedianMs - b.warmMedianMs)
    const source: LiveAppTelemetry[] =
      okApps.length > 0
        ? okApps
        : FALLBACK_TELEMETRY.map((a) => ({
            slug: a.slug,
            name: a.name,
            url: a.url,
            cluster: 'Kodotiq VPS',
            containers: a.containers,
            note: '',
            status: 200,
            ok: true,
            coldMs: a.warmMedianMs * 2,
            warmTtfbMedianMs: a.warmMedianMs,
            warmMedianMs: a.warmMedianMs,
            warmP95Ms: a.warmP95Ms,
            payloadBytes: 4096,
            tlsProtocol: a.tlsProtocol,
            encoding: 'gzip',
            checkedAt: '',
          }))

    return source.map((a) => {
      const scaling = resolveAppScalingMetrics(a)
      return {
        slug: a.slug,
        name: a.name.replace(/ \(.+\)/, ''),
        url: a.url,
        useCase: scaling.useCase,
        probeUrl: scaling.probeUrl,
        warmMedianMs: Math.round(a.warmMedianMs),
        peakRps: scaling.peakRps,
        verifiedConcurrentVus: scaling.verifiedConcurrentVus,
        okRequestsExecuted: scaling.okRequestsExecuted,
        verifiedRequestsExecuted: scaling.verifiedRequestsExecuted,
        passRatePercent: scaling.passRatePercent,
      }
    })
  }, [liveApps])

  return (
    <div className="min-h-screen bg-[#FFFFFF] font-sans text-[#111111] antialiased">
      <main className="mx-auto max-w-[700px] px-5 py-10 sm:py-14">
        {/* 1. BIO (DYNAMIC PROFILE HEADER + CONTACT LINKS) */}
        <header id="bio" data-blank-section="bio">
          <h1 className="text-2xl font-bold tracking-tight text-[#111111]">
            {profile.full_name}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#222222]">{profile.headline}</p>

          <nav
            aria-label="Direct contact and navigation"
            className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm"
          >
            {profile.email && (
              <a href={`mailto:${profile.email}`} className={LINK_CLASS}>
                Email
              </a>
            )}
            {profile.github_url && (
              <a
                href={profile.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className={LINK_CLASS}
              >
                GitHub
              </a>
            )}
            {profile.linkedin_url && (
              <a
                href={profile.linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
                className={LINK_CLASS}
              >
                LinkedIn
              </a>
            )}
            {profile.scholar_url && (
              <a
                href={profile.scholar_url}
                target="_blank"
                rel="noopener noreferrer"
                className={LINK_CLASS}
              >
                Scholar
              </a>
            )}
            {profile.researchgate_url && (
              <a
                href={profile.researchgate_url}
                target="_blank"
                rel="noopener noreferrer"
                className={LINK_CLASS}
              >
                ResearchGate
              </a>
            )}
            {profile.orcid_url && (
              <a
                href={profile.orcid_url}
                target="_blank"
                rel="noopener noreferrer"
                className={LINK_CLASS}
              >
                ORCID
              </a>
            )}
            {profile.twitter_url && (
              <a
                href={profile.twitter_url}
                target="_blank"
                rel="noopener noreferrer"
                className={LINK_CLASS}
              >
                X
              </a>
            )}
            {(profile.custom_links ?? []).map((item) => (
              <a
                key={`${item.label}-${item.url}`}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className={LINK_CLASS}
              >
                {item.label}
              </a>
            ))}
            <Link href={editionHref('/bio')} className={LINK_CLASS}>
              Bio
            </Link>
            <Link href={editionHref('/blogs')} className={LINK_CLASS}>
              Writing
            </Link>
            <button
              type="button"
              onClick={onOpenBenchmarks}
              className="cursor-pointer bg-transparent p-0 text-sm text-[#0055CC] underline underline-offset-2 hover:text-[#003388]"
            >
              Benchmarks
            </button>
          </nav>
        </header>

        <hr className="my-7 border-0 border-t border-[#E5E5E5]" />

        {/* 2. EDUCATION */}
        <section id="education" data-blank-section="education" aria-labelledby="heading-education">
          <h2 id="heading-education" className="text-lg font-bold tracking-tight text-[#111111]">
            Education
          </h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#222222]">
            {educations.map((edu) => (
              <li
                key={edu.id}
                className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5"
              >
                <span>
                  <strong className="font-semibold text-[#111111]">{edu.title}</strong> —{' '}
                  {edu.institution}
                </span>
                <span className="font-mono text-xs text-[#555555]">
                  {edu.start.slice(0, 4)}–{edu.end.slice(0, 4)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <hr className="my-7 border-0 border-t border-[#E5E5E5]" />

        {/* 3. EXPERIENCE */}
        <section id="career" data-blank-section="experience" aria-labelledby="heading-career">
          <h2 id="heading-career" className="text-lg font-bold tracking-tight text-[#111111]">
            Experience
          </h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#222222]">
            {experiences.map((exp) => (
              <li
                key={exp.id}
                className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5"
              >
                <span>
                  <strong className="font-semibold text-[#111111]">{exp.title}</strong> —{' '}
                  {exp.company}
                </span>
                <span className="font-mono text-xs text-[#555555]">
                  {exp.start} — {exp.end ?? 'Present'}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <hr className="my-7 border-0 border-t border-[#E5E5E5]" />

        {/* 4. PAPERS */}
        <section id="papers" data-blank-section="papers" aria-labelledby="heading-papers">
          <h2 id="heading-papers" className="text-lg font-bold tracking-tight text-[#111111]">
            Papers
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[#222222]">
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
              </li>
            ))}
          </ul>
        </section>

        <hr className="my-7 border-0 border-t border-[#E5E5E5]" />

        {/* 5. PROJECTS */}
        <section id="work" data-blank-section="projects" aria-labelledby="heading-work">
          <h2 id="heading-work" className="text-lg font-bold tracking-tight text-[#111111]">
            Projects
          </h2>

          <div className="mt-4 space-y-5">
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
                />
              )
            })}
          </div>

          {remainingProjects.length > 0 && (
            <details className="mt-6">
              <summary className="cursor-pointer text-sm font-medium text-[#0055CC] underline underline-offset-2 hover:text-[#003388]">
                All {projects.length} projects (+{remainingProjects.length} more)
              </summary>
              <div className="mt-5 space-y-5 border-l border-[#E5E5E5] pl-4">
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
                    />
                  )
                })}
              </div>
            </details>
          )}
        </section>

        <hr className="my-7 border-0 border-t border-[#E5E5E5]" />

        {/* 6. BENCHMARKS */}
        <section id="benchmarks" data-blank-section="benchmarks" aria-labelledby="heading-benchmarks">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="heading-benchmarks" className="text-lg font-bold tracking-tight text-[#111111]">
              Benchmarks
            </h2>
            <button
              type="button"
              onClick={onOpenBenchmarks}
              className={ACTION_BUTTON_CLASS}
            >
              [stress report]
            </button>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-[#111111] text-[#111111]">
                  <th className="py-1.5 pr-3 font-semibold">Service</th>
                  <th className="py-1.5 pr-3 font-semibold">Use Case</th>
                  <th className="py-1.5 pr-3 text-right font-semibold">p50</th>
                  <th className="py-1.5 pr-3 text-right font-semibold">Peak RPS</th>
                  <th className="py-1.5 pr-3 text-right font-semibold">Active VUs</th>
                  <th className="py-1.5 text-right font-semibold">Verified Reqs</th>
                </tr>
              </thead>
              <tbody>
                {telemetryRows.map((row) => (
                  <tr key={row.slug} className="border-b border-[#E5E5E5]">
                    <td className="py-1.5 pr-3 whitespace-nowrap">
                      <a
                        href={row.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={LINK_CLASS}
                      >
                        {row.name}
                      </a>
                    </td>
                    <td className="py-1.5 pr-3 font-sans text-[11px] text-[#444444]" title={row.probeUrl}>
                      {row.useCase}
                    </td>
                    <td className="py-1.5 pr-3 text-right font-semibold whitespace-nowrap text-[#111111]">
                      {row.warmMedianMs}ms
                    </td>
                    <td className="py-1.5 pr-3 text-right whitespace-nowrap text-[#444444]">
                      {row.peakRps}/s
                    </td>
                    <td className="py-1.5 pr-3 text-right whitespace-nowrap text-[#111111]">
                      {row.verifiedConcurrentVus} VUs
                    </td>
                    <td className="py-1.5 text-right whitespace-nowrap text-[#444444]">
                      {row.okRequestsExecuted}/{row.verifiedRequestsExecuted} ({row.passRatePercent}%)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <hr className="my-7 border-0 border-t border-[#E5E5E5]" />

        {/* 7. CREDENTIALS */}
        <section id="credentials" data-blank-section="credentials" aria-labelledby="heading-credentials">
          <h2 id="heading-credentials" className="text-lg font-bold tracking-tight text-[#111111]">
            Credentials
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[#222222]">
            {researchCredentials.map((pub) => (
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
              </li>
            ))}
          </ul>
        </section>

        <hr className="my-7 border-0 border-t border-[#E5E5E5]" />

        {/* 8. OPEN SOURCE CONTRIBUTIONS */}
        <section id="open-source" data-blank-section="open-source" aria-labelledby="heading-oss">
          <h2 id="heading-oss" className="text-lg font-bold tracking-tight text-[#111111]">
            Open Source Contributions
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[#222222]">
            {openSourceEntries.map((pub) => (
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
              </li>
            ))}
          </ul>
        </section>

        <hr className="my-7 border-0 border-t border-[#E5E5E5]" />

        {/* FOOTER — Dynamic Contacts + Blended Buy Me a Coffee (Footer-Only) */}
        <footer className="space-y-3 text-sm text-[#444444]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-xs text-[#111111]">{profile.full_name}</span>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              {profile.email && (
                <a href={`mailto:${profile.email}`} className={LINK_CLASS}>
                  {profile.email}
                </a>
              )}
              {profile.github_url && (
                <a
                  href={profile.github_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={LINK_CLASS}
                >
                  GitHub
                </a>
              )}
              {profile.linkedin_url && (
                <a
                  href={profile.linkedin_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={LINK_CLASS}
                >
                  LinkedIn
                </a>
              )}
              {profile.scholar_url && (
                <a
                  href={profile.scholar_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={LINK_CLASS}
                >
                  Scholar
                </a>
              )}
              {profile.researchgate_url && (
                <a
                  href={profile.researchgate_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={LINK_CLASS}
                >
                  ResearchGate
                </a>
              )}
              <BmcFooterSupport edition="plain-minimal" variant="plain-minimal" />
            </div>
          </div>
        </footer>
      </main>
    </div>
  )
}
