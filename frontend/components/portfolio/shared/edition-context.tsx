'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { profileApi, type PortfolioProfileData } from '@/lib/api'
import { INITIAL_PROFILE } from '@/lib/portfolio-data'
import { withStyleQuery, type EditionId } from '@/components/portfolio/shared/types'

interface EditionContextValue {
  edition: EditionId | 'hub'
  styleQuery: string | null
  profile: PortfolioProfileData
}

const EditionContext = createContext<EditionContextValue>({
  edition: 'plain-minimal',
  styleQuery: null,
  profile: INITIAL_PROFILE,
})

export function EditionProvider({
  edition,
  styleQuery = null,
  initialProfile,
  children,
}: {
  edition: EditionId | 'hub'
  styleQuery?: string | null
  initialProfile?: PortfolioProfileData | null
  children: ReactNode
}) {
  const [profile, setProfile] = useState<PortfolioProfileData>(() => ({
    ...INITIAL_PROFILE,
    ...(initialProfile ?? {}),
  }))

  useEffect(() => {
    let cancelled = false
    profileApi
      .get()
      .then((res) => {
        if (!cancelled && res.data?.profile?.full_name) {
          setProfile({
            ...INITIAL_PROFILE,
            ...res.data.profile,
          })
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <EditionContext.Provider value={{ edition, styleQuery, profile }}>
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

export function usePortfolioProfile(): PortfolioProfileData {
  return useContext(EditionContext).profile
}

export function useEditionHref() {
  const { styleQuery } = useContext(EditionContext)
  return (href: string) => withStyleQuery(href, styleQuery)
}
