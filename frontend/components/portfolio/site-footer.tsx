import Link from 'next/link'

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 bg-background pb-24 pt-10">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-2">
          <span className="font-medium text-foreground">Souala Elhoussine</span>
          <span aria-hidden="true">·</span>
          <span>Algiers &amp; Remote</span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <a href="mailto:e.souala@esi-sba.dz" className="transition hover:text-foreground">
            e.souala@esi-sba.dz
          </a>
          <a
            href="https://github.com/elhoceyne"
            target="_blank"
            rel="noopener noreferrer"
            className="transition hover:text-foreground"
          >
            GitHub
          </a>
          <a
            href="https://www.linkedin.com/in/elhoceyne/"
            target="_blank"
            rel="noopener noreferrer"
            className="transition hover:text-foreground"
          >
            LinkedIn
          </a>
          <Link href="/bio" className="transition hover:text-foreground">
            Bio
          </Link>
        </div>
      </div>
    </footer>
  )
}
