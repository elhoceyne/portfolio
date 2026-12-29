import { BlogsEditionView } from '@/components/portfolio/editions/blogs-edition-view'
import { resolveServerEdition } from '@/lib/server-edition'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Writing & Engineering Notes',
  description: 'Architecture notes, benchmarks, open-source work, and quantum computing research.',
}

export default async function BlogsPage({
  searchParams,
}: {
  searchParams: Promise<{ style?: string }>
}) {
  const params = await searchParams
  const activeStyle = resolveServerEdition(params?.style)

  return <BlogsEditionView activeStyle={activeStyle} styleQuery={params?.style ?? null} />
}
