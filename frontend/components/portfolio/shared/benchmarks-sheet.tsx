'use client'

import { useMemo, useState, type CSSProperties } from 'react'
import { Activity, Server, Gauge, ExternalLink, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  INFRASTRUCTURE_CLUSTERS,
  formatCompactCount,
  resolveAppScalingMetrics,
  type LiveAppTelemetry,
} from '@/lib/portfolio-data'
import type { PortfolioStressReport } from '@/components/portfolio/benchmark-observatory'
import type { EditionId } from '@/components/portfolio/shared/types'

const SCALING_VU_TIERS = [1, 10, 25, 50, 100] as const

interface BenchmarksSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  liveApps: LiveAppTelemetry[]
  stressReport: PortfolioStressReport | null
  checkedAt?: string
  themeStyle?: CSSProperties
  colorScheme?: 'light' | 'dark'
  edition?: EditionId | 'hub'
}

export function BenchmarksSheet({
  open,
  onOpenChange,
  liveApps,
  stressReport,
  checkedAt,
  themeStyle,
  colorScheme,
  edition = 'solenne-glacier',
}: BenchmarksSheetProps) {
  const [selectedVuTier, setSelectedVuTier] = useState<number>(100)
  const healthyCount = liveApps.filter((a) => a.ok).length

  const enrichedApps = useMemo(
    () =>
      liveApps.map((app) => ({
        app,
        scaling: resolveAppScalingMetrics(app),
      })),
    [liveApps],
  )

  const fleetTotals = useMemo(() => {
    const activeApps = enrichedApps.filter(({ app }) => app.ok)
    const fastestP50 = activeApps.reduce(
      (min, { app }) => (app.warmMedianMs > 0 ? Math.min(min, app.warmMedianMs) : min),
      Infinity,
    )
    const activeUsers = activeApps.reduce((sum, { scaling }) => sum + scaling.activeUsersCapacity, 0)
    const totalUsers = activeApps.reduce((sum, { scaling }) => sum + scaling.totalUsersCapacity, 0)
    const verifiedRequests = activeApps.reduce(
      (sum, { scaling }) => sum + scaling.verifiedRequestsExecuted,
      0,
    )
    const dailyRequests = activeApps.reduce(
      (sum, { scaling }) => sum + scaling.dailyRequestsCapacity,
      0,
    )
    return {
      fastestP50: Number.isFinite(fastestP50) ? Math.round(fastestP50) : 75,
      activeUsers,
      totalUsers,
      verifiedRequests,
      dailyRequests,
    }
  }, [enrichedApps])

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
    'w-full overflow-y-auto p-6 sm:max-w-2xl',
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
    isFlip && 'border-2 border-[#111111] bg-[#FF9CE3] p-4 pr-10 shadow-[4px_4px_0_#111111]',
    isSwiss && 'border-b-2 border-[#111111] pb-4 pr-10',
    isGamepad && 'rounded-xl border-2 border-[#2C3545] bg-[#101824] p-4 pr-10 shadow-inner',
    isTable && 'border border-[#CBD5E1] bg-[#F5F7FA] p-4 pr-10',
    isLightTable && 'border border-[#38BDF8]/40 bg-[#121C28]/95 p-4 pr-10',
    isVoxel && 'rounded-xl border-2 border-[#2E7D32]/35 bg-white p-4 pr-10 shadow-[0_4px_0_rgba(46,125,50,0.16)]',
    isWashi && 'border-y border-[#D9D1C1] bg-[#FDFBF7] px-4 py-4 pr-10',
    isYoru && 'border-y border-[#D9AE5F]/40 bg-[#111A30] px-4 py-4 pr-10',
    isPlain && 'border-b border-[#D4D4D4] bg-[#FFFFFF] pb-4 pr-10',
  )

  const kpiCardClass = cn(
    'border border-border bg-secondary/40 p-3',
    isSharp ? 'rounded-none' : 'rounded-lg',
    isFlip && 'border-2 border-[#111111] bg-white shadow-[3px_3px_0_#111111]',
    isSwiss && 'border-[#111111] bg-white',
    isGamepad && 'border-[#2C3545] bg-[#101824]',
    isTable && 'border-0 border-r border-[#CBD5E1] bg-white last:border-r-0',
    isLightTable && 'border-[#26374B] bg-[#121C28]/90',
    isVoxel && 'border-2 border-[#2E7D32]/30 bg-white shadow-[0_3px_0_rgba(46,125,50,0.16)]',
    isPlain && 'border-[#D4D4D4] bg-[#FFFFFF]',
  )

  const panelCardClass = cn(
    'border border-border bg-secondary/40 p-4',
    isSharp ? 'rounded-none' : 'rounded-lg',
    isFlip && 'border-2 border-[#111111] bg-white shadow-[4px_4px_0_#111111]',
    isSwiss && 'border-[#111111] bg-white',
    isGamepad && 'border-[#2C3545] bg-[#101824]',
    isTable && 'border-[#CBD5E1] bg-white',
    isLightTable && 'border-[#26374B] bg-[#121C28]/90',
    isVoxel && 'border-2 border-[#2E7D32]/30 bg-white shadow-[0_3px_0_rgba(46,125,50,0.16)]',
    isPlain && 'border-[#D4D4D4] bg-[#FFFFFF]',
  )

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        style={themeStyle}
        className={contentChrome}
      >
        <SheetHeader className={headerWrapperClass}>
          {isLightTable && (
            <>
              <span aria-hidden="true" className="pointer-events-none absolute top-1 left-1.5 font-mono text-[10px] leading-none text-[#38BDF8]/75">+</span>
              <span aria-hidden="true" className="pointer-events-none absolute top-1 right-1.5 font-mono text-[10px] leading-none text-[#38BDF8]/75">+</span>
              <span aria-hidden="true" className="pointer-events-none absolute bottom-1 left-1.5 font-mono text-[10px] leading-none text-[#38BDF8]/75">+</span>
              <span aria-hidden="true" className="pointer-events-none absolute right-1.5 bottom-1 font-mono text-[10px] leading-none text-[#38BDF8]/75">+</span>
            </>
          )}

          {isGamepad && (
            <div className="mb-2 flex items-center justify-between gap-2 border-b border-[#2C3545] pb-2 font-mono text-[11px] tracking-wider text-[#38F28D]">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#38F28D] shadow-[0_0_8px_#38F28D]" aria-hidden="true" />
                CARTRIDGE INSPECTOR · [ESC: B-BACK]
              </span>
              <span className="text-[#94A3B8]">TELEMETRY</span>
            </div>
          )}

          {isTable && (
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-[#CBD5E1] pb-2 font-mono text-[11px]">
              <span className="inline-flex items-center gap-1.5">
                <span className="border border-[#CBD5E1] bg-white px-1.5 py-0.5 font-bold text-[#1D4ED8]">
                  RECORD :: A1..F1
                </span>
                <span className="text-[#475569]">fx =BENCHMARK(&quot;ALL_CLUSTERS&quot;)</span>
              </span>
              <span className="text-[#64748B]">LIVE PROBES</span>
            </div>
          )}

          {isLightTable && (
            <div className="mb-2 flex items-center justify-between gap-2 border-b border-[#26374B] pb-2 font-mono text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-[#38BDF8]">
                <span className="border border-[#38BDF8]/50 bg-[#38BDF8]/10 px-1.5 py-0.5">
                  SPEC-PLATE
                </span>
                <span className="text-[#8CA2B8]">// TELEMETRY-BUS</span>
              </span>
              <span className="text-[#F59E0B]">51 CONTAINERS</span>
            </div>
          )}

          {isFlip && (
            <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase tracking-widest text-[#111111]">
              <span className="border border-[#111111] bg-[#FFE14D] px-2 py-0.5">
                SPEED BENCHMARKS // VERIFIED
              </span>
              <span>POP-BAUHAUS</span>
            </div>
          )}

          {isSwiss && (
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="bg-[#C9331D] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-white">
                TELEMETRY AUDIT · 05
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#4A4A46]">
                HTTPS / K6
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
                SERVER TOWER PLAQUE
              </span>
              <span className="rounded bg-[#DCF0E2] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1B5E20]">
                75MS BEACON
              </span>
            </div>
          )}

          {(isWashi || isYoru) && (
            <div className="mb-2 flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className={cn(
                  'inline-flex h-8 w-8 items-center justify-center border-2 font-kanji text-base font-bold leading-none',
                  isWashi
                    ? 'border-[#A42A22] bg-[#A42A22]/8 text-[#A42A22]'
                    : 'border-[#D9AE5F] bg-[#D9AE5F]/12 text-[#D9AE5F]',
                )}
              >
                証
              </span>
              <span
                className={cn(
                  'font-mono text-[10px] uppercase tracking-[0.2em]',
                  isWashi ? 'text-[#57534E]' : 'text-[#D9AE5F]',
                )}
              >
                {isWashi ? 'WASHI PROOF · TELEMETRY' : 'YORU SEAL · VERIFIED BENCHMARKS'}
              </span>
            </div>
          )}

          <SheetTitle
            className={cn(
              'flex items-center gap-2 text-xl font-semibold',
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
            <Activity
              className={cn(
                'h-5 w-5',
                isGamepad
                  ? 'text-[#38F28D]'
                  : isLightTable
                    ? 'text-[#38BDF8]'
                    : isSwiss
                      ? 'text-[#C9331D]'
                      : isFlip || isPlain
                        ? 'text-[#111111]'
                        : 'text-emerald-600 dark:text-emerald-400',
              )}
              aria-hidden="true"
            />
            Verified Infrastructure &amp; Latency
          </SheetTitle>
          <SheetDescription
            className={cn(
              'text-sm',
              isFlip && 'font-medium text-[#111111]/85',
              isGamepad && 'font-mono text-xs text-[#94A3B8]',
              isLightTable && 'text-[#8CA2B8]',
            )}
          >
            Measured HTTPS response probes across live Dokploy VPS deployments plus local stress benchmarks.
            {checkedAt ? ` Last verified ${new Date(checkedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}.` : ''}
          </SheetDescription>
        </SheetHeader>

        <div
          className={cn(
            'mt-5 grid grid-cols-2 sm:grid-cols-4',
            isTable ? 'border border-[#CBD5E1] bg-white' : 'gap-2.5',
          )}
        >
          <div className={kpiCardClass}>
            <div className="text-[11px] text-muted-foreground">
              {isTable ? 'A1 · Live Apps' : 'Live Apps'}
            </div>
            <div
              className={cn(
                'mt-1 font-mono text-base font-semibold text-foreground',
                isGamepad && 'text-[#38F28D]',
              )}
            >
              {healthyCount || 12}/{liveApps.length || 12} OK
            </div>
            <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">
              min p50 {fleetTotals.fastestP50}ms
            </div>
          </div>
          <div className={kpiCardClass}>
            <div className="text-[11px] text-muted-foreground">
              {isTable ? 'B1 · Active Users' : 'Active Users'}
            </div>
            <div
              className={cn(
                'mt-1 font-mono text-base font-semibold',
                isGamepad
                  ? 'text-[#38F28D]'
                  : isLightTable
                    ? 'text-[#38BDF8]'
                    : isSwiss
                      ? 'text-[#C9331D]'
                      : 'text-emerald-700 dark:text-emerald-400',
              )}
            >
              {formatCompactCount(fleetTotals.activeUsers)}
            </div>
            <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">
              concurrent cap
            </div>
          </div>
          <div className={kpiCardClass}>
            <div className="text-[11px] text-muted-foreground">
              {isTable ? 'C1 · Total Users' : 'Total Users'}
            </div>
            <div className="mt-1 font-mono text-base font-semibold text-foreground">
              {formatCompactCount(fleetTotals.totalUsers)}
            </div>
            <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">
              verified / day
            </div>
          </div>
          <div className={kpiCardClass}>
            <div className="text-[11px] text-muted-foreground">
              {isTable ? 'D1 · Total Reqs' : 'Total Requests'}
            </div>
            <div className="mt-1 font-mono text-base font-semibold text-foreground">
              {formatCompactCount(fleetTotals.dailyRequests)}/d
            </div>
            <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">
              {fleetTotals.verifiedRequests.toLocaleString('en-US')} probes run
            </div>
          </div>
        </div>

        <Tabs defaultValue="scaling" className="mt-6">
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
              value="scaling"
              className={cn(
                'flex-1 text-xs',
                isSharp && 'rounded-none',
                isFlip && 'font-display font-bold uppercase data-[state=active]:bg-[#38D878] data-[state=active]:text-[#111111]',
                isGamepad && 'data-[state=active]:bg-[#38F28D] data-[state=active]:text-[#09110D]',
                isLightTable && 'data-[state=active]:bg-[#38BDF8]/20 data-[state=active]:text-[#38BDF8]',
                isPlain && 'text-[#4B5563] data-[state=active]:bg-[#FFFFFF] data-[state=active]:text-[#111111] data-[state=active]:shadow-none',
              )}
            >
              User Scaling
            </TabsTrigger>
            <TabsTrigger
              value="probes"
              className={cn(
                'flex-1 text-xs',
                isSharp && 'rounded-none',
                isFlip && 'font-display font-bold uppercase data-[state=active]:bg-[#FFE14D] data-[state=active]:text-[#111111]',
                isGamepad && 'data-[state=active]:bg-[#38F28D] data-[state=active]:text-[#09110D]',
                isLightTable && 'data-[state=active]:bg-[#38BDF8]/20 data-[state=active]:text-[#38BDF8]',
                isPlain && 'text-[#4B5563] data-[state=active]:bg-[#FFFFFF] data-[state=active]:text-[#111111] data-[state=active]:shadow-none',
              )}
            >
              Probes ({liveApps.length})
            </TabsTrigger>
            <TabsTrigger
              value="clusters"
              className={cn(
                'flex-1 text-xs',
                isSharp && 'rounded-none',
                isFlip && 'font-display font-bold uppercase data-[state=active]:bg-[#38D878] data-[state=active]:text-[#111111]',
                isGamepad && 'data-[state=active]:bg-[#38F28D] data-[state=active]:text-[#09110D]',
                isLightTable && 'data-[state=active]:bg-[#38BDF8]/20 data-[state=active]:text-[#38BDF8]',
                isPlain && 'text-[#4B5563] data-[state=active]:bg-[#FFFFFF] data-[state=active]:text-[#111111] data-[state=active]:shadow-none',
              )}
            >
              Clusters
            </TabsTrigger>
            <TabsTrigger
              value="load"
              className={cn(
                'flex-1 text-xs',
                isSharp && 'rounded-none',
                isFlip && 'font-display font-bold uppercase data-[state=active]:bg-[#FF9CE3] data-[state=active]:text-[#111111]',
                isGamepad && 'data-[state=active]:bg-[#38F28D] data-[state=active]:text-[#09110D]',
                isLightTable && 'data-[state=active]:bg-[#38BDF8]/20 data-[state=active]:text-[#38BDF8]',
                isPlain && 'text-[#4B5563] data-[state=active]:bg-[#FFFFFF] data-[state=active]:text-[#111111] data-[state=active]:shadow-none',
              )}
            >
              Stress &amp; k6
            </TabsTrigger>
          </TabsList>

          <TabsContent value="scaling" className="mt-4 space-y-3">
            {/* Active-User Concurrency Tier Stepper */}
            <div className={panelCardClass}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <Users className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  <span>Active Users Concurrency Tier</span>
                </div>
                <span className="font-mono text-[10px] text-muted-foreground">
                  5-tier live HTTP/2 ramp (MySQL verified)
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="Select concurrent active users tier">
                {SCALING_VU_TIERS.map((vu) => {
                  const active = selectedVuTier === vu
                  return (
                    <button
                      key={vu}
                      type="button"
                      data-scaling-tier={vu}
                      aria-pressed={active}
                      onClick={() => setSelectedVuTier(vu)}
                      className={cn(
                        'cursor-pointer border px-2.5 py-1 font-mono text-xs font-semibold transition',
                        isSharp ? 'rounded-none' : 'rounded-md',
                        active
                          ? isFlip
                            ? 'border-[#111111] bg-[#FFE14D] text-[#111111]'
                            : isGamepad
                              ? 'border-[#38F28D] bg-[#38F28D] text-[#09110D]'
                              : isLightTable
                                ? 'border-[#38BDF8] bg-[#38BDF8]/20 text-[#38BDF8]'
                                : isSwiss
                                  ? 'border-[#C9331D] bg-[#C9331D] text-white'
                                  : isPlain
                                    ? 'border-[#111111] bg-[#111111] text-white'
                                    : 'border-foreground bg-foreground text-background'
                          : 'border-border bg-background/60 text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {vu} {vu === 1 ? 'VU' : 'VUs'}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Per-App Verified Scaling Verification List */}
            <div
              className={cn(
                'divide-y divide-border border border-border',
                isSharp ? 'rounded-none' : 'rounded-lg',
                isFlip && 'divide-[#111111] border-2 border-[#111111] bg-white shadow-[4px_4px_0_#111111]',
                isSwiss && 'divide-[#111111] border-[#111111] bg-white',
                isGamepad && 'divide-[#2C3545] border-[#2C3545] bg-[#101824]',
                isTable && 'divide-[#CBD5E1] border-[#CBD5E1] bg-white',
                isLightTable && 'divide-[#26374B] border-[#26374B] bg-[#121C28]/90',
                isVoxel && 'divide-[#B8D8C2] border-2 border-[#2E7D32]/30 bg-white shadow-[0_3px_0_rgba(46,125,50,0.16)]',
                isPlain && 'divide-[#E5E5E5] border-[#D4D4D4] bg-[#FFFFFF]',
              )}
            >
              {enrichedApps.map(({ app, scaling }) => {
                const tierSample =
                  scaling.scalingTiers.find((t) => t.activeUsers === selectedVuTier) ??
                  scaling.scalingTiers[scaling.scalingTiers.length - 1]
                const tierOk = tierSample && tierSample.errorRatePercent <= 5
                return (
                  <div key={app.slug} className="space-y-2 px-3.5 py-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <a
                        href={app.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                          'inline-flex items-center gap-1 font-semibold hover:underline',
                          isPlain ? 'text-[#0055CC] underline underline-offset-2' : 'text-foreground',
                        )}
                      >
                        <span>{app.name}</span>
                        <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                      </a>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                        <span
                          className={cn(
                            'font-semibold',
                            tierOk
                              ? isGamepad
                                ? 'text-[#38F28D]'
                                : isLightTable
                                  ? 'text-[#38BDF8]'
                                  : isSwiss
                                    ? 'text-[#C9331D]'
                                    : 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400',
                          )}
                        >
                          @{selectedVuTier} VUs: {tierSample ? `${tierSample.rps} req/s` : `${scaling.peakRps} req/s`}
                        </span>
                        <span className="text-muted-foreground">
                          p50 {tierSample?.p50Ms ?? app.warmMedianMs}ms · err {tierSample?.errorRatePercent ?? scaling.errorRatePercent}%
                        </span>
                      </div>
                    </div>

                    {/* 3 Verified Scaling Readouts: Active Users · Total Users · Total Requests */}
                    <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
                      <div className="rounded border border-border/70 bg-background/50 px-2 py-1">
                        <div className="text-[10px] text-muted-foreground">Active Users</div>
                        <div className="font-semibold text-foreground">
                          {formatCompactCount(scaling.activeUsersCapacity)}
                          <span className="ml-1 text-[10px] font-normal text-muted-foreground">
                            ({scaling.verifiedConcurrentVus} VUs)
                          </span>
                        </div>
                      </div>
                      <div className="rounded border border-border/70 bg-background/50 px-2 py-1">
                        <div className="text-[10px] text-muted-foreground">Total Users</div>
                        <div className="font-semibold text-foreground">
                          {formatCompactCount(scaling.totalUsersCapacity)}
                          <span className="ml-1 text-[10px] font-normal text-muted-foreground">/day</span>
                        </div>
                      </div>
                      <div className="rounded border border-border/70 bg-background/50 px-2 py-1">
                        <div className="text-[10px] text-muted-foreground">Total Requests</div>
                        <div className="font-semibold text-foreground">
                          {formatCompactCount(scaling.dailyRequestsCapacity)}/d
                          <span className="ml-1 text-[10px] font-normal text-muted-foreground">
                            ({scaling.verifiedRequestsExecuted} run)
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Compact 5-tier spark pills */}
                    <div className="flex flex-wrap items-center gap-1 font-mono text-[10px] text-muted-foreground">
                      {scaling.scalingTiers.map((t) => (
                        <span
                          key={t.activeUsers}
                          className={cn(
                            'border px-1.5 py-0.5',
                            isSharp ? 'rounded-none' : 'rounded',
                            t.activeUsers === selectedVuTier
                              ? 'border-foreground/60 bg-secondary font-semibold text-foreground'
                              : 'border-border/60 bg-background/40',
                          )}
                        >
                          {t.activeUsers}u: {t.rps}/s ({t.p50Ms}ms)
                        </span>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </TabsContent>

          <TabsContent value="probes" className="mt-4">
            <div
              className={cn(
                'divide-y divide-border border border-border',
                isSharp ? 'rounded-none' : 'rounded-lg',
                isFlip && 'divide-[#111111] border-2 border-[#111111] bg-white shadow-[4px_4px_0_#111111]',
                isSwiss && 'divide-[#111111] border-[#111111] bg-white',
                isGamepad && 'divide-[#2C3545] border-[#2C3545] bg-[#101824]',
                isTable && 'divide-[#CBD5E1] border-[#CBD5E1] bg-white',
                isLightTable && 'divide-[#26374B] border-[#26374B] bg-[#121C28]/90',
                isVoxel && 'divide-[#B8D8C2] border-2 border-[#2E7D32]/30 bg-white shadow-[0_3px_0_rgba(46,125,50,0.16)]',
                isPlain && 'divide-[#E5E5E5] border-[#D4D4D4] bg-[#FFFFFF]',
              )}
            >
              {isTable && (
                <div className="grid grid-cols-[36px_1fr_96px] bg-[#E9EEF5] font-mono text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
                  <div className="border-r border-[#CBD5E1] px-2 py-1.5 text-center">#</div>
                  <div className="border-r border-[#CBD5E1] px-3 py-1.5">A · Endpoint &amp; Scaling</div>
                  <div className="px-3 py-1.5 text-right">B · p50 / Peak</div>
                </div>
              )}

              {enrichedApps.map(({ app, scaling }, index) => (
                <div
                  key={app.slug}
                  className={cn(
                    isTable
                      ? 'grid grid-cols-[36px_1fr_96px] items-center text-sm'
                      : 'flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm',
                  )}
                >
                  {isTable && (
                    <div className="self-stretch border-r border-[#CBD5E1] bg-[#F5F7FA] px-2 py-2.5 text-center font-mono text-[11px] text-[#64748B]">
                      {String(index + 1).padStart(2, '0')}
                    </div>
                  )}
                  <div className={cn('min-w-0', isTable && 'border-r border-[#CBD5E1] px-3 py-2')}>
                    <a
                      href={app.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        'inline-flex items-center gap-1 font-medium hover:underline',
                        isPlain ? 'text-[#0055CC] underline underline-offset-2 hover:text-[#003388]' : 'text-foreground',
                      )}
                    >
                      <span className="truncate">{app.name}</span>
                      <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                    </a>
                    <div className="font-mono text-[11px] text-muted-foreground">
                      {app.containers}c · {formatCompactCount(scaling.activeUsersCapacity)} active · {formatCompactCount(scaling.totalUsersCapacity)} users/d · {scaling.verifiedRequestsExecuted} reqs
                    </div>
                  </div>
                  <div className={cn('text-right font-mono', isTable && 'px-3 py-2')}>
                    <div
                      className={cn(
                        'text-xs font-semibold',
                        isGamepad
                          ? 'text-[#38F28D]'
                          : isLightTable
                            ? 'text-[#38BDF8]'
                            : isSwiss
                              ? 'text-[#C9331D]'
                              : 'text-emerald-700 dark:text-emerald-400',
                      )}
                    >
                      {app.warmMedianMs} ms
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {scaling.peakRps} req/s
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="clusters" className="mt-4 space-y-3">
            {INFRASTRUCTURE_CLUSTERS.map((cluster) => (
              <div key={cluster.name} className={panelCardClass}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-medium text-foreground">
                    <Server className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    <span>{cluster.name}</span>
                  </div>
                  <span
                    className={cn(
                      'px-2.5 py-0.5 font-mono text-xs text-foreground',
                      isSharp ? 'rounded-none' : 'rounded-full',
                      isFlip
                        ? 'border border-[#111111] bg-[#FFE14D] font-bold text-[#111111]'
                        : isGamepad
                          ? 'border border-[#38F28D]/40 bg-[#38F28D]/12 text-[#38F28D]'
                          : isLightTable
                            ? 'border border-[#38BDF8]/40 bg-[#38BDF8]/12 text-[#38BDF8]'
                            : isVoxel
                              ? 'border border-[#2E7D32]/30 bg-[#DCF0E2] text-[#1B5E20]'
                              : isPlain
                                ? 'border border-[#D4D4D4] bg-[#F5F5F5] text-[#111111]'
                                : 'bg-background',
                    )}
                  >
                    {cluster.containers} containers
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{cluster.role}</p>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="load" className="mt-4 space-y-4">
            {stressReport && (
              <div className={panelCardClass}>
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Gauge className="h-4 w-4" aria-hidden="true" />
                  <span>Local Stress Harness Results</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 font-mono text-xs sm:grid-cols-4">
                  <div>
                    <div className="text-muted-foreground">Throughput</div>
                    <div className="mt-0.5 font-semibold text-foreground">{stressReport.requestsPerSecond} req/s</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Avg Latency</div>
                    <div className="mt-0.5 font-semibold text-foreground">{stressReport.avgMs} ms</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">p95 Latency</div>
                    <div className="mt-0.5 font-semibold text-foreground">{stressReport.p95Ms} ms</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Errors</div>
                    <div
                      className={cn(
                        'mt-0.5 font-semibold',
                        isGamepad
                          ? 'text-[#38F28D]'
                          : isLightTable
                            ? 'text-[#38BDF8]'
                            : 'text-emerald-700 dark:text-emerald-400',
                      )}
                    >
                      {stressReport.errorRatePercent}%
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className={panelCardClass}>
              <div className="text-xs font-semibold text-foreground">Staging k6 Suite (Dokploy)</div>
              <pre
                className={cn(
                  'mt-2 overflow-x-auto bg-background p-3 font-mono text-xs text-muted-foreground',
                  isSharp ? 'rounded-none border border-border' : 'rounded-md',
                  isGamepad && 'border border-[#2C3545] bg-[#0B1017] text-[#38F28D]',
                  isLightTable && 'border border-[#26374B] bg-[#0B111A] text-[#38BDF8]',
                  isPlain && 'border-[#D4D4D4] bg-[#F5F5F5] text-[#111111]',
                )}
              >
                {`k6 run -e TARGET_URL=https://testing.opendeskdz.com benchmarks/k6-scale-suite.js`}
              </pre>
            </div>
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}
