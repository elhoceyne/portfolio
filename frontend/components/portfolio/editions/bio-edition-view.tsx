'use client'

import Link from 'next/link'
import {
  ArrowLeft,
  ExternalLink,
  GraduationCap,
  GitPullRequest,
  Briefcase,
  FlaskConical,
  Compass,
  Cpu,
} from 'lucide-react'
import type {
  EducationData,
  ExperienceData,
  PortfolioProfileData,
  PublicationData,
} from '@/lib/api'
import { INITIAL_PROFILE } from '@/lib/portfolio-data'
import {
  getOssEcosystemLabel,
  splitPortfolioTaxonomy,
  withStyleQuery,
  type EditionId,
} from '@/components/portfolio/shared/types'
import {
  EDITION_PAGE_PRESETS,
  EditionPageFrame,
} from '@/components/portfolio/editions/edition-page-frame'
import { cn } from '@/lib/utils'

interface BioEditionViewProps {
  activeStyle: EditionId | 'hub'
  styleQuery?: string | null
  initialProfile?: PortfolioProfileData | null
  experiences: ExperienceData[]
  educations: EducationData[]
  publications: PublicationData[]
}

const BIO_SUBTITLE =
  'Software Engineer at Akakus Oil Operations, Co-Founder of Kodotiq, and PhD Researcher in Quantum Computing at USTHB.'
const BIO_PARAGRAPH_1 =
  'I build production SaaS, real-time operational systems, and AI platforms — operating 51 active Docker containers across multi-cluster Dokploy infrastructure powering OpenDeskDZ, Servos, AutoHub, Niro, GemGym, and FlashMind.'
const BIO_PARAGRAPH_2 =
  "In parallel, I ranked #1 nationally among Quantum Computing candidates (51 selected out of 3,000+) at USTHB's RIIMA Lab (2025–2029), researching quantum-safe distributed ledgers and hybrid quantum-classical optimization validated on IBM Quantum hardware (QCAI 2026)."

function BlueprintCrosshairs() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 left-2 font-mono text-[11px] leading-none text-[#38BDF8]/75"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 right-2 font-mono text-[11px] leading-none text-[#38BDF8]/75"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1.5 left-2 font-mono text-[11px] leading-none text-[#38BDF8]/75"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-2 bottom-1.5 font-mono text-[11px] leading-none text-[#38BDF8]/75"
      >
        +
      </span>
    </>
  )
}

function VoxelStuds({ accent = '#7BC950' }: { accent?: string }) {
  return (
    <span className="inline-flex items-center gap-1" aria-hidden="true">
      <span className="h-2 w-2 border border-[#1B5E20]/40" style={{ backgroundColor: accent }} />
      <span className="h-2 w-2 border border-[#1B5E20]/40 bg-[#2E7D32]" />
      <span className="h-2 w-2 border border-[#1B5E20]/40 bg-[#F4E7C5]" />
    </span>
  )
}

