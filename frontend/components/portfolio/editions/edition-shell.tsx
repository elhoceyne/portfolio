'use client'

import { useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import type { EducationData, ExperienceData, ProjectData, PublicationData } from '@/lib/api'
import type { LiveAppTelemetry } from '@/lib/portfolio-data'
import type { PortfolioStressReport } from '@/components/portfolio/benchmark-observatory'
import {
  buildEditionCssVars,
  getEditionMeta,
  type EditionId,
  type ProjectInspectTab,
} from '@/components/portfolio/shared/types'
import { EditionProvider } from '@/components/portfolio/shared/edition-context'
import { ProjectDetailSheet } from '@/components/portfolio/shared/project-detail-sheet'
import { BenchmarksSheet } from '@/components/portfolio/shared/benchmarks-sheet'
import { EditionHub } from '@/components/portfolio/editions/edition-hub'

const Edition01WashiKanji = dynamic(() =>
  import('@/components/portfolio/editions/edition-01-washi-kanji').then(
    (m) => m.Edition01WashiKanji,
  ),
)
const Edition02YoruKanji = dynamic(() =>
  import('@/components/portfolio/editions/edition-02-yoru-kanji').then(
    (m) => m.Edition02YoruKanji,
  ),
)
const Edition03EmeraldForest = dynamic(() =>
  import('@/components/portfolio/editions/edition-03-emerald-forest').then(
    (m) => m.Edition03EmeraldForest,
  ),
)
const Edition04SolenneGlacier = dynamic(() =>
  import('@/components/portfolio/editions/edition-04-solenne-glacier').then(
    (m) => m.Edition04SolenneGlacier,
  ),
)
const Edition05SwissVermilion = dynamic(() =>
  import('@/components/portfolio/editions/edition-05-swiss-vermilion').then(
    (m) => m.Edition05SwissVermilion,
  ),
)
const Edition06TerracottaAtelier = dynamic(() =>
  import('@/components/portfolio/editions/edition-06-terracotta-atelier').then(
    (m) => m.Edition06TerracottaAtelier,
  ),
)
const Edition07GeminislandVoxel = dynamic(() =>
  import('@/components/portfolio/editions/edition-07-geminisland-voxel').then(
    (m) => m.Edition07GeminislandVoxel,
  ),
)
const Edition08GamepadConsole = dynamic(() =>
  import('@/components/portfolio/editions/edition-08-gamepad-console').then(
    (m) => m.Edition08GamepadConsole,
  ),
)
const Edition09TableWorkbench = dynamic(() =>
  import('@/components/portfolio/editions/edition-09-table-workbench').then(
    (m) => m.Edition09TableWorkbench,
  ),
)
const Edition10FlipTileWall = dynamic(() =>
  import('@/components/portfolio/editions/edition-10-flip-tile-wall').then(
    (m) => m.Edition10FlipTileWall,
  ),
)
const Edition11LightTableCanvas = dynamic(() =>
  import('@/components/portfolio/editions/edition-11-light-table-canvas').then(
    (m) => m.Edition11LightTableCanvas,
  ),
)
const Edition12PlainMinimal = dynamic(() =>
  import('@/components/portfolio/editions/edition-12-plain-minimal').then(
    (m) => m.Edition12PlainMinimal,
  ),
)

interface EditionShellProps {
  activeStyle: EditionId | 'hub'
  styleQuery?: string | null
  initialProjects: ProjectData[]
  initialExperiences: ExperienceData[]
  initialEducations: EducationData[]
  initialPublications: PublicationData[]
  initialLiveApps: LiveAppTelemetry[]
  initialStressReport: PortfolioStressReport | null
  telemetryCheckedAt?: string
}

export function EditionShell({
  activeStyle,
  styleQuery = null,
  initialProjects,
  initialExperiences,
  initialEducations,
  initialPublications,
  initialLiveApps,
  initialStressReport,
  telemetryCheckedAt,
}: EditionShellProps) {
  const [inspectedProject, setInspectedProject] = useState<ProjectData | null>(null)
  const [inspectTab, setInspectTab] = useState<ProjectInspectTab>('architecture')
  const [benchmarksOpen, setBenchmarksOpen] = useState(false)

  const editionMeta = useMemo(
    () => (activeStyle === 'hub' ? null : getEditionMeta(activeStyle)),
    [activeStyle],
  )

  const themeStyle = useMemo(
    () => (editionMeta ? buildEditionCssVars(editionMeta.themeVars) : undefined),
    [editionMeta],
  )

  useEffect(() => {
    const scheme = editionMeta?.themeVars.colorScheme ?? 'light'
    document.documentElement.classList.toggle('dark', scheme === 'dark')
    document.documentElement.classList.toggle('light', scheme === 'light')
  }, [editionMeta])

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
    liveApps: initialLiveApps,
    stressReport: initialStressReport,
    onInspectProject: (p: ProjectData, initial: ProjectInspectTab = 'architecture') => {
      setInspectTab(initial)
      setInspectedProject(p)
    },
    onOpenBenchmarks: () => setBenchmarksOpen(true),
  }

  const videoCount = initialProjects.filter((p) => Boolean(p.video_url)).length

  return (
    <EditionProvider edition={activeStyle} styleQuery={styleQuery}>
      <div style={themeStyle}>
        {activeStyle === 'hub' && (
          <EditionHub
            projectCount={initialProjects.length}
            videoCount={videoCount}
            onOpenBenchmarks={() => setBenchmarksOpen(true)}
          />
        )}
        {activeStyle === 'washi-kanji' && <Edition01WashiKanji {...viewProps} />}
        {activeStyle === 'yoru-kanji' && <Edition02YoruKanji {...viewProps} />}
        {activeStyle === 'emerald-forest' && <Edition03EmeraldForest {...viewProps} />}
        {activeStyle === 'solenne-glacier' && <Edition04SolenneGlacier {...viewProps} />}
        {activeStyle === 'swiss-vermilion' && <Edition05SwissVermilion {...viewProps} />}
        {activeStyle === 'terracotta-atelier' && <Edition06TerracottaAtelier {...viewProps} />}
        {activeStyle === 'geminisland-voxel' && <Edition07GeminislandVoxel {...viewProps} />}
        {activeStyle === 'gamepad-console' && <Edition08GamepadConsole {...viewProps} />}
        {activeStyle === 'table-workbench' && <Edition09TableWorkbench {...viewProps} />}
        {activeStyle === 'flip-tile-wall' && <Edition10FlipTileWall {...viewProps} />}
        {activeStyle === 'light-table-canvas' && <Edition11LightTableCanvas {...viewProps} />}
        {activeStyle === 'plain-minimal' && <Edition12PlainMinimal {...viewProps} />}

        <ProjectDetailSheet
          project={inspectedProject}
          open={Boolean(inspectedProject)}
          initialTab={inspectTab}
          onOpenChange={(open) => {
            if (!open) setInspectedProject(null)
          }}
          warmLatencyMs={inspectedProject?.slug ? latencyMap[inspectedProject.slug] : undefined}
          themeStyle={themeStyle}
          colorScheme={editionMeta?.themeVars.colorScheme ?? 'light'}
          edition={activeStyle}
        />

        <BenchmarksSheet
          open={benchmarksOpen}
          onOpenChange={setBenchmarksOpen}
          liveApps={initialLiveApps}
          stressReport={initialStressReport}
          checkedAt={telemetryCheckedAt}
          themeStyle={themeStyle}
          colorScheme={editionMeta?.themeVars.colorScheme ?? 'light'}
          edition={activeStyle}
        />
      </div>
    </EditionProvider>
  )
}
