import type { CSSProperties } from 'react'
import type { EducationData, ExperienceData, ProjectData, PublicationData } from '@/lib/api'
import type { LiveAppTelemetry } from '@/lib/portfolio-data'
import type { PortfolioStressReport } from '@/components/portfolio/benchmark-observatory'

export type DesignId = 'monozukuri' | 'cinema' | 'spatial' | 'kinetic'

export type EditionId =
  | 'washi-kanji'
  | 'yoru-kanji'
  | 'emerald-forest'
  | 'solenne-glacier'
  | 'swiss-vermilion'
  | 'terracotta-atelier'
  | 'geminisland-voxel'
  | 'gamepad-console'
  | 'table-workbench'
  | 'flip-tile-wall'
  | 'light-table-canvas'
  | 'plain-minimal'

export interface EditionThemeVars {
  colorScheme: 'light' | 'dark'
  background: string
  foreground: string
  card: string
  secondary: string
  muted: string
  mutedForeground: string
  border: string
  primary: string
  primaryForeground: string
}

export interface EditionMeta {
  id: EditionId
  port: number
  name: string
  interactionBadge?: string
  tagline: string
  paletteLabel: string
  paletteSwatches: [string, string, string, string]
  themeVars: EditionThemeVars
}

export const EDITION_CATALOG: EditionMeta[] = [
  {
    id: 'washi-kanji',
    port: 3001,
    name: 'Washi Art-Print Stacked Cinema',
    tagline: 'Scroll-pinned Japanese art-print card stack, counter-parallax giant woodblock Kanji (創造 · 構造 · 精密 · 実証 · 量子), magnetic CTAs, and live speed race.',
    paletteLabel: 'Warm Washi · Sumi Ink · Cinnabar',
    paletteSwatches: ['#F6F3EC', '#FDFBF7', '#151413', '#C8372D'],
    themeVars: {
      colorScheme: 'light',
      background: '#F6F3EC',
      foreground: '#151413',
      card: '#FDFBF7',
      secondary: '#EAE3D5',
      muted: '#EAE3D5',
      mutedForeground: '#57534E',
      border: '#D9D1C1',
      primary: '#151413',
      primaryForeground: '#FDFBF7',
    },
  },
  {
    id: 'yoru-kanji',
    port: 3002,
    name: 'Yoru Indigo Studio Workbench OS',
    tagline: 'Interactive spatial studio desktop with magnifying dock, floating lacquer 16:9 console, pointer lantern glow, and morphing golden Kanji.',
    paletteLabel: 'Midnight Indigo · Champagne Gold · Silk',
    paletteSwatches: ['#0A101F', '#111A30', '#D9AE5F', '#F5F2EB'],
    themeVars: {
      colorScheme: 'dark',
      background: '#0A101F',
      foreground: '#F5F2EB',
      card: '#111A30',
      secondary: '#182442',
      muted: '#182442',
      mutedForeground: '#98A7C4',
      border: '#1E2D4F',
      primary: '#D9AE5F',
      primaryForeground: '#0A101F',
    },
  },
  {
    id: 'emerald-forest',
    port: 3003,
    name: 'Cypress Horizontal 3D-Tilt Cinema',
    tagline: 'Scroll-linked horizontal widescreen 16:9 cinema carousel, 3D mouse-tilt plates, cursor emerald spotlight, and botanical speed race.',
    paletteLabel: 'Deep Cypress · Mineral Jade · Electric Mint',
    paletteSwatches: ['#0B1915', '#11251F', '#34D399', '#ECFDF5'],
    themeVars: {
      colorScheme: 'dark',
      background: '#0B1915',
      foreground: '#ECFDF5',
      card: '#11251F',
      secondary: '#163028',
      muted: '#163028',
      mutedForeground: '#94B8AA',
      border: '#21453A',
      primary: '#34D399',
      primaryForeground: '#071712',
    },
  },
  {
    id: 'solenne-glacier',
    port: 3004,
    name: 'Glacier 3D Isometric Spatial Tower',
    tagline: 'True hardware-accelerated 3D-CSS isometric stacked glass floor plates that extrude in 3D space beside an Arctic 16:9 viewport.',
    paletteLabel: 'Glacier Mist · Arctic White · Klein Cobalt',
    paletteSwatches: ['#E8F0FA', '#FFFFFF', '#0B1F3A', '#1D4ED8'],
    themeVars: {
      colorScheme: 'light',
      background: '#E8F0FA',
      foreground: '#0B1F3A',
      card: '#FFFFFF',
      secondary: '#DAE6F5',
      muted: '#DAE6F5',
      mutedForeground: '#3B5374',
      border: '#C3D4EA',
      primary: '#1D4ED8',
      primaryForeground: '#FFFFFF',
    },
  },
  {
    id: 'swiss-vermilion',
    port: 3005,
    name: 'Zurich Kinetic Marquee & Packet Flow',
    tagline: 'Scroll-velocity reactive Swiss marquee + spring-expanding typographic rows revealing 16:9 E2E video beside a live 0.07s SVG packet simulator.',
    paletteLabel: 'Gallery Chalk · Carbon Rule · Swiss Vermilion',
    paletteSwatches: ['#F7F6F2', '#FFFFFF', '#111111', '#C9331D'],
    themeVars: {
      colorScheme: 'light',
      background: '#F7F6F2',
      foreground: '#111111',
      card: '#FFFFFF',
      secondary: '#ECEAE3',
      muted: '#ECEAE3',
      mutedForeground: '#4A4A46',
      border: '#181818',
      primary: '#C9331D',
      primaryForeground: '#FFFFFF',
    },
  },
  {
    id: 'terracotta-atelier',
    port: 3006,
    name: 'Sandstone Curtain-Reveal Monograph',
    tagline: 'Staggered curtain-reveal masthead, auto-advancing Aubergine progress scrubber deck, 2-speed parallax archive, and client speed race.',
    paletteLabel: 'Limestone Sand · Soft Cream · Deep Aubergine',
    paletteSwatches: ['#EFE8DC', '#FAF6EF', '#1F1713', '#7A2842'],
    themeVars: {
      colorScheme: 'light',
      background: '#EFE8DC',
      foreground: '#1F1713',
      card: '#FAF6EF',
      secondary: '#E3D9C7',
      muted: '#E3D9C7',
      mutedForeground: '#5C4D43',
      border: '#CFC3AE',
      primary: '#7A2842',
      primaryForeground: '#FAF6EF',
    },
  },
  {
    id: 'geminisland-voxel',
    port: 3007,
    name: 'SoualaIsland 3D Voxel World',
    interactionBadge: '3D VOXEL GAME · NO SCROLL',
    tagline: 'Playable Three.js 3D voxel island inspired by Minecraft & GeminIsland — Pan, Orbit, or Walk (WASD) between 14 3D system landmarks, 75ms server towers, OSS forge, and Quantum dome.',
    paletteLabel: 'Voxel Meadow · Sky Cyan · Sunlit Sand · Road Slate',
    paletteSwatches: ['#7BC950', '#7EC8E3', '#F4E7C5', '#2A3038'],
    themeVars: {
      colorScheme: 'light',
      background: '#EAF6FC',
      foreground: '#182218',
      card: '#FFFFFF',
      secondary: '#DCF0E2',
      muted: '#DCF0E2',
      mutedForeground: '#3F5444',
      border: '#B8D8C2',
      primary: '#2E7D32',
      primaryForeground: '#FFFFFF',
    },
  },
  {
    id: 'gamepad-console',
    port: 3008,
    name: 'SOUALA-BOY Tactile Gamepad OS',
    interactionBadge: 'GAMEPAD CONSOLE · NO SCROLL',
    tagline: 'Zero-scroll handheld hardware console with clickable + keyboard D-Pad, A/B/X/Y action buttons, L1/R1 bumpers, playable 75ms drag-race cartridge, and IPS 16:9 screen.',
    paletteLabel: 'Magnesium Chassis · IPS Obsidian · Arcade Crimson · Phosphor',
    paletteSwatches: ['#1C212B', '#0B1017', '#FF3B30', '#38F28D'],
    themeVars: {
      colorScheme: 'dark',
      background: '#1C212B',
      foreground: '#F1F5F9',
      card: '#0D131C',
      secondary: '#262D3B',
      muted: '#262D3B',
      mutedForeground: '#94A3B8',
      border: '#333C4D',
      primary: '#38F28D',
      primaryForeground: '#09110D',
    },
  },
  {
    id: 'table-workbench',
    port: 3009,
    name: 'Zero-Scroll Data-Table & Split Inspector',
    interactionBadge: 'TABLE OS · NO SCROLL',
    tagline: 'Full-viewport spreadsheet & ledger UI with live formula bar, 6 worksheet tabs, ↑/↓ keyboard row selection, inline latency spark-bars, and pinned 50/50 16:9 video + SVG architecture pane.',
    paletteLabel: 'Sheet Alabaster · Grid Hairline · Selection Cobalt · Emerald',
    paletteSwatches: ['#F5F7FA', '#FFFFFF', '#1D4ED8', '#0F172A'],
    themeVars: {
      colorScheme: 'light',
      background: '#F5F7FA',
      foreground: '#0F172A',
      card: '#FFFFFF',
      secondary: '#E9EEF5',
      muted: '#E9EEF5',
      mutedForeground: '#475569',
      border: '#CBD5E1',
      primary: '#1D4ED8',
      primaryForeground: '#FFFFFF',
    },
  },
  {
    id: 'flip-tile-wall',
    port: 3010,
    name: '100vh Pop-Bauhaus 3D Flip-Tile Wall',
    interactionBadge: 'FLIP-TILE WALL · NO SCROLL',
    tagline: 'True single-screen edge-to-edge Bauhaus mosaic where every panel flips 180° in 3D or opens in-wall drawers around a live 16:9 stage and playable 8-step latency waveform synth.',
    paletteLabel: 'Pop Pink · Signal Tangerine · Mint · Pure Ink',
    paletteSwatches: ['#F2EFE6', '#FF9CE3', '#FF5429', '#38D878'],
    themeVars: {
      colorScheme: 'light',
      background: '#F2EFE6',
      foreground: '#111111',
      card: '#FFFFFF',
      secondary: '#E6E2D6',
      muted: '#E6E2D6',
      mutedForeground: '#3F3E3A',
      border: '#111111',
      primary: '#FF5429',
      primaryForeground: '#111111',
    },
  },
  {
    id: 'light-table-canvas',
    port: 3011,
    name: 'Spatial Blueprint Light-Table Canvas',
    interactionBadge: '2D SPATIAL CANVAS · NO SCROLL',
    tagline: 'Pan-and-zoom backlit architectural light-table with fiber-optic pulse wires connecting 14 specimen plates around a live 16:9 viewport, mini-map radar, and spring zone beacons.',
    paletteLabel: 'Backlit Slate · Cyan Trace · Amber Fiducial · Acetate',
    paletteSwatches: ['#0D131A', '#151F2B', '#38BDF8', '#F59E0B'],
    themeVars: {
      colorScheme: 'dark',
      background: '#0D131A',
      foreground: '#E2E8F0',
      card: '#151F2B',
      secondary: '#1C2938',
      muted: '#1C2938',
      mutedForeground: '#8CA2B8',
      border: '#26374B',
      primary: '#38BDF8',
      primaryForeground: '#081018',
    },
  },
  {
    id: 'plain-minimal',
    port: 3012,
    name: 'Blank-HTML Text-First Systems Sheet',
    interactionBadge: 'PLAIN HTML · 0 BLOAT',
    tagline: 'Instant-load plain HTML/CSS engineering portfolio for recruiters and staff engineers — one-line hook, top projects with live/source/architecture toggles, OSS & research proof of work, and direct contact links.',
    paletteLabel: 'Pure Paper · Carbon Ink · Hypertext Blue · Rule Gray',
    paletteSwatches: ['#FFFFFF', '#F6F6F6', '#111111', '#0055CC'],
    themeVars: {
      colorScheme: 'light',
      background: '#FFFFFF',
      foreground: '#111111',
      card: '#FFFFFF',
      secondary: '#F5F5F5',
      muted: '#F5F5F5',
      mutedForeground: '#4B5563',
      border: '#D4D4D4',
      primary: '#0055CC',
      primaryForeground: '#FFFFFF',
    },
  },
]

