'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAtomValue, useSetAtom } from 'jotai'
import { Menu, X, Search, Github, LogOut, Shield } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/theme-toggle'
import { CommandMenu } from '@/components/portfolio/command-menu'
import { clearAuthAtom, isAuthenticatedAtom, tokenAtom } from '@/lib/auth-atoms'
import { logout } from '@/lib/auth'

const NAV_LINKS = [
  { label: 'Work', href: '/#work' },
  { label: 'Career', href: '/#career' },
  { label: 'Quantum', href: '/#research' },
  { label: 'Writing', href: '/blogs' },
  { label: 'Bio', href: '/bio' },
]

export function SiteHeader() {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const isAuthenticated = useAtomValue(isAuthenticatedAtom)
  const token = useAtomValue(tokenAtom)
  const clearAuth = useSetAtom(clearAuthAtom)

  if (pathname === '/' || pathname === '/bio' || pathname.startsWith('/blogs')) return null

  const handleLogout = async () => {
    if (token) {
      await logout(token).catch(() => null)
    }
    clearAuth()
    setMobileOpen(false)
  }

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground">
            <span>Souala Elhoussine</span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="hidden h-8 items-center gap-1.5 rounded-md border border-border/80 bg-secondary/50 px-2.5 text-xs text-muted-foreground transition hover:text-foreground sm:inline-flex"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Search</span>
              <kbd aria-hidden="true" className="font-mono text-[11px]">⌘K</kbd>
            </button>

            <a
              href="https://github.com/elhoceyne"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub profile"
              className="hidden h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition hover:bg-secondary hover:text-foreground sm:inline-flex"
            >
              <Github className="h-4 w-4" aria-hidden="true" />
            </a>

            <ThemeToggle />

            {isAuthenticated && (
              <>
                <Link href="/admin/portfolio">
                  <Button variant="outline" size="sm" className="hidden h-8 sm:inline-flex">
                    <Shield className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Admin
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  aria-label="Log out"
                  className="hidden h-8 w-8 sm:inline-flex"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </Button>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border text-foreground md:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-border bg-background px-4 py-3 md:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md px-3 py-2 text-sm text-foreground hover:bg-secondary"
                >
                  {item.label}
                </Link>
              ))}
              {isAuthenticated && (
                <Link
                  href="/admin/portfolio"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary"
                >
                  Admin
                </Link>
              )}
            </nav>
          </div>
        )}
      </header>

      <CommandMenu open={commandOpen} onOpenChange={setCommandOpen} />
    </>
  )
}
