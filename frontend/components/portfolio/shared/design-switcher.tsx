'use client'

import { Activity } from 'lucide-react'
import type { DesignId } from '@/components/portfolio/shared/types'
import { cn } from '@/lib/utils'

interface DesignSwitcherProps {
  active: DesignId
  onChange: (id: DesignId) => void
  onOpenBenchmarks: () => void
}

const DESIGNS: Array<{ id: DesignId; label: string; glyph?: string }> = [
  { id: 'monozukuri', label: 'Tokyo', glyph: '匠' },
  { id: 'cinema', label: 'Cinema' },
  { id: 'spatial', label: 'Spatial' },
  { id: 'kinetic', label: 'Blueprint' },
]

export function DesignSwitcher({ active, onChange, onOpenBenchmarks }: DesignSwitcherProps) {
  return (
    <div
      role="region"
      aria-label="Design style switcher"
      className="fixed bottom-4 left-1/2 z-40 flex max-w-[calc(100vw-1rem)] -translate-x-1/2 items-center gap-0.5 rounded-full border border-border/90 bg-background/95 p-1 shadow-xl backdrop-blur-md sm:gap-1 sm:p-1.5"
    >
      {DESIGNS.map((item) => {
        const isActive = active === item.id
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            aria-pressed={isActive}
            className={cn(
              'inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition-colors sm:gap-1.5 sm:px-3 sm:text-xs',
              isActive
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
            )}
          >
            {item.glyph && (
              <span className="font-kanji text-[12px] leading-none sm:text-[13px]" aria-hidden="true">
                {item.glyph}
              </span>
            )}
            <span>{item.label}</span>
          </button>
        )
      })}

      <span className="mx-0.5 h-4 w-px shrink-0 bg-border" aria-hidden="true" />

      <button
        type="button"
        onClick={onOpenBenchmarks}
        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 font-mono text-[11px] font-medium text-emerald-700 transition-colors hover:bg-secondary dark:text-emerald-400 sm:gap-1.5 sm:px-3 sm:text-xs"
      >
        <Activity className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">75ms Live</span>
        <span className="sm:hidden">Live</span>
      </button>
    </div>
  )
}
