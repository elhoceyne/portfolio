'use client'

import { Atom, Award, ExternalLink, GitPullRequest, GraduationCap, FileText } from 'lucide-react'
import type { EducationData, PublicationData } from '@/lib/api'

interface ResearchSectionProps {
  educations: EducationData[]
  publications: PublicationData[]
}

export function ResearchSection({ educations, publications }: ResearchSectionProps) {
  const papers = publications.filter((p) => !p.category || p.category === 'paper' || p.category === 'benchmark' || p.category === 'thesis')
  const ossPrs = publications.filter((p) => p.category === 'oss_pr')
  const certifications = publications.filter((p) => p.category === 'certification')

  return (
    <section id="research" className="border-b border-border bg-secondary/15 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-3xl space-y-3">
          <p className="font-mono text-xs font-semibold text-accent">Section 03 · Quantum Computing Research &amp; Open Source</p>
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Bridging quantum algorithms, post-quantum security, and upstream tooling.
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            PhD Candidate in Quantum Computing at USTHB (RIIMA Lab), ranked #1 nationally among Quantum Computing Master&apos;s candidates out of 3,000+ applicants, presenting IBM Quantum research and contributing upstream to Qiskit.
          </p>
        </div>

        {/* Academic & Doctoral Credentials */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {educations.map((edu) => (
            <article key={edu.id} className="rounded-2xl border border-border bg-card p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-accent">
                  <GraduationCap className="h-4 w-4" />
                  {edu.start} — {edu.end}
                </span>
              </div>
              <h3 className="mt-3 text-xl font-bold text-foreground">{edu.title}</h3>
              <p className="mt-1 text-sm font-medium text-foreground/85">{edu.institution}</p>
              {edu.thesis && (
                <p className="mt-3 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-xs font-medium text-foreground">
                  Thesis Focus: {edu.thesis}
                </p>
              )}
              {edu.details && (
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{edu.details}</p>
              )}
            </article>
          ))}
        </div>

        {/* Papers & Experimental Benchmarks */}
        <div className="mt-12 space-y-4">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            <h3 className="text-xl font-bold text-foreground">Publications, Conference Presentations &amp; Quantum Workbenches</h3>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {papers.map((paper) => (
              <article key={paper.slug ?? paper.id} className="flex flex-col justify-between rounded-xl border border-border bg-card p-5">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      {paper.status ?? 'Research'}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">{paper.authors}</span>
                  </div>
                  <h4 className="text-base font-bold leading-snug text-foreground">{paper.title}</h4>
                  <p className="text-xs leading-relaxed text-muted-foreground">{paper.publication}</p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <div className="flex flex-wrap gap-2">
                    {(paper.metrics ?? []).map((m, idx) => (
                      <span key={idx} className="rounded bg-secondary px-2 py-0.5 font-mono text-[11px] text-foreground">
                        {m.label}: {m.value}
                      </span>
                    ))}
                  </div>
                  {paper.link && (
                    <a
                      href={paper.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                    >
                      Inspect <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Upstream Open-Source Contributions (IBM Qiskit, iQuantum, Laravel, Flock) */}
        {ossPrs.length > 0 && (
          <div className="mt-12 space-y-4">
            <div className="flex items-center gap-2">
              <GitPullRequest className="h-4 w-4 text-emerald-500" />
              <h3 className="text-xl font-bold text-foreground">Upstream Open-Source Pull Requests</h3>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {ossPrs.map((pr) => (
                <a
                  key={pr.slug ?? pr.id}
                  href={pr.link ?? 'https://github.com/elhoceyne'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between rounded-xl border border-border bg-card p-4 transition hover:border-primary/50"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        {pr.status ?? 'PR'}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary" />
                    </div>
                    <h4 className="text-sm font-semibold leading-snug text-foreground group-hover:text-primary">
                      {pr.title}
                    </h4>
                    <p className="text-xs leading-relaxed text-muted-foreground">{pr.publication}</p>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Quantum Certifications & Community Leadership */}
        {certifications.length > 0 && (
          <div className="mt-12 space-y-4">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-primary" />
              <h3 className="text-xl font-bold text-foreground">Verified Quantum Credentials &amp; Community</h3>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {certifications.map((cert) => (
                <div key={cert.slug ?? cert.id} className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center gap-2 font-mono text-[11px] text-accent">
                    <Atom className="h-3.5 w-3.5" />
                    <span>{cert.status ?? 'Certified'}</span>
                  </div>
                  <h4 className="mt-1.5 text-sm font-bold text-foreground">{cert.title}</h4>
                  <p className="mt-1 text-xs text-muted-foreground">{cert.authors}</p>
                  {cert.publication && <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{cert.publication}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
