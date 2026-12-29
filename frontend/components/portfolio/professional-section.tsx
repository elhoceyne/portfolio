'use client'

import { Building2, MapPin, CheckCircle2 } from 'lucide-react'
import type { ExperienceData } from '@/lib/api'

interface ProfessionalSectionProps {
  experiences: ExperienceData[]
}

function formatMonthYear(value: string) {
  const trimmed = value.trim()
  const match = trimmed.match(/^(\d{4})[-/](\d{1,2})$/)
  if (!match) return trimmed
  const date = new Date(Number(match[1]), Number(match[2]) - 1, 1)
  if (Number.isNaN(date.getTime())) return trimmed
  return new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' }).format(date)
}

function formatRange(start: string, end?: string | null) {
  return `${formatMonthYear(start)} — ${end ? formatMonthYear(end) : 'Present'}`
}

export function ProfessionalSection({ experiences }: ProfessionalSectionProps) {
  return (
    <section id="professional" className="border-b border-border py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-3xl space-y-3">
          <p className="font-mono text-xs font-semibold text-accent">Section 02 · Professional Engineering</p>
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Enterprise systems, SaaS delivery, and measurable operational impact.
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Currently Software Engineer at Akakus Oil Operations, alongside multi-cluster SaaS leadership at Kodotiq, quantum simulation at QWorld, and B2B production systems across Algeria and France.
          </p>
        </div>

        <div className="mt-12 space-y-5">
          {experiences.map((exp) => (
            <article
              key={exp.slug ?? exp.id}
              className="grid grid-cols-1 gap-6 rounded-2xl border border-border bg-card/70 p-6 transition hover:border-primary/40 lg:grid-cols-12"
            >
              {/* Left Column: Tenure & Org */}
              <div className="space-y-2 lg:col-span-3">
                <p className="font-mono text-xs font-semibold text-accent">
                  {formatRange(exp.start, exp.end)}
                </p>
                <div className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                  <Building2 className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span>{exp.company}</span>
                </div>
                {exp.location && (
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span>{exp.location}</span>
                  </p>
                )}
                {exp.employment_type && (
                  <span className="inline-block rounded-md border border-border bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    {exp.employment_type}
                  </span>
                )}
              </div>

              {/* Right Column: Role, Outcomes & Editable Quantified Metrics */}
              <div className="space-y-4 lg:col-span-9">
                <div>
                  <h3 className="text-xl font-bold text-foreground">{exp.title}</h3>
                  {exp.description && (
                    <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                      {exp.description}
                    </p>
                  )}
                </div>

                {(exp.metrics?.length ?? 0) > 0 && (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {exp.metrics!.map((m, idx) => (
                      <div key={idx} className="rounded-lg border border-border bg-background/80 p-3">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-medium text-muted-foreground">{m.label}</span>
                          {m.verified !== false && (
                            <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-500" aria-hidden="true" />
                          )}
                        </div>
                        <p className="mt-1 font-mono text-base font-bold text-foreground">
                          {m.value} {m.unit ?? ''}
                        </p>
                        {m.detail && <p className="mt-0.5 text-[11px] text-muted-foreground">{m.detail}</p>}
                      </div>
                    ))}
                  </div>
                )}

                {(exp.impact_bullets?.length ?? 0) > 0 && (
                  <ul className="space-y-1.5 text-sm text-foreground/90">
                    {exp.impact_bullets!.map((bullet, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                        <span className="leading-relaxed">{bullet}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
