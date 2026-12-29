'use client'

import Link from 'next/link'
import { ArrowUpRight, Activity, Layers, Database } from 'lucide-react'
import { EDITION_CATALOG } from '@/components/portfolio/shared/types'

interface EditionHubProps {
  projectCount: number
  videoCount: number
  onOpenBenchmarks: () => void
}

export function EditionHub({ projectCount, videoCount, onOpenBenchmarks }: EditionHubProps) {
  return (
    <div className="min-h-screen overflow-x-clip bg-[#F8F8F6] text-[#121211]">
      <header className="sticky top-0 z-30 border-b border-[#E2E0DA] bg-[#F8F8F6]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-semibold tracking-tight text-[#121211]">
              Souala Elhoussine
            </span>
            <span className="rounded-full bg-[#EAE7DF] px-2.5 py-0.5 font-mono text-[11px] text-[#4E4C47]">
              Design Review Hub · :3000
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenBenchmarks}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#D4D1C8] bg-white px-3 font-mono text-xs font-medium text-[#156E4B] transition hover:bg-[#F0EFEA]"
            >
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              <span>75ms Telemetry</span>
            </button>
            <Link
              href="/admin/portfolio"
              className="inline-flex h-8 items-center rounded-full border border-[#D4D1C8] bg-white px-3 text-xs font-medium text-[#121211] transition hover:bg-[#F0EFEA]"
            >
              Admin
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="max-w-3xl">
          <h1 className="font-editorial text-4xl leading-[1.04] tracking-tight text-[#121211] sm:text-6xl">
            {EDITION_CATALOG.length} standalone portfolio editions, running live across ports 3001–{3000 + EDITION_CATALOG.length}.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#52504A] sm:text-base">
            Each port serves an independent design direction, locked color palette, bespoke navigation,
            and progressive-disclosure drawers powered by the same live MySQL database and 16:9 E2E video library.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4 font-mono text-xs text-[#52504A]">
            <span className="inline-flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5 text-[#156E4B]" aria-hidden="true" />
              {projectCount} MySQL Systems · {videoCount} Real 16:9 E2E Videos
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-[#121211]" aria-hidden="true" />
              {EDITION_CATALOG.length} Independent Ports · 0 Floating Switcher Clutter
            </span>
          </div>
        </div>

        <section
          aria-label="Live portfolio editions"
          className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
        >
          {EDITION_CATALOG.map((edition) => {
            const portUrl = `http://localhost:${edition.port}`
            return (
              <article
                key={edition.id}
                className="flex flex-col justify-between rounded-2xl border border-[#DFDCD4] bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-md bg-[#121211] px-2.5 py-1 font-mono text-xs font-semibold text-white">
                        :{edition.port}
                      </span>
                      {edition.interactionBadge && (
                        <span className="rounded-md border border-[#156E4B]/30 bg-[#E6F6EE] px-2 py-0.5 font-mono text-[10px] font-semibold tracking-tight text-[#115E3F]">
                          {edition.interactionBadge}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5" aria-label={`Color palette: ${edition.paletteLabel}`}>
                      {edition.paletteSwatches.map((hex) => (
                        <span
                          key={hex}
                          title={hex}
                          className="h-5 w-5 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <h2 className="mt-5 font-display text-xl font-semibold tracking-tight text-[#121211]">
                    {edition.name}
                  </h2>
                  <p className="mt-1 font-mono text-[11px] text-[#5E5B54]">
                    {edition.paletteLabel}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#4E4C47]">
                    {edition.tagline}
                  </p>

                  {(edition.id === 'washi-kanji' || edition.id === 'yoru-kanji') && (
                    <div
                      aria-hidden="true"
                      className={
                        edition.id === 'washi-kanji'
                          ? 'mt-4 flex items-center justify-between overflow-hidden rounded-xl border border-[#D9D1C1] bg-[#F6F3EC] px-3.5 py-2.5'
                          : 'mt-4 flex items-center justify-between overflow-hidden rounded-xl border border-[#1E2D4F] bg-[#0A101F] px-3.5 py-2.5'
                      }
                    >
                      <span
                        className={
                          edition.id === 'washi-kanji'
                            ? 'font-kanji text-2xl leading-none font-black tracking-[0.14em] text-[#151413] drop-shadow-[2px_2px_0_rgba(200,55,45,0.75)]'
                            : 'font-kanji text-2xl leading-none font-black tracking-[0.14em] text-[#F5F2EB] drop-shadow-[2px_2px_0_rgba(217,174,95,0.45)]'
                        }
                      >
                        静中築万象
                      </span>
                      <span
                        className={
                          edition.id === 'washi-kanji'
                            ? 'inline-flex h-9 w-9 shrink-0 items-center justify-center bg-[#C8372D] font-kanji text-lg leading-none font-black text-[#FDFBF7]'
                            : 'inline-flex h-9 w-9 shrink-0 items-center justify-center bg-[#D9AE5F] font-kanji text-lg leading-none font-black text-[#0A101F]'
                        }
                      >
                        創
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-6 flex items-center gap-2 border-t border-[#ECEAE3] pt-4">
                  <a
                    href={portUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#121211] px-3 text-xs font-semibold text-white transition hover:bg-[#2A2926]"
                  >
                    <span>Open :{edition.port}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  <a
                    href={`/?style=${edition.id}`}
                    className="inline-flex h-9 items-center justify-center rounded-lg border border-[#D4D1C8] bg-[#F8F8F6] px-3 text-xs font-medium text-[#121211] transition hover:bg-[#ECEAE3]"
                  >
                    Preview
                  </a>
                </div>
              </article>
            )
          })}
        </section>
      </main>
    </div>
  )
}
