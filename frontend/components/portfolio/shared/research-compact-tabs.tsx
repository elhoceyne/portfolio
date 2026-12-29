'use client'

import { ExternalLink, GraduationCap } from 'lucide-react'
import type { EducationData, PublicationData } from '@/lib/api'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

interface ResearchCompactTabsProps {
  educations: EducationData[]
  publications: PublicationData[]
  className?: string
}

export function ResearchCompactTabs({
  educations,
  publications,
  className,
}: ResearchCompactTabsProps) {
  const papers = publications.filter((p) => p.category === 'paper' || p.category === 'benchmark' || p.category === 'thesis')
  const ossPrs = publications.filter((p) => p.category === 'oss_pr')
  const certs = publications.filter((p) => p.category === 'certification')

  const renderRows = (items: PublicationData[]) => (
    <div className="divide-y divide-border/70 border-y border-border/70">
      {items.map((item) => (
        <div
          key={item.id}
          className="flex flex-col gap-1.5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
        >
          <div className="min-w-0">
            {item.link ? (
              <a
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground hover:underline"
              >
                <span>{item.title}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              </a>
            ) : (
              <div className="text-sm font-medium text-foreground">{item.title}</div>
            )}
            {item.status && (
              <div className="mt-0.5 font-mono text-xs text-muted-foreground">{item.status}</div>
            )}
          </div>
          {item.metrics?.[0] && (
            <span className="w-fit shrink-0 rounded-full border border-border bg-secondary/60 px-2.5 py-0.5 font-mono text-[11px] text-foreground">
              {item.metrics[0].value}
            </span>
          )}
        </div>
      ))}
    </div>
  )

  return (
    <div className={cn('space-y-6', className)}>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {educations.map((edu) => (
          <div key={edu.id} className="rounded-xl border border-border/80 bg-card/60 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <GraduationCap className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span>{edu.title}</span>
              </div>
              <span className="shrink-0 font-mono text-xs text-muted-foreground">
                {edu.start.slice(0, 4)}–{edu.end.slice(0, 4)}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">{edu.institution}</p>
            {edu.thesis && (
              <p className="mt-2 text-xs text-foreground/90">{edu.thesis}</p>
            )}
          </div>
        ))}
      </div>

      <Tabs defaultValue="papers">
        <TabsList>
          <TabsTrigger value="papers">Papers &amp; PhD ({papers.length})</TabsTrigger>
          <TabsTrigger value="oss">Qiskit &amp; OSS ({ossPrs.length})</TabsTrigger>
          <TabsTrigger value="certs">Credentials ({certs.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="papers" className="mt-4">
          {renderRows(papers)}
        </TabsContent>
        <TabsContent value="oss" className="mt-4">
          {renderRows(ossPrs)}
        </TabsContent>
        <TabsContent value="certs" className="mt-4">
          {renderRows(certs)}
        </TabsContent>
      </Tabs>
    </div>
  )
}