const EDITION_STYLE_ALIASES: Record<string, EditionId> = {
  '0': 'plain-minimal',
  hub: 'plain-minimal',
  '1': 'washi-kanji',
  '01': 'washi-kanji',
  'washi-kanji': 'washi-kanji',
  '2': 'yoru-kanji',
  '02': 'yoru-kanji',
  'yoru-kanji': 'yoru-kanji',
  '3': 'emerald-forest',
  '03': 'emerald-forest',
  'emerald-forest': 'emerald-forest',
  '4': 'solenne-glacier',
  '04': 'solenne-glacier',
  'solenne-glacier': 'solenne-glacier',
  '5': 'swiss-vermilion',
  '05': 'swiss-vermilion',
  'swiss-vermilion': 'swiss-vermilion',
  '6': 'terracotta-atelier',
  '06': 'terracotta-atelier',
  'terracotta-atelier': 'terracotta-atelier',
  '7': 'geminisland-voxel',
  '07': 'geminisland-voxel',
  'geminisland-voxel': 'geminisland-voxel',
  '8': 'gamepad-console',
  '08': 'gamepad-console',
  'gamepad-console': 'gamepad-console',
  '9': 'table-workbench',
  '09': 'table-workbench',
  'table-workbench': 'table-workbench',
  '10': 'flip-tile-wall',
  'flip-tile-wall': 'flip-tile-wall',
  '11': 'light-table-canvas',
  'light-table-canvas': 'light-table-canvas',
  '12': 'plain-minimal',
  'blank-html': 'plain-minimal',
  '12-blank-html': 'plain-minimal',
  'plain-minimal': 'plain-minimal',
}

