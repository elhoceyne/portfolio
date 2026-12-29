'use client'

import { useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import type { EducationData, ExperienceData, ProjectData, PublicationData } from '@/lib/api'
import type { LiveAppTelemetry } from '@/lib/portfolio-data'
import type { PortfolioStressReport } from '@/components/portfolio/benchmark-observatory'
import type { DesignId } from '@/components/portfolio/shared/types'
import { TokyoMonozukuriView } from '@/components/portfolio/designs/tokyo-monozukuri-view'
import { DesignSwitcher } from '@/components/portfolio/shared/design-switcher'
import { ProjectDetailSheet } from '@/components/portfolio/shared/project-detail-sheet'
import { BenchmarksSheet } from '@/components/portfolio/shared/benchmarks-sheet'
import { SiteFooter } from '@/components/portfolio/site-footer'

const MakerCinemaView = dynamic(
  () => import('@/components/portfolio/designs/maker-cinema-view').then((m) => m.MakerCinemaView),
  { ssr: false },
)
const SpatialTowerView = dynamic(
  () => import('@/components/portfolio/designs/spatial-tower-view').then((m) => m.SpatialTowerView),
  { ssr: false },
)
const KineticBlueprintView = dynamic(
  () => import('@/components/portfolio/designs/kinetic-blueprint-view').then((m) => m.KineticBlueprintView),
  { ssr: false },
)

const VALID_DESIGNS: DesignId[] = ['monozukuri', 'cinema', 'spatial', 'kinetic']
const STORAGE_KEY = 'portfolio_design_v2'

interface PortfolioShellProps {
  initialProjects: ProjectData[]
  initialExperiences: ExperienceData[]
  initialEducations: EducationData[]
  initialPublications: PublicationData[]
  initialLiveApps: LiveAppTelemetry[]
  initialStressReport: PortfolioStressReport | null
  telemetryCheckedAt?: string
}

export function PortfolioShell({
  initialProjects,
  initialExperiences,
  initialEducations,
  initialPublications,
  initialLiveApps,
  initialStressReport,
  telemetryCheckedAt,
}: PortfolioShellProps) {
  const [activeDesign, setActiveDesign] = useState<DesignId>('monozukuri')
  const [inspectedProject, setInspectedProject] = useState<ProjectData | null>(null)
  const [benchmarksOpen, setBenchmarksOpen] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const fromQuery = params.get('design') as DesignId | null
    if (fromQuery && VALID_DESIGNS.includes(fromQuery)) {
      setActiveDesign(fromQuery)
      try {
        localStorage.setItem(STORAGE_KEY, fromQuery)
      } catch {}
    } else {
      try {
        const saved = localStorage.getItem(STORAGE_KEY) as DesignId | null
        if (saved && VALID_DESIGNS.includes(saved)) {
          setActiveDesign(saved)
        }
      } catch {}
    }

    // Idle-prefetch the other 3 design views so switching feels instant
    const prefetch = () => {
      void import('@/components/portfolio/designs/maker-cinema-view')
      void import('@/components/portfolio/designs/spatial-tower-view')
      void import('@/components/portfolio/designs/kinetic-blueprint-view')
    }
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number }
    if (typeof w.requestIdleCallback === 'function') {
      w.requestIdleCallback(prefetch)
    } else {
      const t = setTimeout(prefetch, 1200)
      return () => clearTimeout(t)
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return
      if (e.key === '1') handleSelectDesign('monozukuri')
      if (e.key === '2') handleSelectDesign('cinema')
      if (e.key === '3') handleSelectDesign('spatial')
      if (e.key === '4') handleSelectDesign('kinetic')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleSelectDesign = (next: DesignId) => {
    setActiveDesign(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {}
    const url = new URL(window.location.href)
    url.searchParams.set('design', next)
    window.history.replaceState({}, '', url.toString())
  }

  const latencyMap = useMemo(() => {
    const map: Record<string, number> = {}
    for (const app of initialLiveApps) {
      if (app.ok && app.warmMedianMs > 0) {
        map[app.slug] = app.warmMedianMs
      }
    }
    return map
  }, [initialLiveApps])

  const viewProps = {
    projects: initialProjects,
    experiences: initialExperiences,
    educations: initialEducations,
    publications: initialPublications,
    latencyMap,
    onInspectProject: (p: ProjectData) => setInspectedProject(p),
    onOpenBenchmarks: () => setBenchmarksOpen(true),
  }

  return (
    <>
      {activeDesign === 'monozukuri' && <TokyoMonozukuriView {...viewProps} />}
      {activeDesign === 'cinema' && <MakerCinemaView {...viewProps} />}
      {activeDesign === 'spatial' && <SpatialTowerView {...viewProps} />}
      {activeDesign === 'kinetic' && <KineticBlueprintView {...viewProps} />}

      <SiteFooter />

      <DesignSwitcher
        active={activeDesign}
        onChange={handleSelectDesign}
        onOpenBenchmarks={() => setBenchmarksOpen(true)}
      />

      <ProjectDetailSheet
        project={inspectedProject}
        open={Boolean(inspectedProject)}
        onOpenChange={(open) => {
          if (!open) setInspectedProject(null)
        }}
        warmLatencyMs={inspectedProject?.slug ? latencyMap[inspectedProject.slug] : undefined}
      />

      <BenchmarksSheet
        open={benchmarksOpen}
        onOpenChange={setBenchmarksOpen}
        liveApps={initialLiveApps}
        stressReport={initialStressReport}
        checkedAt={telemetryCheckedAt}
      />
    </>
  )
}
