'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { ExternalLink, Layers, Briefcase, Atom, Activity, BookOpen, User } from 'lucide-react'
import { INITIAL_PROJECTS, INITIAL_EXPERIENCES, INITIAL_PUBLICATIONS } from '@/lib/portfolio-data'

interface CommandMenuProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CommandMenu({ open, onOpenChange }: CommandMenuProps) {
  const router = useRouter()

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        onOpenChange(!open)
      }
    }
    document.addEventListener('keydown', down)
    return () => document.removeEventListener('keydown', down)
  }, [open, onOpenChange])

  const jump = (href: string, external = false) => {
    onOpenChange(false)
    if (external) {
      window.open(href, '_blank', 'noopener,noreferrer')
    } else {
      router.push(href)
    }
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Jump to a live app, experience, Qiskit PR, or section..." />
      <CommandList>
        <CommandEmpty>No matching system or record found.</CommandEmpty>

        <CommandGroup heading="Sections">
          <CommandItem onSelect={() => jump('/#projects')}>
            <Layers className="mr-2 h-4 w-4 text-primary" /> Products &amp; Shipped Systems
          </CommandItem>
          <CommandItem onSelect={() => jump('/#benchmarks')}>
            <Activity className="mr-2 h-4 w-4 text-emerald-500" /> Live Telemetry &amp; Benchmarks
          </CommandItem>
          <CommandItem onSelect={() => jump('/#professional')}>
            <Briefcase className="mr-2 h-4 w-4 text-primary" /> Professional Engineering Career
          </CommandItem>
          <CommandItem onSelect={() => jump('/#research')}>
            <Atom className="mr-2 h-4 w-4 text-primary" /> Quantum Research &amp; Open Source
          </CommandItem>
          <CommandItem onSelect={() => jump('/bio')}>
            <User className="mr-2 h-4 w-4 text-muted-foreground" /> Complete Biography
          </CommandItem>
          <CommandItem onSelect={() => jump('/blogs')}>
            <BookOpen className="mr-2 h-4 w-4 text-muted-foreground" /> Engineering &amp; Research Blogs
          </CommandItem>
        </CommandGroup>

        <CommandGroup heading="Live Production Apps">
          {INITIAL_PROJECTS.filter((p) => p.is_live && p.live_url).map((p) => (
            <CommandItem key={p.slug} onSelect={() => jump(p.live_url!, true)}>
              <ExternalLink className="mr-2 h-3.5 w-3.5 text-emerald-500" />
              <span>{p.title}</span>
              <span className="ml-auto font-mono text-[11px] text-muted-foreground">
                {p.live_url?.replace('https://', '')}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandGroup heading="Roles & Research">
          {INITIAL_EXPERIENCES.slice(0, 5).map((e) => (
            <CommandItem key={e.slug} onSelect={() => jump('/#professional')}>
              <Briefcase className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
              <span>{e.company} — {e.title}</span>
            </CommandItem>
          ))}
          {INITIAL_PUBLICATIONS.filter((pub) => pub.link).slice(0, 4).map((pub) => (
            <CommandItem key={pub.slug} onSelect={() => jump(pub.link!, true)}>
              <Atom className="mr-2 h-3.5 w-3.5 text-primary" />
              <span className="truncate">{pub.title}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