export function resolveEditionId(raw?: string | null): EditionId | null {
  if (!raw) return null
  const key = raw.trim().toLowerCase()
  return EDITION_STYLE_ALIASES[key] ?? null
}

export function getEditionMeta(id: string | undefined): EditionMeta | null {
  const resolved = resolveEditionId(id)
  if (!resolved) return null
  return EDITION_CATALOG.find((e) => e.id === resolved) ?? null
}

export function buildEditionCssVars(vars: EditionThemeVars): CSSProperties {
  return {
    colorScheme: vars.colorScheme,
    ['--background' as string]: vars.background,
    ['--foreground' as string]: vars.foreground,
    ['--card' as string]: vars.card,
    ['--card-foreground' as string]: vars.foreground,
    ['--popover' as string]: vars.card,
    ['--popover-foreground' as string]: vars.foreground,
    ['--secondary' as string]: vars.secondary,
    ['--secondary-foreground' as string]: vars.foreground,
    ['--muted' as string]: vars.muted,
    ['--muted-foreground' as string]: vars.mutedForeground,
    ['--border' as string]: vars.border,
    ['--input' as string]: vars.border,
    ['--primary' as string]: vars.primary,
    ['--primary-foreground' as string]: vars.primaryForeground,
  }
}

export type ProjectInspectTab = 'overview' | 'architecture'

