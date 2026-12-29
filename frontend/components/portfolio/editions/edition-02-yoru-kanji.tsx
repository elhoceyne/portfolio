'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion'
import * as AccordionPrimitive from '@radix-ui/react-accordion'
import * as TabsPrimitive from '@radix-ui/react-tabs'
import {
  Activity,
  ArrowUpRight,
  Atom,
  Briefcase,
  ChevronDown,
  ExternalLink,
  Gauge,
  GitPullRequest,
  GraduationCap,
  Layers,
  Maximize2,
  Menu,
  Network,
  X,
} from 'lucide-react'
import type { EducationData, ExperienceData, ProjectData, PublicationData } from '@/lib/api'
import {
  getOssEcosystemLabel,
  splitPortfolioTaxonomy,
  type PortfolioDesignViewProps,
} from '@/components/portfolio/shared/types'
import {
  useEditionHref,
  usePortfolioProfile,
} from '@/components/portfolio/shared/edition-context'
import { BmcFooterSupport } from '@/components/portfolio/shared/bmc-footer-support'
import { E2EVideoStage } from '@/components/portfolio/shared/e2e-video-stage'
import { ClientBenchmarkShowcase } from '@/components/portfolio/shared/client-benchmark-showcase'
import {
  KANJI_POEMS,
  YORU_PROJECT_POEMS,
  type KanjiPoemCouplet,
} from '@/components/portfolio/shared/kanji-poems'
import { cn } from '@/lib/utils'

type WorkbenchMode = 'systems' | 'benchmarks' | 'career' | 'open-source' | 'research' | 'education'

const FLAGSHIP_ORDER = [
  'opendesk',
  'servos',
  'autohub',
  'niro',
  'gemgym',
  'flashmind',
  'sge',
  'qff-26-qtc',
] as const

const KANJI_CYCLE = [
  { glyph: YORU_PROJECT_POEMS[0].seal, gloss: YORU_PROJECT_POEMS[0].gloss, poem: YORU_PROJECT_POEMS[0] },
  { glyph: YORU_PROJECT_POEMS[1].seal, gloss: YORU_PROJECT_POEMS[1].gloss, poem: YORU_PROJECT_POEMS[1] },
  { glyph: YORU_PROJECT_POEMS[2].seal, gloss: YORU_PROJECT_POEMS[2].gloss, poem: YORU_PROJECT_POEMS[2] },
  { glyph: YORU_PROJECT_POEMS[3].seal, gloss: YORU_PROJECT_POEMS[3].gloss, poem: YORU_PROJECT_POEMS[3] },
  { glyph: YORU_PROJECT_POEMS[4].seal, gloss: YORU_PROJECT_POEMS[4].gloss, poem: YORU_PROJECT_POEMS[4] },
  { glyph: YORU_PROJECT_POEMS[5].seal, gloss: YORU_PROJECT_POEMS[5].gloss, poem: YORU_PROJECT_POEMS[5] },
  { glyph: YORU_PROJECT_POEMS[6].seal, gloss: YORU_PROJECT_POEMS[6].gloss, poem: YORU_PROJECT_POEMS[6] },
  { glyph: YORU_PROJECT_POEMS[7].seal, gloss: YORU_PROJECT_POEMS[7].gloss, poem: YORU_PROJECT_POEMS[7] },
] as const

interface KanjiConcept {
  readonly glyph: string
  readonly gloss: string
  readonly poem: KanjiPoemCouplet
}

const MODE_KANJI: Record<Exclude<WorkbenchMode, 'systems'>, KanjiConcept> = {
  benchmarks: { glyph: KANJI_POEMS.benchmarks.seal, gloss: KANJI_POEMS.benchmarks.gloss, poem: KANJI_POEMS.benchmarks },
  career: { glyph: KANJI_POEMS.career.seal, gloss: KANJI_POEMS.career.gloss, poem: KANJI_POEMS.career },
  'open-source': { glyph: KANJI_POEMS.openSource.seal, gloss: KANJI_POEMS.openSource.gloss, poem: KANJI_POEMS.openSource },
  research: { glyph: KANJI_POEMS.research.seal, gloss: KANJI_POEMS.research.gloss, poem: KANJI_POEMS.research },
  education: { glyph: KANJI_POEMS.education.seal, gloss: KANJI_POEMS.education.gloss, poem: KANJI_POEMS.education },
}

const WORKBENCH_MODES: Array<{
  id: WorkbenchMode
  label: string
  shortLabel: string
  anchorId: string
  shortcut: string
  icon: typeof Layers
}> = [
  {
    id: 'systems',
    label: 'Systems',
    shortLabel: 'Systems',
    anchorId: 'work',
    shortcut: '1',
    icon: Layers,
  },
  {
    id: 'benchmarks',
    label: 'Speed',
    shortLabel: 'Speed',
    anchorId: 'benchmarks',
    shortcut: '2',
    icon: Gauge,
  },
  {
    id: 'career',
    label: 'Experience',
    shortLabel: 'Experience',
    anchorId: 'career',
    shortcut: '3',
    icon: Briefcase,
  },
  {
    id: 'open-source',
    label: 'Open Source',
    shortLabel: 'OSS',
    anchorId: 'open-source',
    shortcut: '4',
    icon: GitPullRequest,
  },
  {
    id: 'research',
    label: 'Research',
    shortLabel: 'Research',
    anchorId: 'research',
    shortcut: '5',
    icon: Atom,
  },
  {
    id: 'education',
    label: 'Education',
    shortLabel: 'Edu',
    anchorId: 'education',
    shortcut: '6',
    icon: GraduationCap,
  },
]

const FILMSTRIP_LABEL_MAP: Record<string, string> = {
  opendesk: 'OpenDeskDZ',
  servos: 'Servos',
  autohub: 'AutoHub',
  niro: 'Niro',
  gemgym: 'GemGym',
  flashmind: 'FlashMind',
  sge: 'SGE',
  'fentec-mobility-iot': 'FenTec IoT',
  magic: 'Magic Tech',
  kodotiq: 'Kodotiq',
  'gcm-clinic': 'GCM Clinic',
  'radassist-medgemma-dicom': 'RadAssist',
  'qff-26-qtc': 'QFF 26',
  'eisenhower-matrix': 'Matrix',
}

// Motion physics presets (GPU-composited transform & opacity only)
const YORU_DOCK_SPRING = { stiffness: 260, damping: 20, mass: 0.25 } as const
const YORU_WINDOW_SPRING = { type: 'spring' as const, stiffness: 300, damping: 30, mass: 0.65 }
const YORU_KANJI_PARALLAX_SPRING = { stiffness: 110, damping: 24, mass: 0.8 } as const
const TAB_INDICATOR_SPRING = { type: 'spring' as const, stiffness: 420, damping: 36, mass: 0.5 }
const YORU_GLOW_SPRING = { stiffness: 100, damping: 28 } as const

function getFilmstripLabel(project: ProjectData): string {
  if (project.slug && FILMSTRIP_LABEL_MAP[project.slug]) {
    return FILMSTRIP_LABEL_MAP[project.slug]
  }
  return project.title.split('—')[0].trim()
}

function getMetricBadge(
  project: ProjectData,
  latencyMap: Record<string, number>,
): { text: string; isLiveLatency: boolean } | null {
  if (project.slug && typeof latencyMap[project.slug] === 'number' && latencyMap[project.slug] > 0) {
    return { text: `${latencyMap[project.slug]}ms`, isLiveLatency: true }
  }
  const firstMetric = project.metrics?.[0]
  if (!firstMetric) return null
  if (firstMetric.unit === 'ms') {
    return { text: `${firstMetric.value}ms`, isLiveLatency: Boolean(project.is_live) }
  }
  return { text: firstMetric.value, isLiveLatency: false }
}

function formatPeriod(start: string, end: string | null): string {
  return `${start} — ${end ?? 'Present'}`
}

function getKanjiForIndex(index: number): KanjiConcept {
  return KANJI_CYCLE[index % KANJI_CYCLE.length]
}

function getModeFromHash(hash: string): WorkbenchMode | null {
  const clean = hash.replace('#', '').toLowerCase()
  if (clean === 'work' || clean === 'systems') return 'systems'
  if (clean === 'benchmarks' || clean === 'speed') return 'benchmarks'
  if (clean === 'career' || clean === 'experience') return 'career'
  if (clean === 'open-source' || clean === 'oss') return 'open-source'
  if (clean === 'research' || clean === 'quantum') return 'research'
  if (clean === 'education' || clean === 'edu') return 'education'
  return null
}

