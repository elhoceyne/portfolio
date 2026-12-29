import { EditionShell } from '@/components/portfolio/editions/edition-shell'
import type { LiveAppTelemetry } from '@/lib/portfolio-data'
import type { PortfolioStressReport } from '@/components/portfolio/benchmark-observatory'
import {
  fetchLiveOverviewSafe,
  readJsonSafe,
  resolveServerEdition,
} from '@/lib/server-edition'

export const dynamic = 'force-dynamic'

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ style?: string }>
}) {
  const [params, telemetryFile, stressFile, overview] = await Promise.all([
    searchParams,
    readJsonSafe<{ generatedAt?: string; apps?: LiveAppTelemetry[] }>(
      'public/benchmarks/live-telemetry.json',
    ),
    readJsonSafe<PortfolioStressReport>('public/benchmarks/portfolio-stress.json'),
    fetchLiveOverviewSafe(),
  ])

  const activeStyle = resolveServerEdition(params?.style)

  return (
    <EditionShell
      activeStyle={activeStyle}
      styleQuery={params?.style ?? null}
      initialProjects={overview.projects}
      initialExperiences={overview.experiences}
      initialEducations={overview.educations}
      initialPublications={overview.publications}
      initialLiveApps={telemetryFile?.apps ?? []}
      initialStressReport={stressFile}
      telemetryCheckedAt={telemetryFile?.generatedAt}
    />
  )
}
