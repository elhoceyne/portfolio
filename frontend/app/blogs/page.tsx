import { BlogsEditionView } from '@/components/portfolio/editions/blogs-edition-view'
import { fetchLiveProfileSafe, resolveServerEdition } from '@/lib/server-edition'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Writing & Engineering Notes',
  description: 'Architecture notes, benchmarks, open-source work, and quantum computing research.',
}

export default async function BlogsPage() {
  const profile = await fetchLiveProfileSafe()
  const activeStyle = resolveServerEdition()

  return (
    <BlogsEditionView
      activeStyle={activeStyle}
      styleQuery={null}
      initialProfile={profile}
    />
  )
}
