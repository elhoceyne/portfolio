import { BioEditionView } from '@/components/portfolio/editions/bio-edition-view'
import {
  INITIAL_EDUCATIONS,
  INITIAL_EXPERIENCES,
  INITIAL_PUBLICATIONS,
} from '@/lib/portfolio-data'
import { fetchLiveProfileSafe, resolveServerEdition } from '@/lib/server-edition'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Biography',
  description:
    'Systems engineering, open source, academic education, and quantum computing research biography of Souala Elhoussine.',
}

export default async function BioPage() {
  const profile = await fetchLiveProfileSafe()
  const activeStyle = resolveServerEdition()

  return (
    <BioEditionView
      activeStyle={activeStyle}
      styleQuery={null}
      initialProfile={profile}
      experiences={INITIAL_EXPERIENCES}
      educations={INITIAL_EDUCATIONS}
      publications={INITIAL_PUBLICATIONS}
    />
  )
}
