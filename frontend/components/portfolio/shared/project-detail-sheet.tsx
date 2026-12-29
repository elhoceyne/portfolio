'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { ExternalLink, Github, Activity, CheckCircle2, Network, Film } from 'lucide-react'
import type { ProjectData } from '@/lib/api'
import { cn } from '@/lib/utils'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { E2EVideoStage } from '@/components/portfolio/shared/e2e-video-stage'
import { SystemArchitectureDiagram } from '@/components/portfolio/shared/system-architecture-diagram'
import type { EditionId, ProjectInspectTab } from '@/components/portfolio/shared/types'

interface ProjectDetailSheetProps {
  project: ProjectData | null
  open: boolean
  initialTab?: ProjectInspectTab
  onOpenChange: (open: boolean) => void
  warmLatencyMs?: number
  themeStyle?: CSSProperties
  colorScheme?: 'light' | 'dark'
  edition?: EditionId | 'hub'
}

export function ProjectDetailSheet({
  project,
  open,
  initialTab = 'architecture',
  onOpenChange,
  warmLatencyMs,
  themeStyle,
  colorScheme,
  edition = 'solenne-glacier',
}: ProjectDetailSheetProps) {
  const [activeTab, setActiveTab] = useState<ProjectInspectTab>(initialTab)

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab)
    }
  }, [open, initialTab, project?.id])

  if (!project) return null

  const liveUrl = project.live_url || (project.is_live ? project.link : null)

  const isFlip = edition === 'flip-tile-wall'
  const isSwiss = edition === 'swiss-vermilion'
  const isGamepad = edition === 'gamepad-console'
  const isTable = edition === 'table-workbench'
  const isLightTable = edition === 'light-table-canvas'
  const isVoxel = edition === 'geminisland-voxel'
  const isWashi = edition === 'washi-kanji'
  const isYoru = edition === 'yoru-kanji'
  const isPlain = edition === 'plain-minimal'

  const isSharp = isSwiss || isFlip || isTable || isPlain

  const contentChrome = cn(
    'w-full overflow-y-auto p-5 sm:max-w-3xl sm:p-6 lg:max-w-4xl',
    colorScheme === 'dark' ? 'dark' : colorScheme === 'light' ? 'light' : '',
    isFlip && 'rounded-none border-l-4 border-[#111111] bg-[#F2EFE6] text-[#111111]',
    isSwiss && 'rounded-none border-l-2 border-[#111111] bg-[#F7F6F2] text-[#111111]',
    isGamepad && 'border-l-4 border-[#2C3545] bg-[#0B1017] text-[#F1F5F9]',
    isTable && 'rounded-none border-l-2 border-[#CBD5E1] bg-white text-[#0F172A]',
    isLightTable && 'border-l-2 border-[#38BDF8]/60 bg-[#0F1722] text-[#E2E8F0]',
    isVoxel && 'border-l-4 border-[#2E7D32] bg-[#FAFDFB] text-[#182218]',
    isWashi && 'border-l-2 border-[#D9D1C1] bg-[#F6F3EC] text-[#151413]',
    isYoru && 'border-l-2 border-[#D9AE5F]/50 bg-[#0A101F] text-[#F5F2EB]',
    isPlain && 'rounded-none border-l border-[#D4D4D4] bg-[#FFFFFF] font-sans text-[#111111] shadow-none',
  )

  const headerWrapperClass = cn(
    'relative p-0 pr-10',
    isFlip && 'border-2 border-[#111111] bg-[#FFE14D] p-4 pr-10 shadow-[4px_4px_0_#111111]',
    isSwiss && 'border-b-2 border-[#111111] pb-4 pr-10',
    isGamepad && 'rounded-xl border-2 border-[#2C3545] bg-[#101824] p-4 pr-10 shadow-inner',
    isTable && 'border border-[#CBD5E1] bg-[#F5F7FA] p-4 pr-10',
    isLightTable && 'border border-[#38BDF8]/40 bg-[#121C28]/95 p-4 pr-10',
    isVoxel && 'rounded-xl border-2 border-[#2E7D32]/35 bg-white p-4 pr-10 shadow-[0_4px_0_rgba(46,125,50,0.16)]',
    isWashi && 'border-y border-[#D9D1C1] bg-[#FDFBF7] px-4 py-4 pr-10',
    isYoru && 'border-y border-[#D9AE5F]/40 bg-[#111A30] px-4 py-4 pr-10',
    isPlain && 'border-b border-[#D4D4D4] bg-[#FFFFFF] pb-4 pr-10',
  )

  const primaryCtaClass = cn(
    'inline-flex h-9 items-center gap-1.5 px-4 text-xs font-semibold transition',
    isFlip
      ? 'rounded-none border-2 border-[#111111] bg-[#FF5429] text-[#111111] shadow-[3px_3px_0_#111111] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_#111111]'
      : isSwiss
        ? 'rounded-none border border-[#111111] bg-[#C9331D] text-white uppercase tracking-wider hover:opacity-90'
        : isGamepad
          ? 'rounded-lg border border-[#38F28D] bg-[#38F28D] font-mono text-[#09110D] hover:brightness-110'
          : isTable
            ? 'rounded-none border border-[#1D4ED8] bg-[#1D4ED8] font-mono text-white hover:bg-[#1E40AF]'
            : isLightTable
              ? 'rounded-md border border-[#38BDF8] bg-[#38BDF8]/15 font-mono text-[#38BDF8] hover:bg-[#38BDF8]/25'
              : isVoxel
                ? 'rounded-lg border-2 border-[#1B5E20] bg-[#2E7D32] text-white shadow-[0_3px_0_#1B5E20] hover:brightness-105'
                : isPlain
                  ? 'rounded-none border border-[#0055CC] bg-[#FFFFFF] font-mono text-[#0055CC] underline underline-offset-2 hover:bg-[#F5F5F5] hover:text-[#003388]'
                  : 'rounded-md bg-primary text-primary-foreground hover:opacity-90',
  )

  const secondaryCtaClass = cn(
    'inline-flex h-9 items-center gap-1.5 px-4 text-xs font-medium transition',
    isFlip
      ? 'rounded-none border-2 border-[#111111] bg-white text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#FF9CE3]'
      : isSwiss
        ? 'rounded-none border border-[#111111] bg-white text-[#111111] uppercase tracking-wider hover:bg-[#ECEAE3]'
        : isGamepad
          ? 'rounded-lg border border-[#2C3545] bg-[#162030] font-mono text-[#E2E8F0] hover:border-[#38F28D]/60'
          : isTable
            ? 'rounded-none border border-[#CBD5E1] bg-white font-mono text-[#0F172A] hover:bg-[#F5F7FA]'
            : isLightTable
              ? 'rounded-md border border-[#26374B] bg-[#151F2B] font-mono text-[#E2E8F0] hover:border-[#38BDF8]/60'
              : isVoxel
                ? 'rounded-lg border-2 border-[#2E7D32]/35 bg-[#DCF0E2]/70 text-[#182218] shadow-[0_3px_0_rgba(46,125,50,0.18)] hover:bg-[#DCF0E2]'
                : isPlain
                  ? 'rounded-none border border-[#D4D4D4] bg-[#FFFFFF] font-mono text-[#111111] hover:bg-[#F5F5F5]'
                  : 'rounded-md border border-border bg-secondary text-foreground hover:bg-muted',
  )

  const statusPillClass = cn(
    'inline-flex items-center gap-1 px-2.5 py-0.5 font-mono text-xs font-medium',
    isFlip
      ? 'rounded-none border-2 border-[#111111] bg-[#38D878] text-[#111111]'
      : isSwiss
        ? 'rounded-none bg-[#C9331D] text-white'
        : isGamepad
          ? 'rounded border border-[#38F28D]/50 bg-[#38F28D]/15 text-[#38F28D]'
          : isTable
            ? 'rounded-none border border-[#1D4ED8]/30 bg-[#EFF6FF] text-[#1D4ED8]'
            : isLightTable
              ? 'rounded border border-[#38BDF8]/50 bg-[#38BDF8]/12 text-[#38BDF8]'
              : isVoxel
                ? 'rounded-md border border-[#2E7D32]/40 bg-[#DCF0E2] text-[#1B5E20]'
                : isPlain
                  ? 'rounded-none border border-[#D4D4D4] bg-[#F5F5F5] text-[#111111]'
                  : 'rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  )

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        style={themeStyle}
        className={contentChrome}
      >
        <SheetHeader className={headerWrapperClass}>
          {/* Light-Table Corner Registration Crosshairs */}
          {isLightTable && (
            <>
              <span aria-hidden="true" className="pointer-events-none absolute top-1 left-1.5 font-mono text-[10px] leading-none text-[#38BDF8]/75">+</span>
              <span aria-hidden="true" className="pointer-events-none absolute top-1 right-1.5 font-mono text-[10px] leading-none text-[#38BDF8]/75">+</span>
              <span aria-hidden="true" className="pointer-events-none absolute bottom-1 left-1.5 font-mono text-[10px] leading-none text-[#38BDF8]/75">+</span>
              <span aria-hidden="true" className="pointer-events-none absolute right-1.5 bottom-1 font-mono text-[10px] leading-none text-[#38BDF8]/75">+</span>
            </>
          )}

          {/* Edition-Specific Structural Top Chrome Bar */}
          {isGamepad && (
            <div className="mb-2 flex items-center justify-between gap-2 border-b border-[#2C3545] pb-2 font-mono text-[11px] tracking-wider text-[#38F28D]">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#38F28D] shadow-[0_0_8px_#38F28D]" aria-hidden="true" />
                CARTRIDGE INSPECTOR · [ESC: B-BACK]
              </span>
              <span className="text-[#94A3B8]">SLOT-A</span>
            </div>
          )}

          {isTable && (
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-[#CBD5E1] pb-2 font-mono text-[11px]">
              <span className="inline-flex items-center gap-1.5">
                <span className="border border-[#CBD5E1] bg-white px-1.5 py-0.5 font-bold text-[#1D4ED8]">
                  RECORD :: A1..F1
                </span>
                <span className="text-[#475569]">fx =INSPECT(&quot;{project.slug ?? project.id}&quot;)</span>
              </span>
              <span className="text-[#64748B]">SHEET: SYSTEMS</span>
            </div>
          )}

          {isLightTable && (
            <div className="mb-2 flex items-center justify-between gap-2 border-b border-[#26374B] pb-2 font-mono text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-[#38BDF8]">
                <span className="border border-[#38BDF8]/50 bg-[#38BDF8]/10 px-1.5 py-0.5">
                  SPEC-PLATE
                </span>
                <span className="text-[#8CA2B8]">// {(project.slug ?? project.title).toUpperCase()}</span>
              </span>
              <span className="text-[#F59E0B]">REV-26</span>
            </div>
          )}

          {isFlip && (
            <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase tracking-widest text-[#111111]">
              <span className="border border-[#111111] bg-[#FF9CE3] px-2 py-0.5">
                TILE SPEC // DOSSIER
              </span>
              <span>POP-BAUHAUS</span>
            </div>
          )}

          {isSwiss && (
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="bg-[#C9331D] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-white">
                ZURICH SPEC · 05
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#4A4A46]">
                {project.slug}
              </span>
            </div>
          )}

          {isVoxel && (
            <div className="mb-2 flex items-center justify-between gap-2 border-b border-[#B8D8C2] pb-2">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#2E7D32]">
                <span className="inline-grid grid-cols-2 gap-0.5" aria-hidden="true">
                  <span className="h-2 w-2 bg-[#7BC950]" />
                  <span className="h-2 w-2 bg-[#2E7D32]" />
                  <span className="h-2 w-2 bg-[#2E7D32]" />
                  <span className="h-2 w-2 bg-[#F4E7C5] ring-1 ring-[#2E7D32]/40" />
                </span>
                VOXEL LANDMARK PLAQUE
              </span>
              <span className="rounded bg-[#DCF0E2] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1B5E20]">
                CHUNK ACTIVE
              </span>
            </div>
          )}

          {(isWashi || isYoru) && (
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className={cn(
                    'inline-flex h-8 w-8 items-center justify-center border-2 font-kanji text-base font-bold leading-none',
                    isWashi
                      ? 'border-[#A42A22] bg-[#A42A22]/8 text-[#A42A22]'
                      : 'border-[#D9AE5F] bg-[#D9AE5F]/12 text-[#D9AE5F]',
                  )}
                >
                  構
                </span>
                <span
                  className={cn(
                    'font-mono text-[10px] uppercase tracking-[0.2em]',
                    isWashi ? 'text-[#57534E]' : 'text-[#D9AE5F]',
                  )}
                >
                  {isWashi ? 'WASHI ARCHIVE · STRUCTURE' : 'YORU LACQUER · ARCHITECTURE'}
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <SheetTitle
              className={cn(
                'text-xl font-semibold tracking-tight sm:text-2xl',
                isFlip && 'font-display font-bold uppercase tracking-[-0.03em] text-[#111111]',
                isSwiss && 'font-display font-bold uppercase tracking-[-0.03em] text-[#111111]',
                isGamepad && 'font-mono uppercase tracking-[-0.02em] text-[#F1F5F9]',
                isTable && 'font-mono font-semibold text-[#0F172A]',
                isLightTable && 'font-display text-[#E2E8F0]',
                isVoxel && 'font-display font-bold text-[#182218]',
                (isWashi || isYoru) && 'font-editorial font-normal',
                isPlain && 'font-sans font-bold tracking-tight text-[#111111]',
              )}
            >
              {project.title}
            </SheetTitle>
            {warmLatencyMs ? (
              <span className={statusPillClass}>
                <Activity className="h-3 w-3" aria-hidden="true" />
                {warmLatencyMs} ms
              </span>
            ) : project.is_live ? (
              <span className={statusPillClass}>Live</span>
            ) : null}
          </div>
          {project.tagline && (
            <SheetDescription
              className={cn(
                'text-sm leading-relaxed',
                isFlip && 'font-medium text-[#111111]/85',
                isGamepad && 'font-mono text-xs text-[#94A3B8]',
                isLightTable && 'text-[#8CA2B8]',
              )}
            >
              {project.tagline}
            </SheetDescription>
          )}
        </SheetHeader>

        <div className="mt-4 flex flex-wrap gap-2">
          {liveUrl && (
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={primaryCtaClass}
            >
              <span>{isGamepad ? 'LAUNCH APP [A]' : 'Visit live app'}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
          {project.repo_url && (
            <a
              href={project.repo_url}
              target="_blank"
              rel="noopener noreferrer"
              className={secondaryCtaClass}
            >
              <Github className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isGamepad ? 'SOURCE [X]' : 'Source code'}</span>
            </a>
          )}
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as ProjectInspectTab)}
          className="mt-5"
        >
          <TabsList
            className={cn(
              'w-full',
              isSharp && 'rounded-none',
              isFlip && 'border-2 border-[#111111] bg-white p-1 shadow-[3px_3px_0_#111111]',
              isSwiss && 'border border-[#111111] bg-[#ECEAE3]',
              isGamepad && 'border border-[#2C3545] bg-[#101824] font-mono',
              isTable && 'border border-[#CBD5E1] bg-[#F5F7FA] font-mono',
              isLightTable && 'border border-[#26374B] bg-[#121C28] font-mono',
              isVoxel && 'border-2 border-[#2E7D32]/30 bg-[#DCF0E2]/70',
              isPlain && 'border border-[#D4D4D4] bg-[#F5F5F5] p-0.5 font-mono',
            )}
          >
            <TabsTrigger
              value="architecture"
              className={cn(
                'flex-1 gap-1.5',
                isSharp && 'rounded-none',
                isFlip && 'font-display font-bold uppercase data-[state=active]:bg-[#FFE14D] data-[state=active]:text-[#111111]',
                isGamepad && 'data-[state=active]:bg-[#38F28D] data-[state=active]:text-[#09110D]',
                isLightTable && 'data-[state=active]:bg-[#38BDF8]/20 data-[state=active]:text-[#38BDF8]',
                isPlain && 'text-[#4B5563] data-[state=active]:bg-[#FFFFFF] data-[state=active]:text-[#111111] data-[state=active]:shadow-none',
              )}
            >
              <Network className="h-3.5 w-3.5" aria-hidden="true" />
              <span>System Architecture</span>
            </TabsTrigger>
            <TabsTrigger
              value="overview"
              className={cn(
                'flex-1 gap-1.5',
                isSharp && 'rounded-none',
                isFlip && 'font-display font-bold uppercase data-[state=active]:bg-[#FF9CE3] data-[state=active]:text-[#111111]',
                isGamepad && 'data-[state=active]:bg-[#38F28D] data-[state=active]:text-[#09110D]',
                isLightTable && 'data-[state=active]:bg-[#38BDF8]/20 data-[state=active]:text-[#38BDF8]',
                isPlain && 'text-[#4B5563] data-[state=active]:bg-[#FFFFFF] data-[state=active]:text-[#111111] data-[state=active]:shadow-none',
              )}
            >
              <Film className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Walkthrough &amp; Proof</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="architecture" className="mt-4 space-y-4">
            <div
              className={cn(
                'relative overflow-hidden border border-border',
                isSharp ? 'rounded-none' : 'rounded-xl',
                isFlip && 'border-2 border-[#111111] shadow-[4px_4px_0_#111111]',
                isSwiss && 'border-[#111111]',
                isGamepad && 'border-2 border-[#2C3545] bg-[#101824]',
                isTable && 'border-[#CBD5E1] bg-white',
                isLightTable && 'border-[#38BDF8]/40 bg-[#121C28]',
                isVoxel && 'border-2 border-[#2E7D32]/35 shadow-[0_4px_0_rgba(46,125,50,0.16)]',
                isPlain && 'border-[#D4D4D4] bg-[#FFFFFF]',
              )}
            >
              <SystemArchitectureDiagram
                slug={project.slug}
                title={project.title}
                architectureSummary={project.architecture_summary}
                edition={edition}
              />
            </div>

            {project.tech && project.tech.length > 0 && (
              <div
                className={cn(
                  isTable && 'border border-[#CBD5E1] bg-[#F5F7FA] p-3',
                  isFlip && 'border-2 border-[#111111] bg-white p-3.5 shadow-[4px_4px_0_#111111]',
                  isGamepad && 'rounded-xl border border-[#2C3545] bg-[#101824] p-3.5',
                  isLightTable && 'border border-[#26374B] bg-[#121C28]/90 p-3.5',
                )}
              >
                <p
                  className={cn(
                    'mb-2 text-xs font-medium text-muted-foreground',
                    isFlip && 'font-display font-bold uppercase text-[#111111]',
                    isSwiss && 'font-mono uppercase tracking-wider text-[#111111]',
                    isGamepad && 'font-mono uppercase text-[#38F28D]',
                    isTable && 'font-mono uppercase text-[#1D4ED8]',
                    isLightTable && 'font-mono uppercase text-[#38BDF8]',
                  )}
                >
                  {isTable ? 'CELL B2 :: CORE_STACK' : isGamepad ? '// CORE_STACK_MODULES' : 'Core Stack'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {project.tech.map((item) => (
                    <span
                      key={item}
                      className={cn(
                        'border border-border bg-secondary/60 px-2.5 py-1 font-mono text-xs text-foreground',
                        isSharp ? 'rounded-none' : 'rounded-md',
                        isFlip && 'border-[#111111] bg-[#F2EFE6] font-semibold text-[#111111]',
                        isSwiss && 'border-[#111111] bg-white text-[#111111]',
                        isGamepad && 'border-[#38F28D]/35 bg-[#0B1017] text-[#38F28D]',
                        isTable && 'border-[#CBD5E1] bg-white text-[#0F172A]',
                        isLightTable && 'border-[#38BDF8]/35 bg-[#0F1722] text-[#E2E8F0]',
                        isVoxel && 'border-[#2E7D32]/35 bg-[#DCF0E2]/70 text-[#182218]',
                        isPlain && 'border-[#D4D4D4] bg-[#FFFFFF] text-[#111111]',
                      )}
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="overview" className="mt-4 space-y-4">
            <E2EVideoStage
              project={project}
              active={open && activeTab === 'overview'}
              priority
              compact
              edition={edition}
              allowArchitectureToggle={false}
            />

            {project.description && (
              <p
                className={cn(
                  'text-sm leading-relaxed text-muted-foreground',
                  isFlip && 'border-2 border-[#111111] bg-white p-4 text-[#111111] shadow-[3px_3px_0_#111111]',
                  isTable && 'border border-[#CBD5E1] bg-[#F5F7FA] p-3 font-mono text-xs text-[#0F172A]',
                  isGamepad && 'rounded-lg border border-[#2C3545] bg-[#101824] p-3.5 text-[#CBD5E1]',
                  isLightTable && 'border border-[#26374B] bg-[#121C28]/85 p-3.5 text-[#CBD5E1]',
                  isPlain && 'border border-[#D4D4D4] bg-[#FFFFFF] p-3.5 text-[#222222]',
                )}
              >
                {project.description}
              </p>
            )}

            {project.metrics && project.metrics.length > 0 && (
              <div
                className={cn(
                  isTable
                    ? 'grid grid-cols-1 border border-[#CBD5E1] bg-white sm:grid-cols-3'
                    : 'grid grid-cols-1 gap-2.5 sm:grid-cols-3',
                )}
              >
                {project.metrics.map((metric, idx) => (
                  <div
                    key={`${metric.label}-${idx}`}
                    className={cn(
                      'border border-border/80 bg-secondary/40 p-3',
                      isSharp ? 'rounded-none' : 'rounded-lg',
                      isFlip && 'border-2 border-[#111111] bg-white shadow-[3px_3px_0_#111111]',
                      isSwiss && 'border-[#111111] bg-white',
                      isGamepad && 'border-[#2C3545] bg-[#101824]',
                      isTable && 'border-0 border-b border-r border-[#CBD5E1] bg-white last:border-r-0',
                      isLightTable && 'border-[#26374B] bg-[#121C28]/90',
                      isVoxel && 'border-2 border-[#2E7D32]/30 bg-white shadow-[0_3px_0_rgba(46,125,50,0.16)]',
                      isPlain && 'border-[#D4D4D4] bg-[#FFFFFF]',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className={cn(isTable && 'font-mono text-[11px] text-[#475569]')}>
                        {isTable ? `C${idx + 1} · ${metric.label}` : metric.label}
                      </span>
                      {metric.verified && (
                        <CheckCircle2
                          className={cn(
                            'h-3.5 w-3.5',
                            isGamepad
                              ? 'text-[#38F28D]'
                              : isLightTable
                                ? 'text-[#38BDF8]'
                                : 'text-emerald-600 dark:text-emerald-400',
                          )}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div
                      className={cn(
                        'mt-1 font-mono text-base font-semibold text-foreground',
                        isGamepad && 'text-[#38F28D]',
                        isLightTable && 'text-[#38BDF8]',
                      )}
                    >
                      {metric.value}
                      {metric.unit ? (
                        <span className="ml-1 text-xs font-normal text-muted-foreground">
                          {metric.unit}
                        </span>
                      ) : null}
                    </div>
                    {metric.detail && (
                      <p className="mt-0.5 text-xs text-muted-foreground">{metric.detail}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}
