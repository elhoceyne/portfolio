'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { withStyleQuery, type EditionId } from '@/components/portfolio/shared/types'

interface EditionContextValue {
  edition: EditionId | 'hub'
  styleQuery: string | null
}

const EditionContext = createContext<EditionContextValue>({
  edition: 'solenne-glacier',
  styleQuery: null,
})

export function EditionProvider({
  edition,
  styleQuery = null,
  children,
}: {
  edition: EditionId | 'hub'
  styleQuery?: string | null
  children: ReactNode
}) {
  return (
    <EditionContext.Provider value={{ edition, styleQuery }}>
      {children}
    </EditionContext.Provider>
  )
}

export function useActiveEdition(): EditionId | 'hub' {
  return useContext(EditionContext).edition
}

export function useStyleQuery(): string | null {
  return useContext(EditionContext).styleQuery
}

export function useEditionHref() {
  const { styleQuery } = useContext(EditionContext)
  return (href: string) => withStyleQuery(href, styleQuery)
}
