'use client'

import { useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import type {
  EducationData,
  ExperienceData,
  PortfolioProfileData,
  ProjectData,
  PublicationData,
} from '@/lib/api'
import type { LiveAppTelemetry } from '@/lib/portfolio-data'
import type { PortfolioStressReport } from '@/components/portfolio/benchmark-observatory'
import {
  buildEditionCssVars,
  getEditionMeta,
  type EditionId,
  type ProjectInspectTab,
} from '@/components/portfolio/shared/types'
import { EditionProvider } from '@/components/portfolio/shared/edition-context'
import { BenchmarksSheet } from '@/components/portfolio/shared/benchmarks-sheet'

// Compile-time single-style selection: Webpack strictly compiles ONLY the one style
// resolved from PORTFOLIO_STYLE in .env / Docker build args, pruning all other 11 editions.
const ProjectDetailSheet =
  process.env.NEXT_PUBLIC_LOCKED_EDITION !== 'plain-minimal'
    ? dynamic(() =>
        import('@/components/portfolio/shared/project-detail-sheet').then(
          (m) => m.ProjectDetailSheet,
        ),
      )
    : null

const Edition01WashiKanji =
  process.env.NEXT_PUBLIC_LOCKED_EDITION === 'washi-kanji'
    ? dynamic(() =>
        import('@/components/portfolio/editions/edition-01-washi-kanji').then(
          (m) => m.Edition01WashiKanji,
        ),
      )
    : null

const Edition02YoruKanji =
  process.env.NEXT_PUBLIC_LOCKED_EDITION === 'yoru-kanji'
    ? dynamic(() =>
        import('@/components/portfolio/editions/edition-02-yoru-kanji').then(
          (m) => m.Edition02YoruKanji,
        ),
      )
    : null

const Edition03EmeraldForest =
  process.env.NEXT_PUBLIC_LOCKED_EDITION === 'emerald-forest'
    ? dynamic(() =>
        import('@/components/portfolio/editions/edition-03-emerald-forest').then(
          (m) => m.Edition03EmeraldForest,
        ),
      )
    : null

const Edition04SolenneGlacier =
  process.env.NEXT_PUBLIC_LOCKED_EDITION === 'solenne-glacier'
    ? dynamic(() =>
        import('@/components/portfolio/editions/edition-04-solenne-glacier').then(
          (m) => m.Edition04SolenneGlacier,
        ),
      )
    : null

const Edition05SwissVermilion =
  process.env.NEXT_PUBLIC_LOCKED_EDITION === 'swiss-vermilion'
    ? dynamic(() =>
        import('@/components/portfolio/editions/edition-05-swiss-vermilion').then(
          (m) => m.Edition05SwissVermilion,
        ),
      )
    : null

const Edition06TerracottaAtelier =
  process.env.NEXT_PUBLIC_LOCKED_EDITION === 'terracotta-atelier'
    ? dynamic(() =>
        import('@/components/portfolio/editions/edition-06-terracotta-atelier').then(
          (m) => m.Edition06TerracottaAtelier,
        ),
      )
    : null

const Edition07GeminislandVoxel =
  process.env.NEXT_PUBLIC_LOCKED_EDITION === 'geminisland-voxel'
    ? dynamic(() =>
        import('@/components/portfolio/editions/edition-07-geminisland-voxel').then(
          (m) => m.Edition07GeminislandVoxel,
        ),
      )
    : null

const Edition08GamepadConsole =
  process.env.NEXT_PUBLIC_LOCKED_EDITION === 'gamepad-console'
    ? dynamic(() =>
        import('@/components/portfolio/editions/edition-08-gamepad-console').then(
          (m) => m.Edition08GamepadConsole,
        ),
      )
    : null

const Edition09TableWorkbench =
  process.env.NEXT_PUBLIC_LOCKED_EDITION === 'table-workbench'
    ? dynamic(() =>
        import('@/components/portfolio/editions/edition-09-table-workbench').then(
          (m) => m.Edition09TableWorkbench,
        ),
      )
    : null

const Edition10FlipTileWall =
  process.env.NEXT_PUBLIC_LOCKED_EDITION === 'flip-tile-wall'
    ? dynamic(() =>
        import('@/components/portfolio/editions/edition-10-flip-tile-wall').then(
          (m) => m.Edition10FlipTileWall,
        ),
      )
    : null

const Edition11LightTableCanvas =
  process.env.NEXT_PUBLIC_LOCKED_EDITION === 'light-table-canvas'
    ? dynamic(() =>
        import('@/components/portfolio/editions/edition-11-light-table-canvas').then(
          (m) => m.Edition11LightTableCanvas,
        ),
      )
    : null

const Edition12PlainMinimal =
  process.env.NEXT_PUBLIC_LOCKED_EDITION === 'plain-minimal'
    ? dynamic(() =>
        import('@/components/portfolio/editions/edition-12-plain-minimal').then(
          (m) => m.Edition12PlainMinimal,
        ),
      )
    : null

interface EditionShellProps {
  activeStyle: EditionId
  initialProfile?: PortfolioProfileData | null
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
  initialProfile = null,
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

  const editionMeta = useMemo(() => getEditionMeta(activeStyle), [activeStyle])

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

  return (
    <EditionProvider edition={activeStyle} styleQuery={null} initialProfile={initialProfile}>
      <div style={themeStyle}>
        {activeStyle === 'washi-kanji' && Edition01WashiKanji && (
          <Edition01WashiKanji {...viewProps} />
        )}
        {activeStyle === 'yoru-kanji' && Edition02YoruKanji && (
          <Edition02YoruKanji {...viewProps} />
        )}
        {activeStyle === 'emerald-forest' && Edition03EmeraldForest && (
          <Edition03EmeraldForest {...viewProps} />
        )}
        {activeStyle === 'solenne-glacier' && Edition04SolenneGlacier && (
          <Edition04SolenneGlacier {...viewProps} />
        )}
        {activeStyle === 'swiss-vermilion' && Edition05SwissVermilion && (
          <Edition05SwissVermilion {...viewProps} />
        )}
        {activeStyle === 'terracotta-atelier' && Edition06TerracottaAtelier && (
          <Edition06TerracottaAtelier {...viewProps} />
        )}
        {activeStyle === 'geminisland-voxel' && Edition07GeminislandVoxel && (
          <Edition07GeminislandVoxel {...viewProps} />
        )}
        {activeStyle === 'gamepad-console' && Edition08GamepadConsole && (
          <Edition08GamepadConsole {...viewProps} />
        )}
        {activeStyle === 'table-workbench' && Edition09TableWorkbench && (
          <Edition09TableWorkbench {...viewProps} />
        )}
        {activeStyle === 'flip-tile-wall' && Edition10FlipTileWall && (
          <Edition10FlipTileWall {...viewProps} />
        )}
        {activeStyle === 'light-table-canvas' && Edition11LightTableCanvas && (
          <Edition11LightTableCanvas {...viewProps} />
        )}
        {activeStyle === 'plain-minimal' && Edition12PlainMinimal && (
          <Edition12PlainMinimal {...viewProps} />
        )}

        {ProjectDetailSheet && (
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
        )}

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