export interface PortfolioDesignViewProps {
  projects: ProjectData[]
  experiences: ExperienceData[]
  educations: EducationData[]
  publications: PublicationData[]
  latencyMap: Record<string, number>
  liveApps?: LiveAppTelemetry[]
  stressReport?: PortfolioStressReport | null
  onInspectProject: (project: ProjectData, initialTab?: ProjectInspectTab) => void
  onOpenBenchmarks: () => void
}

export interface PortfolioTaxonomy {
  openSource: PublicationData[]
  openSourceWeb: PublicationData[]
  openSourceQuantum: PublicationData[]
  researchPapers: PublicationData[]
  researchCredentials: PublicationData[]
}

export function isQuantumSdkContribution(item: PublicationData): boolean {
  const hay = `${item.slug ?? ''} ${item.title} ${item.publication ?? ''}`.toLowerCase()
  return /qiskit|iquantum|quantum/.test(hay)
}

export function getOssEcosystemLabel(item: PublicationData): string {
  const ecosystemMetric = item.metrics?.find((m) => /ecosystem|domain/i.test(m.label))
  if (ecosystemMetric?.value) return ecosystemMetric.value
  return isQuantumSdkContribution(item) ? 'Quantum SDK' : 'Web & Tooling'
}

export function splitPortfolioTaxonomy(publications: PublicationData[]): PortfolioTaxonomy {
  const openSource = publications.filter((p) => p.category === 'oss_pr')
  const openSourceWeb = openSource.filter((p) => !isQuantumSdkContribution(p))
  const openSourceQuantum = openSource.filter((p) => isQuantumSdkContribution(p))
  const researchPapers = publications.filter(
    (p) => p.category === 'paper' || p.category === 'benchmark' || p.category === 'thesis',
  )
  const researchCredentials = publications.filter((p) => p.category === 'certification')

  return {
    openSource,
    openSourceWeb,
    openSourceQuantum,
    researchPapers,
    researchCredentials,
  }
}

export interface SectionNavItem {
  label: string
  shortLabel?: string
  href: string
  isRoute?: boolean
  sectionId?: 'work' | 'benchmarks' | 'career' | 'open-source' | 'research' | 'education'
}

export const PORTFOLIO_NAV_ITEMS: readonly SectionNavItem[] = [
  { label: 'Systems', href: '#work', sectionId: 'work' },
  { label: 'Speed', href: '#benchmarks', sectionId: 'benchmarks' },
  { label: 'Experience', shortLabel: 'Work', href: '#career', sectionId: 'career' },
  { label: 'Open Source', shortLabel: 'OSS', href: '#open-source', sectionId: 'open-source' },
  { label: 'Research', href: '#research', sectionId: 'research' },
  { label: 'Education', shortLabel: 'Edu', href: '#education', sectionId: 'education' },
  { label: 'Blogs', href: '/blogs', isRoute: true },
  { label: 'Bio', href: '/bio', isRoute: true },
] as const

export function withStyleQuery(href: string, styleParam?: string | null): string {
  if (!styleParam) return href
  if (href.startsWith('http') || href.startsWith('mailto:')) return href
  const [pathPart, hashPart] = href.split('#')
  const basePath = pathPart || '/'
  const sep = basePath.includes('?') ? '&' : '?'
  return `${basePath}${sep}style=${encodeURIComponent(styleParam)}${hashPart ? `#${hashPart}` : ''}`
}
