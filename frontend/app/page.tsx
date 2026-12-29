import { EditionShell } from '@/components/portfolio/editions/edition-shell'
import {
  INITIAL_EDUCATIONS,
  INITIAL_EXPERIENCES,
  INITIAL_PROJECTS,
  INITIAL_PUBLICATIONS,
} from '@/lib/portfolio-data'
import {
  INITIAL_LIVE_APPS,
  INITIAL_STRESS_REPORT,
  INITIAL_TELEMETRY_CHECKED_AT,
} from '@/lib/static-benchmarks'
import { fetchLiveProfileSafe, resolveServerEdition } from '@/lib/server-edition'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const profile = await fetchLiveProfileSafe()
  const activeStyle = resolveServerEdition()

  return (
    <EditionShell
      activeStyle={activeStyle}
      initialProfile={profile}
      initialProjects={INITIAL_PROJECTS}
      initialExperiences={INITIAL_EXPERIENCES}
      initialEducations={INITIAL_EDUCATIONS}
      initialPublications={INITIAL_PUBLICATIONS}
      initialLiveApps={INITIAL_LIVE_APPS}
      initialStressReport={INITIAL_STRESS_REPORT}
      telemetryCheckedAt={INITIAL_TELEMETRY_CHECKED_AT}
    />
  )
}
