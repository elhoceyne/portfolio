import { BlogDetailEditionView } from '@/components/portfolio/editions/blogs-edition-view'
import { fetchLiveProfileSafe, resolveServerEdition } from '@/lib/server-edition'

export const dynamic = 'force-dynamic'

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const [{ slug }, profile] = await Promise.all([params, fetchLiveProfileSafe()])
  const activeStyle = resolveServerEdition()

  return (
    <BlogDetailEditionView
      slug={slug}
      activeStyle={activeStyle}
      styleQuery={null}
      initialProfile={profile}
    />
  )
}