function YoruCareerAccordion({ experiences }: { experiences: ExperienceData[] }) {
  return (
    <AccordionPrimitive.Root
      type="single"
      collapsible
      defaultValue={experiences[0] ? `exp-${experiences[0].id}` : undefined}
      className="w-full divide-y divide-[#1E2D4F] border-y border-[#1E2D4F]"
    >
      {experiences.map((exp) => {
        const primaryMetric = exp.metrics?.[0]
        return (
          <AccordionPrimitive.Item
            key={exp.id}
            value={`exp-${exp.id}`}
            className="border-none transition-colors data-[state=open]:bg-[#172340]/55"
          >
            <AccordionPrimitive.Header className="flex">
              <AccordionPrimitive.Trigger className="group flex min-h-14 flex-1 items-center justify-between gap-4 px-4 py-4 text-left outline-none transition-colors hover:bg-[#172340]/45 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D9AE5F] sm:px-5 [&[data-state=open]>svg]:rotate-180">
                <div className="flex flex-1 flex-col gap-1 pr-2 sm:flex-row sm:items-baseline sm:justify-between">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    <span className="text-base font-medium text-[#F5F2EB] transition-colors group-hover:text-[#D9AE5F] group-data-[state=open]:text-[#D9AE5F]">
                      {exp.title}
                    </span>
                    <span className="text-sm text-[#98A7C4]">{exp.company}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    {primaryMetric && (
                      <span className="hidden rounded-full border border-[#D9AE5F]/35 bg-[#111A30] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#D9AE5F] tabular-nums md:inline-block">
                        {primaryMetric.value} {primaryMetric.label}
                      </span>
                    )}
                    <span className="font-mono text-xs text-[#98A7C4] tabular-nums">
                      {formatPeriod(exp.start, exp.end)}
                    </span>
                  </div>
                </div>

                <ChevronDown
                  className="h-4 w-4 shrink-0 text-[#D9AE5F]/85 transition-transform duration-200"
                  aria-hidden="true"
                />
              </AccordionPrimitive.Trigger>
            </AccordionPrimitive.Header>

            <AccordionPrimitive.Content className="overflow-hidden text-sm data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
              <div className="space-y-3.5 border-t border-[#D9AE5F]/20 px-4 pt-3.5 pb-5 sm:px-5">
                {exp.location && (
                  <p className="font-mono text-xs text-[#98A7C4]">{exp.location}</p>
                )}

                {exp.impact_bullets && exp.impact_bullets.length > 0 ? (
                  <ul className="max-w-3xl space-y-2 text-sm leading-relaxed text-[#F5F2EB]/92">
                    {exp.impact_bullets.map((bullet, i) => (
                      <li key={i} className="flex gap-3">
                        <span
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D9AE5F]/85"
                          aria-hidden="true"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                ) : exp.description ? (
                  <p className="max-w-3xl text-sm leading-relaxed text-[#F5F2EB]/92">
                    {exp.description}
                  </p>
                ) : null}

                {exp.metrics && exp.metrics.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {exp.metrics.map((m, i) => (
                      <span
                        key={`${m.label}-${i}`}
                        className="rounded-md border border-[#1E2D4F] bg-[#0A101F]/70 px-2.5 py-1 font-mono text-xs text-[#F5F2EB] tabular-nums"
                      >
                        <span className="text-[#98A7C4]">{m.label}:</span>{' '}
                        <strong className="font-semibold text-[#D9AE5F]">{m.value}</strong>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </AccordionPrimitive.Content>
          </AccordionPrimitive.Item>
        )
      })}
    </AccordionPrimitive.Root>
  )
}

function YoruOpenSourcePanel({ items }: { items: PublicationData[] }) {
  if (items.length === 0) {
    return (
      <p className="rounded-xl border border-[#1E2D4F] bg-[#0A101F]/65 px-4 py-6 text-sm text-[#98A7C4]">
        No open-source contributions recorded yet.
      </p>
    )
  }

  return (
    <div className="divide-y divide-[#1E2D4F] border-y border-[#1E2D4F]">
      {items.map((item) => {
        const ecosystemLabel = getOssEcosystemLabel(item)
        const secondaryMetric =
          item.metrics?.find((m) => !/ecosystem|domain/i.test(m.label)) ?? null
        const isQuantum = /quantum/i.test(ecosystemLabel)

        return (
          <div
            key={item.id}
            className="flex flex-col gap-2.5 px-3 py-3.5 transition-colors hover:bg-[#172340]/55 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-start gap-2.5">
                <GitPullRequest
                  className="mt-1 h-4 w-4 shrink-0 text-[#D9AE5F]"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  {item.link ? (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-8 items-start gap-2 py-0.5 text-sm font-medium text-[#F5F2EB] transition-colors hover:text-[#D9AE5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]"
                    >
                      <span>{item.title}</span>
                      <ExternalLink
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D9AE5F]/85"
                        aria-hidden="true"
                      />
                    </a>
                  ) : (
                    <div className="text-sm font-medium text-[#F5F2EB]">{item.title}</div>
                  )}
                  {(item.publication || item.status) && (
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-xs text-[#98A7C4]">
                      {item.publication && <span>{item.publication}</span>}
                      {item.publication && item.status && (
                        <span aria-hidden="true" className="text-[#D9AE5F]/60">
                          ·
                        </span>
                      )}
                      {item.status && <span>{item.status}</span>}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2 pl-6 sm:pl-0">
              <span
                className={cn(
                  'rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium whitespace-nowrap',
                  isQuantum
                    ? 'border-[#34D399]/35 bg-[#0F2E28] text-[#34D399]'
                    : 'border-[#D9AE5F]/35 bg-[#172340] text-[#D9AE5F]',
                )}
              >
                {ecosystemLabel}
              </span>
              {secondaryMetric && (
                <span className="rounded-full border border-[#1E2D4F] bg-[#0A101F]/75 px-2.5 py-0.5 font-mono text-[11px] text-[#F5F2EB] tabular-nums">
                  {secondaryMetric.value}
                </span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function YoruResearchTabs({
  researchPapers,
  researchCredentials,
  layoutIdPrefix,
  prefersReducedMotion,
}: {
  researchPapers: PublicationData[]
  researchCredentials: PublicationData[]
  layoutIdPrefix: string
  prefersReducedMotion: boolean | null
}) {
  const [subTab, setSubTab] = useState<'papers' | 'certs'>('papers')

  const categories = [
    { id: 'papers' as const, label: `Papers & PhD (${researchPapers.length})`, items: researchPapers },
    {
      id: 'certs' as const,
      label: `Credentials (${researchCredentials.length})`,
      items: researchCredentials,
    },
  ]

  const activeCategory = categories.find((c) => c.id === subTab) ?? categories[0]

  const renderRows = (items: PublicationData[]) => (
    <div className="divide-y divide-[#1E2D4F] border-y border-[#1E2D4F]">
      {items.map((item) => (
        <div
          key={item.id}
          className="flex flex-col gap-2 px-3 py-3.5 transition-colors hover:bg-[#172340]/55 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5"
        >
          <div className="min-w-0">
            {item.link ? (
              <a
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-start gap-2 py-1 text-sm font-medium text-[#F5F2EB] transition-colors hover:text-[#D9AE5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]"
              >
                <span>{item.title}</span>
                <ExternalLink
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D9AE5F]/85"
                  aria-hidden="true"
                />
              </a>
            ) : (
              <div className="text-sm font-medium text-[#F5F2EB]">{item.title}</div>
            )}
            {(item.publication || item.status) && (
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-xs text-[#98A7C4]">
                {item.publication && <span>{item.publication}</span>}
                {item.publication && item.status && (
                  <span aria-hidden="true" className="text-[#D9AE5F]/60">
                    ·
                  </span>
                )}
                {item.status && <span>{item.status}</span>}
              </div>
            )}
          </div>

          {item.metrics?.[0] && (
            <span className="w-fit shrink-0 rounded-full border border-[#D9AE5F]/35 bg-[#172340] px-3 py-1 font-mono text-[11px] font-medium text-[#D9AE5F] tabular-nums">
              {item.metrics[0].value}
            </span>
          )}
        </div>
      ))}
    </div>
  )

  return (
    <TabsPrimitive.Root
      value={subTab}
      onValueChange={(v) => setSubTab(v as 'papers' | 'certs')}
    >
      <TabsPrimitive.List
        aria-label="Research categories"
        className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-full border border-[#1E2D4F] bg-[#0A101F]/80 p-1"
      >
        {categories.map((cat) => {
          const isSelected = subTab === cat.id
          return (
            <TabsPrimitive.Trigger
              key={cat.id}
              value={cat.id}
              className={cn(
                'relative inline-flex h-9 items-center rounded-full px-4 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#D9AE5F]',
                isSelected ? 'text-[#0A101F]' : 'text-[#F5F2EB] hover:text-[#D9AE5F]',
              )}
            >
              {isSelected && (
                <motion.span
                  layoutId={`${layoutIdPrefix}-research-subtab`}
                  transition={prefersReducedMotion ? { duration: 0 } : TAB_INDICATOR_SPRING}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-[#D9AE5F]"
                />
              )}
              <span className="relative z-10 whitespace-nowrap">{cat.label}</span>
            </TabsPrimitive.Trigger>
          )
        })}
      </TabsPrimitive.List>

      <div className="mt-4">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeCategory.id}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: [0.22, 1, 0.36, 1] }}
          >
            <TabsPrimitive.Content value={activeCategory.id} forceMount className="outline-none">
              {renderRows(activeCategory.items)}
            </TabsPrimitive.Content>
          </motion.div>
        </AnimatePresence>
      </div>
    </TabsPrimitive.Root>
  )
}

function YoruEducationPanel({ educations }: { educations: EducationData[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {educations.map((edu) => (
        <div
          key={edu.id}
          className="rounded-2xl border border-[#1E2D4F] bg-[#0A101F]/65 p-5 shadow-[inset_0_1px_0_rgba(217,174,95,0.22)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-[#F5F2EB]">
              <GraduationCap className="h-4 w-4 shrink-0 text-[#D9AE5F]" aria-hidden="true" />
              <span>{edu.title}</span>
            </div>
            <span className="shrink-0 font-mono text-xs text-[#D9AE5F] tabular-nums">
              {edu.start.slice(0, 4)}–{edu.end.slice(0, 4)}
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#98A7C4]">{edu.institution}</p>
          {edu.thesis && (
            <p className="mt-3 border-t border-[#1E2D4F] pt-3 text-xs leading-relaxed text-[#F5F2EB]/90">
              {edu.thesis}
            </p>
          )}
          {edu.details && (
            <p className="mt-2 text-xs leading-relaxed text-[#98A7C4]">{edu.details}</p>
          )}
        </div>
      ))}
    </div>
  )
}

interface DockItemProps {
  project: ProjectData
  kanji: KanjiConcept
  metric: { text: string; isLiveLatency: boolean } | null
  mouseX: MotionValue<number>
  isActive: boolean
  prefersReducedMotion: boolean | null
  onSelect: () => void
}

function DockItem({
  project,
  kanji,
  metric,
  mouseX,
  isActive,
  prefersReducedMotion,
  onSelect,
}: DockItemProps) {
  const ref = useRef<HTMLButtonElement>(null)
  const label = getFilmstripLabel(project)
  const posterUrl = project.poster_url || project.screenshots?.[0] || null

  const distance = useTransform(mouseX, (val) => {
    if (!Number.isFinite(val) || !ref.current) return 220
    const rect = ref.current.getBoundingClientRect()
    return Math.abs(val - (rect.left + rect.width / 2))
  })

  // Clamped GPU-composited hover magnification wave: max 1.08 scale + subtle -3px lift so dock never overlaps console footer
  const rawScale = useTransform(distance, [0, 64, 128], [1.08, 1.04, 1.0])
  const rawLiftY = useTransform(distance, [0, 64, 128], [-3, -1.5, 0])
  const scale = useSpring(rawScale, YORU_DOCK_SPRING)
  const y = useSpring(rawLiftY, YORU_DOCK_SPRING)

  return (
    <motion.button
      ref={ref}
      type="button"
      onClick={onSelect}
      aria-pressed={isActive}
      aria-label={`${label}${metric ? ` · ${metric.text}` : ''}`}
      style={prefersReducedMotion ? undefined : { scale, y, transformOrigin: 'bottom center' }}
      className={cn(
        'group relative flex h-10 w-[50px] shrink-0 items-center justify-center rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F] lg:w-[54px] xl:h-11 xl:w-[58px]',
        isActive
          ? 'z-10 border-[#D9AE5F] bg-[#172340] shadow-[0_0_24px_-6px_rgba(217,174,95,0.6)]'
          : 'border-[#1E2D4F] bg-[#0E1629] hover:border-[#D9AE5F]/65',
      )}
    >
      {posterUrl ? (
        <img
          src={posterUrl}
          alt=""
          draggable={false}
          className="h-full w-full rounded-[10px] object-cover object-top"
        />
      ) : (
        <span
          aria-hidden="true"
          className="font-kanji text-xl font-bold text-[#D9AE5F]"
        >
          {kanji.glyph}
        </span>
      )}

      {isActive && (
        <motion.span
          layoutId="yoru-dock-active-dot"
          transition={prefersReducedMotion ? { duration: 0 } : TAB_INDICATOR_SPRING}
          aria-hidden="true"
          className="absolute -bottom-[6px] h-[3px] w-5 rounded-full bg-[#D9AE5F]"
        />
      )}

      {/* Floating glass hover/focus tooltip */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-8 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-lg border border-[#D9AE5F]/45 bg-[#0A101F]/95 px-2.5 py-1 font-mono text-[10px] font-medium text-[#F5F2EB] opacity-0 shadow-xl transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        {label}
        {metric ? ` · ${metric.text}` : ''}
      </span>
    </motion.button>
  )
}

function KintsugiCornerBrackets() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-px -left-px z-20 h-3.5 w-3.5 rounded-tl-[22px] border-t-2 border-l-2 border-[#D9AE5F]/75"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-px -right-px z-20 h-3.5 w-3.5 rounded-tr-[22px] border-t-2 border-r-2 border-[#D9AE5F]/75"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-px -left-px z-20 h-3.5 w-3.5 rounded-bl-[22px] border-b-2 border-l-2 border-[#D9AE5F]/75"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-px -right-px z-20 h-3.5 w-3.5 rounded-br-[22px] border-b-2 border-r-2 border-[#D9AE5F]/75"
      />
    </>
  )
}

export function Edition02YoruKanji({
  projects,
  experiences,
  educations,
  publications,
  latencyMap,
  liveApps,
  stressReport,
  onInspectProject,
  onOpenBenchmarks,
}: PortfolioDesignViewProps) {
  const editionHref = useEditionHref()
  const profile = usePortfolioProfile()
  const prefersReducedMotion = useReducedMotion()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [activeMode, setActiveMode] = useState<WorkbenchMode>('systems')
  const [activeId, setActiveId] = useState<number | null>(null)
  const [isDesktopViewport, setIsDesktopViewport] = useState(true)
  const [canHoverPointer, setCanHoverPointer] = useState(false)

  const { openSource, researchPapers, researchCredentials } = useMemo(
    () => splitPortfolioTaxonomy(publications),
    [publications],
  )

  const archiveWrapRef = useRef<HTMLDivElement>(null)
  const workbenchRef = useRef<HTMLDivElement>(null)

  // Pointer-driven atmospheric glow (zero React re-renders!)
  const pointerX = useMotionValue(720)
  const pointerY = useMotionValue(360)
  const glowX = useSpring(pointerX, YORU_GLOW_SPRING)
  const glowY = useSpring(pointerY, YORU_GLOW_SPRING)
  const spotlightGradient = useMotionTemplate`radial-gradient(560px circle at ${glowX}px ${glowY}px, rgba(217, 174, 95, 0.11), transparent 70%)`

  // Opposite pointer parallax for monumental Kintsugi Kanji & exhibition rail
  const normX = useMotionValue(0)
  const normY = useMotionValue(0)
  const kanjiX = useSpring(useTransform(normX, [-1, 1], [16, -16]), YORU_KANJI_PARALLAX_SPRING)
  const kanjiY = useSpring(useTransform(normY, [-1, 1], [12, -12]), YORU_KANJI_PARALLAX_SPRING)
  const railX = useSpring(useTransform(normX, [-1, 1], [-8, 8]), YORU_KANJI_PARALLAX_SPRING)
  const railY = useSpring(useTransform(normY, [-1, 1], [-6, 6]), YORU_KANJI_PARALLAX_SPRING)

  // Magnetic magnifying dock cursor tracking (zero React re-renders!)
  const dockMouseX = useMotionValue(Number.POSITIVE_INFINITY)

  useEffect(() => {
    const mqDesktop = window.matchMedia('(min-width: 1024px)')
    const mqHover = window.matchMedia('(hover: hover) and (pointer: fine)')

    const sync = () => {
      setIsDesktopViewport(mqDesktop.matches)
      setCanHoverPointer(mqHover.matches)
    }
    sync()
    mqDesktop.addEventListener('change', sync)
    mqHover.addEventListener('change', sync)

    const syncHash = () => {
      const m = getModeFromHash(window.location.hash)
      if (!m) return
      setActiveMode(m)
      if (!mqDesktop.matches) {
        const targetId = WORKBENCH_MODES.find((mode) => mode.id === m)?.anchorId
        if (targetId) {
          requestAnimationFrame(() => {
            document.getElementById(targetId)?.scrollIntoView({ behavior: 'auto', block: 'start' })
          })
        }
      }
    }
    syncHash()

    window.addEventListener('hashchange', syncHash)

    return () => {
      mqDesktop.removeEventListener('change', sync)
      mqHover.removeEventListener('change', sync)
      window.removeEventListener('hashchange', syncHash)
    }
  }, [])

  // Close archive popover on outside click
  useEffect(() => {
    if (!archiveOpen) return
    const handlePointerDown = (e: MouseEvent) => {
      if (archiveWrapRef.current && !archiveWrapRef.current.contains(e.target as Node)) {
        setArchiveOpen(false)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [archiveOpen])

  const { flagshipProjects, archiveProjects } = useMemo(() => {
    const bySlug = new Map<string, ProjectData>()
    for (const p of projects) {
      if (p.slug) bySlug.set(p.slug, p)
    }

    const orderedFlagship: ProjectData[] = []
    const usedIds = new Set<number>()

    for (const slug of FLAGSHIP_ORDER) {
      const match = bySlug.get(slug)
      if (match) {
        orderedFlagship.push(match)
        usedIds.add(match.id)
      }
    }

    if (orderedFlagship.length < 8) {
      for (const p of projects) {
        if (orderedFlagship.length >= 8) break
        if (p.featured && !usedIds.has(p.id)) {
          orderedFlagship.push(p)
          usedIds.add(p.id)
        }
      }
    }

    const remaining = projects.filter((p) => !usedIds.has(p.id))
    return { flagshipProjects: orderedFlagship, archiveProjects: remaining }
  }, [projects])

  const allOrdered = useMemo(
    () => [...flagshipProjects, ...archiveProjects],
    [flagshipProjects, archiveProjects],
  )

  const activeProject = useMemo(() => {
    if (activeId !== null) {
      const found = allOrdered.find((p) => p.id === activeId)
      if (found) return found
    }
    return flagshipProjects[0] ?? projects[0] ?? null
  }, [activeId, allOrdered, flagshipProjects, projects])

  const activeProjectIndex = useMemo(() => {
    if (!activeProject) return 0
    const idx = allOrdered.findIndex((p) => p.id === activeProject.id)
    return idx >= 0 ? idx : 0
  }, [allOrdered, activeProject])

  const activeProjectKanji = getKanjiForIndex(activeProjectIndex)
  const activeKanji: KanjiConcept =
    activeMode === 'systems' ? activeProjectKanji : MODE_KANJI[activeMode]

  const activeMetric = activeProject ? getMetricBadge(activeProject, latencyMap) : null
  const activeVisitUrl = activeProject?.live_url || activeProject?.link || null

  const fastestLatencyMs = useMemo(() => {
    const fromApps = (liveApps ?? [])
      .filter((app) => app.ok && app.warmMedianMs > 0)
      .map((app) => Math.round(app.warmMedianMs))
    const fromMap = Object.values(latencyMap).filter((v) => typeof v === 'number' && v > 0)
    const values = fromApps.length > 0 ? fromApps : fromMap
    if (values.length === 0) return 75
    return Math.min(...values)
  }, [liveApps, latencyMap])

  const fastestSecondsLabel = `${(fastestLatencyMs / 1000).toFixed(2)}s`
  const blinkMultiple = Math.max(2, Math.round(400 / fastestLatencyMs))

  const isArchiveProjectActive = Boolean(
    activeProject && archiveProjects.some((p) => p.id === activeProject.id),
  )

  const selectProjectFromDock = useCallback((projectId: number) => {
    setActiveId(projectId)
    setActiveMode('systems')
    setArchiveOpen(false)
    if (typeof window !== 'undefined' && window.location.hash && window.location.hash !== '#work') {
      window.history.replaceState({}, '', '#work')
    }
  }, [])

  const switchMode = useCallback(
    (mode: WorkbenchMode, scrollMobile = false) => {
      setActiveMode(mode)
      setMobileMenuOpen(false)
      if (mode !== 'systems') setArchiveOpen(false)
      const targetId = WORKBENCH_MODES.find((m) => m.id === mode)?.anchorId
      if (targetId && typeof window !== 'undefined') {
        window.history.replaceState({}, '', `#${targetId}`)
      }
      if (scrollMobile && !isDesktopViewport && targetId) {
        requestAnimationFrame(() => {
          document.getElementById(targetId)?.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
            block: 'start',
          })
        })
      }
    },
    [isDesktopViewport, prefersReducedMotion],
  )

  // Power-user keyboard shortcuts: ArrowLeft/Right cycles flagship dock, 1-6 switches modes, Escape closes popover
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const tag = target?.tagName?.toLowerCase()
      const isFormOrEditable =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        Boolean(target?.isContentEditable)

      if (e.key === 'Escape') {
        if (archiveOpen) setArchiveOpen(false)
        if (mobileMenuOpen) setMobileMenuOpen(false)
        return
      }

      if (isFormOrEditable || e.metaKey || e.ctrlKey || e.altKey) return

      const shortcutMode = WORKBENCH_MODES.find((m) => m.shortcut === e.key)
      if (shortcutMode) {
        switchMode(shortcutMode.id)
        return
      }

      if (
        (e.key === 'ArrowLeft' || e.key === 'ArrowRight') &&
        !target?.closest('[role="tablist"]') &&
        flagshipProjects.length > 0
      ) {
        const currentFlagshipIdx = flagshipProjects.findIndex((p) => p.id === activeProject?.id)
        const baseIdx = currentFlagshipIdx >= 0 ? currentFlagshipIdx : 0
        const nextIdx =
          e.key === 'ArrowRight'
            ? (baseIdx + 1) % flagshipProjects.length
            : (baseIdx - 1 + flagshipProjects.length) % flagshipProjects.length
        const nextProj = flagshipProjects[nextIdx]
        if (nextProj) {
          e.preventDefault()
          setActiveId(nextProj.id)
          setActiveMode('systems')
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeProject, archiveOpen, flagshipProjects, mobileMenuOpen, switchMode])

  const handleWorkbenchPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || e.pointerType !== 'mouse') return
    const rect = workbenchRef.current?.getBoundingClientRect()
    if (!rect) return
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    pointerX.set(x)
    pointerY.set(y)
    if (rect.width > 0 && rect.height > 0) {
      normX.set(Math.max(-1, Math.min(1, (x / rect.width) * 2 - 1)))
      normY.set(Math.max(-1, Math.min(1, (y / rect.height) * 2 - 1)))
    }
  }

  const handleWorkbenchPointerLeave = () => {
    normX.set(0)
    normY.set(0)
  }

  const activeTitleText =
    activeMode === 'systems'
      ? activeProject?.title ?? 'Live Systems'
      : activeMode === 'benchmarks'
        ? 'Speed & Scale Telemetry'
        : activeMode === 'career'
          ? 'Experience Dossier'
          : activeMode === 'open-source'
            ? 'Open Source Contributions'
            : activeMode === 'research'
              ? 'Quantum Research'
              : 'Education & Academic Track'

  return (
    <div
      id="top"
      ref={workbenchRef}
      onPointerMove={handleWorkbenchPointerMove}
      onPointerLeave={handleWorkbenchPointerLeave}
      className="relative flex min-h-dvh flex-col overflow-x-clip bg-[#0A101F] text-[#F5F2EB] selection:bg-[#D9AE5F] selection:text-[#0A101F] lg:h-dvh lg:overflow-hidden"
    >
      {/* Fixed Architectural Midnight Indigo Coordinate Grid + Pointer Kintsugi Lantern Glow */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(30,45,79,0.44) 1px, transparent 1px), linear-gradient(to bottom, rgba(30,45,79,0.44) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
            maskImage:
              'radial-gradient(ellipse 86% 80% at 50% 48%, black 34%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 86% 80% at 50% 48%, black 34%, transparent 100%)',
          }}
        />

        {/* Ambient deep indigo-gold center halo */}
        <div
          className="absolute top-1/2 left-1/2 h-[44rem] w-[76rem] -translate-x-1/2 -translate-y-[52%] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse 58% 54% at 50% 48%, rgba(217, 174, 95, 0.12) 0%, rgba(23, 35, 64, 0.42) 48%, rgba(10, 16, 31, 0) 76%)',
          }}
        />

        {/* Cursor-tracking Kintsugi lantern ambient glow (desktop pointer only) */}
        {!prefersReducedMotion && canHoverPointer && (
          <motion.div
            className="absolute inset-0 hidden lg:block"
            style={{ background: spotlightGradient }}
          />
        )}
      </div>

      {/* Bespoke Slim Studio Top Bar */}
      <header className="sticky top-0 z-40 shrink-0 border-b border-[#1E2D4F] bg-[#0A101F]/80 backdrop-blur-xl lg:relative">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 lg:h-[52px] lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <a
              href="#top"
              onClick={() => switchMode('systems')}
              className="inline-flex min-h-9 items-center gap-2 whitespace-nowrap font-editorial text-xl tracking-tight text-[#F5F2EB] transition-colors hover:text-[#D9AE5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]"
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full bg-[#D9AE5F] shadow-[0_0_10px_rgba(217,174,95,0.65)]"
              />
              <span>Souala Elhoussine</span>
            </a>

            <span className="hidden items-center gap-2 whitespace-nowrap border-l border-[#1E2D4F] pl-3 font-mono text-[11px] text-[#98A7C4] 2xl:inline-flex">
              <span>Akakus</span>
              <span aria-hidden="true" className="text-[#D9AE5F]/65">
                ·
              </span>
              <span>Kodotiq</span>
              <span aria-hidden="true" className="text-[#D9AE5F]/65">
                ·
              </span>
              <span>USTHB</span>
            </span>
          </div>

          <nav aria-label="Primary navigation" className="hidden items-center gap-0.5 lg:flex">
            {WORKBENCH_MODES.map((mode) => {
              const isCurrent = activeMode === mode.id
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => switchMode(mode.id, true)}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={cn(
                    'inline-flex h-8 min-w-[32px] items-center whitespace-nowrap rounded-full px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]',
                    isCurrent
                      ? 'bg-[#172340] text-[#D9AE5F]'
                      : 'text-[#98A7C4] hover:bg-[#111A30] hover:text-[#F5F2EB]',
                  )}
                >
                  {mode.label}
                </button>
              )
            })}
            <span aria-hidden="true" className="mx-1 h-3.5 w-px bg-[#1E2D4F]" />
            <Link
              href={editionHref('/blogs')}
              className="inline-flex h-8 min-w-[32px] items-center whitespace-nowrap rounded-full px-2.5 text-xs font-medium text-[#98A7C4] transition-colors hover:bg-[#111A30] hover:text-[#F5F2EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]"
            >
              Blogs
            </Link>
            <Link
              href={editionHref('/bio')}
              className="inline-flex h-8 min-w-[32px] items-center whitespace-nowrap rounded-full px-2.5 text-xs font-medium text-[#98A7C4] transition-colors hover:bg-[#111A30] hover:text-[#F5F2EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]"
            >
              Bio
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenBenchmarks}
              aria-label={`Telemetry · ${fastestLatencyMs}ms — open live benchmarks report`}
              className="inline-flex h-8 min-h-[32px] items-center gap-2 whitespace-nowrap rounded-full border border-[#D9AE5F]/45 bg-[#111A30] px-3 font-mono text-xs font-medium text-[#D9AE5F] tabular-nums transition-colors hover:border-[#D9AE5F] hover:bg-[#172340] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]"
            >
              <motion.span
                aria-hidden="true"
                animate={prefersReducedMotion ? undefined : { opacity: [1, 0.45, 1] }}
                transition={{ duration: 2.2, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' }}
                className="h-2 w-2 shrink-0 rounded-full bg-[#34D399]"
              />
              <Activity className="hidden h-3.5 w-3.5 sm:block" aria-hidden="true" />
              <span className="sm:hidden">Live · {fastestLatencyMs}ms</span>
              <span className="hidden sm:inline">Telemetry · {fastestLatencyMs}ms</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#1E2D4F] bg-[#111A30] text-[#F5F2EB] transition-colors hover:border-[#D9AE5F]/55 hover:text-[#D9AE5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F] lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              aria-label="Mobile navigation"
              initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
              className="overflow-hidden border-t border-[#1E2D4F] bg-[#111A30]/95 backdrop-blur-xl lg:hidden"
            >
              <div className="flex flex-col gap-1 px-4 py-3">
                {WORKBENCH_MODES.map((mode) => {
                  const Icon = mode.icon
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => switchMode(mode.id, true)}
                      className={cn(
                        'inline-flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]',
                        activeMode === mode.id
                          ? 'bg-[#172340] text-[#D9AE5F]'
                          : 'text-[#F5F2EB] hover:bg-[#172340] hover:text-[#D9AE5F]',
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span>{mode.label}</span>
                    </button>
                  )
                })}
                <div className="my-1 border-t border-[#1E2D4F]" />
                <Link
                  href={editionHref('/blogs')}
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-[#F5F2EB] transition-colors hover:bg-[#172340] hover:text-[#D9AE5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]"
                >
                  Blogs
                </Link>
                <Link
                  href={editionHref('/bio')}
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-[#F5F2EB] transition-colors hover:bg-[#172340] hover:text-[#D9AE5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]"
                >
                  Bio
                </Link>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* ====================================================================
          DESKTOP SPATIAL STUDIO WORKBENCH OS (lg+: locked 100dvh, zero scroll)
          ==================================================================== */}
      <div className="relative z-10 flex flex-1 flex-col justify-between px-4 pt-5 pb-8 lg:min-h-0 lg:px-6 lg:pt-2.5 lg:pb-2.5">
        {/* Non-overlapping invisible hash anchors for inactive desktop modes (and #work when mobile console is on another tab) */}
        {WORKBENCH_MODES.map((mode) => {
          const isMountedInDesktopConsole =
            activeMode === mode.id && (mode.id !== 'systems' || Boolean(activeProject))
          const isMountedInMobileStack = !isDesktopViewport && mode.id !== 'systems'
          if (isMountedInDesktopConsole || isMountedInMobileStack) return null
          return (
            <span
              key={`anchor-${mode.anchorId}`}
              id={mode.anchorId}
              aria-hidden="true"
              className="sr-only"
            />
          )
        })}

        {/* Left Void — Colossal Cropped High-Contrast Kintsugi Gold Seal Pillar (z-0, behind solid console) */}
        <motion.div
          aria-hidden="true"
          style={prefersReducedMotion ? undefined : { x: railX, y: railY }}
          className="pointer-events-none absolute top-1/2 -left-10 z-0 hidden -translate-y-1/2 flex-col items-start gap-3 select-none lg:flex xl:-left-6"
        >
          <span className="ml-12 rounded-full border border-[#D9AE5F]/45 bg-[#0A101F]/92 px-3 py-1 font-mono text-[11px] font-semibold tracking-[0.2em] text-[#D9AE5F] tabular-nums xl:ml-10">
            {activeMode === 'systems'
              ? `${String(activeProjectIndex + 1).padStart(2, '0')} / ${String(allOrdered.length).padStart(2, '0')}`
              : `${String(WORKBENCH_MODES.findIndex((m) => m.id === activeMode) + 1).padStart(2, '0')} / ${String(WORKBENCH_MODES.length).padStart(2, '0')}`}
          </span>

          <AnimatePresence mode="wait">
            <motion.span
              key={`yoru-left-seal-${activeKanji.glyph}`}
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.04 }}
              transition={prefersReducedMotion ? { duration: 0 } : YORU_WINDOW_SPRING}
              className="block font-kanji text-[clamp(14rem,22vw,23rem)] leading-none font-black text-[#D9AE5F]/85 drop-shadow-[5px_5px_0_rgba(245,242,235,0.22)]"
            >
              {activeKanji.glyph}
            </motion.span>
          </AnimatePresence>
        </motion.div>

        {/* Right Void — Brutally Massive High-Contrast Bone-Ivory & Gold Vertical Kanshi Couplet (z-0) */}
        <motion.div
          aria-hidden="true"
          data-kanji-poem="vertical"
          style={prefersReducedMotion ? undefined : { x: kanjiX, y: kanjiY }}
          className="pointer-events-none absolute top-1/2 z-0 hidden -translate-y-1/2 items-start gap-2.5 select-none lg:right-2 lg:flex xl:right-5"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeKanji.poem.line1}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={prefersReducedMotion ? { duration: 0 } : YORU_WINDOW_SPRING}
              className="flex items-start gap-2.5 xl:gap-3.5"
            >
              <span
                className="mt-10 font-kanji leading-[0.96] font-black tracking-[0.08em] text-[#D9AE5F]/88"
                style={{
                  writingMode: 'vertical-rl',
                  textOrientation: 'upright',
                  fontSize: 'clamp(3.7rem, 6.5vw, 6.85rem)',
                }}
              >
                {activeKanji.poem.line2}
              </span>
              <span
                className="font-kanji leading-[0.96] font-black tracking-[0.08em] text-[#F5F2EB]/92 drop-shadow-[4px_4px_0_rgba(217,174,95,0.42)]"
                style={{
                  writingMode: 'vertical-rl',
                  textOrientation: 'upright',
                  fontSize: 'clamp(4.1rem, 7.2vw, 7.6rem)',
                }}
              >
                {activeKanji.poem.line1}
              </span>
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {/* Center Workbench Stack: Quiet Editorial Headline + 100% Solid Lacquer Console */}
        <div className="relative z-10 flex w-full flex-1 flex-col items-center justify-center lg:min-h-0">
          {/* Compact Studio Hero Headline (protected by feathered midnight pill so flanking Kanji never collide) */}
          <div className="mb-5 text-center lg:mb-2 xl:mb-2.5">
            <div
              aria-hidden="true"
              className="mb-2 inline-flex items-center gap-2.5 lg:hidden"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center border border-[#D9AE5F] bg-[#D9AE5F] font-kanji text-xl font-black text-[#0A101F]">
                {activeKanji.glyph}
              </span>
              <span className="font-kanji text-2xl leading-none font-black tracking-[0.12em] text-[#F5F2EB]">
                {activeKanji.poem.line1}
              </span>
            </div>
            <div className="inline-block rounded-full bg-[#0A101F]/92 px-5 py-1 backdrop-blur-sm">
              <h1 className="mx-auto max-w-4xl text-balance font-editorial text-[2rem] leading-[1.06] tracking-[-0.02em] text-[#F5F2EB] sm:text-[2.75rem] lg:text-[1.5rem] lg:leading-[1.15] xl:text-[1.9rem]">
                Engineered for production. Validated on quantum hardware.
              </h1>
            </div>
            <p className="mt-2 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-xs text-[#98A7C4] sm:text-sm lg:hidden">
              <span>Software Engineer @ Akakus</span>
              <span aria-hidden="true" className="text-[#D9AE5F]/75">
                ·
              </span>
              <span>Co-Founder @ Kodotiq</span>
              <span aria-hidden="true" className="text-[#D9AE5F]/75">
                ·
              </span>
              <span>PhD Researcher @ USTHB</span>
            </p>
          </div>

          {/* Centerpiece Floating Solid Lacquer Workbench Console (100% opaque so flanking Kanji crop cleanly behind it!) */}
          <div
            className={cn(
              'relative flex w-full flex-col rounded-[22px] border border-[#1E2D4F] bg-[#111A30] shadow-[0_32px_100px_-24px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(217,174,95,0.28)] transition-[max-width] duration-300 lg:min-h-0',
              activeMode === 'systems'
                ? 'max-w-[920px] lg:max-w-[min(100%,944px,calc((100dvh_-_20rem)_*_1.7778_+_1.5rem))]'
                : 'max-w-[1080px] lg:max-h-[calc(100dvh_-_12.5rem)]',
            )}
          >
            <KintsugiCornerBrackets />

            {/* Console Chrome Titlebar with 6 layoutId Workbench Mode Tabs */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#1E2D4F] px-3 py-2 sm:px-4 lg:h-[46px] lg:flex-nowrap lg:py-0">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#D9AE5F]/55 bg-[#172340] font-kanji text-xs font-bold text-[#D9AE5F]"
                >
                  {activeKanji.glyph}
                </span>
                <span className="truncate text-xs font-semibold text-[#F5F2EB] sm:text-sm">
                  {activeTitleText}
                </span>
                {activeMode === 'systems' && activeProject?.is_live && (
                  <span
                    className="h-2 w-2 shrink-0 rounded-full bg-[#34D399] shadow-[0_0_8px_rgba(52,211,153,0.75)]"
                    aria-hidden="true"
                  />
                )}
              </div>

              {/* 6 Workbench Mode Tabs (WAI-ARIA arrow-key navigation + live Speed pill) */}
              <div
                role="tablist"
                aria-label="Workbench modes"
                onKeyDown={(e) => {
                  const idx = WORKBENCH_MODES.findIndex((m) => m.id === activeMode)
                  if (idx < 0) return
                  let nextIdx: number | null = null
                  if (e.key === 'ArrowRight') nextIdx = (idx + 1) % WORKBENCH_MODES.length
                  else if (e.key === 'ArrowLeft')
                    nextIdx = (idx - 1 + WORKBENCH_MODES.length) % WORKBENCH_MODES.length
                  else if (e.key === 'Home') nextIdx = 0
                  else if (e.key === 'End') nextIdx = WORKBENCH_MODES.length - 1
                  if (nextIdx === null) return
                  e.preventDefault()
                  const nextMode = WORKBENCH_MODES[nextIdx]
                  switchMode(nextMode.id)
                  document.getElementById(`yoru-tab-${nextMode.id}`)?.focus()
                }}
                className="flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-[#1E2D4F] bg-[#0A101F]/80 p-0.5"
              >
                {WORKBENCH_MODES.map((mode) => {
                  const isActive = activeMode === mode.id
                  const isBenchmarksTab = mode.id === 'benchmarks'
                  return (
                    <button
                      key={mode.id}
                      id={`yoru-tab-${mode.id}`}
                      type="button"
                      role="tab"
                      tabIndex={isActive ? 0 : -1}
                      aria-selected={isActive}
                      aria-controls={mode.anchorId}
                      title={
                        isBenchmarksTab
                          ? `${mode.label} — ${fastestSecondsLabel} (${fastestLatencyMs}ms), ${blinkMultiple}× faster than a human blink (press ${mode.shortcut})`
                          : `${mode.label} (press ${mode.shortcut})`
                      }
                      onClick={() => switchMode(mode.id)}
                      className={cn(
                        'relative inline-flex h-9 min-w-[32px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#D9AE5F] sm:px-2.5 sm:text-xs lg:h-8',
                        isActive
                          ? 'text-[#0A101F]'
                          : isBenchmarksTab
                            ? 'text-[#F5F2EB] hover:text-[#D9AE5F]'
                            : 'text-[#98A7C4] hover:text-[#F5F2EB]',
                      )}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="yoru-workbench-mode-pill"
                          transition={prefersReducedMotion ? { duration: 0 } : TAB_INDICATOR_SPRING}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-full bg-[#D9AE5F] shadow-[0_0_16px_-4px_rgba(217,174,95,0.65)]"
                        />
                      )}
                      <span className="relative z-10 xl:hidden">{mode.shortLabel}</span>
                      <span className="relative z-10 hidden xl:inline">{mode.label}</span>
                      {isBenchmarksTab && (
                        <span
                          className={cn(
                            'relative z-10 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums',
                            isActive
                              ? 'bg-[#0A101F]/15 text-[#0A101F]'
                              : 'border border-[#34D399]/40 bg-[#0F2E28] text-[#34D399]',
                          )}
                        >
                          {!isActive && (
                            <motion.span
                              aria-hidden="true"
                              animate={
                                prefersReducedMotion ? undefined : { opacity: [1, 0.4, 1] }
                              }
                              transition={{
                                duration: 2.2,
                                repeat: Number.POSITIVE_INFINITY,
                                ease: 'easeInOut',
                              }}
                              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#34D399]"
                            />
                          )}
                          <span className="xl:hidden">{blinkMultiple}×</span>
                          <span className="hidden xl:inline">
                            {fastestLatencyMs}ms · {blinkMultiple}×
                          </span>
                          <span className="sr-only">
                            ({fastestSecondsLabel}, faster than a human blink)
                          </span>
                        </span>
                      )}
                      <span
                        aria-hidden="true"
                        className={cn(
                          'relative z-10 hidden font-mono text-[10px] 2xl:inline',
                          isActive ? 'text-[#0A101F]/80' : 'text-[#98A7C4]',
                        )}
                      >
                        {mode.shortcut}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Active Console Body (immediate mount for instant hash/tab responsiveness) */}
            <div>
              {activeMode === 'systems' && activeProject && (
                <motion.section
                  key="mode-systems"
                  id="work"
                  role="tabpanel"
                  aria-labelledby="yoru-tab-systems"
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, y: 10, scale: 0.992 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -8, scale: 0.992 }
                  }
                  transition={prefersReducedMotion ? { duration: 0 } : YORU_WINDOW_SPRING}
                  className="flex flex-col p-2 sm:p-2.5 lg:p-3"
                >
                  {/* Full-bleed edge-to-edge 16:9 Stage with exact viewport-safe width cap */}
                  <div className="mx-auto w-full lg:max-w-[min(100%,920px,calc((100dvh_-_20rem)_*_1.7778))]">
                    <E2EVideoStage
                      project={activeProject}
                      priority
                      active={activeMode === 'systems'}
                      compact
                      onInspect={() => onInspectProject(activeProject, 'overview')}
                      className="rounded-xl border border-[#D9AE5F]/35 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.75)]"
                    />
                  </div>

                  {/* Crisp Single-Line Stage Footer (clean stack on mobile, zero mid-word clipping) */}
                  <div className="mt-2.5 flex flex-col gap-3 rounded-xl border border-[#1E2D4F] bg-[#0A101F]/65 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between lg:mt-2 lg:h-[46px] lg:py-0">
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-2.5">
                      <h2 className="shrink-0 text-sm font-semibold text-[#F5F2EB]">
                        {activeProject.title}
                      </h2>
                      {activeProject.tagline && (
                        <>
                          <span
                            aria-hidden="true"
                            className="hidden text-[#D9AE5F]/60 sm:inline"
                          >
                            —
                          </span>
                          <p className="min-w-0 text-xs leading-snug text-[#98A7C4] sm:truncate">
                            {activeProject.tagline}
                          </p>
                        </>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:gap-2">
                      {activeMetric && (
                        <span
                          className={cn(
                            'inline-flex h-8 min-h-[32px] items-center gap-1.5 rounded-full border px-2.5 font-mono text-[11px] font-medium tabular-nums',
                            activeMetric.isLiveLatency
                              ? 'border-[#34D399]/35 bg-[#0F2E28] text-[#34D399]'
                              : 'border-[#1E2D4F] bg-[#172340] text-[#F5F2EB]',
                          )}
                        >
                          {activeMetric.isLiveLatency && (
                            <span
                              className="h-1.5 w-1.5 rounded-full bg-[#34D399]"
                              aria-hidden="true"
                            />
                          )}
                          {activeMetric.text}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => onInspectProject(activeProject, 'overview')}
                        aria-label={`Inspect ${activeProject.title}`}
                        className="inline-flex h-8 min-h-[32px] items-center gap-1.5 rounded-full bg-[#D9AE5F] px-3 text-xs font-semibold text-[#0A101F] transition-colors hover:bg-[#E4BE74] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A101F]"
                      >
                        <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Inspect</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onInspectProject(activeProject, 'architecture')}
                        aria-label={`View system architecture for ${activeProject.title}`}
                        className="inline-flex h-8 min-h-[32px] items-center gap-1.5 rounded-full border border-[#D9AE5F]/45 bg-[#172340] px-3 text-xs font-medium text-[#D9AE5F] transition-colors hover:border-[#D9AE5F] hover:bg-[#1E2D4F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]"
                      >
                        <Network className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Architecture</span>
                      </button>

                      {activeVisitUrl && (
                        <a
                          href={activeVisitUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Visit ${activeProject.title}`}
                          className="inline-flex h-8 min-h-[32px] items-center gap-1 rounded-full border border-[#1E2D4F] bg-[#111A30] px-3 text-xs font-medium text-[#F5F2EB] transition-colors hover:border-[#D9AE5F]/65 hover:text-[#D9AE5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]"
                        >
                          <span>Visit</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </motion.section>
              )}

              {activeMode === 'benchmarks' && (
                <motion.section
                  key="mode-benchmarks"
                  id={isDesktopViewport ? 'benchmarks' : undefined}
                  role="tabpanel"
                  aria-labelledby="yoru-tab-benchmarks"
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, y: 10, scale: 0.992 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -8, scale: 0.992 }
                  }
                  transition={prefersReducedMotion ? { duration: 0 } : YORU_WINDOW_SPRING}
                  className="p-4 sm:p-6 lg:max-h-[calc(100dvh_-_15.5rem)] lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-color:#1E2D4F_transparent] lg:[scrollbar-width:thin]"
                >
                  <ClientBenchmarkShowcase
                    liveApps={liveApps}
                    stressReport={stressReport}
                    onOpenFullReport={onOpenBenchmarks}
                    accentColor="#D9AE5F"
                    verifiedColor="#34D399"
                  />
                </motion.section>
              )}

              {activeMode === 'career' && (
                <motion.section
                  key="mode-career"
                  id={isDesktopViewport ? 'career' : undefined}
                  role="tabpanel"
                  aria-labelledby="yoru-tab-career"
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, y: 10, scale: 0.992 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -8, scale: 0.992 }
                  }
                  transition={prefersReducedMotion ? { duration: 0 } : YORU_WINDOW_SPRING}
                  className="p-4 sm:p-6 lg:max-h-[calc(100dvh_-_15.5rem)] lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-color:#1E2D4F_transparent] lg:[scrollbar-width:thin]"
                >
                  <div className="mb-5 flex items-end justify-between gap-4">
                    <div>
                      <h2 className="font-editorial text-2xl tracking-tight text-[#F5F2EB] sm:text-3xl">
                        Experience Dossier
                      </h2>
                      <p className="mt-1 text-xs text-[#98A7C4] sm:text-sm">
                        Industrial software, SaaS leadership, and systems engineering trajectory.
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#D9AE5F] tabular-nums">
                      {experiences.length} roles
                    </span>
                  </div>
                  <YoruCareerAccordion experiences={experiences} />
                </motion.section>
              )}

              {activeMode === 'open-source' && (
                <motion.section
                  key="mode-open-source"
                  id={isDesktopViewport ? 'open-source' : undefined}
                  role="tabpanel"
                  aria-labelledby="yoru-tab-open-source"
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, y: 10, scale: 0.992 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -8, scale: 0.992 }
                  }
                  transition={prefersReducedMotion ? { duration: 0 } : YORU_WINDOW_SPRING}
                  className="p-4 sm:p-6 lg:max-h-[calc(100dvh_-_15.5rem)] lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-color:#1E2D4F_transparent] lg:[scrollbar-width:thin]"
                >
                  <div className="mb-5 flex items-end justify-between gap-4">
                    <div>
                      <h2 className="font-editorial text-2xl tracking-tight text-[#F5F2EB] sm:text-3xl">
                        Open Source
                      </h2>
                      <p className="mt-1 text-xs text-[#98A7C4] sm:text-sm">
                        Merged pull requests and ecosystem contributions across web frameworks and quantum SDKs.
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#D9AE5F] tabular-nums">
                      {openSource.length} contributions
                    </span>
                  </div>
                  <YoruOpenSourcePanel items={openSource} />
                </motion.section>
              )}

              {activeMode === 'research' && (
                <motion.section
                  key="mode-research"
                  id={isDesktopViewport ? 'research' : undefined}
                  role="tabpanel"
                  aria-labelledby="yoru-tab-research"
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, y: 10, scale: 0.992 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -8, scale: 0.992 }
                  }
                  transition={prefersReducedMotion ? { duration: 0 } : YORU_WINDOW_SPRING}
                  className="p-4 sm:p-6 lg:max-h-[calc(100dvh_-_15.5rem)] lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-color:#1E2D4F_transparent] lg:[scrollbar-width:thin]"
                >
                  <div className="mb-5 flex items-end justify-between gap-4">
                    <div>
                      <h2 className="font-editorial text-2xl tracking-tight text-[#F5F2EB] sm:text-3xl">
                        Quantum Research
                      </h2>
                      <p className="mt-1 text-xs text-[#98A7C4] sm:text-sm">
                        Post-quantum security, peer-reviewed papers, benchmarks, and research credentials.
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#D9AE5F] tabular-nums">
                      USTHB · RIIMA Lab
                    </span>
                  </div>
                  <YoruResearchTabs
                    researchPapers={researchPapers}
                    researchCredentials={researchCredentials}
                    layoutIdPrefix="desktop"
                    prefersReducedMotion={prefersReducedMotion}
                  />
                </motion.section>
              )}

              {activeMode === 'education' && (
                <motion.section
                  key="mode-education"
                  id={isDesktopViewport ? 'education' : undefined}
                  role="tabpanel"
                  aria-labelledby="yoru-tab-education"
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, y: 10, scale: 0.992 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -8, scale: 0.992 }
                  }
                  transition={prefersReducedMotion ? { duration: 0 } : YORU_WINDOW_SPRING}
                  className="p-4 sm:p-6 lg:max-h-[calc(100dvh_-_15.5rem)] lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-color:#1E2D4F_transparent] lg:[scrollbar-width:thin]"
                >
                  <div className="mb-5 flex items-end justify-between gap-4">
                    <div>
                      <h2 className="font-editorial text-2xl tracking-tight text-[#F5F2EB] sm:text-3xl">
                        Education
                      </h2>
                      <p className="mt-1 text-xs text-[#98A7C4] sm:text-sm">
                        Doctoral research and engineering degree foundations.
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#D9AE5F] tabular-nums">
                      {educations.length} degrees
                    </span>
                  </div>
                  <YoruEducationPanel educations={educations} />
                </motion.section>
              )}
            </div>
          </div>

          {/* Mobile Touch-Friendly Project Strip (< lg) */}
          <div className="mt-4 w-full max-w-[920px] lg:hidden">
            <div
              role="group"
              aria-label="Flagship systems selector"
              className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-2"
            >
              {flagshipProjects.map((project, idx) => {
                const isActive = activeProject?.id === project.id && activeMode === 'systems'
                const label = getFilmstripLabel(project)
                const kanjiHint = getKanjiForIndex(idx)
                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => selectProjectFromDock(project.id)}
                    aria-pressed={isActive}
                    className={cn(
                      'inline-flex h-10 shrink-0 snap-start items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]',
                      isActive
                        ? 'border-[#D9AE5F] bg-[#D9AE5F] font-semibold text-[#0A101F]'
                        : 'border-[#1E2D4F] bg-[#111A30] text-[#F5F2EB]',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'font-kanji text-xs',
                        isActive ? 'text-[#0A101F]' : 'text-[#D9AE5F]',
                      )}
                    >
                      {kanjiHint.glyph}
                    </span>
                    <span>{label}</span>
                  </button>
                )
              })}
              {archiveProjects.length > 0 && (
                <button
                  type="button"
                  onClick={() => setArchiveOpen((prev) => !prev)}
                  aria-expanded={archiveOpen}
                  className={cn(
                    'inline-flex h-10 shrink-0 snap-start items-center gap-1 rounded-full border px-3.5 font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]',
                    archiveOpen || isArchiveProjectActive
                      ? 'border-[#D9AE5F] bg-[#172340] text-[#D9AE5F]'
                      : 'border-[#1E2D4F] bg-[#0A101F] text-[#98A7C4]',
                  )}
                >
                  <span>+{archiveProjects.length} Archive</span>
                  <ChevronDown
                    className={cn('h-3.5 w-3.5 transition-transform', archiveOpen && 'rotate-180')}
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>

            <AnimatePresence initial={false}>
              {archiveOpen && archiveProjects.length > 0 && (
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="mt-2 flex flex-wrap gap-2 rounded-2xl border border-[#1E2D4F] bg-[#111A30]/95 p-3">
                    {archiveProjects.map((project) => {
                      const isActive = activeProject?.id === project.id
                      const metric = getMetricBadge(project, latencyMap)
                      return (
                        <button
                          key={project.id}
                          type="button"
                          onClick={() => selectProjectFromDock(project.id)}
                          aria-pressed={isActive}
                          className={cn(
                            'inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]',
                            isActive
                              ? 'border-[#D9AE5F] bg-[#D9AE5F] font-semibold text-[#0A101F]'
                              : 'border-[#1E2D4F] bg-[#172340] text-[#F5F2EB]',
                          )}
                        >
                          <span>{getFilmstripLabel(project)}</span>
                          {metric && (
                            <span
                              className={cn(
                                'font-mono text-[10px] tabular-nums',
                                isActive ? 'text-[#0A101F]/80' : 'text-[#98A7C4]',
                              )}
                            >
                              {metric.text}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Bottom Magnetic Magnifying Project Dock + Integrated Studio Footer Rail (lg+) */}
        <div className="relative z-30 mt-3 hidden shrink-0 items-center justify-center lg:grid lg:grid-cols-1 xl:grid-cols-[1fr_auto_1fr] xl:gap-4">
          {/* Quiet Left Edge Studio Signature (xl+ shares dock row to save vertical pixels on 1280x720) */}
          <div className="hidden items-center gap-2 text-[11px] text-[#98A7C4] xl:flex">
            <span className="font-editorial text-sm text-[#F5F2EB]">Souala Elhoussine</span>
            <span aria-hidden="true" className="text-[#D9AE5F]/65">
              ·
            </span>
            <span>Algiers &amp; Remote</span>
          </div>

          {/* Center Magnetic Magnifying Dock */}
          <div className="flex justify-center">
            <div
              role="group"
              aria-label="Magnetic project dock"
              onMouseMove={(e) => {
                if (!prefersReducedMotion && canHoverPointer) {
                  dockMouseX.set(e.clientX)
                }
              }}
              onMouseLeave={() => dockMouseX.set(Number.POSITIVE_INFINITY)}
              className="relative flex items-end gap-1.5 rounded-2xl border border-[#1E2D4F] bg-[#111A30]/90 px-2.5 pt-1.5 pb-2 shadow-[0_20px_50px_-14px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(217,174,95,0.24)] backdrop-blur-xl xl:gap-2 xl:px-3"
            >
              {flagshipProjects.map((project, idx) => (
                <DockItem
                  key={project.id}
                  project={project}
                  kanji={getKanjiForIndex(idx)}
                  metric={getMetricBadge(project, latencyMap)}
                  mouseX={dockMouseX}
                  isActive={activeMode === 'systems' && activeProject?.id === project.id}
                  prefersReducedMotion={prefersReducedMotion}
                  onSelect={() => selectProjectFromDock(project.id)}
                />
              ))}

              {archiveProjects.length > 0 && (
                <>
                  <span
                    aria-hidden="true"
                    className="mx-1 mb-1 h-7 w-px shrink-0 bg-[#1E2D4F]"
                  />

                  <div ref={archiveWrapRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setArchiveOpen((prev) => !prev)}
                      aria-expanded={archiveOpen}
                      aria-haspopup="menu"
                      aria-label={`+${archiveProjects.length} Arch, open archive with ${archiveProjects.length} more projects`}
                      className={cn(
                        'inline-flex h-10 min-w-[54px] items-center justify-center gap-1 rounded-xl border px-2.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F] xl:h-11 xl:min-w-[62px]',
                        archiveOpen || isArchiveProjectActive
                          ? 'border-[#D9AE5F] bg-[#172340] text-[#D9AE5F]'
                          : 'border-[#1E2D4F] bg-[#0E1629] text-[#98A7C4] hover:border-[#D9AE5F]/60 hover:text-[#F5F2EB]',
                      )}
                    >
                      <span>+{archiveProjects.length}</span>
                      <span className="hidden sm:inline">Arch</span>
                    </button>

                    {/* Upward Floating Archive Popover Drawer */}
                    <AnimatePresence>
                      {archiveOpen && (
                        <motion.div
                          role="menu"
                          aria-label="Project archive"
                          initial={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: 10, scale: 0.96 }
                          }
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: 8, scale: 0.96 }
                          }
                          transition={
                            prefersReducedMotion ? { duration: 0 } : YORU_WINDOW_SPRING
                          }
                          className="absolute right-0 bottom-full z-50 mb-3 w-[320px] origin-bottom-right rounded-2xl border border-[#D9AE5F]/40 bg-[#111A30]/96 p-2.5 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(217,174,95,0.22)] backdrop-blur-xl"
                        >
                          <div className="mb-2 flex items-center justify-between border-b border-[#1E2D4F] px-2 pb-1.5">
                            <span className="font-mono text-[11px] font-medium text-[#D9AE5F]">
                              Archive · {archiveProjects.length} Systems
                            </span>
                            <button
                              type="button"
                              onClick={() => setArchiveOpen(false)}
                              aria-label="Close archive"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#98A7C4] transition-colors hover:bg-[#172340] hover:text-[#F5F2EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          <div className="max-h-[280px] space-y-1 overflow-y-auto pr-0.5 [scrollbar-color:#1E2D4F_transparent] [scrollbar-width:thin]">
                            {archiveProjects.map((project, i) => {
                              const isActive = activeProject?.id === project.id
                              const metric = getMetricBadge(project, latencyMap)
                              const thumb = project.poster_url || project.screenshots?.[0] || null
                              const kanjiHint = getKanjiForIndex(flagshipProjects.length + i)
                              return (
                                <button
                                  key={project.id}
                                  type="button"
                                  role="menuitem"
                                  onClick={() => selectProjectFromDock(project.id)}
                                  className={cn(
                                    'flex min-h-11 w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]',
                                    isActive
                                      ? 'bg-[#D9AE5F]/15 text-[#D9AE5F]'
                                      : 'text-[#F5F2EB] hover:bg-[#172340]',
                                  )}
                                >
                                  <span className="flex h-8 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#1E2D4F] bg-[#0A101F]">
                                    {thumb ? (
                                      <img
                                        src={thumb}
                                        alt=""
                                        className="h-full w-full object-cover object-top"
                                      />
                                    ) : (
                                      <span
                                        aria-hidden="true"
                                        className="font-kanji text-sm font-bold text-[#D9AE5F]"
                                      >
                                        {kanjiHint.glyph}
                                      </span>
                                    )}
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-xs font-medium">
                                      {project.title}
                                    </span>
                                    <span className="block truncate text-[10px] text-[#98A7C4]">
                                      {project.category}
                                    </span>
                                  </span>
                                  {metric && (
                                    <span
                                      className={cn(
                                        'shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] tabular-nums',
                                        metric.isLiveLatency
                                          ? 'bg-[#0F2E28] text-[#34D399]'
                                          : 'bg-[#0A101F] text-[#98A7C4]',
                                      )}
                                    >
                                      {metric.text}
                                    </span>
                                  )}
                                </button>
                              )
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Bespoke Right Edge Contact Links inside xl+ footer rail */}
          <footer
            aria-label="Contact links"
            className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5 text-[11px] text-[#98A7C4] xl:mt-0 xl:justify-end"
          >
            <span className="mr-2 font-editorial text-xs text-[#F5F2EB] xl:hidden">
              {profile.full_name}
            </span>
            {profile.email && (
              <a
                href={`mailto:${profile.email}`}
                className="inline-flex min-h-8 min-w-[32px] items-center rounded-md px-2 transition-colors hover:text-[#D9AE5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]"
              >
                Email
              </a>
            )}
            {profile.github_url && (
              <a
                href={profile.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-8 min-w-[32px] items-center rounded-md px-2 transition-colors hover:text-[#D9AE5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]"
              >
                GitHub
              </a>
            )}
            {profile.linkedin_url && (
              <a
                href={profile.linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-8 min-w-[32px] items-center rounded-md px-2 transition-colors hover:text-[#D9AE5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]"
              >
                LinkedIn
              </a>
            )}
            <BmcFooterSupport edition="yoru-kanji" variant="compact-hud" />
          </footer>
        </div>
      </div>

      {/* ====================================================================
          MOBILE / TABLET BELOW-FOLD SECTIONS (< lg only — smooth natural scroll)
          Guarantees Speed & Scale benchmarks, Career & Quantum are always reachable
          ==================================================================== */}
      <div className="relative z-10 lg:hidden">
        <section
          id={!isDesktopViewport ? 'benchmarks' : undefined}
          aria-label="Speed and scale benchmarks"
          className="border-t border-[#1E2D4F] bg-[#0A101F]/80 px-4 py-14 sm:px-6"
        >
          <div className="mx-auto max-w-4xl rounded-3xl border border-[#1E2D4F] bg-[#111A30]/92 p-5 shadow-[inset_0_1px_0_rgba(217,174,95,0.22)] sm:p-7">
            <ClientBenchmarkShowcase
              liveApps={liveApps}
              stressReport={stressReport}
              onOpenFullReport={onOpenBenchmarks}
              accentColor="#D9AE5F"
              verifiedColor="#34D399"
            />
          </div>
        </section>

        <section
          id={!isDesktopViewport ? 'career' : undefined}
          aria-labelledby="mobile-career-heading"
          className="border-t border-[#1E2D4F] px-4 py-14 sm:px-6"
        >
          <div className="mx-auto max-w-4xl">
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2
                id="mobile-career-heading"
                className="font-editorial text-3xl tracking-tight text-[#F5F2EB]"
              >
                Experience
              </h2>
              <span className="font-mono text-xs text-[#D9AE5F] tabular-nums">
                {experiences.length} roles
              </span>
            </div>
            <YoruCareerAccordion experiences={experiences} />
          </div>
        </section>

        <section
          id={!isDesktopViewport ? 'open-source' : undefined}
          aria-labelledby="mobile-oss-heading"
          className="border-t border-[#1E2D4F] bg-[#0A101F]/80 px-4 py-14 sm:px-6"
        >
          <div className="mx-auto max-w-4xl">
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2
                id="mobile-oss-heading"
                className="font-editorial text-3xl tracking-tight text-[#F5F2EB]"
              >
                Open Source
              </h2>
              <span className="font-mono text-xs text-[#D9AE5F] tabular-nums">
                {openSource.length} contributions
              </span>
            </div>
            <YoruOpenSourcePanel items={openSource} />
          </div>
        </section>

        <section
          id={!isDesktopViewport ? 'research' : undefined}
          aria-labelledby="mobile-research-heading"
          className="border-t border-[#1E2D4F] px-4 py-14 sm:px-6"
        >
          <div className="mx-auto max-w-4xl">
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2
                id="mobile-research-heading"
                className="font-editorial text-3xl tracking-tight text-[#F5F2EB]"
              >
                Research
              </h2>
              <span className="font-mono text-xs text-[#D9AE5F] tabular-nums">
                USTHB · RIIMA Lab
              </span>
            </div>
            <YoruResearchTabs
              researchPapers={researchPapers}
              researchCredentials={researchCredentials}
              layoutIdPrefix="mobile"
              prefersReducedMotion={prefersReducedMotion}
            />
          </div>
        </section>

        <section
          id={!isDesktopViewport ? 'education' : undefined}
          aria-labelledby="mobile-education-heading"
          className="border-t border-[#1E2D4F] bg-[#0A101F]/80 px-4 py-14 sm:px-6"
        >
          <div className="mx-auto max-w-4xl">
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2
                id="mobile-education-heading"
                className="font-editorial text-3xl tracking-tight text-[#F5F2EB]"
              >
                Education
              </h2>
              <span className="font-mono text-xs text-[#D9AE5F] tabular-nums">
                {educations.length} degrees
              </span>
            </div>
            <YoruEducationPanel educations={educations} />
          </div>
        </section>

        <footer className="relative border-t border-[#1E2D4F] bg-[#0A101F] py-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1px]"
            style={{
              background:
                'linear-gradient(90deg, rgba(217,174,95,0) 0%, rgba(217,174,95,0.34) 50%, rgba(217,174,95,0) 100%)',
            }}
          />
          <div className="mx-auto max-w-4xl space-y-4 px-4 text-xs text-[#98A7C4] sm:px-6">
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2">
                <span className="font-editorial text-base text-[#F5F2EB]">{profile.full_name}</span>
                <span aria-hidden="true" className="text-[#D9AE5F]/65">
                  ·
                </span>
                <span>{profile.location}</span>
              </div>
              <div className="-mx-2 flex flex-wrap items-center gap-1">
                {profile.email && (
                  <a
                    href={`mailto:${profile.email}`}
                    className="inline-flex min-h-9 min-w-[44px] items-center justify-center rounded-md px-2.5 transition-colors hover:text-[#D9AE5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]"
                  >
                    {profile.email}
                  </a>
                )}
                {profile.github_url && (
                  <a
                    href={profile.github_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 min-w-[44px] items-center justify-center rounded-md px-2.5 transition-colors hover:text-[#D9AE5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]"
                  >
                    GitHub
                  </a>
                )}
                {profile.linkedin_url && (
                  <a
                    href={profile.linkedin_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 min-w-[44px] items-center justify-center rounded-md px-2.5 transition-colors hover:text-[#D9AE5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]"
                  >
                    LinkedIn
                  </a>
                )}
                {profile.scholar_url && (
                  <a
                    href={profile.scholar_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 min-w-[44px] items-center justify-center rounded-md px-2.5 transition-colors hover:text-[#D9AE5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]"
                  >
                    Scholar
                  </a>
                )}
                <Link
                  href={editionHref('/blogs')}
                  className="inline-flex min-h-9 min-w-[44px] items-center justify-center rounded-md px-2.5 transition-colors hover:text-[#D9AE5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]"
                >
                  Blogs
                </Link>
                <Link
                  href={editionHref('/bio')}
                  className="inline-flex min-h-9 min-w-[44px] items-center justify-center rounded-md px-2.5 transition-colors hover:text-[#D9AE5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AE5F]"
                >
                  Bio
                </Link>
              </div>
            </div>

            <BmcFooterSupport edition="yoru-kanji" variant="editorial" />
          </div>
        </footer>
      </div>
    </div>
  )
}
