'use client'

import { useId, useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import {
  getSystemArchitecture,
  type ArchActorFlow,
  type ArchEdge,
  type ArchIconKind,
  type ArchNode,
  type ArchPaletteKey,
} from '@/lib/system-architectures'
import { useActiveEdition } from '@/components/portfolio/shared/edition-context'
import type { EditionId } from '@/components/portfolio/shared/types'
import { cn } from '@/lib/utils'

interface NodePalette {
  fill: string
  stroke: string
  iFill: string
  iStroke: string
  zoneFill: string
}

interface EditionArchTheme {
  isDark: boolean
  canvasBg: string
  cardSurface: string
  ink: string
  subInk: string
  mutedInk: string
  edgeDefault: string
  edgeAsync: string
  edgeAlert: string
  pillBg: string
  infoBg: string
  infoStroke: string
  infoText: string
  infoActiveBg: string
  infoActiveText: string
  radius: number
  zoneRadius: number
  pillRadius: number
  pals: Record<ArchPaletteKey, NodePalette>
}

const LIGHT_SOLENNE_PALS: Record<ArchPaletteKey, NodePalette> = {
  blue: { fill: '#EAF3FA', stroke: '#2563EB', iFill: '#B5D5F0', iStroke: '#1E4D76', zoneFill: '#F4F8FD' },
  green: { fill: '#EAF7EC', stroke: '#0C665F', iFill: '#A9DFB4', iStroke: '#094E48', zoneFill: '#F4FBF6' },
  purple: { fill: '#ECE8FA', stroke: '#5B4B9A', iFill: '#C8BCEF', iStroke: '#3B2D73', zoneFill: '#F9F7FF' },
  amber: { fill: '#FEF6DF', stroke: '#C59326', iFill: '#F7D983', iStroke: '#7A560B', zoneFill: '#FFFDF5' },
  teal: { fill: '#E8F7F6', stroke: '#2B8A86', iFill: '#AEE1DD', iStroke: '#175956', zoneFill: '#F3FBFA' },
  coral: { fill: '#FDECEC', stroke: '#C0504D', iFill: '#F5BEBC', iStroke: '#8A2825', zoneFill: '#FFF8F8' },
  slate: { fill: '#F3F5F9', stroke: '#475569', iFill: '#D4DCE7', iStroke: '#334155', zoneFill: '#F8FAFC' },
}

const EDITION_ARCH_THEMES: Record<string, EditionArchTheme> = {
  'plain-minimal': {
    isDark: false,
    canvasBg: '#FFFFFF',
    cardSurface: '#FFFFFF',
    ink: '#111111',
    subInk: '#444444',
    mutedInk: '#555555',
    edgeDefault: '#111111',
    edgeAsync: '#0055CC',
    edgeAlert: '#B91C1C',
    pillBg: '#FFFFFF',
    infoBg: '#FFFFFF',
    infoStroke: '#111111',
    infoText: '#111111',
    infoActiveBg: '#111111',
    infoActiveText: '#FFFFFF',
    radius: 2,
    zoneRadius: 2,
    pillRadius: 2,
    pals: LIGHT_SOLENNE_PALS,
  },
  'washi-kanji': {
    isDark: false,
    canvasBg: '#FDFBF7',
    cardSurface: '#FDFBF7',
    ink: '#151413',
    subInk: '#57534E',
    mutedInk: '#6B645B',
    edgeDefault: '#151413',
    edgeAsync: '#A42A22',
    edgeAlert: '#C8372D',
    pillBg: '#FDFBF7',
    infoBg: '#FDFBF7',
    infoStroke: '#A8A095',
    infoText: '#57534E',
    infoActiveBg: '#151413',
    infoActiveText: '#FDFBF7',
    radius: 12,
    zoneRadius: 14,
    pillRadius: 8,
    pals: {
      blue: { fill: '#EDF2F7', stroke: '#2C4C6E', iFill: '#C5D6E6', iStroke: '#1C3550', zoneFill: '#F8F5EE' },
      green: { fill: '#EAF3ED', stroke: '#166534', iFill: '#B6DBBF', iStroke: '#0F4A25', zoneFill: '#F5F7F1' },
      purple: { fill: '#F1ECF6', stroke: '#5C447A', iFill: '#D4C5E6', iStroke: '#3E2B57', zoneFill: '#F8F4F7' },
      amber: { fill: '#FAF2E1', stroke: '#9A6718', iFill: '#EED69E', iStroke: '#6D470C', zoneFill: '#FBF7ED' },
      teal: { fill: '#E9F4F2', stroke: '#1F6E6A', iFill: '#B3DBD8', iStroke: '#134C49', zoneFill: '#F4F8F4' },
      coral: { fill: '#FBECEB', stroke: '#A42A22', iFill: '#F1BFBC', iStroke: '#7A1C16', zoneFill: '#FBF3F1' },
      slate: { fill: '#F1ECE2', stroke: '#57534E', iFill: '#D9D1C1', iStroke: '#2E2B28', zoneFill: '#F6F3EC' },
    },
  },
  'yoru-kanji': {
    isDark: true,
    canvasBg: '#0D1528',
    cardSurface: '#111A30',
    ink: '#F5F2EB',
    subInk: '#A8B7D4',
    mutedInk: '#8D9EC0',
    edgeDefault: '#D9AE5F',
    edgeAsync: '#60A5FA',
    edgeAlert: '#F87171',
    pillBg: '#0D1528',
    infoBg: '#16223F',
    infoStroke: '#354A75',
    infoText: '#CBD5E1',
    infoActiveBg: '#D9AE5F',
    infoActiveText: '#0A101F',
    radius: 12,
    zoneRadius: 14,
    pillRadius: 8,
    pals: {
      blue: { fill: '#14223F', stroke: '#60A5FA', iFill: '#1E3A6D', iStroke: '#93C5FD', zoneFill: '#101A31' },
      green: { fill: '#102A25', stroke: '#34D399', iFill: '#17453B', iStroke: '#6EE7B7', zoneFill: '#0E201E' },
      purple: { fill: '#1E1A3B', stroke: '#A78BFA', iFill: '#312863', iStroke: '#C4B5FD', zoneFill: '#161630' },
      amber: { fill: '#261F17', stroke: '#D9AE5F', iFill: '#45351E', iStroke: '#F3D28C', zoneFill: '#1B191B' },
      teal: { fill: '#112833', stroke: '#2DD4BF', iFill: '#194252', iStroke: '#5EEAD4', zoneFill: '#0F1F29' },
      coral: { fill: '#2B1821', stroke: '#F87171', iFill: '#4A2431', iStroke: '#FCA5A5', zoneFill: '#201520' },
      slate: { fill: '#152038', stroke: '#94A3B8', iFill: '#243456', iStroke: '#CBD5E1', zoneFill: '#111A2E' },
    },
  },
  'emerald-forest': {
    isDark: true,
    canvasBg: '#0D1E18',
    cardSurface: '#11261F',
    ink: '#ECFDF5',
    subInk: '#A7C7BA',
    mutedInk: '#84AC9E',
    edgeDefault: '#6EE7B7',
    edgeAsync: '#38BDF8',
    edgeAlert: '#F87171',
    pillBg: '#0D1E18',
    infoBg: '#163228',
    infoStroke: '#2B5B4A',
    infoText: '#D1FAE5',
    infoActiveBg: '#34D399',
    infoActiveText: '#071712',
    radius: 12,
    zoneRadius: 14,
    pillRadius: 8,
    pals: {
      blue: { fill: '#122933', stroke: '#38BDF8', iFill: '#1A4052', iStroke: '#7DD3FC', zoneFill: '#0E2126' },
      green: { fill: '#122E24', stroke: '#34D399', iFill: '#1A4B3A', iStroke: '#6EE7B7', zoneFill: '#0F251D' },
      purple: { fill: '#1D2036', stroke: '#A78BFA', iFill: '#2E3156', iStroke: '#C4B5FD', zoneFill: '#141B29' },
      amber: { fill: '#262415', stroke: '#FBBF24', iFill: '#423C1C', iStroke: '#FDE68A', zoneFill: '#1B1E14' },
      teal: { fill: '#102C2A', stroke: '#2DD4BF', iFill: '#194743', iStroke: '#5EEAD4', zoneFill: '#0E2322' },
      coral: { fill: '#2B1B1E', stroke: '#FB7185', iFill: '#4B282F', iStroke: '#FDA4AF', zoneFill: '#1F181A' },
      slate: { fill: '#142922', stroke: '#94B8AA', iFill: '#203F35', iStroke: '#C7E2D8', zoneFill: '#10221C' },
    },
  },
  'solenne-glacier': {
    isDark: false,
    canvasBg: '#FFFFFF',
    cardSurface: '#FFFFFF',
    ink: '#0B1F3A',
    subInk: '#3B5374',
    mutedInk: '#556E8F',
    edgeDefault: '#0B1F3A',
    edgeAsync: '#1D4ED8',
    edgeAlert: '#C0504D',
    pillBg: '#FFFFFF',
    infoBg: '#FFFFFF',
    infoStroke: '#94A3B8',
    infoText: '#3B5374',
    infoActiveBg: '#1D4ED8',
    infoActiveText: '#FFFFFF',
    radius: 12,
    zoneRadius: 14,
    pillRadius: 8,
    pals: LIGHT_SOLENNE_PALS,
  },
  'swiss-vermilion': {
    isDark: false,
    canvasBg: '#FFFFFF',
    cardSurface: '#FFFFFF',
    ink: '#111111',
    subInk: '#4A4A46',
    mutedInk: '#5C5C57',
    edgeDefault: '#111111',
    edgeAsync: '#C9331D',
    edgeAlert: '#C9331D',
    pillBg: '#FFFFFF',
    infoBg: '#FFFFFF',
    infoStroke: '#181818',
    infoText: '#111111',
    infoActiveBg: '#C9331D',
    infoActiveText: '#FFFFFF',
    radius: 0,
    zoneRadius: 0,
    pillRadius: 0,
    pals: {
      blue: { fill: '#F2F6FA', stroke: '#1E4D76', iFill: '#C7D9EA', iStroke: '#111111', zoneFill: '#FAFAFA' },
      green: { fill: '#EFF7F2', stroke: '#0F6B4A', iFill: '#BCE2CD', iStroke: '#111111', zoneFill: '#F8FBF9' },
      purple: { fill: '#F4F1FA', stroke: '#4A3B8C', iFill: '#D4CBF0', iStroke: '#111111', zoneFill: '#FAF8FD' },
      amber: { fill: '#FCF6E8', stroke: '#9E6B12', iFill: '#F2D99B', iStroke: '#111111', zoneFill: '#FDFBF5' },
      teal: { fill: '#EEF7F6', stroke: '#1B6E6A', iFill: '#B9DFDD', iStroke: '#111111', zoneFill: '#F7FBFB' },
      coral: { fill: '#FCEEEA', stroke: '#C9331D', iFill: '#F4C1B8', iStroke: '#111111', zoneFill: '#FDF7F5' },
      slate: { fill: '#F4F3EE', stroke: '#181818', iFill: '#DCD9D0', iStroke: '#111111', zoneFill: '#F7F6F2' },
    },
  },
  'terracotta-atelier': {
    isDark: false,
    canvasBg: '#FAF6EF',
    cardSurface: '#FAF6EF',
    ink: '#1F1713',
    subInk: '#5C4D43',
    mutedInk: '#6E5E52',
    edgeDefault: '#1F1713',
    edgeAsync: '#7A2842',
    edgeAlert: '#9F2B3F',
    pillBg: '#FAF6EF',
    infoBg: '#FAF6EF',
    infoStroke: '#B5A692',
    infoText: '#5C4D43',
    infoActiveBg: '#7A2842',
    infoActiveText: '#FAF6EF',
    radius: 12,
    zoneRadius: 14,
    pillRadius: 8,
    pals: {
      blue: { fill: '#EEEFF5', stroke: '#354F73', iFill: '#C7D3E3', iStroke: '#223652', zoneFill: '#F6F2EC' },
      green: { fill: '#ECF3EE', stroke: '#246347', iFill: '#BDDBC8', iStroke: '#174430', zoneFill: '#F4F5EE' },
      purple: { fill: '#F5EBF0', stroke: '#7A2842', iFill: '#E1BAC9', iStroke: '#52182B', zoneFill: '#F8F0F0' },
      amber: { fill: '#F9F0E1', stroke: '#8C5A2B', iFill: '#E9CCA1', iStroke: '#5E3B1A', zoneFill: '#F8F3E8' },
      teal: { fill: '#EBF3F1', stroke: '#276B64', iFill: '#BBDAD6', iStroke: '#184944', zoneFill: '#F3F5F0' },
      coral: { fill: '#F8EAE9', stroke: '#9F2B3F', iFill: '#EABEC4', iStroke: '#6D1A29', zoneFill: '#F9F1EE' },
      slate: { fill: '#F1EAE0', stroke: '#5C4D43', iFill: '#D8CCBC', iStroke: '#382E28', zoneFill: '#F5EFE6' },
    },
  },
  'geminisland-voxel': {
    isDark: false,
    canvasBg: '#FFFFFF',
    cardSurface: '#FFFFFF',
    ink: '#182218',
    subInk: '#3F5444',
    mutedInk: '#546B5A',
    edgeDefault: '#182218',
    edgeAsync: '#2E7D32',
    edgeAlert: '#D97706',
    pillBg: '#FFFFFF',
    infoBg: '#F2FAF4',
    infoStroke: '#88BC97',
    infoText: '#2E5936',
    infoActiveBg: '#2E7D32',
    infoActiveText: '#FFFFFF',
    radius: 10,
    zoneRadius: 12,
    pillRadius: 8,
    pals: {
      blue: { fill: '#E8F6FD', stroke: '#0284C7', iFill: '#BAE6FD', iStroke: '#0369A1', zoneFill: '#F2FAFE' },
      green: { fill: '#EBF9E7', stroke: '#2E7D32', iFill: '#B9E8AE', iStroke: '#1B5E20', zoneFill: '#F4FCF2' },
      purple: { fill: '#F3EEFC', stroke: '#6D28D9', iFill: '#DDD6FE', iStroke: '#4C1D95', zoneFill: '#F9F6FE' },
      amber: { fill: '#FEF7E0', stroke: '#D97706', iFill: '#FDE68A', iStroke: '#92400E', zoneFill: '#FFFDF2' },
      teal: { fill: '#E6FAF8', stroke: '#0D9488', iFill: '#99F6E4', iStroke: '#115E59', zoneFill: '#F0FDFB' },
      coral: { fill: '#FEECEB', stroke: '#DC2626', iFill: '#FECACA', iStroke: '#991B1B', zoneFill: '#FFF5F5' },
      slate: { fill: '#F1F5F2', stroke: '#475569', iFill: '#CBD5E1', iStroke: '#1E293B', zoneFill: '#F8FAF8' },
    },
  },
  'gamepad-console': {
    isDark: true,
    canvasBg: '#0B1017',
    cardSurface: '#0D131C',
    ink: '#F1F5F9',
    subInk: '#94A3B8',
    mutedInk: '#64748B',
    edgeDefault: '#38F28D',
    edgeAsync: '#38BDF8',
    edgeAlert: '#FF3B30',
    pillBg: '#0B1017',
    infoBg: '#161F2D',
    infoStroke: '#334155',
    infoText: '#CBD5E1',
    infoActiveBg: '#38F28D',
    infoActiveText: '#09110D',
    radius: 6,
    zoneRadius: 8,
    pillRadius: 6,
    pals: {
      blue: { fill: '#102033', stroke: '#38BDF8', iFill: '#1B3A5C', iStroke: '#7DD3FC', zoneFill: '#0D1724' },
      green: { fill: '#0E261B', stroke: '#38F28D', iFill: '#164530', iStroke: '#86EFAC', zoneFill: '#0B1D15' },
      purple: { fill: '#1C1633', stroke: '#A78BFA', iFill: '#2E2359', iStroke: '#DDD6FE', zoneFill: '#141126' },
      amber: { fill: '#261D0F', stroke: '#F59E0B', iFill: '#473314', iStroke: '#FDE68A', zoneFill: '#1B160D' },
      teal: { fill: '#0D2426', stroke: '#2DD4BF', iFill: '#163F42', iStroke: '#99F6E4', zoneFill: '#0A1A1C' },
      coral: { fill: '#2B1316', stroke: '#FF3B30', iFill: '#4F1D22', iStroke: '#FCA5A5', zoneFill: '#1D0F12' },
      slate: { fill: '#151D29', stroke: '#94A3B8', iFill: '#263345', iStroke: '#E2E8F0', zoneFill: '#101620' },
    },
  },
  'table-workbench': {
    isDark: false,
    canvasBg: '#FFFFFF',
    cardSurface: '#FFFFFF',
    ink: '#0F172A',
    subInk: '#475569',
    mutedInk: '#64748B',
    edgeDefault: '#0F172A',
    edgeAsync: '#1D4ED8',
    edgeAlert: '#DC2626',
    pillBg: '#FFFFFF',
    infoBg: '#F8FAFC',
    infoStroke: '#CBD5E1',
    infoText: '#334155',
    infoActiveBg: '#1D4ED8',
    infoActiveText: '#FFFFFF',
    radius: 4,
    zoneRadius: 4,
    pillRadius: 4,
    pals: LIGHT_SOLENNE_PALS,
  },
  'flip-tile-wall': {
    isDark: false,
    canvasBg: '#FFFFFF',
    cardSurface: '#FFFFFF',
    ink: '#111111',
    subInk: '#3F3E3A',
    mutedInk: '#52514C',
    edgeDefault: '#111111',
    edgeAsync: '#FF5429',
    edgeAlert: '#E11D48',
    pillBg: '#FFFFFF',
    infoBg: '#FFFFFF',
    infoStroke: '#111111',
    infoText: '#111111',
    infoActiveBg: '#FF5429',
    infoActiveText: '#111111',
    radius: 0,
    zoneRadius: 0,
    pillRadius: 0,
    pals: {
      blue: { fill: '#EBF2FF', stroke: '#111111', iFill: '#9EC0FF', iStroke: '#111111', zoneFill: '#F5F8FF' },
      green: { fill: '#E6FAEE', stroke: '#111111', iFill: '#7CE8A8', iStroke: '#111111', zoneFill: '#F3FDF7' },
      purple: { fill: '#FFEBF9', stroke: '#111111', iFill: '#FFB8EB', iStroke: '#111111', zoneFill: '#FFF5FC' },
      amber: { fill: '#FFF4E0', stroke: '#111111', iFill: '#FFD580', iStroke: '#111111', zoneFill: '#FFFBF0' },
      teal: { fill: '#E6F9F6', stroke: '#111111', iFill: '#8CE6D8', iStroke: '#111111', zoneFill: '#F2FCFA' },
      coral: { fill: '#FFEDE8', stroke: '#111111', iFill: '#FF9E85', iStroke: '#111111', zoneFill: '#FFF6F4' },
      slate: { fill: '#F2EFE6', stroke: '#111111', iFill: '#D6D1C2', iStroke: '#111111', zoneFill: '#F7F5EE' },
    },
  },
  'light-table-canvas': {
    isDark: true,
    canvasBg: '#0F1722',
    cardSurface: '#151F2B',
    ink: '#E2E8F0',
    subInk: '#94A3B8',
    mutedInk: '#7890A8',
    edgeDefault: '#38BDF8',
    edgeAsync: '#F59E0B',
    edgeAlert: '#FB7185',
    pillBg: '#0D131A',
    infoBg: '#1C2938',
    infoStroke: '#344B63',
    infoText: '#CBD5E1',
    infoActiveBg: '#38BDF8',
    infoActiveText: '#081018',
    radius: 10,
    zoneRadius: 12,
    pillRadius: 8,
    pals: {
      blue: { fill: '#122436', stroke: '#38BDF8', iFill: '#1B3D5E', iStroke: '#7DD3FC', zoneFill: '#0F1D2C' },
      green: { fill: '#102924', stroke: '#34D399', iFill: '#17473C', iStroke: '#6EE7B7', zoneFill: '#0E201D' },
      purple: { fill: '#1E1B3A', stroke: '#A78BFA', iFill: '#322B63', iStroke: '#C4B5FD', zoneFill: '#16162E' },
      amber: { fill: '#282012', stroke: '#F59E0B', iFill: '#473618', iStroke: '#FDE68A', zoneFill: '#1D1810' },
      teal: { fill: '#102832', stroke: '#2DD4BF', iFill: '#184252', iStroke: '#5EEAD4', zoneFill: '#0D1F28' },
      coral: { fill: '#2C1821', stroke: '#FB7185', iFill: '#4D2434', iStroke: '#FECDD3', zoneFill: '#20141B' },
      slate: { fill: '#172330', stroke: '#94A3B8', iFill: '#25374A', iStroke: '#E2E8F0', zoneFill: '#121C27' },
    },
  },
  hub: {
    isDark: false,
    canvasBg: '#FFFFFF',
    cardSurface: '#FFFFFF',
    ink: '#111827',
    subInk: '#4B5563',
    mutedInk: '#6B7280',
    edgeDefault: '#111827',
    edgeAsync: '#5B4B9A',
    edgeAlert: '#C0504D',
    pillBg: '#FFFFFF',
    infoBg: '#FFFFFF',
    infoStroke: '#94A3B8',
    infoText: '#4B5563',
    infoActiveBg: '#111827',
    infoActiveText: '#FFFFFF',
    radius: 12,
    zoneRadius: 14,
    pillRadius: 8,
    pals: LIGHT_SOLENNE_PALS,
  },
}

/** Exact rounded orthogonal SVG path algorithm from fentec_ecosystem_architecture.html (r = 9) */
function roundedOrthoPath(pts: Array<[number, number]>, r = 9): string {
  if (!pts || pts.length < 2) return ''
  if (pts.length === 2) return `M ${pts[0][0]} ${pts[0][1]} L ${pts[1][0]} ${pts[1][1]}`
  let d = `M ${pts[0][0]} ${pts[0][1]}`
  for (let i = 1; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i - 1]
    const [x1, y1] = pts[i]
    const [x2, y2] = pts[i + 1]
    const d1 = Math.hypot(x1 - x0, y1 - y0)
    const d2 = Math.hypot(x2 - x1, y2 - y1)
    if (d1 === 0 || d2 === 0) continue
    const rr = Math.min(r, d1 / 2, d2 / 2)
    const ax = x1 - ((x1 - x0) / d1) * rr
    const ay = y1 - ((y1 - y0) / d1) * rr
    const bx = x1 + ((x2 - x1) / d2) * rr
    const by = y1 + ((y2 - y1) / d2) * rr
    d += ` L ${ax} ${ay} Q ${x1} ${y1} ${bx} ${by}`
  }
  const last = pts[pts.length - 1]
  d += ` L ${last[0]} ${last[1]}`
  return d
}

