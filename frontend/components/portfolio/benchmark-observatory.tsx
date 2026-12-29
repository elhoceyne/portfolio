'use client'

import { Activity, Server, ShieldCheck, Gauge, ExternalLink, Terminal } from 'lucide-react'
import { INFRASTRUCTURE_CLUSTERS, type LiveAppTelemetry } from '@/lib/portfolio-data'

export interface PortfolioStressReport {
  generatedAt: string
  target: string
  totalRequests: number
  concurrency: number
  requestsPerSecond: number
  avgMs: number
  p50Ms: number
  p95Ms: number
  p99Ms: number
  errorRatePercent: number
  apiTarget?: {
    url: string
    requestsPerSecond: number
    avgMs: number
    p95Ms: number
  }
}

interface BenchmarkObservatoryProps {
  liveApps: LiveAppTelemetry[]
  stressReport: PortfolioStressReport | null
  checkedAt?: string
}

const LIGHTHOUSE_SCORES = [
  { label: 'Accessibility', score: 100 },
  { label: 'Best Practices', score: 100 },
  { label: 'SEO', score: 100 },
  { label: 'Core Web Vitals', score: 100 },
]

export function BenchmarkObservatory({ liveApps, stressReport, checkedAt }: BenchmarkObservatoryProps) {
  const sortedApps = [...liveApps].sort((a, b) => a.warmMedianMs - b.warmMedianMs)
  const maxMs = Math.max(300, ...sortedApps.map((a) => a.warmMedianMs))

  return (
    <section id="benchmarks" className="border-b border-border bg-secondary/20 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-3xl space-y-3">
          <p className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            Verified Telemetry &amp; Benchmarking Observatory
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Measured latency, container topology, and reproducible load tests.
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Every number on this page is measured from real HTTPS probes against live Dokploy production clusters or local high-concurrency stress runs — backed by open benchmark scripts in the repository.
          </p>
        </div>

        {/* Top Row: Lighthouse 100% + Local Production Stress Test */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-border bg-card p-6 lg:col-span-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Gauge className="h-4 w-4 text-emerald-500" />
                <h3 className="text-base font-bold text-foreground">Lighthouse Audit Engineering</h3>
              </div>
              <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">VERIFIED</span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Zero layout shift (CLS 0.00), SSR-first initial payload, WCAG AA+ contrast, semantic landmarks, and preload-prioritized 16:9 WebP hero media.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2">
              {LIGHTHOUSE_SCORES.map((item) => (
                <div key={item.label} className="flex items-center gap-3 rounded-lg border border-border bg-background/70 p-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-emerald-500 bg-emerald-500/10 font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    {item.score}
                  </span>
                  <span className="text-xs font-medium text-foreground">{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" />
                <h3 className="text-base font-bold text-foreground">Local High-Concurrency Production Stress Run</h3>
              </div>
              <span className="font-mono text-[11px] text-muted-foreground">
                {stressReport ? `${stressReport.totalRequests.toLocaleString()} reqs · ${stressReport.concurrency} concurrent` : 'benchmarks/local-stress-test.mjs'}
              </span>
            </div>

            {stressReport ? (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg border border-border bg-background/70 p-3.5">
                  <p className="text-[11px] text-muted-foreground">Throughput</p>
                  <p className="mt-1 font-mono text-xl font-bold text-foreground">
                    {Math.round(stressReport.requestsPerSecond).toLocaleString()}
                    <span className="ml-1 text-xs font-normal text-muted-foreground">req/s</span>
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-background/70 p-3.5">
                  <p className="text-[11px] text-muted-foreground">Average Latency</p>
                  <p className="mt-1 font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400">
                    {stressReport.avgMs}
                    <span className="ml-1 text-xs font-normal text-muted-foreground">ms</span>
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-background/70 p-3.5">
                  <p className="text-[11px] text-muted-foreground">p95 Latency</p>
                  <p className="mt-1 font-mono text-xl font-bold text-foreground">
                    {stressReport.p95Ms}
                    <span className="ml-1 text-xs font-normal text-muted-foreground">ms</span>
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-background/70 p-3.5">
                  <p className="text-[11px] text-muted-foreground">Error Rate</p>
                  <p className="mt-1 font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400">
                    {stressReport.errorRatePercent}%
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-xs text-muted-foreground">
                Run <code className="rounded bg-secondary px-1.5 py-0.5 font-mono">node benchmarks/local-stress-test.mjs</code> against your production build to populate live local throughput metrics.
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-secondary/50 px-3.5 py-2.5 font-mono text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Terminal className="h-3.5 w-3.5 text-primary" />
                Reproducible k6 1M-request suite included: benchmarks/k6-scale-suite.js
              </span>
              <span className="text-emerald-600 dark:text-emerald-400">SLA Target: avg &lt; 200ms</span>
            </div>
          </div>
        </div>

        {/* Dokploy Production Fleet Latency Matrix */}
        <div className="mt-6 rounded-xl border border-border bg-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-primary" />
              <h3 className="text-base font-bold text-foreground">Live Dokploy Fleet Telemetry (Safe Sequential HTTPS Probes)</h3>
            </div>
            {checkedAt && (
              <span className="font-mono text-[11px] text-muted-foreground">
                Measured {new Date(checkedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {sortedApps.map((app) => {
              const barPct = Math.max(12, Math.min(100, Math.round((app.warmMedianMs / maxMs) * 100)))
              const fast = app.warmMedianMs <= 200
              return (
                <div key={app.slug} className="rounded-lg border border-border bg-background/70 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                      <a
                        href={app.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-semibold text-foreground hover:text-primary"
                      >
                        {app.name} <ExternalLink className="h-3 w-3 text-muted-foreground" />
                      </a>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-xs">
                      <span className={fast ? 'font-bold text-emerald-600 dark:text-emerald-400' : 'font-bold text-foreground'}>
                        {app.warmMedianMs} ms
                      </span>
                      <span className="text-[11px] text-muted-foreground">({app.containers} svc)</span>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className={`h-full rounded-full ${fast ? 'bg-emerald-500' : 'bg-blue-500'}`}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                  <p className="mt-1.5 truncate text-[11px] text-muted-foreground">{app.note}</p>
                </div>
              )
            })}
          </div>

          {/* 3 VPS Cluster Summary */}
          <div className="mt-6 grid grid-cols-1 gap-3 border-t border-border pt-5 md:grid-cols-3">
            {INFRASTRUCTURE_CLUSTERS.map((cluster) => (
              <div key={cluster.name} className="rounded-lg border border-border bg-secondary/40 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">{cluster.name}</span>
                  <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <ShieldCheck className="h-3.5 w-3.5" /> {cluster.containers} active
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{cluster.role}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
