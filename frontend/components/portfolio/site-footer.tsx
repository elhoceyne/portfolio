'use client'

import Link from 'next/link'
import { usePortfolioProfile } from '@/components/portfolio/shared/edition-context'
import { BmcFooterSupport } from '@/components/portfolio/shared/bmc-footer-support'

export function SiteFooter() {
  const profile = usePortfolioProfile()

  return (
    <footer className="border-t border-border/60 bg-background pb-24 pt-10">
      <div className="mx-auto max-w-6xl space-y-4 px-4 text-xs text-muted-foreground sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <span className="font-medium text-foreground">{profile.full_name}</span>
            <span aria-hidden="true">·</span>
            <span>{profile.location}</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {profile.email && (
              <a href={`mailto:${profile.email}`} className="transition hover:text-foreground">
                {profile.email}
              </a>
            )}
            {profile.github_url && (
              <a
                href={profile.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-foreground"
              >
                GitHub
              </a>
            )}
            {profile.linkedin_url && (
              <a
                href={profile.linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-foreground"
              >
                LinkedIn
              </a>
            )}
            {profile.scholar_url && (
              <a
                href={profile.scholar_url}
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-foreground"
              >
                Scholar
              </a>
            )}
            <Link href="/bio" className="transition hover:text-foreground">
              Bio
            </Link>
          </div>
        </div>

        <BmcFooterSupport edition="plain-minimal" variant="plain-minimal" />
      </div>
    </footer>
  )
}