/** Two-tone 36x36 vector icons ported directly from fentec_ecosystem_architecture.html */
function DgVectorIcon({
  kind,
  x,
  y,
  pal,
  scale = 1,
  ink,
}: {
  kind: ArchIconKind
  x: number
  y: number
  pal: NodePalette
  scale?: number
  ink: string
}) {
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`}>
      {kind === 'laptop_phone' && (
        <>
          <rect x="2" y="6" width="24" height="16" rx="2" fill={pal.iFill} stroke={ink} strokeWidth="1.8" />
          <path d="M0 24h28l-2 3H2l-2-3z" fill={pal.fill} stroke={ink} strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="23" y="13" width="11" height="17" rx="2.2" fill={pal.fill} stroke={ink} strokeWidth="1.8" />
          <line x1="27" y1="27" x2="30" y2="27" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {kind === 'iot_fleet' && (
        <>
          <rect x="9" y="9" width="18" height="18" rx="3.5" fill={pal.iFill} stroke={pal.iStroke} strokeWidth="1.8" />
          <circle cx="18" cy="18" r="3.5" fill={pal.fill} stroke={pal.iStroke} strokeWidth="1.6" />
          <path
            d="M13 3v6M23 3v6M13 27v6M23 27v6M3 13h6M3 23h6M27 13h6M27 23h6"
            stroke={pal.iStroke}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}
      {kind === 'db_cyl' && (
        <>
          <path d="M5 9v18c0 3.2 5.8 5.4 13 5.4s13-2.2 13-5.4V9z" fill={pal.iFill} stroke={pal.iStroke} strokeWidth="1.8" />
          <ellipse cx="18" cy="9" rx="13" ry="4.8" fill={pal.fill} stroke={pal.iStroke} strokeWidth="1.8" />
          <path d="M5 15.5c0 3 5.8 5 13 5s13-2 13-5" fill="none" stroke={pal.iStroke} strokeWidth="1.6" />
          <path d="M5 21.5c0 3 5.8 5 13 5s13-2 13-5" fill="none" stroke={pal.iStroke} strokeWidth="1.6" />
        </>
      )}
      {kind === 'server' && (
        <>
          <rect x="3" y="5" width="30" height="11" rx="2.5" fill={pal.iFill} stroke={pal.iStroke} strokeWidth="1.7" />
          <rect x="3" y="20" width="30" height="11" rx="2.5" fill={pal.iFill} stroke={pal.iStroke} strokeWidth="1.7" />
          <circle cx="9" cy="10.5" r="2" fill={pal.iStroke} />
          <line x1="19" y1="9" x2="28" y2="9" stroke={pal.iStroke} strokeWidth="1.6" strokeLinecap="round" />
          <line x1="19" y1="12" x2="26" y2="12" stroke={pal.iStroke} strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="9" cy="25.5" r="2" fill={pal.iStroke} />
          <line x1="19" y1="24" x2="28" y2="24" stroke={pal.iStroke} strokeWidth="1.6" strokeLinecap="round" />
          <line x1="19" y1="27" x2="26" y2="27" stroke={pal.iStroke} strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {kind === 'gateway' && (
        <>
          <rect x="7" y="5" width="22" height="10" rx="2.5" fill={pal.iFill} stroke={pal.iStroke} strokeWidth="1.8" />
          <path d="M18 15v10M18 20L9 27M18 20l9 7" stroke={pal.iStroke} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="9" cy="29" r="3" fill={pal.iFill} stroke={pal.iStroke} strokeWidth="1.7" />
          <circle cx="18" cy="29" r="3" fill={pal.iFill} stroke={pal.iStroke} strokeWidth="1.7" />
          <circle cx="27" cy="29" r="3" fill={pal.iFill} stroke={pal.iStroke} strokeWidth="1.7" />
        </>
      )}
      {kind === 'globe' && (
        <>
          <circle cx="18" cy="18" r="13.5" fill={pal.iFill} stroke={pal.iStroke} strokeWidth="1.8" />
          <ellipse cx="18" cy="18" rx="6.2" ry="13.5" fill="none" stroke={pal.iStroke} strokeWidth="1.6" />
          <line x1="4.8" y1="18" x2="31.2" y2="18" stroke={pal.iStroke} strokeWidth="1.6" />
          <path d="M7.5 11.5h21M7.5 24.5h21" stroke={pal.iStroke} strokeWidth="1.3" />
        </>
      )}
      {kind === 'cloud' && (
        <path
          d="M10 27h17.5a6 6 0 0 0 .8-11.9A8.8 8.8 0 0 0 11 12.6 6.2 6.2 0 0 0 10 27z"
          fill={pal.iFill}
          stroke={pal.iStroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      )}
      {kind === 'shield' && (
        <>
          <path
            d="M18 4l11 4.5v9c0 6.8-4.7 12-11 14.5C11.7 29.5 7 24.3 7 17.5v-9L18 4z"
            fill={pal.iFill}
            stroke={pal.iStroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M13.5 18l3 3 6.5-6.5" fill="none" stroke={pal.iStroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {kind === 'users' && (
        <>
          <circle cx="15" cy="12" r="5" fill={pal.iFill} stroke={pal.iStroke} strokeWidth="1.8" />
          <path d="M6 28c0-4.8 4-8 9-8s9 3.2 9 8" fill={pal.iFill} stroke={pal.iStroke} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="25" cy="14" r="3.5" fill={pal.fill} stroke={pal.iStroke} strokeWidth="1.6" />
          <path d="M25 20.5c3.2 0 5.5 2.2 5.5 5.5" fill="none" stroke={pal.iStroke} strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {kind === 'chart' && (
        <>
          <rect x="6" y="20" width="5.5" height="10" rx="1.2" fill={pal.iFill} stroke={pal.iStroke} strokeWidth="1.6" />
          <rect x="15.2" y="13" width="5.5" height="17" rx="1.2" fill={pal.iFill} stroke={pal.iStroke} strokeWidth="1.6" />
          <rect x="24.5" y="7" width="5.5" height="23" rx="1.2" fill={pal.iFill} stroke={pal.iStroke} strokeWidth="1.6" />
        </>
      )}
    </g>
  )
}

interface SystemArchitectureDiagramProps {
  slug?: string | null
  title?: string
  architectureSummary?: string | null
  edition?: EditionId | 'hub' | 'plain-minimal' | (string & {})
  compact?: boolean
  className?: string
}

export function SystemArchitectureDiagram({
  slug,
  title,
  architectureSummary,
  edition,
  compact = false,
  className,
}: SystemArchitectureDiagramProps) {
  const contextEdition = useActiveEdition()
  const activeEdition = edition ?? contextEdition
  const theme = EDITION_ARCH_THEMES[activeEdition] ?? EDITION_ARCH_THEMES['solenne-glacier']
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')

  const blueprint = useMemo(
    () => getSystemArchitecture(slug, title, architectureSummary),
    [slug, title, architectureSummary],
  )

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedActorId, setSelectedActorId] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const actors: ArchActorFlow[] = blueprint.actors ?? []
  const activeActor = useMemo(
    () => (selectedActorId ? actors.find((a) => a.id === selectedActorId) ?? null : null),
    [actors, selectedActorId],
  )

  const activeActorNodeSet = useMemo(
    () => new Set(activeActor?.nodeIds ?? []),
    [activeActor],
  )

  const nodeMap = useMemo(
    () => Object.fromEntries(blueprint.nodes.map((n) => [n.id, n])),
    [blueprint.nodes],
  )

  const connectedIds = useMemo(() => {
    const set = new Set<string>()
    if (!selectedId) return set
    set.add(selectedId)
    for (const edge of blueprint.edges) {
      if (edge.from === selectedId || edge.to === selectedId) {
        set.add(edge.from)
        set.add(edge.to)
      }
    }
    return set
  }, [selectedId, blueprint.edges])

  const selectedNode: ArchNode | null = selectedId ? nodeMap[selectedId] ?? null : null

  const selectedFlows = useMemo(() => {
    if (!selectedId) return { outbound: [] as ArchEdge[], inbound: [] as ArchEdge[] }
    return {
      outbound: blueprint.edges.filter((e) => e.from === selectedId),
      inbound: blueprint.edges.filter((e) => e.to === selectedId),
    }
  }, [selectedId, blueprint.edges])

  const query = search.trim().toLowerCase()

  const getEdgeColor = (edge: ArchEdge) => {
    if (edge.accent === 'alert') return theme.edgeAlert
    if (edge.accent === 'async') return theme.edgeAsync
    return theme.edgeDefault
  }

  const getMarkerSuffix = (edge: ArchEdge) => {
    if (edge.accent === 'alert') return 'alert'
    if (edge.accent === 'async') return 'async'
    return 'def'
  }

  const handleToggleActor = (actorId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setSelectedId(null)
    setSelectedActorId((prev) => (prev === actorId ? null : actorId))
  }

  const handleResetFlows = (e: React.MouseEvent) => {
    e.stopPropagation()
    setSelectedActorId(null)
    setSelectedId(null)
  }

  const renderNodeSvg = (n: ArchNode) => {
    const pal = theme.pals[n.pal] ?? theme.pals.blue
    const isSel = selectedId === n.id
    const isInActorFlow = Boolean(activeActor) && activeActorNodeSet.has(n.id)
    const isPrimaryActorNode = Boolean(activeActor) && activeActor?.id === n.id
    const matchesSearch =
      !query ||
      `${n.title} ${n.sub} ${n.stack} ${n.boundary}`.toLowerCase().includes(query)
    const isDimByActor = Boolean(activeActor) && !isInActorFlow
    const isDimByNode = !activeActor && Boolean(selectedId) && !connectedIds.has(n.id)
    const opacity = !matchesSearch ? 0.22 : isDimByActor ? 0.16 : isDimByNode ? 0.22 : 1
    const infoX = n.x + n.w - 13
    const infoY = n.y + 13

    const handleSelect = (e: React.MouseEvent) => {
      e.stopPropagation()
      setSelectedActorId(null)
      setSelectedId((prev) => (prev === n.id ? null : n.id))
    }

    return (
      <g
        key={n.id}
        role="button"
        tabIndex={0}
        aria-label={`${n.title} — ${n.sub}. Click to isolate data flows`}
        aria-pressed={isSel || isPrimaryActorNode}
        onClick={handleSelect}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setSelectedActorId(null)
            setSelectedId((prev) => (prev === n.id ? null : n.id))
          }
        }}
        style={{
          cursor: 'pointer',
          opacity,
          transition: 'opacity 180ms ease',
        }}
      >
        {n.kind === 'floating' && (
          <>
            <rect
              x={n.x}
              y={n.y}
              width={n.w}
              height={n.h}
              rx={theme.radius}
              fill={isPrimaryActorNode ? pal.fill : 'transparent'}
              fillOpacity={isPrimaryActorNode ? 0.55 : 0}
              stroke={isSel || isPrimaryActorNode ? pal.stroke : 'transparent'}
              strokeWidth={isSel || isPrimaryActorNode ? 2.2 : 1.5}
            />
            <DgVectorIcon
              kind={n.icon ?? 'laptop_phone'}
              x={n.x + (n.w - 42) / 2}
              y={n.y + 6}
              pal={pal}
              scale={1.16}
              ink={theme.ink}
            />
            <text
              x={n.x + n.w / 2}
              y={n.y + 65}
              textAnchor="middle"
              fill={theme.ink}
              style={{ fontSize: 12.5, fontWeight: 700, fontFamily: 'var(--font-display, sans-serif)' }}
            >
              {n.title}
            </text>
            <text
              x={n.x + n.w / 2}
              y={n.y + 80}
              textAnchor="middle"
              fill={theme.subInk}
              style={{ fontSize: 10.2, fontFamily: 'var(--font-sans, sans-serif)' }}
            >
              {n.sub}
            </text>
          </>
        )}

        {n.kind === 'db' && (
          <>
            <rect
              x={n.x}
              y={n.y}
              width={n.w}
              height={n.h}
              rx={theme.radius}
              fill={theme.cardSurface}
              stroke={pal.stroke}
              strokeWidth={isSel ? 2.6 : 1.6}
              strokeDasharray="6 4"
            />
            <DgVectorIcon
              kind="db_cyl"
              x={n.x + 12}
              y={n.y + (n.h - 34) / 2}
              pal={pal}
              scale={0.94}
              ink={theme.ink}
            />
            <text
              x={n.x + 55}
              y={n.y + n.h / 2 - 4}
              fill={theme.ink}
              style={{ fontSize: 12.5, fontWeight: 700, fontFamily: 'var(--font-display, sans-serif)' }}
            >
              {n.title}
            </text>
            <text
              x={n.x + 55}
              y={n.y + n.h / 2 + 12}
              fill={theme.subInk}
              style={{ fontSize: 10.2, fontFamily: 'var(--font-sans, sans-serif)' }}
            >
              {n.sub}
            </text>
          </>
        )}

        {n.kind === 'card' && (
          <>
            <rect
              x={n.x}
              y={n.y}
              width={n.w}
              height={n.h}
              rx={theme.radius}
              fill={pal.fill}
              stroke={pal.stroke}
              strokeWidth={isSel ? 2.6 : 1.6}
            />
            <circle
              cx={n.x + 28}
              cy={n.y + n.h / 2}
              r="18"
              fill={theme.cardSurface}
              stroke={pal.stroke}
              strokeOpacity="0.4"
              strokeWidth="1.1"
            />
            <DgVectorIcon
              kind={n.icon ?? 'server'}
              x={n.x + 15}
              y={n.y + (n.h - 26) / 2}
              pal={pal}
              scale={0.72}
              ink={theme.ink}
            />
            <text
              x={n.x + 54}
              y={n.y + n.h / 2 - 4}
              fill={theme.ink}
              style={{ fontSize: 12.5, fontWeight: 700, fontFamily: 'var(--font-display, sans-serif)' }}
            >
              {n.title}
            </text>
            <text
              x={n.x + 54}
              y={n.y + n.h / 2 + 12}
              fill={theme.subInk}
              style={{ fontSize: 10.2, fontFamily: 'var(--font-sans, sans-serif)' }}
            >
              {n.sub}
            </text>
          </>
        )}

        {/* (i) interactive node trigger badge matching fentec_ecosystem_architecture.html */}
        <g>
          <circle
            cx={infoX}
            cy={infoY}
            r="7.5"
            fill={isSel ? theme.infoActiveBg : theme.infoBg}
            stroke={isSel ? theme.infoActiveBg : theme.infoStroke}
            strokeWidth="1"
          />
          <text
            x={infoX}
            y={infoY + 3}
            textAnchor="middle"
            fill={isSel ? theme.infoActiveText : theme.infoText}
            style={{ fontSize: 9, fontWeight: 700, fontFamily: 'var(--font-display, sans-serif)' }}
          >
            i
          </text>
        </g>
      </g>
    )
  }

  return (
    <div
      className={cn(
        'flex flex-col overflow-hidden',
        compact ? 'h-full w-full justify-between' : 'w-full gap-3',
        className,
      )}
      style={{ backgroundColor: theme.canvasBg, color: theme.ink }}
      onClick={() => {
        if (selectedId) setSelectedId(null)
        if (selectedActorId) setSelectedActorId(null)
      }}
    >
      {/* Header / Search Bar (full inspector mode) */}
      {!compact && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3"
          style={{ borderColor: theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(17,24,39,0.12)' }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="min-w-0">
            <h3 className="truncate font-display text-sm font-bold tracking-tight sm:text-base">
              {blueprint.title}
            </h3>
            <p className="truncate font-mono text-[11px]" style={{ color: theme.mutedInk }}>
              {blueprint.subtitle}
            </p>
          </div>

          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5"
              style={{ color: theme.mutedInk }}
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Highlight component..."
              aria-label="Highlight architecture component"
              className={cn(
                'h-8 w-44 border pl-8 pr-7 text-xs outline-none sm:w-52',
                theme.radius === 0 ? 'rounded-none' : 'rounded-lg',
              )}
              style={{
                backgroundColor: theme.cardSurface,
                borderColor: theme.isDark ? 'rgba(255,255,255,0.18)' : 'rgba(17,24,39,0.2)',
                color: theme.ink,
              }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear component filter"
                className="absolute right-2 inline-flex h-4 w-4 items-center justify-center"
                style={{ color: theme.mutedInk }}
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Actor Flow Bar — Full Mode (below title header) */}
      {!compact && actors.length > 0 && (
        <div
          data-actor-flow-bar="true"
          className="flex flex-col gap-2 border-b px-4 py-2.5"
          style={{ borderColor: theme.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(17,24,39,0.1)' }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="mr-1 font-mono text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: theme.mutedInk }}
            >
              Actor Flows:
            </span>
            <button
              type="button"
              aria-pressed={!activeActor}
              onClick={handleResetFlows}
              className={cn(
                'inline-flex items-center gap-1.5 border px-2.5 py-1 text-[11px] font-semibold transition-colors',
                theme.radius === 0 ? 'rounded-none' : 'rounded-md',
              )}
              style={{
                backgroundColor: !activeActor ? theme.infoActiveBg : theme.cardSurface,
                color: !activeActor ? theme.infoActiveText : theme.subInk,
                borderColor: !activeActor
                  ? theme.infoActiveBg
                  : theme.isDark
                    ? 'rgba(255,255,255,0.18)'
                    : 'rgba(17,24,39,0.18)',
              }}
            >
              All Flows
            </button>
            {actors.map((actor) => {
              const pal = theme.pals[actor.pal] ?? theme.pals.blue
              const isActive = activeActor?.id === actor.id
              return (
                <button
                  key={actor.id}
                  type="button"
                  data-actor-pill={actor.id}
                  aria-pressed={isActive}
                  onClick={(e) => handleToggleActor(actor.id, e)}
                  className={cn(
                    'inline-flex items-center gap-1.5 border px-2.5 py-1 text-[11px] font-medium transition-colors',
                    theme.radius === 0 ? 'rounded-none' : 'rounded-md',
                  )}
                  style={{
                    backgroundColor: isActive ? pal.stroke : pal.fill,
                    color: isActive ? (theme.isDark ? '#0B1017' : '#FFFFFF') : theme.ink,
                    borderColor: pal.stroke,
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor: isActive
                        ? theme.isDark
                          ? '#0B1017'
                          : '#FFFFFF'
                        : pal.stroke,
                    }}
                  />
                  <span>{actor.label}</span>
                </button>
              )
            })}
          </div>
          {activeActor && (
            <div
              data-actor-journey="true"
              className="truncate font-mono text-[11px]"
              style={{ color: theme.subInk }}
            >
              <strong style={{ color: theme.ink }}>{activeActor.label}</strong> — {activeActor.role}
            </div>
          )}
        </div>
      )}

      {/* Main SVG System Design Blueprint Stage */}
      <div
        className={cn(
          'w-full',
          compact
            ? 'flex min-h-0 flex-1 items-center justify-center px-2 pt-8 pb-1 sm:px-3'
            : 'overflow-x-auto px-3 py-2',
        )}
      >
        <svg
          data-arch-diagram="true"
          data-arch-slug={blueprint.slug}
          viewBox={`0 0 ${blueprint.w} ${blueprint.h}`}
          className={cn(
            'block select-none',
            compact ? 'h-full max-h-full w-full' : 'mx-auto h-auto w-full min-w-[780px] max-w-[1160px]',
          )}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={`${blueprint.title} system design architecture diagram`}
        >
          <defs>
            <marker id={`ar-def-${uid}`} viewBox="0 0 10 10" refX="8.2" refY="5" markerWidth="5.6" markerHeight="5.6" orient="auto">
              <path d="M0 1.2L9.2 5L0 8.8z" fill={theme.edgeDefault} />
            </marker>
            <marker id={`ar-def-s-${uid}`} viewBox="0 0 10 10" refX="8.2" refY="5" markerWidth="5.6" markerHeight="5.6" orient="auto-start-reverse">
              <path d="M0 1.2L9.2 5L0 8.8z" fill={theme.edgeDefault} />
            </marker>
            <marker id={`ar-async-${uid}`} viewBox="0 0 10 10" refX="8.2" refY="5" markerWidth="5.6" markerHeight="5.6" orient="auto">
              <path d="M0 1.2L9.2 5L0 8.8z" fill={theme.edgeAsync} />
            </marker>
            <marker id={`ar-async-s-${uid}`} viewBox="0 0 10 10" refX="8.2" refY="5" markerWidth="5.6" markerHeight="5.6" orient="auto-start-reverse">
              <path d="M0 1.2L9.2 5L0 8.8z" fill={theme.edgeAsync} />
            </marker>
            <marker id={`ar-alert-${uid}`} viewBox="0 0 10 10" refX="8.2" refY="5" markerWidth="5.6" markerHeight="5.6" orient="auto">
              <path d="M0 1.2L9.2 5L0 8.8z" fill={theme.edgeAlert} />
            </marker>
            <marker id={`ar-alert-s-${uid}`} viewBox="0 0 10 10" refX="8.2" refY="5" markerWidth="5.6" markerHeight="5.6" orient="auto-start-reverse">
              <path d="M0 1.2L9.2 5L0 8.8z" fill={theme.edgeAlert} />
            </marker>
          </defs>

          {/* 1. Dashed Hosting / Cluster Boundary Enclosures */}
          {blueprint.zones.map((z, idx) => {
            const pal = theme.pals[z.pal] ?? theme.pals.blue
            return (
              <g key={`zone-${idx}`}>
                <rect
                  x={z.x}
                  y={z.y}
                  width={z.w}
                  height={z.h}
                  rx={theme.zoneRadius}
                  fill={pal.zoneFill}
                  stroke={pal.stroke}
                  strokeWidth="1.5"
                  strokeDasharray="6 4"
                />
                <text
                  x={z.x + 16}
                  y={z.y + 22}
                  fill={pal.stroke}
                  style={{ fontSize: 12.2, fontWeight: 700, fontFamily: 'var(--font-display, sans-serif)' }}
                >
                  {z.title}
                </text>
                <text
                  x={z.x + 16}
                  y={z.y + 37}
                  fill={theme.mutedInk}
                  style={{ fontSize: 9.8, fontFamily: 'var(--font-mono, monospace)' }}
                >
                  {z.sub}
                </text>
              </g>
            )
          })}

          {/* 2. Rounded Orthogonal Arrows & Protocol Pills */}
          {blueprint.edges.map((e, idx) => {
            const isHiByActor =
              Boolean(activeActor) &&
              ((activeActorNodeSet.has(e.from) && activeActorNodeSet.has(e.to)) ||
                e.from === activeActor?.id ||
                e.to === activeActor?.id)
            const isHiByNode = !activeActor && Boolean(selectedId) && (e.from === selectedId || e.to === selectedId)
            const isHi = isHiByActor || isHiByNode
            const edgeOpacity = activeActor
              ? isHiByActor
                ? 1
                : 0.16
              : selectedId
                ? isHiByNode
                  ? 1
                  : 0.12
                : 1
            const color = getEdgeColor(e)
            const suffix = getMarkerSuffix(e)
            const d = roundedOrthoPath(e.pts, theme.radius === 0 ? 0 : 9)
            const pw = e.pill ? Math.max(64, Math.round(e.label.length * 5.3 + 14)) : 0

            return (
              <g
                key={`edge-${idx}`}
                style={{
                  opacity: edgeOpacity,
                  transition: 'opacity 180ms ease',
                }}
              >
                <path
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeWidth={isHi ? 2.6 : 1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={e.dashed ? '6 4' : undefined}
                  markerStart={e.bidi ? `url(#ar-${suffix}-s-${uid})` : undefined}
                  markerEnd={`url(#ar-${suffix}-${uid})`}
                >
                  <title>{`${e.from} ${e.bidi ? '↔' : '→'} ${e.to}: ${e.label}`}</title>
                </path>
                {e.pill && (
                  <>
                    <rect
                      x={e.pill[0] - pw / 2}
                      y={e.pill[1] - 8.5}
                      width={pw}
                      height="17"
                      rx={theme.pillRadius}
                      fill={theme.pillBg}
                      stroke={color}
                      strokeWidth="0.95"
                    />
                    <text
                      x={e.pill[0]}
                      y={e.pill[1] + 3}
                      textAnchor="middle"
                      fill={color}
                      style={{ fontSize: 8.8, fontWeight: 600, fontFamily: 'var(--font-sans, sans-serif)' }}
                    >
                      {e.label}
                    </text>
                  </>
                )}
              </g>
            )
          })}

          {/* 3. System Design Cards, Floating Clients & Dashed DB Cylinders */}
          {blueprint.nodes.map((n) => renderNodeSvg(n))}
        </svg>
      </div>

      {/* Compact Mode Actor Flow Pill Strip + Bottom Spec Strip */}
      {compact ? (
        <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
          {actors.length > 0 && (
            <div
              data-actor-flow-bar="true"
              className="flex items-center gap-1 overflow-x-auto border-t px-2.5 py-1.5 whitespace-nowrap"
              style={{ borderColor: theme.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(17,24,39,0.1)' }}
            >
              <button
                type="button"
                aria-pressed={!activeActor}
                onClick={handleResetFlows}
                className={cn(
                  'inline-flex shrink-0 items-center border px-2 py-0.5 text-[10px] font-semibold transition-colors',
                  theme.radius === 0 ? 'rounded-none' : 'rounded',
                )}
                style={{
                  backgroundColor: !activeActor ? theme.infoActiveBg : theme.cardSurface,
                  color: !activeActor ? theme.infoActiveText : theme.subInk,
                  borderColor: !activeActor
                    ? theme.infoActiveBg
                    : theme.isDark
                      ? 'rgba(255,255,255,0.18)'
                      : 'rgba(17,24,39,0.18)',
                }}
              >
                All Flows
              </button>
              {actors.map((actor) => {
                const pal = theme.pals[actor.pal] ?? theme.pals.blue
                const isActive = activeActor?.id === actor.id
                return (
                  <button
                    key={actor.id}
                    type="button"
                    data-actor-pill={actor.id}
                    aria-pressed={isActive}
                    onClick={(e) => handleToggleActor(actor.id, e)}
                    className={cn(
                      'inline-flex shrink-0 items-center gap-1 border px-2 py-0.5 text-[10px] font-medium transition-colors',
                      theme.radius === 0 ? 'rounded-none' : 'rounded',
                    )}
                    style={{
                      backgroundColor: isActive ? pal.stroke : pal.fill,
                      color: isActive ? (theme.isDark ? '#0B1017' : '#FFFFFF') : theme.ink,
                      borderColor: pal.stroke,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: isActive
                          ? theme.isDark
                            ? '#0B1017'
                            : '#FFFFFF'
                          : pal.stroke,
                      }}
                    />
                    <span>{actor.label}</span>
                  </button>
                )
              })}
            </div>
          )}

          <div
            className="flex items-center justify-between gap-2 border-t px-3 py-1.5 font-mono text-[10.5px]"
            style={{ borderColor: theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(17,24,39,0.12)', color: theme.subInk }}
          >
            {activeActor ? (
              <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                <span data-actor-journey="true" className="truncate">
                  <strong style={{ color: theme.ink }}>{activeActor.label}</strong> — {activeActor.role}
                </span>
                <button
                  type="button"
                  onClick={handleResetFlows}
                  className="shrink-0 underline underline-offset-2"
                  style={{ color: theme.ink }}
                >
                  Reset
                </button>
              </div>
            ) : selectedNode ? (
              <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                <span className="truncate">
                  <strong style={{ color: theme.ink }}>{selectedNode.title}</strong> · {selectedNode.stack} ({selectedFlows.outbound.length + selectedFlows.inbound.length} flows)
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="shrink-0 underline underline-offset-2"
                  style={{ color: theme.ink }}
                >
                  Reset
                </button>
              </div>
            ) : (
              <div className="flex w-full items-center justify-between gap-2">
                <span className="truncate">
                  Select an actor flow above or click any node to trace paths
                </span>
                <span className="hidden shrink-0 sm:inline">{blueprint.nodes.length} nodes</span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Full Mode Minimal Legend Bar */}
          <div
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 border-t px-4 py-2 text-[11px]"
            style={{
              borderColor: theme.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(17,24,39,0.1)',
              color: theme.mutedInk,
            }}
          >
            <span>
              <strong style={{ color: theme.ink }}>◄──►</strong> Bidirectional (API / Sole DB R/W)
            </span>
            <span>
              <strong style={{ color: theme.ink }}>──►</strong> One-Way Push / Job
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block w-5 border-t-2 border-dashed"
                style={{ borderColor: theme.edgeAsync }}
              />
              Async / WebSocket / TLS Link
            </span>
            <span>
              Click any card or <strong style={{ color: theme.ink }}>(i)</strong> to inspect data flows
            </span>
          </div>

          {/* Selected Component Data-Flow & Spec Inspector Panel (Strict FenTec Drawer Structure) */}
          {selectedNode && (
            <div
              className={cn(
                'mx-3 mb-3 border p-4 text-xs',
                theme.radius === 0 ? 'rounded-none' : 'rounded-xl',
              )}
              style={{
                backgroundColor: theme.cardSurface,
                borderColor: theme.isDark ? 'rgba(255,255,255,0.16)' : 'rgba(17,24,39,0.16)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 border-b pb-2.5" style={{ borderColor: theme.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(17,24,39,0.1)' }}>
                <div>
                  <div className="font-mono text-[10.5px]" style={{ color: theme.mutedInk }}>
                    {selectedNode.boundary}
                  </div>
                  <h4 className="mt-0.5 font-display text-sm font-bold" style={{ color: theme.ink }}>
                    {selectedNode.title}
                  </h4>
                  <p className="mt-0.5 font-mono text-[11px]" style={{ color: theme.subInk }}>
                    {selectedNode.stack}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label="Close component spec"
                  className={cn(
                    'inline-flex h-7 w-7 items-center justify-center border',
                    theme.radius === 0 ? 'rounded-none' : 'rounded-md',
                  )}
                  style={{
                    borderColor: theme.isDark ? 'rgba(255,255,255,0.2)' : 'rgba(17,24,39,0.2)',
                    color: theme.subInk,
                  }}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <p className="mt-2.5 leading-relaxed" style={{ color: theme.subInk }}>
                {selectedNode.details}
              </p>

              {(selectedFlows.outbound.length > 0 || selectedFlows.inbound.length > 0) && (
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {selectedFlows.outbound.map((e, i) => (
                    <div
                      key={`out-${i}`}
                      className={cn('border p-2.5', theme.radius === 0 ? 'rounded-none' : 'rounded-lg')}
                      style={{ borderColor: theme.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(17,24,39,0.12)' }}
                    >
                      <div className="font-semibold" style={{ color: theme.ink }}>
                        {e.bidi ? '↔' : '→'} {nodeMap[e.to]?.title ?? e.to}{' '}
                        <span className="font-mono text-[10px] font-normal" style={{ color: theme.mutedInk }}>
                          ({e.label})
                        </span>
                      </div>
                      <div className="mt-1 text-[11px]" style={{ color: theme.subInk }}>
                        <strong>Sends:</strong> {e.sends}
                      </div>
                      {e.receives && (
                        <div className="mt-0.5 text-[11px]" style={{ color: theme.subInk }}>
                          <strong>Receives:</strong> {e.receives}
                        </div>
                      )}
                    </div>
                  ))}
                  {selectedFlows.inbound.map((e, i) => (
                    <div
                      key={`in-${i}`}
                      className={cn('border p-2.5', theme.radius === 0 ? 'rounded-none' : 'rounded-lg')}
                      style={{ borderColor: theme.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(17,24,39,0.12)' }}
                    >
                      <div className="font-semibold" style={{ color: theme.ink }}>
                        {e.bidi ? '↔' : '←'} {nodeMap[e.from]?.title ?? e.from}{' '}
                        <span className="font-mono text-[10px] font-normal" style={{ color: theme.mutedInk }}>
                          ({e.label})
                        </span>
                      </div>
                      <div className="mt-1 text-[11px]" style={{ color: theme.subInk }}>
                        <strong>From peer:</strong> {e.sends}
                      </div>
                      {e.receives && (
                        <div className="mt-0.5 text-[11px]" style={{ color: theme.subInk }}>
                          <strong>Returns:</strong> {e.receives}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Architecture Key-Insight Callouts */}
          {!selectedNode && blueprint.callout && blueprint.callout.length > 0 && (
            <div className="mx-3 mb-3 space-y-2">
              {blueprint.callout.map((b, idx) => {
                const pal = theme.pals[b.pal] ?? theme.pals.blue
                return (
                  <div
                    key={idx}
                    className={cn(
                      'flex items-center gap-2.5 border px-3 py-2 text-xs',
                      theme.radius === 0 ? 'rounded-none' : 'rounded-lg',
                    )}
                    style={{
                      backgroundColor: theme.cardSurface,
                      borderColor: theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(17,24,39,0.12)',
                      color: theme.subInk,
                    }}
                  >
                    <span
                      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold text-white"
                      style={{ backgroundColor: pal.stroke }}
                    >
                      {b.sym}
                    </span>
                    <span>{b.text}</span>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}
