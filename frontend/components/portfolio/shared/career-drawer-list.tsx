'use client'

import type { ExperienceData } from '@/lib/api'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { cn } from '@/lib/utils'

interface CareerDrawerListProps {
  experiences: ExperienceData[]
  className?: string
}

function formatPeriod(start: string, end: string | null) {
  return `${start} — ${end ?? 'Present'}`
}

export function CareerDrawerList({ experiences, className }: CareerDrawerListProps) {
  return (
    <Accordion type="single" collapsible className={cn('w-full divide-y divide-border/70 border-y border-border/70', className)}>
      {experiences.map((exp) => {
        const primaryMetric = exp.metrics?.[0]
        return (
          <AccordionItem key={exp.id} value={`exp-${exp.id}`} className="border-none">
            <AccordionTrigger className="py-4 hover:no-underline">
              <div className="flex flex-1 flex-col gap-1 pr-4 sm:flex-row sm:items-baseline sm:justify-between">
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                  <span className="text-base font-medium text-foreground">{exp.title}</span>
                  <span className="text-sm text-muted-foreground">{exp.company}</span>
                </div>
                <div className="flex items-center gap-3">
                  {primaryMetric && (
                    <span className="hidden rounded-full border border-border bg-secondary/60 px-2.5 py-0.5 font-mono text-[11px] text-foreground md:inline-block">
                      {primaryMetric.value} {primaryMetric.label}
                    </span>
                  )}
                  <span className="font-mono text-xs text-muted-foreground">
                    {formatPeriod(exp.start, exp.end)}
                  </span>
                </div>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-5">
              <div className="space-y-3 pl-0 sm:pl-1">
                {exp.impact_bullets && exp.impact_bullets.length > 0 ? (
                  <ul className="space-y-1.5 text-sm leading-relaxed text-muted-foreground">
                    {exp.impact_bullets.map((bullet, i) => (
                      <li key={i} className="flex gap-2.5">
                        <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-foreground/50" aria-hidden="true" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                ) : exp.description ? (
                  <p className="text-sm leading-relaxed text-muted-foreground">{exp.description}</p>
                ) : null}

                {exp.metrics && exp.metrics.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {exp.metrics.map((m, i) => (
                      <span
                        key={`${m.label}-${i}`}
                        className="rounded-md border border-border bg-secondary/50 px-2.5 py-1 font-mono text-xs text-foreground"
                      >
                        {m.label}: <strong>{m.value}</strong>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </AccordionContent>
          </AccordionItem>
        )
      })}
    </Accordion>
  )
}