export function BioEditionView({
  activeStyle,
  styleQuery = null,
  initialProfile = null,
  experiences,
  educations,
  publications,
}: BioEditionViewProps) {
  const profile = { ...INITIAL_PROFILE, ...(initialProfile ?? {}) }
  const preset = EDITION_PAGE_PRESETS[activeStyle] ?? EDITION_PAGE_PRESETS.hub
  const { openSource, researchPapers, researchCredentials } = splitPortfolioTaxonomy(publications)
  const researchEntries = [...researchPapers, ...researchCredentials]
  const homeHref = withStyleQuery('/', styleQuery)
  const blogsHref = withStyleQuery('/blogs', styleQuery)

  /* =====================================================================
     0. PLAIN MINIMAL — Blank-HTML Text-First Single-Column Bio
     ===================================================================== */
  if (activeStyle === 'plain-minimal') {
    const linkClass = 'text-[#0055CC] underline underline-offset-2 hover:text-[#003388]'
    return (
      <EditionPageFrame
        activeStyle={activeStyle}
        styleQuery={styleQuery}
        initialProfile={profile}
      >
        <article className="mx-auto max-w-[700px] px-5 py-10 sm:py-12">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            <Link href={homeHref} className={linkClass}>
              ← Portfolio
            </Link>
            <Link href={blogsHref} className={linkClass}>
              Writing
            </Link>
          </div>

          <header className="mt-5">
            <h1 className="text-2xl font-bold tracking-tight text-[#111111]">
              {profile.full_name}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#222222]">{profile.headline}</p>
          </header>

          <hr className="my-7 border-0 border-t border-[#E5E5E5]" />

          <section aria-labelledby="bio-education">
            <h2 id="bio-education" className="text-lg font-bold tracking-tight text-[#111111]">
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

          <section aria-labelledby="bio-experience">
            <h2 id="bio-experience" className="text-lg font-bold tracking-tight text-[#111111]">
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

          <section aria-labelledby="bio-papers">
            <h2 id="bio-papers" className="text-lg font-bold tracking-tight text-[#111111]">
              Papers
            </h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[#222222]">
              {researchPapers.map((item) => (
                <li key={item.id}>
                  {item.link ? (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`font-medium ${linkClass}`}
                    >
                      {item.title}
                    </a>
                  ) : (
                    <span className="font-medium text-[#111111]">{item.title}</span>
                  )}
                  {item.status && (
                    <span className="ml-2 font-mono text-xs text-[#555555]">({item.status})</span>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <hr className="my-7 border-0 border-t border-[#E5E5E5]" />

          <section aria-labelledby="bio-credentials">
            <h2 id="bio-credentials" className="text-lg font-bold tracking-tight text-[#111111]">
              Credentials
            </h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[#222222]">
              {researchCredentials.map((item) => (
                <li key={item.id}>
                  {item.link ? (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`font-medium ${linkClass}`}
                    >
                      {item.title}
                    </a>
                  ) : (
                    <span className="font-medium text-[#111111]">{item.title}</span>
                  )}
                  {item.status && (
                    <span className="ml-2 font-mono text-xs text-[#555555]">({item.status})</span>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <hr className="my-7 border-0 border-t border-[#E5E5E5]" />

          <section aria-labelledby="bio-oss">
            <h2 id="bio-oss" className="text-lg font-bold tracking-tight text-[#111111]">
              Open Source Contributions
            </h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[#222222]">
              {openSource.map((item) => (
                <li key={item.id}>
                  {item.link ? (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`font-medium ${linkClass}`}
                    >
                      {item.title}
                    </a>
                  ) : (
                    <span className="font-medium text-[#111111]">{item.title}</span>
                  )}
                  <span className="ml-2 font-mono text-xs text-[#555555]">
                    [{getOssEcosystemLabel(item)}
                    {item.status ? ` · ${item.status}` : ''}]
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </article>
      </EditionPageFrame>
    )
  }

  /* =====================================================================
     1. GAMEPAD CONSOLE — SOUALA-BOY SP IPS Glass Console Bezel
     ===================================================================== */
  if (activeStyle === 'gamepad-console') {
    return (
      <EditionPageFrame activeStyle={activeStyle} styleQuery={styleQuery}>
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
          <div className="rounded-2xl border-4 border-[#0A0E14] bg-[#0B1017] p-5 text-[#F1F5F9] shadow-[0_14px_40px_rgba(0,0,0,0.55)] sm:p-7">
            {/* Top Cartridge Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#263244] pb-4 font-mono text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={homeHref}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#38F28D]/40 bg-[#38F28D]/10 px-3 py-1.5 font-semibold text-[#38F28D] transition hover:bg-[#38F28D] hover:text-[#09110D]"
                >
                  <span>[◄ RETURN TO CONSOLE]</span>
                </Link>
                <span className="rounded-md border border-[#38F28D] bg-[#38F28D]/15 px-2.5 py-1.5 font-bold text-[#38F28D]">
                  [07:BIO]
                </span>
                <Link
                  href={blogsHref}
                  className="rounded-md border border-[#2C3545] bg-[#141D2B] px-2.5 py-1.5 text-[#94A3B8] transition hover:border-[#38F28D]/50 hover:text-[#38F28D]"
                >
                  [08:BLOGS]
                </Link>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-[#94A3B8]">
                <span className="h-2 w-2 rounded-full bg-[#38F28D] shadow-[0_0_8px_#38F28D]" aria-hidden="true" />
                <span>SOUALA-BOY SP · IPS GLASS</span>
              </div>
            </div>

            {/* Character Sheet Header + Phosphor RPG Stat Pills */}
            <header className="mt-6 rounded-xl border border-[#263244] bg-[#101824] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#38F28D]">
                <span>// PLAYER_PROFILE :: ELHOUSSINE_SOUALA</span>
                <span>STATUS: ONLINE</span>
              </div>
              <h1 className="mt-2 font-mono text-3xl font-bold uppercase tracking-[-0.02em] text-[#F1F5F9] sm:text-4xl">
                Souala Elhoussine
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#94A3B8]">
                {BIO_SUBTITLE}
              </p>

              {/* Phosphor #38F28D RPG Stat Pills */}
              <div className="mt-4 flex flex-wrap gap-2 font-mono text-[11px]">
                <span className="rounded border border-[#38F28D]/45 bg-[#38F28D]/10 px-2.5 py-1 font-semibold text-[#38F28D]">
                  CONTAINERS: 51 ACTIVE
                </span>
                <span className="rounded border border-[#38F28D]/45 bg-[#38F28D]/10 px-2.5 py-1 font-semibold text-[#38F28D]">
                  QUANTUM RANK: #1 / 3000+
                </span>
                <span className="rounded border border-[#38F28D]/45 bg-[#38F28D]/10 px-2.5 py-1 font-semibold text-[#38F28D]">
                  ROLES: {experiences.length}
                </span>
                <span className="rounded border border-[#38F28D]/45 bg-[#38F28D]/10 px-2.5 py-1 font-semibold text-[#38F28D]">
                  OSS PRs: {openSource.length}
                </span>
                <span className="rounded border border-[#38F28D]/45 bg-[#38F28D]/10 px-2.5 py-1 font-semibold text-[#38F28D]">
                  RESEARCH: {researchEntries.length}
                </span>
              </div>

              <div className="mt-5 space-y-2.5 border-t border-[#263244] pt-4 text-sm leading-relaxed text-[#CBD5E1]">
                <p>{BIO_PARAGRAPH_1}</p>
                <p>{BIO_PARAGRAPH_2}</p>
              </div>
            </header>

            {/* 1. Work Experience */}
            <section aria-labelledby="bio-experience" className="mt-6 rounded-xl border border-[#263244] bg-[#101824] p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[#263244] pb-3">
                <h2
                  id="bio-experience"
                  className="flex items-center gap-2 font-mono text-lg font-bold uppercase text-[#38F28D]"
                >
                  <Briefcase className="h-4 w-4" aria-hidden="true" />
                  <span>01 // Work Experience</span>
                </h2>
                <span className="font-mono text-xs text-[#94A3B8]">{experiences.length} ROLES</span>
              </div>
              <div className="divide-y divide-[#1E293B]">
                {experiences.map((exp, idx) => (
                  <div
                    key={exp.id}
                    className="flex flex-col gap-1.5 py-3.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-sm font-semibold text-[#F1F5F9]">
                        <span className="mr-2 text-[#38F28D]">[{String(idx + 1).padStart(2, '0')}]</span>
                        {exp.title}{' '}
                        <span className="font-normal text-[#94A3B8]">· {exp.company}</span>
                      </div>
                      {exp.highlight && (
                        <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">{exp.highlight}</p>
                      )}
                    </div>
                    <span className="shrink-0 rounded border border-[#2C3545] bg-[#0B1017] px-2 py-0.5 font-mono text-[11px] text-[#38F28D]">
                      {exp.start} — {exp.end ?? 'PRESENT'}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* 2. Education */}
            <section aria-labelledby="bio-education" className="mt-6 rounded-xl border border-[#263244] bg-[#101824] p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[#263244] pb-3">
                <h2
                  id="bio-education"
                  className="flex items-center gap-2 font-mono text-lg font-bold uppercase text-[#38F28D]"
                >
                  <GraduationCap className="h-4 w-4" aria-hidden="true" />
                  <span>02 // Education</span>
                </h2>
                <span className="font-mono text-xs text-[#94A3B8]">{educations.length} DEGREES</span>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {educations.map((edu) => (
                  <div
                    key={edu.id}
                    className="rounded-lg border border-[#2C3545] bg-[#0B1017] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-mono text-sm font-semibold text-[#F1F5F9]">{edu.title}</h3>
                      <span className="shrink-0 rounded border border-[#38F28D]/35 bg-[#38F28D]/10 px-2 py-0.5 font-mono text-[11px] text-[#38F28D]">
                        {edu.start.slice(0, 4)}–{edu.end.slice(0, 4)}
                      </span>
                    </div>
                    <p className="mt-1.5 font-mono text-xs text-[#94A3B8]">{edu.institution}</p>
                    {edu.thesis && (
                      <p className="mt-3 border-t border-[#1E293B] pt-2.5 text-xs leading-relaxed text-[#CBD5E1]">
                        {edu.thesis}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* 3. Open Source Contributions */}
            <section aria-labelledby="bio-oss" className="mt-6 rounded-xl border border-[#263244] bg-[#101824] p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[#263244] pb-3">
                <h2
                  id="bio-oss"
                  className="flex items-center gap-2 font-mono text-lg font-bold uppercase text-[#38F28D]"
                >
                  <GitPullRequest className="h-4 w-4" aria-hidden="true" />
                  <span>03 // Open Source Contributions</span>
                </h2>
                <span className="font-mono text-xs text-[#94A3B8]">{openSource.length} UPSTREAM</span>
              </div>
              <div className="divide-y divide-[#1E293B]">
                {openSource.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      {item.link ? (
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F1F5F9] hover:text-[#38F28D] hover:underline"
                        >
                          <span>{item.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                        </a>
                      ) : (
                        <div className="text-sm font-medium text-[#F1F5F9]">{item.title}</div>
                      )}
                      {item.status && (
                        <div className="mt-0.5 font-mono text-xs text-[#94A3B8]">{item.status}</div>
                      )}
                    </div>
                    <span className="w-fit shrink-0 rounded border border-[#38F28D]/40 bg-[#38F28D]/10 px-2.5 py-0.5 font-mono text-[11px] text-[#38F28D]">
                      {getOssEcosystemLabel(item)}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* 4. Research & Credentials */}
            <section aria-labelledby="bio-research" className="mt-6 rounded-xl border border-[#263244] bg-[#101824] p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[#263244] pb-3">
                <h2
                  id="bio-research"
                  className="flex items-center gap-2 font-mono text-lg font-bold uppercase text-[#38F28D]"
                >
                  <FlaskConical className="h-4 w-4" aria-hidden="true" />
                  <span>04 // Research &amp; Credentials</span>
                </h2>
                <span className="font-mono text-xs text-[#94A3B8]">{researchEntries.length} ENTRIES</span>
              </div>
              <div className="divide-y divide-[#1E293B]">
                {researchEntries.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      {item.link ? (
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F1F5F9] hover:text-[#38F28D] hover:underline"
                        >
                          <span>{item.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                        </a>
                      ) : (
                        <div className="text-sm font-medium text-[#F1F5F9]">{item.title}</div>
                      )}
                      {item.status && (
                        <div className="mt-0.5 font-mono text-xs text-[#94A3B8]">{item.status}</div>
                      )}
                    </div>
                    {item.metrics?.[0] && (
                      <span className="w-fit shrink-0 rounded border border-[#2C3545] bg-[#0B1017] px-2.5 py-0.5 font-mono text-[11px] text-[#38F28D]">
                        {item.metrics[0].value}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </EditionPageFrame>
    )
  }

  /* =====================================================================
     2. TABLE WORKBENCH — Spreadsheet Ledger Tables
     ===================================================================== */
  if (activeStyle === 'table-workbench') {
    return (
      <EditionPageFrame activeStyle={activeStyle} styleQuery={styleQuery}>
        <article className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          {/* Spreadsheet Formula Bar */}
          <div className="border border-[#CBD5E1] bg-white shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CBD5E1] bg-[#E9EEF5] px-3 py-2 font-mono text-xs text-[#0F172A]">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={homeHref}
                  className="inline-flex items-center gap-1 border border-[#CBD5E1] bg-white px-2 py-0.5 text-[11px] font-medium text-[#1D4ED8] hover:bg-[#EFF6FF]"
                >
                  <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                  <span>WORKBOOK</span>
                </Link>
                <span className="border border-[#CBD5E1] bg-white px-2 py-0.5 font-bold text-[#1D4ED8]">
                  A1:D4
                </span>
                <span className="font-bold italic text-[#475569]">fx</span>
                <span className="text-[#0F172A]">=SHEET(&quot;BIO_CV&quot;)</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-[#475569]">
                <span>ROWS: {experiences.length + educations.length + openSource.length + researchEntries.length}</span>
                <Link href={blogsHref} className="text-[#1D4ED8] hover:underline">
                  OPEN(&quot;NOTES&quot;)
                </Link>
              </div>
            </div>

            {/* Column-Letter Header Bar */}
            <div className="grid grid-cols-[44px_minmax(0,1fr)] border-b border-[#CBD5E1] bg-[#F5F7FA] font-mono text-[11px] font-semibold text-[#475569]">
              <div className="border-r border-[#CBD5E1] px-2 py-1.5 text-center">#</div>
              <div className="grid grid-cols-4 divide-x divide-[#CBD5E1]">
                <div className="px-3 py-1.5 text-center">A</div>
                <div className="px-3 py-1.5 text-center">B</div>
                <div className="px-3 py-1.5 text-center">C</div>
                <div className="px-3 py-1.5 text-center">D</div>
              </div>
            </div>

            {/* Executive Profile Rows 01-03 */}
            <div className="divide-y divide-[#CBD5E1]">
              <div className="grid grid-cols-[44px_minmax(0,1fr)]">
                <div className="border-r border-[#CBD5E1] bg-[#F5F7FA] px-2 py-4 text-center font-mono text-[11px] text-[#64748B]">
                  01
                </div>
                <header className="bg-white p-4 sm:p-5">
                  <div className="font-mono text-[11px] uppercase tracking-wider text-[#1D4ED8]">
                    RECORD :: EXECUTIVE_BIO
                  </div>
                  <h1 className="mt-1 font-mono text-2xl font-bold tracking-[-0.02em] text-[#0F172A] sm:text-3xl">
                    Souala Elhoussine
                  </h1>
                  <p className="mt-1.5 text-sm text-[#475569]">{BIO_SUBTITLE}</p>
                </header>
              </div>

              <div className="grid grid-cols-[44px_minmax(0,1fr)]">
                <div className="border-r border-[#CBD5E1] bg-[#F5F7FA] px-2 py-3 text-center font-mono text-[11px] text-[#64748B]">
                  02
                </div>
                <div className="grid grid-cols-1 divide-y divide-[#CBD5E1] bg-white md:grid-cols-2 md:divide-x md:divide-y-0">
                  <div className="p-4 text-xs leading-relaxed text-[#0F172A] sm:text-sm">
                    <div className="mb-1 font-mono text-[10px] font-semibold uppercase text-[#1D4ED8]">
                      CELL A2 · PRODUCTION SYSTEMS
                    </div>
                    {BIO_PARAGRAPH_1}
                  </div>
                  <div className="p-4 text-xs leading-relaxed text-[#0F172A] sm:text-sm">
                    <div className="mb-1 font-mono text-[10px] font-semibold uppercase text-[#1D4ED8]">
                      CELL C2 · QUANTUM COMPUTING RESEARCH
                    </div>
                    {BIO_PARAGRAPH_2}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 1. Work Experience Ledger */}
          <section aria-labelledby="bio-experience" className="mt-6 border border-[#CBD5E1] bg-white">
            <div className="flex items-center justify-between border-b border-[#CBD5E1] bg-[#E9EEF5] px-3 py-2">
              <h2 id="bio-experience" className="flex items-center gap-2 font-mono text-xs font-bold uppercase text-[#0F172A]">
                <Briefcase className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                <span>TABLE 01 :: WORK_EXPERIENCE</span>
              </h2>
              <span className="font-mono text-[11px] text-[#475569]">{experiences.length} rows</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#CBD5E1] bg-[#F5F7FA] font-mono text-[11px] text-[#475569]">
                    <th className="w-11 border-r border-[#CBD5E1] px-2 py-2 text-center">#</th>
                    <th className="border-r border-[#CBD5E1] px-3 py-2">A · Role</th>
                    <th className="border-r border-[#CBD5E1] px-3 py-2">B · Organization</th>
                    <th className="border-r border-[#CBD5E1] px-3 py-2">C · Scope</th>
                    <th className="px-3 py-2 text-right">D · Period</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#CBD5E1]">
                  {experiences.map((exp, idx) => (
                    <tr key={exp.id} className="bg-white hover:bg-[#F8FAFC]">
                      <td className="border-r border-[#CBD5E1] bg-[#F5F7FA] px-2 py-2.5 text-center font-mono text-[11px] text-[#64748B]">
                        {String(idx + 1).padStart(2, '0')}
                      </td>
                      <td className="border-r border-[#CBD5E1] px-3 py-2.5 font-semibold text-[#0F172A]">
                        {exp.title}
                      </td>
                      <td className="border-r border-[#CBD5E1] px-3 py-2.5 text-[#475569]">
                        {exp.company}
                      </td>
                      <td className="border-r border-[#CBD5E1] px-3 py-2.5 text-xs text-[#475569]">
                        {exp.highlight || '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs whitespace-nowrap text-[#1D4ED8]">
                        {exp.start} — {exp.end ?? 'Present'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 2. Education Ledger */}
          <section aria-labelledby="bio-education" className="mt-6 border border-[#CBD5E1] bg-white">
            <div className="flex items-center justify-between border-b border-[#CBD5E1] bg-[#E9EEF5] px-3 py-2">
              <h2 id="bio-education" className="flex items-center gap-2 font-mono text-xs font-bold uppercase text-[#0F172A]">
                <GraduationCap className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                <span>TABLE 02 :: EDUCATION</span>
              </h2>
              <span className="font-mono text-[11px] text-[#475569]">{educations.length} rows</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#CBD5E1] bg-[#F5F7FA] font-mono text-[11px] text-[#475569]">
                    <th className="w-11 border-r border-[#CBD5E1] px-2 py-2 text-center">#</th>
                    <th className="border-r border-[#CBD5E1] px-3 py-2">A · Degree</th>
                    <th className="border-r border-[#CBD5E1] px-3 py-2">B · Institution</th>
                    <th className="border-r border-[#CBD5E1] px-3 py-2">C · Thesis / Focus</th>
                    <th className="px-3 py-2 text-right">D · Years</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#CBD5E1]">
                  {educations.map((edu, idx) => (
                    <tr key={edu.id} className="bg-white hover:bg-[#F8FAFC]">
                      <td className="border-r border-[#CBD5E1] bg-[#F5F7FA] px-2 py-2.5 text-center font-mono text-[11px] text-[#64748B]">
                        {String(idx + 1).padStart(2, '0')}
                      </td>
                      <td className="border-r border-[#CBD5E1] px-3 py-2.5 font-semibold text-[#0F172A]">
                        {edu.title}
                      </td>
                      <td className="border-r border-[#CBD5E1] px-3 py-2.5 text-[#475569]">
                        {edu.institution}
                      </td>
                      <td className="border-r border-[#CBD5E1] px-3 py-2.5 text-xs text-[#475569]">
                        {edu.thesis || '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs whitespace-nowrap text-[#1D4ED8]">
                        {edu.start.slice(0, 4)}–{edu.end.slice(0, 4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 3. Open Source Ledger */}
          <section aria-labelledby="bio-oss" className="mt-6 border border-[#CBD5E1] bg-white">
            <div className="flex items-center justify-between border-b border-[#CBD5E1] bg-[#E9EEF5] px-3 py-2">
              <h2 id="bio-oss" className="flex items-center gap-2 font-mono text-xs font-bold uppercase text-[#0F172A]">
                <GitPullRequest className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                <span>TABLE 03 :: OPEN_SOURCE_CONTRIBUTIONS</span>
              </h2>
              <span className="font-mono text-[11px] text-[#475569]">{openSource.length} rows</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#CBD5E1] bg-[#F5F7FA] font-mono text-[11px] text-[#475569]">
                    <th className="w-11 border-r border-[#CBD5E1] px-2 py-2 text-center">#</th>
                    <th className="border-r border-[#CBD5E1] px-3 py-2">A · Upstream Record</th>
                    <th className="border-r border-[#CBD5E1] px-3 py-2">B · Status</th>
                    <th className="border-r border-[#CBD5E1] px-3 py-2">C · Ecosystem</th>
                    <th className="px-3 py-2 text-right">D · Ref</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#CBD5E1]">
                  {openSource.map((item, idx) => (
                    <tr key={item.id} className="bg-white hover:bg-[#F8FAFC]">
                      <td className="border-r border-[#CBD5E1] bg-[#F5F7FA] px-2 py-2.5 text-center font-mono text-[11px] text-[#64748B]">
                        {String(idx + 1).padStart(2, '0')}
                      </td>
                      <td className="border-r border-[#CBD5E1] px-3 py-2.5 font-medium text-[#0F172A]">
                        {item.title}
                      </td>
                      <td className="border-r border-[#CBD5E1] px-3 py-2.5 font-mono text-xs text-[#475569]">
                        {item.status || 'Merged'}
                      </td>
                      <td className="border-r border-[#CBD5E1] px-3 py-2.5">
                        <span className="inline-block border border-[#CBD5E1] bg-[#F5F7FA] px-2 py-0.5 font-mono text-[11px] text-[#0F172A]">
                          {getOssEcosystemLabel(item)}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs">
                        {item.link ? (
                          <a
                            href={item.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline"
                          >
                            <span>OPEN</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 4. Research & Credentials Ledger */}
          <section aria-labelledby="bio-research" className="mt-6 border border-[#CBD5E1] bg-white">
            <div className="flex items-center justify-between border-b border-[#CBD5E1] bg-[#E9EEF5] px-3 py-2">
              <h2 id="bio-research" className="flex items-center gap-2 font-mono text-xs font-bold uppercase text-[#0F172A]">
                <FlaskConical className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                <span>TABLE 04 :: RESEARCH_AND_CREDENTIALS</span>
              </h2>
              <span className="font-mono text-[11px] text-[#475569]">{researchEntries.length} rows</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#CBD5E1] bg-[#F5F7FA] font-mono text-[11px] text-[#475569]">
                    <th className="w-11 border-r border-[#CBD5E1] px-2 py-2 text-center">#</th>
                    <th className="border-r border-[#CBD5E1] px-3 py-2">A · Publication / Credential</th>
                    <th className="border-r border-[#CBD5E1] px-3 py-2">B · Venue / Status</th>
                    <th className="border-r border-[#CBD5E1] px-3 py-2">C · Metric</th>
                    <th className="px-3 py-2 text-right">D · Ref</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#CBD5E1]">
                  {researchEntries.map((item, idx) => (
                    <tr key={item.id} className="bg-white hover:bg-[#F8FAFC]">
                      <td className="border-r border-[#CBD5E1] bg-[#F5F7FA] px-2 py-2.5 text-center font-mono text-[11px] text-[#64748B]">
                        {String(idx + 1).padStart(2, '0')}
                      </td>
                      <td className="border-r border-[#CBD5E1] px-3 py-2.5 font-medium text-[#0F172A]">
                        {item.title}
                      </td>
                      <td className="border-r border-[#CBD5E1] px-3 py-2.5 font-mono text-xs text-[#475569]">
                        {item.status || '—'}
                      </td>
                      <td className="border-r border-[#CBD5E1] px-3 py-2.5 font-mono text-xs text-[#1D4ED8]">
                        {item.metrics?.[0]?.value || '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs">
                        {item.link ? (
                          <a
                            href={item.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline"
                          >
                            <span>OPEN</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </article>
      </EditionPageFrame>
    )
  }

  /* =====================================================================
     3. FLIP-TILE WALL — Pop-Bauhaus Poster Bento Blocks
     ===================================================================== */
  if (activeStyle === 'flip-tile-wall') {
    return (
      <EditionPageFrame activeStyle={activeStyle} styleQuery={styleQuery}>
        <article className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <Link
              href={homeHref}
              className="inline-flex items-center gap-1.5 border-2 border-[#111111] bg-white px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#111111] shadow-[4px_4px_0_#111111] transition hover:bg-[#FFE14D]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>BACK TO FLIP-TILE WALL</span>
            </Link>
            <Link
              href={blogsHref}
              className="inline-flex items-center gap-1.5 border-2 border-[#111111] bg-[#FF9CE3] px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#111111] shadow-[4px_4px_0_#111111] transition hover:bg-[#38D878]"
            >
              <span>NOTES &amp; BLOGS →</span>
            </Link>
          </div>

          {/* Poster Hero Block */}
          <header className="border-2 border-[#111111] bg-white shadow-[5px_5px_0_#111111]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111111] bg-[#FFE14D] px-5 py-3">
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#111111]">
                DOSSIER // CURRICULUM VITAE
              </span>
              <span className="border border-[#111111] bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#111111]">
                51 CONTAINERS · RANK #1 QUANTUM
              </span>
            </div>
            <div className="p-6 sm:p-8">
              <h1 className="font-display text-4xl font-bold uppercase leading-[0.95] tracking-[-0.04em] text-[#111111] sm:text-6xl">
                Souala Elhoussine
              </h1>
              <p className="mt-3 max-w-2xl text-sm font-semibold text-[#111111] sm:text-base">
                {BIO_SUBTITLE}
              </p>
              <div className="mt-5 grid grid-cols-1 gap-4 border-t-2 border-[#111111] pt-5 text-sm leading-relaxed text-[#272725] md:grid-cols-2">
                <p>{BIO_PARAGRAPH_1}</p>
                <p>{BIO_PARAGRAPH_2}</p>
              </div>
            </div>
          </header>

          {/* Pop-Bauhaus Bento Blocks */}
          <div className="mt-8 space-y-8">
            {/* 1. Work Experience */}
            <section
              aria-labelledby="bio-experience"
              className="border-2 border-[#111111] bg-white shadow-[5px_5px_0_#111111]"
            >
              <div className="flex items-center justify-between border-b-2 border-[#111111] bg-[#FF9CE3] px-5 py-3">
                <h2
                  id="bio-experience"
                  className="flex items-center gap-2 font-display text-xl font-bold uppercase tracking-[-0.03em] text-[#111111] sm:text-2xl"
                >
                  <Briefcase className="h-5 w-5" aria-hidden="true" />
                  <span>01 · Work Experience</span>
                </h2>
                <span className="border-2 border-[#111111] bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-[#111111]">
                  {experiences.length} ROLES
                </span>
              </div>
              <div className="divide-y-2 divide-[#111111]">
                {experiences.map((exp) => (
                  <div
                    key={exp.id}
                    className="flex flex-col gap-2 p-5 sm:flex-row sm:items-baseline sm:justify-between"
                  >
                    <div>
                      <div className="font-display text-base font-bold uppercase tracking-[-0.02em] text-[#111111]">
                        {exp.title}{' '}
                        <span className="font-sans text-sm font-medium normal-case text-[#3F3E3A]">
                          · {exp.company}
                        </span>
                      </div>
                      {exp.highlight && (
                        <p className="mt-1 text-xs leading-relaxed text-[#3F3E3A]">{exp.highlight}</p>
                      )}
                    </div>
                    <span className="w-fit shrink-0 border-2 border-[#111111] bg-[#FFE14D] px-2.5 py-0.5 font-mono text-xs font-bold text-[#111111]">
                      {exp.start} — {exp.end ?? 'PRESENT'}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* 2. Education */}
            <section
              aria-labelledby="bio-education"
              className="border-2 border-[#111111] bg-white shadow-[5px_5px_0_#111111]"
            >
              <div className="flex items-center justify-between border-b-2 border-[#111111] bg-[#38D878] px-5 py-3">
                <h2
                  id="bio-education"
                  className="flex items-center gap-2 font-display text-xl font-bold uppercase tracking-[-0.03em] text-[#111111] sm:text-2xl"
                >
                  <GraduationCap className="h-5 w-5" aria-hidden="true" />
                  <span>02 · Education</span>
                </h2>
                <span className="border-2 border-[#111111] bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-[#111111]">
                  {educations.length} DEGREES
                </span>
              </div>
              <div className="grid grid-cols-1 divide-y-2 divide-[#111111] md:grid-cols-2 md:divide-x-2 md:divide-y-0">
                {educations.map((edu) => (
                  <div key={edu.id} className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-base font-bold uppercase leading-snug text-[#111111]">
                        {edu.title}
                      </h3>
                      <span className="shrink-0 border border-[#111111] bg-[#F2EFE6] px-2 py-0.5 font-mono text-xs font-bold text-[#111111]">
                        {edu.start.slice(0, 4)}–{edu.end.slice(0, 4)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-[#3F3E3A]">{edu.institution}</p>
                    {edu.thesis && (
                      <p className="mt-3 border-t-2 border-[#111111] pt-3 text-xs leading-relaxed text-[#111111]">
                        {edu.thesis}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* 3. Open Source Contributions */}
            <section
              aria-labelledby="bio-oss"
              className="border-2 border-[#111111] bg-white shadow-[5px_5px_0_#111111]"
            >
              <div className="flex items-center justify-between border-b-2 border-[#111111] bg-[#6A9BFF] px-5 py-3">
                <h2
                  id="bio-oss"
                  className="flex items-center gap-2 font-display text-xl font-bold uppercase tracking-[-0.03em] text-[#111111] sm:text-2xl"
                >
                  <GitPullRequest className="h-5 w-5" aria-hidden="true" />
                  <span>03 · Open Source Contributions</span>
                </h2>
                <span className="border-2 border-[#111111] bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-[#111111]">
                  {openSource.length} UPSTREAM
                </span>
              </div>
              <div className="divide-y-2 divide-[#111111]">
                {openSource.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      {item.link ? (
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#111111] hover:underline"
                        >
                          <span>{item.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      ) : (
                        <div className="text-sm font-bold text-[#111111]">{item.title}</div>
                      )}
                      {item.status && (
                        <div className="mt-0.5 font-mono text-xs text-[#3F3E3A]">{item.status}</div>
                      )}
                    </div>
                    <span className="w-fit shrink-0 border-2 border-[#111111] bg-[#38D878] px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase text-[#111111]">
                      {getOssEcosystemLabel(item)}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* 4. Research & Credentials */}
            <section
              aria-labelledby="bio-research"
              className="border-2 border-[#111111] bg-white shadow-[5px_5px_0_#111111]"
            >
              <div className="flex items-center justify-between border-b-2 border-[#111111] bg-[#FFE14D] px-5 py-3">
                <h2
                  id="bio-research"
                  className="flex items-center gap-2 font-display text-xl font-bold uppercase tracking-[-0.03em] text-[#111111] sm:text-2xl"
                >
                  <FlaskConical className="h-5 w-5" aria-hidden="true" />
                  <span>04 · Research &amp; Credentials</span>
                </h2>
                <span className="border-2 border-[#111111] bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-[#111111]">
                  {researchEntries.length} ENTRIES
                </span>
              </div>
              <div className="divide-y-2 divide-[#111111]">
                {researchEntries.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      {item.link ? (
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#111111] hover:underline"
                        >
                          <span>{item.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      ) : (
                        <div className="text-sm font-bold text-[#111111]">{item.title}</div>
                      )}
                      {item.status && (
                        <div className="mt-0.5 font-mono text-xs text-[#3F3E3A]">{item.status}</div>
                      )}
                    </div>
                    {item.metrics?.[0] && (
                      <span className="w-fit shrink-0 border-2 border-[#111111] bg-[#FF9CE3] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#111111]">
                        {item.metrics[0].value}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        </article>
      </EditionPageFrame>
    )
  }

  /* =====================================================================
     4. GEMINISLAND VOXEL — 3D Voxel Island Portal & Quest-Log Cards
     ===================================================================== */
  if (activeStyle === 'geminisland-voxel') {
    return (
      <EditionPageFrame activeStyle={activeStyle} styleQuery={styleQuery}>
        <article className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
          {/* Interactive-styled 3D Voxel Island Portal Banner */}
          <div className="mb-8 flex flex-col items-start justify-between gap-4 rounded-2xl border-2 border-[#2E7D32]/40 bg-gradient-to-r from-[#DCF0E2] via-[#F4E7C5]/80 to-[#DCF0E2] p-5 shadow-[0_5px_0_rgba(46,125,50,0.2)] sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#1B5E20] bg-[#7BC950] text-[#182218] shadow-[0_3px_0_#1B5E20]">
                <Compass className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#1B5E20]">
                  <VoxelStuds />
                  <span>SOUALAISLAND 3D PORTAL · ADVENTURER CODEX</span>
                </div>
                <p className="mt-0.5 text-xs text-[#3F5444]">
                  Inspecting Explorer Dossier — jump back to the live Three.js island anytime.
                </p>
              </div>
            </div>
            <Link
              href={homeHref}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#1B5E20] bg-[#2E7D32] px-4 py-2.5 font-mono text-xs font-bold text-white shadow-[0_3px_0_#1B5E20] transition hover:brightness-105"
            >
              <span>[◄ Teleport Back to 3D SoualaIsland]</span>
            </Link>
          </div>

          {/* Explorer Codex Header Card */}
          <header className="rounded-2xl border-2 border-[#2E7D32]/35 bg-white p-6 shadow-[0_4px_0_rgba(46,125,50,0.18)] sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCF0E2] pb-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#DCF0E2] px-3 py-1 font-mono text-[11px] font-bold uppercase text-[#1B5E20]">
                <VoxelStuds />
                ISLAND ARCHITECT PROFILE
              </span>
              <span className="rounded-full bg-[#F4E7C5] px-3 py-1 font-mono text-[11px] font-bold text-[#78350F]">
                51 CONTAINERS · QUANTUM RANK #1
              </span>
            </div>
            <h1 className="mt-4 font-display text-4xl font-bold tracking-[-0.03em] text-[#182218] sm:text-5xl">
              Souala Elhoussine
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#3F5444] sm:text-base">
              {BIO_SUBTITLE}
            </p>
            <div className="mt-5 space-y-3 rounded-xl border border-[#B8D8C2] bg-[#FAFDFB] p-4 text-sm leading-relaxed text-[#182218]">
              <p>{BIO_PARAGRAPH_1}</p>
              <p>{BIO_PARAGRAPH_2}</p>
            </div>
          </header>

          {/* Quest-Log Sections */}
          <div className="mt-8 space-y-6">
            {/* 1. Work Experience Quest Log */}
            <section
              aria-labelledby="bio-experience"
              className="overflow-hidden rounded-2xl border-2 border-[#2E7D32]/35 bg-white shadow-[0_4px_0_rgba(46,125,50,0.18)]"
            >
              <div className="flex items-center justify-between border-b border-[#B8D8C2] bg-[#DCF0E2]/75 px-5 py-3.5">
                <h2
                  id="bio-experience"
                  className="flex items-center gap-2.5 font-display text-xl font-bold text-[#182218] sm:text-2xl"
                >
                  <Briefcase className="h-5 w-5 text-[#2E7D32]" aria-hidden="true" />
                  <span>Quest Log: Work Experience</span>
                </h2>
                <span className="rounded-full border border-[#2E7D32]/30 bg-white px-2.5 py-0.5 font-mono text-xs font-semibold text-[#1B5E20]">
                  {experiences.length} roles
                </span>
              </div>
              <div className="divide-y divide-[#DCF0E2] px-5">
                {experiences.map((exp) => (
                  <div
                    key={exp.id}
                    className="flex flex-col gap-1.5 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                  >
                    <div>
                      <div className="text-sm font-bold text-[#182218]">
                        {exp.title}{' '}
                        <span className="font-medium text-[#3F5444]">· {exp.company}</span>
                      </div>
                      {exp.highlight && (
                        <p className="mt-1 text-xs leading-relaxed text-[#3F5444]">{exp.highlight}</p>
                      )}
                    </div>
                    <span className="w-fit shrink-0 rounded-lg border border-[#2E7D32]/25 bg-[#F4E7C5]/75 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#182218]">
                      {exp.start} — {exp.end ?? 'Present'}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* 2. Education Academy */}
            <section
              aria-labelledby="bio-education"
              className="overflow-hidden rounded-2xl border-2 border-[#2E7D32]/35 bg-white shadow-[0_4px_0_rgba(46,125,50,0.18)]"
            >
              <div className="flex items-center justify-between border-b border-[#B8D8C2] bg-[#F4E7C5]/75 px-5 py-3.5">
                <h2
                  id="bio-education"
                  className="flex items-center gap-2.5 font-display text-xl font-bold text-[#182218] sm:text-2xl"
                >
                  <GraduationCap className="h-5 w-5 text-[#2E7D32]" aria-hidden="true" />
                  <span>Academy Archive: Education</span>
                </h2>
                <span className="rounded-full border border-[#2E7D32]/30 bg-white px-2.5 py-0.5 font-mono text-xs font-semibold text-[#1B5E20]">
                  {educations.length} degrees
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
                {educations.map((edu) => (
                  <div
                    key={edu.id}
                    className="rounded-xl border-2 border-[#2E7D32]/25 bg-[#FAFDFB] p-4 shadow-[0_3px_0_rgba(46,125,50,0.12)]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#182218]">{edu.title}</h3>
                      <span className="shrink-0 rounded-md bg-[#DCF0E2] px-2 py-0.5 font-mono text-xs font-semibold text-[#1B5E20]">
                        {edu.start.slice(0, 4)}–{edu.end.slice(0, 4)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-[#3F5444]">{edu.institution}</p>
                    {edu.thesis && (
                      <p className="mt-3 border-t border-[#DCF0E2] pt-2.5 text-xs leading-relaxed text-[#182218]">
                        {edu.thesis}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* 3. Open Source Forge */}
            <section
              aria-labelledby="bio-oss"
              className="overflow-hidden rounded-2xl border-2 border-[#2E7D32]/35 bg-white shadow-[0_4px_0_rgba(46,125,50,0.18)]"
            >
              <div className="flex items-center justify-between border-b border-[#B8D8C2] bg-[#DCF0E2]/75 px-5 py-3.5">
                <h2
                  id="bio-oss"
                  className="flex items-center gap-2.5 font-display text-xl font-bold text-[#182218] sm:text-2xl"
                >
                  <GitPullRequest className="h-5 w-5 text-[#2E7D32]" aria-hidden="true" />
                  <span>OSS Forge: Open Source Contributions</span>
                </h2>
                <span className="rounded-full border border-[#2E7D32]/30 bg-white px-2.5 py-0.5 font-mono text-xs font-semibold text-[#1B5E20]">
                  {openSource.length} upstream
                </span>
              </div>
              <div className="divide-y divide-[#DCF0E2] px-5">
                {openSource.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      {item.link ? (
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#182218] hover:text-[#2E7D32] hover:underline"
                        >
                          <span>{item.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#3F5444]" aria-hidden="true" />
                        </a>
                      ) : (
                        <div className="text-sm font-semibold text-[#182218]">{item.title}</div>
                      )}
                      {item.status && (
                        <div className="mt-0.5 font-mono text-xs text-[#3F5444]">{item.status}</div>
                      )}
                    </div>
                    <span className="w-fit shrink-0 rounded-full border border-[#2E7D32]/35 bg-[#DCF0E2] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#1B5E20]">
                      {getOssEcosystemLabel(item)}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* 4. Quantum Dome Research */}
            <section
              aria-labelledby="bio-research"
              className="overflow-hidden rounded-2xl border-2 border-[#2E7D32]/35 bg-white shadow-[0_4px_0_rgba(46,125,50,0.18)]"
            >
              <div className="flex items-center justify-between border-b border-[#B8D8C2] bg-[#F4E7C5]/75 px-5 py-3.5">
                <h2
                  id="bio-research"
                  className="flex items-center gap-2.5 font-display text-xl font-bold text-[#182218] sm:text-2xl"
                >
                  <FlaskConical className="h-5 w-5 text-[#2E7D32]" aria-hidden="true" />
                  <span>Quantum Dome: Research &amp; Credentials</span>
                </h2>
                <span className="rounded-full border border-[#2E7D32]/30 bg-white px-2.5 py-0.5 font-mono text-xs font-semibold text-[#1B5E20]">
                  {researchEntries.length} entries
                </span>
              </div>
              <div className="divide-y divide-[#DCF0E2] px-5">
                {researchEntries.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-1.5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      {item.link ? (
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#182218] hover:text-[#2E7D32] hover:underline"
                        >
                          <span>{item.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#3F5444]" aria-hidden="true" />
                        </a>
                      ) : (
                        <div className="text-sm font-semibold text-[#182218]">{item.title}</div>
                      )}
                      {item.status && (
                        <div className="mt-0.5 font-mono text-xs text-[#3F5444]">{item.status}</div>
                      )}
                    </div>
                    {item.metrics?.[0] && (
                      <span className="w-fit shrink-0 rounded-full border border-[#2E7D32]/30 bg-[#F4E7C5] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#182218]">
                        {item.metrics[0].value}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        </article>
      </EditionPageFrame>
    )
  }

  /* =====================================================================
     5. LIGHT-TABLE CANVAS — Backlit Acetate Blueprint Plates
     ===================================================================== */
  if (activeStyle === 'light-table-canvas') {
    return (
      <EditionPageFrame activeStyle={activeStyle} styleQuery={styleQuery}>
        <article className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
            <Link
              href={homeHref}
              className="inline-flex items-center gap-1.5 rounded border border-[#38BDF8]/40 bg-[#121C28]/92 px-3 py-1.5 text-[#38BDF8] transition hover:border-[#38BDF8] hover:bg-[#38BDF8]/15"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>RETURN TO LIGHT-TABLE CANVAS</span>
            </Link>
            <div className="flex items-center gap-2">
              <span className="rounded border border-[#38BDF8]/50 bg-[#38BDF8]/10 px-2.5 py-1 font-bold text-[#38BDF8]">
                Z-BIO
              </span>
              <span className="rounded border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-2.5 py-1 text-[#F59E0B]">
                BACKLIT ACETATE
              </span>
            </div>
          </div>

          {/* Master Blueprint Plate */}
          <header className="relative border border-[#26374B] bg-[#121C28]/92 p-6 sm:p-8">
            <BlueprintCrosshairs />
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#26374B] pb-3 font-mono text-[11px]">
              <span className="inline-flex items-center gap-2 text-[#38BDF8]">
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Z-BIO // MASTER SPECIMEN PLATE</span>
              </span>
              <span className="text-[#8CA2B8]">COORD: 36.7538° N, 3.0588° E</span>
            </div>
            <h1 className="font-display text-4xl font-semibold tracking-[-0.025em] text-[#E2E8F0] sm:text-5xl">
              Souala Elhoussine
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#8CA2B8] sm:text-base">
              {BIO_SUBTITLE}
            </p>
            <div className="mt-5 space-y-3 border-t border-[#26374B] pt-4 text-sm leading-relaxed text-[#CBD5E1]">
              <p>{BIO_PARAGRAPH_1}</p>
              <p>{BIO_PARAGRAPH_2}</p>
            </div>
          </header>

          <div className="mt-6 space-y-6">
            {/* Plate 01: Work Experience */}
            <section
              aria-labelledby="bio-experience"
              className="relative border border-[#26374B] bg-[#121C28]/92 p-6"
            >
              <BlueprintCrosshairs />
              <div className="mb-4 flex items-center justify-between border-b border-[#26374B] pb-3">
                <h2
                  id="bio-experience"
                  className="flex items-center gap-2 font-display text-xl font-semibold text-[#E2E8F0] sm:text-2xl"
                >
                  <Briefcase className="h-5 w-5 text-[#38BDF8]" aria-hidden="true" />
                  <span>Work Experience</span>
                </h2>
                <span className="border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-2 py-0.5 font-mono text-[11px] text-[#38BDF8]">
                  Z-BIO-01 · {experiences.length} ROLES
                </span>
              </div>
              <div className="divide-y divide-[#26374B]">
                {experiences.map((exp) => (
                  <div
                    key={exp.id}
                    className="flex flex-col gap-1.5 py-3.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                  >
                    <div>
                      <div className="text-sm font-semibold text-[#E2E8F0]">
                        {exp.title}{' '}
                        <span className="font-normal text-[#8CA2B8]">· {exp.company}</span>
                      </div>
                      {exp.highlight && (
                        <p className="mt-1 text-xs leading-relaxed text-[#8CA2B8]">{exp.highlight}</p>
                      )}
                    </div>
                    <span className="shrink-0 font-mono text-xs text-[#38BDF8]">
                      {exp.start} — {exp.end ?? 'Present'}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Plate 02: Education */}
            <section
              aria-labelledby="bio-education"
              className="relative border border-[#26374B] bg-[#121C28]/92 p-6"
            >
              <BlueprintCrosshairs />
              <div className="mb-4 flex items-center justify-between border-b border-[#26374B] pb-3">
                <h2
                  id="bio-education"
                  className="flex items-center gap-2 font-display text-xl font-semibold text-[#E2E8F0] sm:text-2xl"
                >
                  <GraduationCap className="h-5 w-5 text-[#38BDF8]" aria-hidden="true" />
                  <span>Education</span>
                </h2>
                <span className="border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-2 py-0.5 font-mono text-[11px] text-[#38BDF8]">
                  Z-BIO-02 · {educations.length} DEGREES
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {educations.map((edu) => (
                  <div
                    key={edu.id}
                    className="border border-[#26374B] bg-[#0F1722] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#E2E8F0]">{edu.title}</h3>
                      <span className="shrink-0 font-mono text-xs text-[#F59E0B]">
                        {edu.start.slice(0, 4)}–{edu.end.slice(0, 4)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-[#8CA2B8]">{edu.institution}</p>
                    {edu.thesis && (
                      <p className="mt-3 border-t border-[#26374B] pt-2.5 text-xs leading-relaxed text-[#CBD5E1]">
                        {edu.thesis}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Plate 03: Open Source Contributions */}
            <section
              aria-labelledby="bio-oss"
              className="relative border border-[#26374B] bg-[#121C28]/92 p-6"
            >
              <BlueprintCrosshairs />
              <div className="mb-4 flex items-center justify-between border-b border-[#26374B] pb-3">
                <h2
                  id="bio-oss"
                  className="flex items-center gap-2 font-display text-xl font-semibold text-[#E2E8F0] sm:text-2xl"
                >
                  <GitPullRequest className="h-5 w-5 text-[#38BDF8]" aria-hidden="true" />
                  <span>Open Source Contributions</span>
                </h2>
                <span className="border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-2 py-0.5 font-mono text-[11px] text-[#38BDF8]">
                  Z-BIO-03 · {openSource.length} UPSTREAM
                </span>
              </div>
              <div className="divide-y divide-[#26374B]">
                {openSource.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      {item.link ? (
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#E2E8F0] hover:text-[#38BDF8] hover:underline"
                        >
                          <span>{item.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#8CA2B8]" aria-hidden="true" />
                        </a>
                      ) : (
                        <div className="text-sm font-medium text-[#E2E8F0]">{item.title}</div>
                      )}
                      {item.status && (
                        <div className="mt-0.5 font-mono text-xs text-[#8CA2B8]">{item.status}</div>
                      )}
                    </div>
                    <span className="w-fit shrink-0 border border-[#38BDF8]/40 bg-[#0F1722] px-2.5 py-0.5 font-mono text-[11px] text-[#38BDF8]">
                      {getOssEcosystemLabel(item)}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Plate 04: Research & Credentials */}
            <section
              aria-labelledby="bio-research"
              className="relative border border-[#26374B] bg-[#121C28]/92 p-6"
            >
              <BlueprintCrosshairs />
              <div className="mb-4 flex items-center justify-between border-b border-[#26374B] pb-3">
                <h2
                  id="bio-research"
                  className="flex items-center gap-2 font-display text-xl font-semibold text-[#E2E8F0] sm:text-2xl"
                >
                  <FlaskConical className="h-5 w-5 text-[#38BDF8]" aria-hidden="true" />
                  <span>Research &amp; Credentials</span>
                </h2>
                <span className="border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-2 py-0.5 font-mono text-[11px] text-[#F59E0B]">
                  Z-BIO-04 · {researchEntries.length} ENTRIES
                </span>
              </div>
              <div className="divide-y divide-[#26374B]">
                {researchEntries.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-1.5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      {item.link ? (
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#E2E8F0] hover:text-[#38BDF8] hover:underline"
                        >
                          <span>{item.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#8CA2B8]" aria-hidden="true" />
                        </a>
                      ) : (
                        <div className="text-sm font-medium text-[#E2E8F0]">{item.title}</div>
                      )}
                      {item.status && (
                        <div className="mt-0.5 font-mono text-xs text-[#8CA2B8]">{item.status}</div>
                      )}
                    </div>
                    {item.metrics?.[0] && (
                      <span className="w-fit shrink-0 border border-[#F59E0B]/40 bg-[#0F1722] px-2.5 py-0.5 font-mono text-[11px] text-[#F59E0B]">
                        {item.metrics[0].value}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        </article>
      </EditionPageFrame>
    )
  }

  /* =====================================================================
     6. EDITORIAL & MONOGRAPH EDITIONS (Washi, Yoru, Swiss, Emerald, Glacier, Terracotta, Hub)
     ===================================================================== */
  const isSwiss = activeStyle === 'swiss-vermilion'
  const isWashi = activeStyle === 'washi-kanji'
  const isYoru = activeStyle === 'yoru-kanji'

  return (
    <EditionPageFrame activeStyle={activeStyle} styleQuery={styleQuery}>
      <div
        className={cn(
          'mx-auto px-4 py-10 sm:px-6 sm:py-14',
          isWashi || isYoru ? 'max-w-6xl lg:pr-56 xl:pr-68' : 'max-w-4xl',
        )}
      >
      <article
        className={cn(
          (isWashi || isYoru) && 'rounded-3xl border p-6 shadow-sm sm:p-10',
          isWashi && 'border-[#D9D1C1] bg-[#FDFBF7]',
          isYoru && 'border-[#1E2D4F] bg-[#111A30] shadow-2xl',
        )}
      >
        <Link
          href={homeHref}
          className={cn(
            'inline-flex items-center gap-1.5 text-xs font-medium transition-opacity hover:opacity-80',
            isSwiss && 'font-mono uppercase tracking-wider',
          )}
          style={{ color: preset.muted }}
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to portfolio</span>
        </Link>

        {/* Executive Header */}
        <header
          className={cn(
            'mt-6 pb-8',
            isSwiss ? 'border-b-2' : 'border-b',
            (isWashi || isYoru) && 'relative',
          )}
          style={{ borderColor: preset.border }}
        >
          {isSwiss && (
            <div className="mb-3 inline-flex items-center gap-2">
              <span className="bg-[#C9331D] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-white">
                ZURICH BIO · 05
              </span>
              <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: preset.muted }}>
                CURRICULUM VITAE
              </span>
            </div>
          )}

          {(isWashi || isYoru) && (
            <div className="mb-4 flex items-center gap-3.5">
              <span
                aria-hidden="true"
                className={cn(
                  'inline-flex h-14 w-14 items-center justify-center border-2 font-kanji text-3xl leading-none font-black shadow-sm',
                  isWashi
                    ? 'border-[#C8372D] bg-[#C8372D] text-[#FDFBF7]'
                    : 'border-[#D9AE5F] bg-[#D9AE5F] text-[#0A101F]',
                )}
              >
                歴
              </span>
              <span
                className="font-mono text-[11px] uppercase tracking-[0.22em]"
                style={{ color: isYoru ? '#D9AE5F' : preset.muted }}
              >
                {isWashi ? 'WASHI BIOGRAPHY · MONOGRAPH' : 'YORU CHRONICLE · INDIGO FOLIO'}
              </span>
            </div>
          )}

          <h1
            className={cn('text-4xl leading-tight sm:text-5xl', preset.headingClass)}
            style={{ color: preset.fg }}
          >
            Souala Elhoussine
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed sm:text-base" style={{ color: preset.muted }}>
            {BIO_SUBTITLE}
          </p>

          <div className="mt-5 space-y-3 text-sm leading-relaxed" style={{ color: preset.fg }}>
            <p>{BIO_PARAGRAPH_1}</p>
            <p>{BIO_PARAGRAPH_2}</p>
          </div>
        </header>

        {/* 1. Work Experience */}
        <section
          aria-labelledby="bio-experience"
          className={cn('py-9', isSwiss ? 'border-b-2' : 'border-b')}
          style={{ borderColor: preset.border }}
        >
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2
              id="bio-experience"
              className={cn('flex items-center gap-2 text-2xl sm:text-3xl', preset.headingClass)}
              style={{ color: preset.fg }}
            >
              <Briefcase className="h-5 w-5" style={{ color: preset.accent }} aria-hidden="true" />
              <span>{isSwiss ? '01 / Work Experience' : 'Work Experience'}</span>
            </h2>
            <span className="font-mono text-xs" style={{ color: preset.muted }}>
              {experiences.length} roles
            </span>
          </div>

          <div className="divide-y border-y" style={{ borderColor: preset.border }}>
            {experiences.map((exp) => (
              <div
                key={exp.id}
                className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                style={{ borderColor: preset.border }}
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold" style={{ color: preset.fg }}>
                    {exp.title}{' '}
                    <span className="font-normal" style={{ color: preset.muted }}>
                      · {exp.company}
                    </span>
                  </div>
                  {exp.highlight && (
                    <p className="mt-0.5 text-xs" style={{ color: preset.muted }}>
                      {exp.highlight}
                    </p>
                  )}
                </div>
                <span className="shrink-0 font-mono text-xs tabular-nums" style={{ color: preset.muted }}>
                  {exp.start} — {exp.end ?? 'Present'}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Education */}
        <section
          aria-labelledby="bio-education"
          className={cn('py-9', isSwiss ? 'border-b-2' : 'border-b')}
          style={{ borderColor: preset.border }}
        >
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2
              id="bio-education"
              className={cn('flex items-center gap-2 text-2xl sm:text-3xl', preset.headingClass)}
              style={{ color: preset.fg }}
            >
              <GraduationCap className="h-5 w-5" style={{ color: preset.accent }} aria-hidden="true" />
              <span>{isSwiss ? '02 / Education' : 'Education'}</span>
            </h2>
            <span className="font-mono text-xs" style={{ color: preset.muted }}>
              {educations.length} degrees
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {educations.map((edu) => (
              <div
                key={edu.id}
                className={cn('border p-5', preset.cardRadius)}
                style={{
                  backgroundColor: preset.surface,
                  borderColor: preset.border,
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-sm font-semibold leading-snug" style={{ color: preset.fg }}>
                    {edu.title}
                  </h3>
                  <span className="shrink-0 font-mono text-xs tabular-nums" style={{ color: preset.muted }}>
                    {edu.start.slice(0, 4)}–{edu.end.slice(0, 4)}
                  </span>
                </div>
                <p className="mt-1.5 text-xs" style={{ color: preset.muted }}>
                  {edu.institution}
                </p>
                {edu.thesis && (
                  <p
                    className="mt-3 border-t pt-2.5 text-xs leading-relaxed"
                    style={{ borderColor: preset.border, color: preset.fg }}
                  >
                    {edu.thesis}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* 3. Open Source Contributions */}
        <section
          aria-labelledby="bio-oss"
          className={cn('py-9', isSwiss ? 'border-b-2' : 'border-b')}
          style={{ borderColor: preset.border }}
        >
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2
              id="bio-oss"
              className={cn('flex items-center gap-2 text-2xl sm:text-3xl', preset.headingClass)}
              style={{ color: preset.fg }}
            >
              <GitPullRequest className="h-5 w-5" style={{ color: preset.accent }} aria-hidden="true" />
              <span>{isSwiss ? '03 / Open Source Contributions' : 'Open Source Contributions'}</span>
            </h2>
            <span className="font-mono text-xs" style={{ color: preset.muted }}>
              {openSource.length} upstream records
            </span>
          </div>

          <div className="divide-y border-y" style={{ borderColor: preset.border }}>
            {openSource.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                style={{ borderColor: preset.border }}
              >
                <div className="min-w-0">
                  {item.link ? (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
                      style={{ color: preset.fg }}
                    >
                      <span>{item.title}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" style={{ color: preset.muted }} aria-hidden="true" />
                    </a>
                  ) : (
                    <div className="text-sm font-medium" style={{ color: preset.fg }}>
                      {item.title}
                    </div>
                  )}
                  {item.status && (
                    <div className="mt-0.5 font-mono text-xs" style={{ color: preset.muted }}>
                      {item.status}
                    </div>
                  )}
                </div>
                <span
                  className={cn('w-fit shrink-0 border px-2.5 py-0.5 font-mono text-[11px]', preset.pillRadius)}
                  style={{
                    borderColor: preset.border,
                    backgroundColor: preset.surfaceAlt,
                    color: preset.fg,
                  }}
                >
                  {getOssEcosystemLabel(item)}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Research & Credentials */}
        <section aria-labelledby="bio-research" className="py-9">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2
              id="bio-research"
              className={cn('flex items-center gap-2 text-2xl sm:text-3xl', preset.headingClass)}
              style={{ color: preset.fg }}
            >
              <FlaskConical className="h-5 w-5" style={{ color: preset.accent }} aria-hidden="true" />
              <span>{isSwiss ? '04 / Research & Credentials' : 'Research & Credentials'}</span>
            </h2>
            <span className="font-mono text-xs" style={{ color: preset.muted }}>
              {researchEntries.length} entries
            </span>
          </div>

          <div className="divide-y border-y" style={{ borderColor: preset.border }}>
            {researchEntries.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-1.5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                style={{ borderColor: preset.border }}
              >
                <div className="min-w-0">
                  {item.link ? (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
                      style={{ color: preset.fg }}
                    >
                      <span>{item.title}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" style={{ color: preset.muted }} aria-hidden="true" />
                    </a>
                  ) : (
                    <div className="text-sm font-medium" style={{ color: preset.fg }}>
                      {item.title}
                    </div>
                  )}
                  {item.status && (
                    <div className="mt-0.5 font-mono text-xs" style={{ color: preset.muted }}>
                      {item.status}
                    </div>
                  )}
                </div>
                {item.metrics?.[0] && (
                  <span
                    className={cn('w-fit shrink-0 border px-2.5 py-0.5 font-mono text-[11px]', preset.pillRadius)}
                    style={{
                      borderColor: preset.border,
                      backgroundColor: preset.surface,
                      color: preset.muted,
                    }}
                  >
                    {item.metrics[0].value}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      </article>
      </div>
    </EditionPageFrame>
  )
}
