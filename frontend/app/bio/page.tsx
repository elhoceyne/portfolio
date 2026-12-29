import { BioEditionView } from '@/components/portfolio/editions/bio-edition-view'
import { fetchLiveOverviewSafe, resolveServerEdition } from '@/lib/server-edition'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Biography',
  description:
    'Software engineering, open source, academic education, and quantum computing research biography of Souala Elhoussine.',
}

export default async function BioPage({
  searchParams,
}: {
  searchParams: Promise<{ style?: string }>
}) {
  const [params, overview] = await Promise.all([searchParams, fetchLiveOverviewSafe()])
  const activeStyle = resolveServerEdition(params?.style)

  return (
    <BioEditionView
      activeStyle={activeStyle}
      styleQuery={params?.style ?? null}
      experiences={overview.experiences}
      educations={overview.educations}
      publications={overview.publications}
    />
  )
}
