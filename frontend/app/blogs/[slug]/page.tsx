import { BlogDetailEditionView } from '@/components/portfolio/editions/blogs-edition-view'
import { resolveServerEdition } from '@/lib/server-edition'

export const dynamic = 'force-dynamic'

export default async function BlogDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ style?: string }>
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams])
  const activeStyle = resolveServerEdition(query?.style)

  return (
    <BlogDetailEditionView
      slug={slug}
      activeStyle={activeStyle}
      styleQuery={query?.style ?? null}
    />
  )
}
