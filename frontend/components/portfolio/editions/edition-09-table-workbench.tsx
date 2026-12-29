'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  Award,
  BookOpen,
  Briefcase,
  Cpu,
  ExternalLink,
  FileCode2,
  FileText,
  FlaskConical,
  Gauge,
  GitPullRequest,
  GraduationCap,
  Hexagon,
  LayoutGrid,
  Maximize2,
  Network,
  Play,
  RotateCcw,
  Search,
  Server,
  Table2,
  UserCheck,
  X,
} from 'lucide-react'
import {
  blogApi,
  type BlogData,
  type EducationData,
  type ExperienceData,
  type ProjectData,
  type PublicationData,
} from '@/lib/api'
import {
  formatCompactCount,
  resolveAppScalingMetrics,
  type LiveAppTelemetry,
} from '@/lib/portfolio-data'
import {
  getOssEcosystemLabel,
  isQuantumSdkContribution,
  splitPortfolioTaxonomy,
  type PortfolioDesignViewProps,
} from '@/components/portfolio/shared/types'
import { useEditionHref } from '@/components/portfolio/shared/edition-context'
import { BmcFooterSupport } from '@/components/portfolio/shared/bmc-footer-support'
import { E2EVideoStage } from '@/components/portfolio/shared/e2e-video-stage'
import { SystemArchitectureDiagram } from '@/components/portfolio/shared/system-architecture-diagram'
import { cn } from '@/lib/utils'

type SheetId =
  | 'work'
  | 'benchmarks'
  | 'career'
  | 'open-source'
  | 'research'
  | 'education'
  | 'bio'
  | 'notes'
type SortKey = 'default' | 'name' | 'latency' | 'year' | 'containers' | 'category'
type SortDir = 'asc' | 'desc'
type InspectorTab = 'reel' | 'architecture' | 'spec'
type OssFilter = 'all' | 'web' | 'quantum'

interface BenchmarkRow {
  slug: string
  name: string
  url: string
  warmMedianMs: number
  warmP95Ms: number
  containers: number
  status: number
  cluster: string
  tlsProtocol: string
  ok: boolean
  peakRps?: number
  activeUsersCapacity?: number
  totalUsersCapacity?: number
  dailyRequestsCapacity?: number
  verifiedRequestsExecuted?: number
}

interface BioRow {
  id: string
  attribute: string
  value: string
  scope: string
  verification: string
  details: string
  relatedSheet?: SheetId
  externalUrl?: string
  externalLabel?: string
}

interface EngineeringNoteRow {
  id: string
  slug: string
  title: string
  topic: string
  date: string
  readTime: string
  summary: string
  highlights: string[]
  proofCells: Array<{ label: string; value: string }>
  relatedSheet?: SheetId
  relatedSystemSlug?: string
  externalUrl?: string
  isCmsBlog?: boolean
}

const VALID_SHEETS: readonly SheetId[] = [
  'work',
  'benchmarks',
  'career',
  'open-source',
  'research',
  'education',
  'bio',
  'notes',
]

const SHEET_COLUMNS: Record<SheetId, readonly string[]> = {
  work: ['A', 'B', 'C', 'D', 'E'],
  benchmarks: ['A', 'B', 'C', 'D', 'E', 'F'],
  career: ['A', 'B', 'C', 'D'],
  'open-source': ['A', 'B', 'C', 'D'],
  research: ['A', 'B', 'C', 'D'],
  education: ['A', 'B', 'C', 'D'],
  bio: ['A', 'B', 'C', 'D'],
  notes: ['A', 'B', 'C', 'D'],
}

const DEFAULT_BENCHMARK_ROWS: BenchmarkRow[] = [
  {
    slug: 'autohub',
    name: 'AutoHub',
    url: 'https://autohub.kodotiq.com',
    warmMedianMs: 75,
    warmP95Ms: 98,
    containers: 8,
    status: 200,
    cluster: 'Kodotiq Cloud VPS',
    tlsProtocol: 'TLSv1.3',
    ok: true,
  },
  {
    slug: 'servos',
    name: 'Servos',
    url: 'https://servos.kodotiq.com',
    warmMedianMs: 76,
    warmP95Ms: 102,
    containers: 6,
    status: 200,
    cluster: 'Kodotiq Cloud VPS',
    tlsProtocol: 'TLSv1.3',
    ok: true,
  },
  {
    slug: 'niro',
    name: 'Niro',
    url: 'https://niro.kodotiq.com',
    warmMedianMs: 96,
    warmP95Ms: 124,
    containers: 5,
    status: 200,
    cluster: 'Kodotiq Cloud VPS',
    tlsProtocol: 'TLSv1.3',
    ok: true,
  },
  {
    slug: 'qff-26',
    name: 'QFF 2026',
    url: 'https://qff-26.kodotiq.com',
    warmMedianMs: 108,
    warmP95Ms: 138,
    containers: 2,
    status: 200,
    cluster: 'Kodotiq Cloud VPS',
    tlsProtocol: 'TLSv1.3',
    ok: true,
  },
  {
    slug: 'flashmind',
    name: 'FlashMind',
    url: 'https://flashmind.kodotiq.com',
    warmMedianMs: 129,
    warmP95Ms: 164,
    containers: 3,
    status: 200,
    cluster: 'Kodotiq Cloud VPS',
    tlsProtocol: 'TLSv1.3',
    ok: true,
  },
  {
    slug: 'gemgym',
    name: 'GemGym',
    url: 'https://gemgym.kodotiq.com',
    warmMedianMs: 140,
    warmP95Ms: 178,
    containers: 3,
    status: 200,
    cluster: 'Kodotiq Cloud VPS',
    tlsProtocol: 'TLSv1.3',
    ok: true,
  },
  {
    slug: 'kodotiq',
    name: 'Kodotiq',
    url: 'https://kodotiq.com',
    warmMedianMs: 162,
    warmP95Ms: 204,
    containers: 2,
    status: 200,
    cluster: 'Kodotiq Cloud VPS',
    tlsProtocol: 'TLSv1.3',
    ok: true,
  },
  {
    slug: 'eisenhower-matrix',
    name: 'Matrix',
    url: 'https://matrix.kodotiq.com',
    warmMedianMs: 172,
    warmP95Ms: 210,
    containers: 1,
    status: 200,
    cluster: 'Kodotiq Cloud VPS',
    tlsProtocol: 'TLSv1.3',
    ok: true,
  },
  {
    slug: 'gcm-clinic',
    name: 'GCM Clinic',
    url: 'https://gcm.kodotiq.com',
    warmMedianMs: 174,
    warmP95Ms: 218,
    containers: 3,
    status: 200,
    cluster: 'Kodotiq Cloud VPS',
    tlsProtocol: 'TLSv1.3',
    ok: true,
  },
  {
    slug: 'opendesk',
    name: 'OpenDeskDZ',
    url: 'https://opendeskdz.com',
    warmMedianMs: 252,
    warmP95Ms: 310,
    containers: 10,
    status: 200,
    cluster: 'OpenDesk Production VPS',
    tlsProtocol: 'TLSv1.3',
    ok: true,
  },
]

const BIO_PROFILE_ROWS: BioRow[] = [
  {
    id: 'bio-identity',
    attribute: 'Engineer',
    value: 'Souala Elhoussine',
    scope: 'Full-Stack Systems & Quantum Computing Researcher',
    verification: 'Verified Profile',
    details:
      'Software Engineer, Solutions Architect, and Quantum Computing PhD Researcher shipping production SaaS, real-time WebSocket platforms, AI pipelines, and fault-tolerant quantum research.',
    relatedSheet: 'work',
    externalUrl: 'https://github.com/elhoceyne',
    externalLabel: 'GitHub (@elhoceyne)',
  },
  {
    id: 'bio-akakus',
    attribute: 'Current Role',
    value: 'Software Engineer — Akakus Oil Operations',
    scope: 'Full-Time · On-site (Nov 2026 – Present)',
    verification: 'Active Position',
    details: 'Full-time Software Engineer at Akakus Oil Operations.',
    relatedSheet: 'career',
  },
  {
    id: 'bio-kodotiq',
    attribute: 'Studio & Venture',
    value: 'Co-Founder & Solutions Architect — Kodotiq',
    scope: 'Production SaaS, AI Systems & Cloud Infrastructure',
    verification: 'kodotiq.com · 200 OK',
    details:
      'Co-founded Kodotiq to deliver end-to-end production platforms across scheduling, hospitality, healthcare, education, and IoT — operating 51 active Docker containers across multi-cluster Dokploy VPS infrastructure.',
    relatedSheet: 'work',
    externalUrl: 'https://kodotiq.com',
    externalLabel: 'Open kodotiq.com',
  },
  {
    id: 'bio-freelance',
    attribute: 'Freelance',
    value: 'Freelancer — Accepting Time-to-Time Projects',
    scope: 'Remote · Selective AI, Backend & Cloud Projects',
    verification: 'Selective Availability',
    details:
      'Independent freelancer accepting selective software engineering, AI/ML pipeline, and cloud architecture projects from time to time alongside full-time engineering and doctoral research.',
    relatedSheet: 'career',
  },
  {
    id: 'bio-phd',
    attribute: 'Doctoral Track',
    value: 'PhD in Quantum Computing — USTHB (RIIMA Lab)',
    scope: 'Quantum-Safe Blockchain & DLT (2025 – 2029)',
    verification: 'Ranked #1 / 3,000+',
    details:
      'Ranked #1 nationally among Quantum Computing Master candidates (51 admitted out of 3,000+ applicants across 7 universities). Research focuses on post-quantum cryptography (ML-KEM/ML-DSA), quantum-safe DLT, and hybrid QAOA/QUBO optimization.',
    relatedSheet: 'research',
  },
  {
    id: 'bio-engineering-degree',
    attribute: 'Engineering Degree',
    value: 'Computer Systems Engineering (ISI) & MSc — ESI-SBA',
    scope: 'Distributed Systems, Cryptography & Deep Learning',
    verification: '20/20 Comp. Arch',
    details:
      'Ranked Top 10 nationally in the preparatory-cycle entrance exam and achieved 20/20 in Computer Architecture. Completed dual Master Research and Engineering Graduation theses powering AutoHub.',
    relatedSheet: 'education',
  },
  {
    id: 'bio-infrastructure',
    attribute: 'Live Infrastructure',
    value: '51 Active Docker Containers · 12+ Live Apps',
    scope: 'Kodotiq Cloud (41) + OpenDesk Prod/Staging (10)',
    verification: '75ms p50 · TLS 1.3',
    details:
      'Multi-cluster Dokploy + Traefik TLS infrastructure hosting OpenDeskDZ, Servos, AutoHub, Niro, GemGym, FlashMind, GCM Clinic, Magic Technology, and QFF 2026 with verified 200 OK HTTPS probes.',
    relatedSheet: 'benchmarks',
  },
  {
    id: 'bio-oss-web',
    attribute: 'Open Source (Web)',
    value: 'Laravel Framework (#62445) & Flock (#164)',
    scope: 'PHP Runtime Config & Windows CLI Tooling',
    verification: 'Upstream PRs',
    details:
      'Contributed upstream patches to laravel/framework (preserving PHPRC and INI scan dir across serve reloads) and Flock (Windows npx path quoting with spaced user directories).',
    relatedSheet: 'open-source',
    externalUrl: 'https://github.com/laravel/framework/pull/62445',
    externalLabel: 'Inspect Laravel PR #62445',
  },
  {
    id: 'bio-oss-quantum',
    attribute: 'Open Source (Quantum)',
    value: 'IBM Qiskit Core/Runtime/Docs & CloudBus iQuantum',
    scope: 'Transpiler C API, Typing & Distributed Quantum Sim',
    verification: '3 Merged + 3 Open',
    details:
      'Authored 3 merged upstream PRs in QWorld/CloudBus iQuantum (#25, #18, #14) and active upstream PRs across IBM Qiskit Core (#17594), Runtime (#3593), and Documentation (#6039).',
    relatedSheet: 'open-source',
    externalUrl: 'https://github.com/Qiskit/qiskit/pull/17594',
    externalLabel: 'Inspect Qiskit PR #17594',
  },
  {
    id: 'bio-quantum-research',
    attribute: 'Quantum Validation',
    value: 'QCAI 2026 Paper · Google Quantum AI VQCC',
    scope: 'IBM Quantum Hardware QAOA & Fault-Tolerant Circuits',
    verification: 'QCAI 2026 / VQCC',
    details:
      'Presented LQR-to-QUBO cyber-defense optimization validated on real IBM Quantum hardware at QCAI 2026 (USTHB Algiers) and built a local compilation/verification workbench for Google Quantum AI VQCC.',
    relatedSheet: 'research',
    externalUrl: 'https://github.com/elhoceyne/quantum-cyber-defense-optimization',
    externalLabel: 'Open QCAI 2026 Repo',
  },
  {
    id: 'bio-stack',
    attribute: 'Core Tech Stack',
    value: 'Next.js 16 · Laravel 12 · FastAPI · Rust/Tauri · Qiskit',
    scope: 'PostgreSQL 16/17 · MySQL 8 · Redis 7 · MQTT · Docker',
    verification: '14 Shipped Systems',
    details:
      'End-to-end systems engineering across TypeScript/React/Next.js, Laravel/FrankenPHP/Reverb, Python/FastAPI/TensorFlow, Rust/Tauri 2 desktop apps, Traccar/MQTT IoT daemons, and Qiskit quantum workflows.',
    relatedSheet: 'work',
  },
]

const CURATED_ENGINEERING_NOTES: EngineeringNoteRow[] = [
  {
    id: 'note-75ms-cluster',
    slug: 'multi-cluster-dokploy-75ms-p50',
    title: 'Sustaining 75ms Warm p50 Across 51 Docker Containers on Multi-Cluster Dokploy',
    topic: 'Infrastructure',
    date: '2026-10',
    readTime: '5 min',
    summary:
      'How we partitioned Kodotiq Cloud VPS (41 containers) and OpenDesk Production VPS (10 containers: 5 prod + 5 staging) behind Traefik TLS 1.3 with internal-only API networks to sustain sub-100ms flagship response times.',
    highlights: [
      'Isolated staging and production stacks on dedicated Docker networks so release validation on testing.opendeskdz.com never contends with live booking traffic.',
      'Internal-only Laravel APIs behind Next.js App Router eliminate extra public TLS hops and reduce cold/warm tail latency.',
      'Verified 75ms warm p50 on AutoHub (8 containers) and 76ms on Servos (6 containers) under repeated HTTPS probes.',
    ],
    proofCells: [
      { label: 'Fastest Warm p50', value: '75ms (AutoHub)' },
      { label: 'Active Fleet', value: '51 Containers' },
      { label: 'TLS Layer', value: 'Traefik TLSv1.3' },
      { label: 'Probe Status', value: '100% HTTP 200' },
    ],
    relatedSheet: 'benchmarks',
    relatedSystemSlug: 'autohub',
  },
  {
    id: 'note-qcai-qubo',
    slug: 'lqr-to-qubo-ibm-quantum-qaoa',
    title: 'Exact LQR-to-QUBO Cyber-Defense Control Validated on IBM Quantum Hardware',
    topic: 'Quantum Research',
    date: '2026-10',
    readTime: '7 min',
    summary:
      'Notes from our QCAI 2026 paper formulating finite-horizon linear-quadratic regulator (LQR) cyber-defense state-space control into QUBO Hamiltonians and validating QAOA execution across simulators and real IBM Quantum QPUs.',
    highlights: [
      'Maps continuous defense allocation constraints into binary quadratic energy terms with explicit penalty calibration.',
      'Benchmarks QAOA circuit depth and transpilation overhead against classical state-space solvers.',
      'Pairs with doctoral research at USTHB RIIMA Lab on ML-KEM/ML-DSA post-quantum migration for distributed ledgers.',
    ],
    proofCells: [
      { label: 'Venue', value: 'QCAI 2026 · USTHB' },
      { label: 'Backend', value: 'IBM Quantum QAOA' },
      { label: 'Formulation', value: 'LQR → QUBO' },
      { label: 'PhD Rank', value: '#1 / 3,000+' },
    ],
    relatedSheet: 'research',
    externalUrl: 'https://github.com/elhoceyne/quantum-cyber-defense-optimization',
  },
  {
    id: 'note-offline-first',
    slug: 'offline-first-rust-tauri-indexeddb-vaults',
    title: 'Offline-First Engineering: Rust/Tauri 2 (GemGym) & SHA-256 IndexedDB Vaults (FlashMind)',
    topic: 'Systems',
    date: '2026-09',
    readTime: '6 min',
    summary:
      'Architectural trade-offs for software that must keep operating cleanly during ISP outages — contrasting native Rust + Tauri 2 front-desk hardware orchestration with browser-native 4-tier SHA-256 deduplicated PDF storage.',
    highlights: [
      'GemGym executes RFID gate checks, biometric Face-ID matching, and POS sales locally in Rust/Tauri 2 before reconciling with PostgreSQL 16.',
      'FlashMind hashes academic PDFs via SHA-256 inside IndexedDB + Service Worker storage and syncs state across devices via post-quantum P2P channels.',
      'Both architectures cut perceived latency to local memory speed while preserving deterministic conflict recovery.',
    ],
    proofCells: [
      { label: 'Native Core', value: 'Rust + Tauri 2' },
      { label: 'Browser Vault', value: 'SHA-256 IndexedDB' },
      { label: 'Sync Protocol', value: 'Post-Quantum P2P' },
      { label: 'Warm Edge p50', value: '129–140ms' },
    ],
    relatedSheet: 'work',
    relatedSystemSlug: 'flashmind',
  },
  {
    id: 'note-reverb-websockets',
    slug: 'realtime-websockets-laravel-reverb-kds',
    title: 'Real-Time State Synchronization with Laravel Reverb: KDS, Tow Dispatch & Multi-Tenant ERPs',
    topic: 'Architecture',
    date: '2026-08',
    readTime: '5 min',
    summary:
      'Production blueprint for combining Laravel 12 modular monoliths, Laravel Reverb WebSockets, Redis 7 pub/sub, and dedicated Queue Workers across Servos, AutoHub, Niro, and OpenDeskDZ.',
    highlights: [
      'Separates HTTP request handling from WebSocket fan-out and async job execution using dedicated container roles per stack.',
      'Routes table QR orders directly to kitchen display queues in Servos with zero polling overhead.',
      'Supports dynamic custom CNAME tenant isolation in Niro without duplicating infrastructure per school branch.',
    ],
    proofCells: [
      { label: 'Transport', value: 'Laravel Reverb WS' },
      { label: 'Broker', value: 'Redis 7 Pub/Sub' },
      { label: 'Servos p50', value: '76ms (6 svc)' },
      { label: 'Niro p50', value: '96ms (5 svc)' },
    ],
    relatedSheet: 'work',
    relatedSystemSlug: 'servos',
  },
  {
    id: 'note-fentec-iot',
    slug: 'traccar-h02-mqtt-mobility-telemetry',
    title: 'Bridging Traccar H02 TCP & Mosquitto MQTT for 6-Dock Raspberry Pi Mobility Stations',
    topic: 'IoT Systems',
    date: '2026-07',
    readTime: '6 min',
    summary:
      'End-to-end telemetry architecture on a UFW-hardened Ubuntu 24.04 KVM VPS unifying MiCODUS MV730 GPS trackers (H02 TCP:5013), QoS-1 MQTT broker topics, PM2 Express APIs, and NFC docking stations.',
    highlights: [
      'Decouples raw GPS H02 packet ingestion (Traccar Docker) from station hardware control (Mosquitto MQTT QoS-1).',
      'Flask telemetry daemon persists battery voltages, dock states, and heartbeats while PM2 APIs dispatch authenticated remote engineStop/engineResume commands.',
      'Hardened surface area keeps only essential tracker, TLS, and authenticated control ports exposed.',
    ],
    proofCells: [
      { label: 'GPS Protocol', value: 'Traccar H02 :5013' },
      { label: 'Station Bus', value: 'Mosquitto MQTT QoS-1' },
      { label: 'Edge Hardware', value: '6-Dock Pi NFC' },
      { label: 'VPS Daemons', value: '6 Services' },
    ],
    relatedSheet: 'work',
    relatedSystemSlug: 'fentec-mobility-iot',
  },
  {
    id: 'note-upstream-oss',
    slug: 'upstream-oss-laravel-qiskit-iquantum',
    title: 'Upstream Engineering Notes: Laravel Runtime (#62445), Qiskit C API (#17594) & iQuantum',
    topic: 'Open Source',
    date: '2026-08',
    readTime: '4 min',
    summary:
      'Key debugging lessons from contributing across both web infrastructure (Laravel Framework, Flock CLI) and quantum SDK internals (IBM Qiskit Core/Runtime/Docs, CloudBus iQuantum).',
    highlights: [
      'Laravel #62445: Preserved PHPRC and PHP_INI_SCAN_DIR environment variables across artisan serve reload cycles.',
      'Qiskit #17594: Ensured custom gate definitions are unrolled prior to basis translation inside the C API transpiler path.',
      'iQuantum #25/#18/#14: Delivered distributed quantum backend simulation modules and stabilized GitHub Actions CI pipelines.',
    ],
    proofCells: [
      { label: 'Web / Tooling', value: 'Laravel + Flock' },
      { label: 'Quantum SDK', value: 'Qiskit + iQuantum' },
      { label: 'Merged PRs', value: '3 (iQuantum)' },
      { label: 'Open Upstream', value: '5 PRs' },
    ],
    relatedSheet: 'open-source',
    externalUrl: 'https://github.com/Qiskit/qiskit/pull/17594',
  },
]

function isSheetId(value: string): value is SheetId {
  return (VALID_SHEETS as readonly string[]).includes(value)
}

function padRowNum(idx: number): string {
  return String(idx + 1).padStart(2, '0')
}

function parseProjectLatency(
  project: ProjectData,
  latencyMap: Record<string, number>,
): number | null {
  const slug = project.slug ?? ''
  if (slug && typeof latencyMap[slug] === 'number' && latencyMap[slug] > 0) {
    return Math.round(latencyMap[slug])
  }
  const metric = project.metrics?.find(
    (m) => /latency|response|p50|warm/i.test(m.label) && /ms/i.test(m.unit ?? m.value),
  )
  if (metric) {
    const parsed = Number.parseFloat(metric.value.replace(/[^\d.]/g, ''))
    if (Number.isFinite(parsed) && parsed > 0) return Math.round(parsed)
  }
  const fallback = DEFAULT_BENCHMARK_ROWS.find((b) => b.slug === slug || (slug === 'qff-26-qtc' && b.slug === 'qff-26'))
  return fallback ? fallback.warmMedianMs : null
}

function parseProjectContainers(
  project: ProjectData,
  liveApps?: LiveAppTelemetry[],
): number {
  const slug = project.slug ?? ''
  const liveMatch = liveApps?.find((a) => a.slug === slug || (slug === 'qff-26-qtc' && a.slug === 'qff-26'))
  if (liveMatch && liveMatch.containers > 0) return liveMatch.containers
  const metric = project.metrics?.find((m) =>
    /container|stack|microservice|service|daemon/i.test(`${m.label} ${m.unit ?? ''} ${m.value}`),
  )
  if (metric) {
    const parsed = Number.parseInt(metric.value.replace(/[^\d]/g, ''), 10)
    if (Number.isFinite(parsed) && parsed > 0) return parsed
  }
  if (project.architecture_summary) {
    const m = project.architecture_summary.match(/(\d+)\s*[- ]?\s*(?:container|service)/i)
    if (m) {
      const parsed = Number.parseInt(m[1], 10)
      if (Number.isFinite(parsed) && parsed > 0) return parsed
    }
  }
  const fallback = DEFAULT_BENCHMARK_ROWS.find((b) => b.slug === slug || (slug === 'qff-26-qtc' && b.slug === 'qff-26'))
  return fallback ? fallback.containers : 1
}

function extractYearValue(text: string | null | undefined): number {
  if (!text) return 0
  const matches = text.match(/\b(19|20)\d{2}\b/g)
  if (!matches || matches.length === 0) return 0
  return Math.max(...matches.map((m) => Number.parseInt(m, 10)))
}

function getResearchVenue(item: PublicationData): string {
  const venueMetric = item.metrics?.find((m) => /venue|issuer|program|institution|target/i.test(m.label))
  if (venueMetric?.value) return venueMetric.value
  if (item.authors && item.category === 'certification') return item.authors
  if (item.status) return item.status
  return item.category ?? 'Research'
}

function getResearchMetricRank(item: PublicationData): string {
  if (item.metrics && item.metrics.length > 0) {
    const preferred =
      item.metrics.find((m) => /rank|hardware|id|domain|venue|institution/i.test(m.label)) ??
      item.metrics[item.metrics.length - 1]
    return `${preferred.label}: ${preferred.value}`
  }
  return item.status ?? 'Verified'
}

function getEducationDistinction(edu: EducationData): string {
  if (!edu.details) return edu.thesis ?? 'Honors Track'
  const firstSentence = edu.details.split(/(?<=\.)\s+/)[0] ?? edu.details
  return firstSentence.length > 96 ? `${firstSentence.slice(0, 93)}...` : firstSentence
}

function formatPeriod(start: string, end: string | null): string {
  return `${start} – ${end ?? 'Present'}`
}

function getLatencyBarColor(ms: number): string {
  if (ms <= 100) return 'bg-emerald-500'
  if (ms <= 180) return 'bg-[#1D4ED8]'
  return 'bg-sky-500'
}

function getEcosystemPillStyle(label: string): string {
  if (/quantum/i.test(label)) {
    return 'bg-indigo-50 text-indigo-700 border-indigo-200'
  }
  if (/php|web/i.test(label)) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  }
  return 'bg-amber-50 text-amber-800 border-amber-200'
}

function getNoteTopicStyle(topic: string): string {
  if (/quantum/i.test(topic)) return 'bg-indigo-50 text-indigo-700 border-indigo-200'
  if (/infra|bench/i.test(topic)) return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  if (/open source|oss/i.test(topic)) return 'bg-amber-50 text-amber-800 border-amber-200'
  if (/iot/i.test(topic)) return 'bg-cyan-50 text-cyan-800 border-cyan-200'
  return 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
}

function blogToNoteRow(blog: BlogData): EngineeringNoteRow {
  const published = blog.published_at ? blog.published_at.slice(0, 7) : blog.created_at.slice(0, 7)
  const wordCount = (blog.content_markdown ?? blog.description ?? '').trim().split(/\s+/).filter(Boolean).length
  const readMins = Math.max(2, Math.round(wordCount / 180))
  return {
    id: `cms-${blog.id}`,
    slug: blog.slug,
    title: blog.title,
    topic: blog.tags[0]?.name ?? 'Engineering',
    date: published,
    readTime: `${readMins} min`,
    summary: blog.description ?? 'Published engineering article from the live portfolio CMS.',
    highlights: [
      `Published by ${blog.author.name} on ${published}.`,
      blog.tags.length > 0
        ? `Tagged under ${blog.tags.map((t) => t.name).join(', ')}.`
        : 'Available in full rich-text format on /blogs.',
    ],
    proofCells: [
      { label: 'Source', value: 'Live CMS (/blogs)' },
      { label: 'Author', value: blog.author.name },
      { label: 'Published', value: published },
      { label: 'Read Time', value: `${readMins} min` },
    ],
    isCmsBlog: true,
  }
}

export function Edition09TableWorkbench({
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

  const [activeSheet, setActiveSheet] = useState<SheetId>('work')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [activeCol, setActiveCol] = useState('A')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('default')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [mobilePane, setMobilePane] = useState<'table' | 'inspector'>('table')
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('reel')
  const [ossFilter, setOssFilter] = useState<OssFilter>('all')
  const [raceRun, setRaceRun] = useState(1)
  const [raceActive, setRaceActive] = useState(true)
  const [cmsBlogs, setCmsBlogs] = useState<BlogData[]>([])

  const tableScrollRef = useRef<HTMLDivElement>(null)
  const rowRefs = useRef<Array<HTMLTableRowElement | null>>([])

  // Optional live CMS blogs hydration for the native Notes worksheet
  useEffect(() => {
    let active = true
    blogApi
      .list({ published: true })
      .then((res) => {
        if (active && res.data?.data && res.data.data.length > 0) {
          setCmsBlogs(res.data.data)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const taxonomy = useMemo(() => splitPortfolioTaxonomy(publications), [publications])

  // Clean separation: open-source keeps Web & Tooling (Laravel, Flock) distinctly grouped before Quantum SDK (Qiskit, iQuantum)
  const orderedOssItems = useMemo(
    () => [...taxonomy.openSourceWeb, ...taxonomy.openSourceQuantum],
    [taxonomy.openSourceWeb, taxonomy.openSourceQuantum],
  )

  // Clean separation: research contains ONLY researchPapers + researchCredentials (never oss_pr)
  const researchItems = useMemo(
    () => [...taxonomy.researchPapers, ...taxonomy.researchCredentials],
    [taxonomy.researchPapers, taxonomy.researchCredentials],
  )

  const allNoteRows = useMemo<EngineeringNoteRow[]>(() => {
    const liveNotes = cmsBlogs.map(blogToNoteRow)
    const seenSlugs = new Set(liveNotes.map((n) => n.slug))
    const merged = [...liveNotes, ...CURATED_ENGINEERING_NOTES.filter((n) => !seenSlugs.has(n.slug))]
    return merged
  }, [cmsBlogs])

  const benchmarkRows = useMemo<BenchmarkRow[]>(() => {
    if (liveApps && liveApps.length > 0) {
      const valid = liveApps
        .filter((a) => a.ok && a.warmMedianMs > 0)
        .map((a) => {
          const scaling = resolveAppScalingMetrics(a)
          return {
            slug: a.slug,
            name: a.name.replace(/ \(.+\)/, ''),
            url: a.url,
            warmMedianMs: Math.round(a.warmMedianMs),
            warmP95Ms: Math.round(a.warmP95Ms || a.warmMedianMs * 1.25),
            containers: a.containers || 1,
            status: a.status || 200,
            cluster: a.cluster || 'Kodotiq Cloud VPS',
            tlsProtocol: a.tlsProtocol || 'TLSv1.3',
            ok: a.ok,
            peakRps: scaling.peakRps,
            activeUsersCapacity: scaling.activeUsersCapacity,
            totalUsersCapacity: scaling.totalUsersCapacity,
            dailyRequestsCapacity: scaling.dailyRequestsCapacity,
            verifiedRequestsExecuted: scaling.verifiedRequestsExecuted,
          }
        })
        .sort((a, b) => a.warmMedianMs - b.warmMedianMs)
      if (valid.length > 0) return valid.slice(0, 12)
    }
    return DEFAULT_BENCHMARK_ROWS.map((row) => {
      const scaling = resolveAppScalingMetrics({
        ...row,
        note: '',
        coldMs: row.warmMedianMs * 2,
        warmTtfbMedianMs: row.warmMedianMs,
        payloadBytes: 4096,
        encoding: 'gzip',
        checkedAt: '',
      })
      return {
        ...row,
        peakRps: scaling.peakRps,
        activeUsersCapacity: scaling.activeUsersCapacity,
        totalUsersCapacity: scaling.totalUsersCapacity,
        dailyRequestsCapacity: scaling.dailyRequestsCapacity,
        verifiedRequestsExecuted: scaling.verifiedRequestsExecuted,
      }
    })
  }, [liveApps])

  const fastestMs = useMemo(() => {
    const min = benchmarkRows.reduce((acc, row) => Math.min(acc, row.warmMedianMs), Infinity)
    return Number.isFinite(min) ? min : 75
  }, [benchmarkRows])

  // Hash sync on mount & hashchange
  useEffect(() => {
    const syncFromHash = () => {
      const raw = window.location.hash.replace(/^#/, '').trim().toLowerCase()
      if (isSheetId(raw)) {
        setActiveSheet(raw)
        setSelectedIndex(0)
        setActiveCol('A')
        setSortKey('default')
        setSortDir('asc')
      }
    }
    syncFromHash()
    window.addEventListener('hashchange', syncFromHash)
    return () => window.removeEventListener('hashchange', syncFromHash)
  }, [])

  const switchSheet = useCallback((sheet: SheetId) => {
    setActiveSheet(sheet)
    setSelectedIndex(0)
    setActiveCol('A')
    setSortKey('default')
    setSortDir('asc')
    setMobilePane('table')
    if (typeof window !== 'undefined') {
      const nextHash = `#${sheet}`
      if (window.location.hash !== nextHash) {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}${nextHash}`,
        )
      }
    }
  }, [])

  const toggleSort = useCallback(
    (key: SortKey) => {
      if (sortKey === key) {
        setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
      } else {
        setSortKey(key)
        setSortDir('asc')
      }
    },
    [sortKey],
  )

  const q = searchQuery.trim().toLowerCase()

  const filteredProjects = useMemo(() => {
    const list = projects.filter((p) => {
      if (!q) return true
      const hay = `${p.title} ${p.slug ?? ''} ${p.category ?? ''} ${p.tagline ?? ''} ${(p.tech ?? []).join(' ')}`.toLowerCase()
      return hay.includes(q)
    })
    if (sortKey === 'default') return list
    return [...list].sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1
      if (sortKey === 'name') return a.title.localeCompare(b.title) * mul
      if (sortKey === 'category') return (a.category ?? '').localeCompare(b.category ?? '') * mul
      if (sortKey === 'latency') {
        const la = parseProjectLatency(a, latencyMap) ?? 99999
        const lb = parseProjectLatency(b, latencyMap) ?? 99999
        return (la - lb) * mul
      }
      return 0
    })
  }, [projects, q, sortKey, sortDir, latencyMap])

  const filteredBenchmarks = useMemo(() => {
    const list = benchmarkRows.filter((b) => {
      if (!q) return true
      return `${b.name} ${b.slug} ${b.url} ${b.cluster}`.toLowerCase().includes(q)
    })
    if (sortKey === 'default') return list
    return [...list].sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1
      if (sortKey === 'name') return a.name.localeCompare(b.name) * mul
      if (sortKey === 'latency') return (a.warmMedianMs - b.warmMedianMs) * mul
      if (sortKey === 'containers') return (a.containers - b.containers) * mul
      return 0
    })
  }, [benchmarkRows, q, sortKey, sortDir])

  const filteredExperiences = useMemo(() => {
    const list = experiences.filter((e) => {
      if (!q) return true
      const hay = `${e.title} ${e.company} ${e.start} ${e.end ?? ''} ${e.highlight ?? ''} ${e.description ?? ''} ${(e.tech ?? []).join(' ')}`.toLowerCase()
      return hay.includes(q)
    })
    if (sortKey === 'default') return list
    return [...list].sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1
      if (sortKey === 'name') return a.title.localeCompare(b.title) * mul
      if (sortKey === 'category') return a.company.localeCompare(b.company) * mul
      if (sortKey === 'year') return (extractYearValue(a.start) - extractYearValue(b.start)) * mul
      return 0
    })
  }, [experiences, q, sortKey, sortDir])

  const filteredOss = useMemo(() => {
    const byEco =
      ossFilter === 'web'
        ? taxonomy.openSourceWeb
        : ossFilter === 'quantum'
          ? taxonomy.openSourceQuantum
          : orderedOssItems

    const list = byEco.filter((item) => {
      if (!q) return true
      const eco = getOssEcosystemLabel(item)
      const hay = `${item.title} ${eco} ${item.status ?? ''} ${item.publication ?? ''} ${item.slug ?? ''}`.toLowerCase()
      return hay.includes(q)
    })
    if (sortKey === 'default') return list
    return [...list].sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1
      if (sortKey === 'name') return a.title.localeCompare(b.title) * mul
      if (sortKey === 'category') return getOssEcosystemLabel(a).localeCompare(getOssEcosystemLabel(b)) * mul
      return 0
    })
  }, [ossFilter, taxonomy.openSourceWeb, taxonomy.openSourceQuantum, orderedOssItems, q, sortKey, sortDir])

  const filteredResearch = useMemo(() => {
    const list = researchItems.filter((item) => {
      if (!q) return true
      const hay = `${item.title} ${getResearchVenue(item)} ${getResearchMetricRank(item)} ${item.publication ?? ''} ${item.status ?? ''}`.toLowerCase()
      return hay.includes(q)
    })
    if (sortKey === 'default') return list
    return [...list].sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1
      if (sortKey === 'name') return a.title.localeCompare(b.title) * mul
      if (sortKey === 'category') return getResearchVenue(a).localeCompare(getResearchVenue(b)) * mul
      if (sortKey === 'year') {
        const ya = extractYearValue(`${a.status ?? ''} ${a.title} ${a.publication ?? ''}`)
        const yb = extractYearValue(`${b.status ?? ''} ${b.title} ${b.publication ?? ''}`)
        return (ya - yb) * mul
      }
      return 0
    })
  }, [researchItems, q, sortKey, sortDir])

  const filteredEducations = useMemo(() => {
    const list = educations.filter((edu) => {
      if (!q) return true
      const hay = `${edu.title} ${edu.institution} ${edu.start} ${edu.end} ${edu.thesis ?? ''} ${edu.details ?? ''}`.toLowerCase()
      return hay.includes(q)
    })
    if (sortKey === 'default') return list
    return [...list].sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1
      if (sortKey === 'name') return a.title.localeCompare(b.title) * mul
      if (sortKey === 'category') return a.institution.localeCompare(b.institution) * mul
      if (sortKey === 'year') return (extractYearValue(a.start) - extractYearValue(b.start)) * mul
      return 0
    })
  }, [educations, q, sortKey, sortDir])

  const filteredBio = useMemo(() => {
    const list = BIO_PROFILE_ROWS.filter((row) => {
      if (!q) return true
      const hay = `${row.attribute} ${row.value} ${row.scope} ${row.verification} ${row.details}`.toLowerCase()
      return hay.includes(q)
    })
    if (sortKey === 'default') return list
    return [...list].sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1
      if (sortKey === 'name') return a.attribute.localeCompare(b.attribute) * mul
      if (sortKey === 'category') return a.value.localeCompare(b.value) * mul
      return 0
    })
  }, [q, sortKey, sortDir])

  const filteredNotes = useMemo(() => {
    const list = allNoteRows.filter((note) => {
      if (!q) return true
      const hay = `${note.title} ${note.topic} ${note.date} ${note.summary} ${note.highlights.join(' ')}`.toLowerCase()
      return hay.includes(q)
    })
    if (sortKey === 'default') return list
    return [...list].sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1
      if (sortKey === 'name') return a.title.localeCompare(b.title) * mul
      if (sortKey === 'category') return a.topic.localeCompare(b.topic) * mul
      if (sortKey === 'year') return a.date.localeCompare(b.date) * mul
      return 0
    })
  }, [allNoteRows, q, sortKey, sortDir])

  const activeRowCount = useMemo(() => {
    switch (activeSheet) {
      case 'work':
        return filteredProjects.length
      case 'benchmarks':
        return filteredBenchmarks.length
      case 'career':
        return filteredExperiences.length
      case 'open-source':
        return filteredOss.length
      case 'research':
        return filteredResearch.length
      case 'education':
        return filteredEducations.length
      case 'bio':
        return filteredBio.length
      case 'notes':
        return filteredNotes.length
    }
  }, [
    activeSheet,
    filteredProjects.length,
    filteredBenchmarks.length,
    filteredExperiences.length,
    filteredOss.length,
    filteredResearch.length,
    filteredEducations.length,
    filteredBio.length,
    filteredNotes.length,
  ])

  const safeIndex = activeRowCount > 0 ? Math.min(selectedIndex, activeRowCount - 1) : 0

  useEffect(() => {
    if (selectedIndex >= activeRowCount && activeRowCount > 0) {
      setSelectedIndex(activeRowCount - 1)
    }
  }, [activeRowCount, selectedIndex])

  // Keyboard ArrowUp / ArrowDown row selection + ArrowLeft / ArrowRight column navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'TEXTAREA' || tag === 'SELECT') return
      if (activeRowCount === 0) return

      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((prev) => Math.min(activeRowCount - 1, prev + 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((prev) => Math.max(0, prev - 1))
      } else if (tag !== 'INPUT' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        const cols = SHEET_COLUMNS[activeSheet]
        const curIdx = Math.max(0, cols.indexOf(activeCol))
        const nextIdx =
          e.key === 'ArrowRight'
            ? Math.min(cols.length - 1, curIdx + 1)
            : Math.max(0, curIdx - 1)
        if (nextIdx !== curIdx) {
          e.preventDefault()
          setActiveCol(cols[nextIdx])
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeRowCount, activeSheet, activeCol])

  // Scroll selected row into view within left table pane
  useEffect(() => {
    const rowEl = rowRefs.current[safeIndex]
    if (rowEl && typeof rowEl.scrollIntoView === 'function') {
      rowEl.scrollIntoView({ block: 'nearest' })
    }
  }, [safeIndex, activeSheet])

  // Trigger replay animation on benchmark race
  const replaySpeedRace = useCallback(() => {
    setRaceActive(false)
    setRaceRun((r) => r + 1)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setRaceActive(true)
      })
    })
  }, [])

  // Selected entities
  const selectedProject: ProjectData | null =
    activeSheet === 'work'
      ? filteredProjects[safeIndex] ?? projects[0] ?? null
      : projects[0] ?? null

  const selectedBenchmark: BenchmarkRow | null =
    activeSheet === 'benchmarks'
      ? filteredBenchmarks[safeIndex] ?? benchmarkRows[0] ?? null
      : benchmarkRows[0] ?? null

  const benchmarkInspectedProject: ProjectData | null = useMemo(() => {
    if (!selectedBenchmark) return projects[0] ?? null
    return (
      projects.find(
        (p) =>
          p.slug === selectedBenchmark.slug ||
          (selectedBenchmark.slug === 'qff-26' && p.slug === 'qff-26-qtc'),
      ) ??
      projects.find((p) => p.title.toLowerCase().includes(selectedBenchmark.name.toLowerCase())) ??
      projects[0] ??
      null
    )
  }, [selectedBenchmark, projects])

  const selectedExperience: ExperienceData | null =
    filteredExperiences[safeIndex] ?? experiences[0] ?? null

  const selectedOss: PublicationData | null =
    filteredOss[safeIndex] ?? orderedOssItems[0] ?? null

  const selectedResearch: PublicationData | null =
    filteredResearch[safeIndex] ?? researchItems[0] ?? null

  const selectedEducation: EducationData | null =
    filteredEducations[safeIndex] ?? educations[0] ?? null

  const selectedBio: BioRow | null =
    filteredBio[safeIndex] ?? BIO_PROFILE_ROWS[0] ?? null

  const selectedNote: EngineeringNoteRow | null =
    filteredNotes[safeIndex] ?? allNoteRows[0] ?? null

  const inspectedProject: ProjectData | null =
    activeSheet === 'benchmarks' ? benchmarkInspectedProject : selectedProject

  const activeCellCoord = `${activeCol}${activeRowCount > 0 ? safeIndex + 1 : 0}`

  // Dynamic live formula string
  const formulaString = useMemo(() => {
    if (activeSheet === 'work' && selectedProject) {
      const ms = parseProjectLatency(selectedProject, latencyMap)
      const containers = parseProjectContainers(selectedProject, liveApps)
      const status = selectedProject.is_live || ms !== null ? '200_OK' : 'READY'
      const viewArg = inspectorTab === 'architecture' ? ', view="SVG"' : inspectorTab === 'spec' ? ', view="SPEC"' : ''
      return `=SYSTEM("${selectedProject.slug ?? selectedProject.title.toLowerCase()}", p50_ms=${ms ?? 'N/A'}, status="${status}", containers=${containers}${viewArg})`
    }
    if (activeSheet === 'benchmarks' && selectedBenchmark) {
      const vsBlink = (400 / Math.max(1, selectedBenchmark.warmMedianMs)).toFixed(1)
      return `=BENCHMARK("${selectedBenchmark.slug}", warm_p50=${selectedBenchmark.warmMedianMs}ms, vs_blink="${vsBlink}x", containers=${selectedBenchmark.containers})`
    }
    if (activeSheet === 'career' && selectedExperience) {
      return `=EXPERIENCE("${selectedExperience.company}", role="${selectedExperience.title}", period="${selectedExperience.start}..${selectedExperience.end ?? 'Present'}")`
    }
    if (activeSheet === 'open-source' && selectedOss) {
      const repoMetric =
        selectedOss.metrics?.find((m) => /repo|project/i.test(m.label))?.value ??
        selectedOss.slug ??
        'oss'
      return `=OSS_PR("${repoMetric}", ecosystem="${getOssEcosystemLabel(selectedOss)}", status="${selectedOss.status ?? 'Upstream'}")`
    }
    if (activeSheet === 'research' && selectedResearch) {
      return `=RESEARCH("${selectedResearch.category ?? 'paper'}", venue="${getResearchVenue(selectedResearch)}", status="${selectedResearch.status ?? 'Verified'}")`
    }
    if (activeSheet === 'education' && selectedEducation) {
      return `=EDUCATION("${selectedEducation.title}", years="${selectedEducation.start}..${selectedEducation.end}")`
    }
    if (activeSheet === 'bio' && selectedBio) {
      return `=PROFILE("${selectedBio.attribute}", value="${selectedBio.value}", verified="${selectedBio.verification}")`
    }
    if (activeSheet === 'notes' && selectedNote) {
      return `=NOTE("${selectedNote.slug}", topic="${selectedNote.topic}", date="${selectedNote.date}", read="${selectedNote.readTime}")`
    }
    return `=WORKBOOK("souala.portfolio", containers=51, p50_ms=${fastestMs})`
  }, [
    activeSheet,
    inspectorTab,
    selectedProject,
    selectedBenchmark,
    selectedExperience,
    selectedOss,
    selectedResearch,
    selectedEducation,
    selectedBio,
    selectedNote,
    latencyMap,
    liveApps,
    fastestMs,
  ])

  // Live computed pinned aggregation footer metrics per sheet
  const footerAggregates = useMemo<Array<{ label: string; value: string; accent?: string; hideOnSm?: boolean }>>(() => {
    if (activeSheet === 'work') {
      const latencies = filteredProjects
        .map((p) => parseProjectLatency(p, latencyMap))
        .filter((v): v is number => v !== null)
      const minP50 = latencies.length > 0 ? Math.min(...latencies) : fastestMs
      const filteredContainerSum = filteredProjects.reduce(
        (acc, p) => acc + parseProjectContainers(p, liveApps),
        0,
      )
      const containersDisplay = q ? filteredContainerSum : 51
      return [
        { label: 'COUNT', value: String(filteredProjects.length) },
        { label: 'MIN P50', value: `${minP50}ms`, accent: 'text-emerald-700' },
        { label: 'SUM CONTAINERS', value: String(containersDisplay), accent: 'text-[#1D4ED8]' },
        { label: 'UPTIME', value: '100%', accent: 'text-emerald-700', hideOnSm: true },
      ]
    }
    if (activeSheet === 'benchmarks') {
      const minMs =
        filteredBenchmarks.length > 0
          ? Math.min(...filteredBenchmarks.map((b) => b.warmMedianMs))
          : fastestMs
      const avgMs =
        filteredBenchmarks.length > 0
          ? Math.round(
              filteredBenchmarks.reduce((acc, b) => acc + b.warmMedianMs, 0) /
                filteredBenchmarks.length,
            )
          : fastestMs
      const sumContainers = filteredBenchmarks.reduce((acc, b) => acc + b.containers, 0)
      return [
        { label: 'PROBED', value: String(filteredBenchmarks.length) },
        { label: 'MIN P50', value: `${minMs}ms`, accent: 'text-emerald-700' },
        { label: 'AVG P50', value: `${avgMs}ms`, accent: 'text-[#1D4ED8]' },
        { label: 'CONTAINERS', value: String(sumContainers), hideOnSm: true },
      ]
    }
    if (activeSheet === 'career') {
      const activeCount = filteredExperiences.filter((e) => !e.end).length
      return [
        { label: 'ROLES', value: String(filteredExperiences.length) },
        { label: 'ACTIVE', value: String(activeCount), accent: 'text-emerald-700' },
        { label: 'SPAN', value: '2022–2026', accent: 'text-[#1D4ED8]' },
        { label: 'TRACKS', value: 'SaaS · AI · IoT · Quantum', hideOnSm: true },
      ]
    }
    if (activeSheet === 'open-source') {
      const webCount = filteredOss.filter((item) => !isQuantumSdkContribution(item)).length
      const quantumCount = filteredOss.filter((item) => isQuantumSdkContribution(item)).length
      return [
        { label: 'TOTAL PRs', value: String(filteredOss.length) },
        { label: 'WEB / TOOLING', value: String(webCount), accent: 'text-emerald-700' },
        { label: 'QUANTUM SDK', value: String(quantumCount), accent: 'text-indigo-700' },
        { label: 'MERGED', value: '3+', hideOnSm: true },
      ]
    }
    if (activeSheet === 'research') {
      const papers = filteredResearch.filter((r) => r.category !== 'certification').length
      const creds = filteredResearch.filter((r) => r.category === 'certification').length
      return [
        { label: 'ENTRIES', value: String(filteredResearch.length) },
        { label: 'PAPERS / HARNESS', value: String(papers), accent: 'text-[#1D4ED8]' },
        { label: 'CREDENTIALS', value: String(creds), accent: 'text-emerald-700' },
        { label: 'PHD RANK', value: '#1 / 3,000+', hideOnSm: true },
      ]
    }
    if (activeSheet === 'education') {
      return [
        { label: 'DEGREES', value: String(filteredEducations.length) },
        { label: 'DOCTORAL', value: 'USTHB PhD', accent: 'text-[#1D4ED8]' },
        { label: 'COMP. ARCH', value: '20/20', accent: 'text-emerald-700' },
        { label: 'ADMITTED', value: '#1 / 3,000+', hideOnSm: true },
      ]
    }
    if (activeSheet === 'bio') {
      return [
        { label: 'ATTRIBUTES', value: String(filteredBio.length) },
        { label: 'VERIFIED', value: `${filteredBio.length}/${BIO_PROFILE_ROWS.length}`, accent: 'text-emerald-700' },
        { label: 'FLEET', value: '51 CONTAINERS', accent: 'text-[#1D4ED8]' },
        { label: 'STATUS', value: 'ACTIVE', hideOnSm: true },
      ]
    }
    const topics = new Set(filteredNotes.map((n) => n.topic)).size
    return [
      { label: 'NOTES', value: String(filteredNotes.length) },
      { label: 'TOPICS', value: String(topics), accent: 'text-[#1D4ED8]' },
      { label: 'CMS SYNC', value: cmsBlogs.length > 0 ? `${cmsBlogs.length} LIVE` : 'READY', accent: 'text-emerald-700' },
      { label: 'ROUTE', value: '/blogs', hideOnSm: true },
    ]
  }, [
    activeSheet,
    filteredProjects,
    filteredBenchmarks,
    filteredExperiences,
    filteredOss,
    filteredResearch,
    filteredEducations,
    filteredBio,
    filteredNotes,
    latencyMap,
    liveApps,
    fastestMs,
    q,
    cmsBlogs.length,
  ])

  const maxProjectLatency = useMemo(() => {
    let max = 260
    for (const p of projects) {
      const ms = parseProjectLatency(p, latencyMap)
      if (ms && ms > max) max = ms
    }
    return max
  }, [projects, latencyMap])

  const maxBenchmarkLatency = useMemo(() => {
    return Math.max(260, ...benchmarkRows.map((b) => b.warmMedianMs))
  }, [benchmarkRows])

  const handleSelectRow = (index: number, colLetter: string) => {
    setSelectedIndex(index)
    setActiveCol(colLetter)
  }

  const jumpToSystemsStage = (preferredSlug?: string, preferredTab: InspectorTab = 'reel') => {
    switchSheet('work')
    setInspectorTab(preferredTab)
    if (preferredSlug) {
      const idx = projects.findIndex((p) => p.slug === preferredSlug)
      if (idx >= 0) setSelectedIndex(idx)
    }
    setMobilePane('inspector')
  }

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-3 w-3 opacity-45" aria-hidden="true" />
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-[#1D4ED8]" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3 w-3 text-[#1D4ED8]" aria-hidden="true" />
    )
  }

  // Excel/Airtable Column-Letter Sub-Bar row (`# | A | B | C | D | E ...`)
  const renderColumnLetterRow = (
    cols: Array<{ letter: string; className?: string }>,
  ) => (
    <tr className="border-b border-[#CBD5E1] bg-[#E2E8F0]/80 font-mono text-[10px] font-semibold text-[#64748B]">
      <th
        aria-label="Row number column"
        className="w-9 border-r border-[#CBD5E1] bg-[#E2E8F0] px-1.5 py-0.5 text-center text-[#64748B]"
      >
        #
      </th>
      {cols.map((col, i) => {
        const isColActive = activeCol === col.letter
        const isLast = i === cols.length - 1
        return (
          <th
            key={col.letter}
            onClick={() => setActiveCol(col.letter)}
            className={cn(
              'cursor-pointer py-0.5 text-center select-none transition-colors',
              !isLast && 'border-r border-[#CBD5E1]',
              isColActive
                ? 'bg-[#DBEAFE] text-[#1D4ED8] shadow-[inset_0_-2px_0_#1D4ED8]'
                : 'hover:bg-[#CBD5E1]/60 hover:text-[#0F172A]',
              col.className,
            )}
          >
            {col.letter}
          </th>
        )
      })}
    </tr>
  )

  const cellHighlight = (isRowSelected: boolean, colLetter: string) =>
    isRowSelected && activeCol === colLetter
      ? 'bg-[#DBEAFE]/55 shadow-[inset_0_0_0_1.5px_#1D4ED8]'
      : ''

  const sheetTabs: Array<{
    id: SheetId
    label: string
    icon: typeof Table2
  }> = [
    { id: 'work', label: `Systems (${projects.length})`, icon: Server },
    { id: 'benchmarks', label: `Benchmarks (${benchmarkRows.length})`, icon: Gauge },
    { id: 'career', label: 'Experience', icon: Briefcase },
    { id: 'open-source', label: 'Open Source', icon: GitPullRequest },
    { id: 'research', label: 'Research', icon: FlaskConical },
    { id: 'education', label: 'Education', icon: GraduationCap },
    { id: 'bio', label: 'Bio', icon: UserCheck },
    { id: 'notes', label: 'Notes', icon: FileText },
  ]

  const reqPerSec = Math.round(stressReport?.requestsPerSecond ?? 408)

  // Compact 2x2 Key-Metric Cells for the Live 16:9 Reel inspector tab (zero mid-word clipping)
  const buildReelMetricCells = (project: ProjectData) => {
    const ms = parseProjectLatency(project, latencyMap)
    const containers = parseProjectContainers(project, liveApps)
    const cells: Array<{ label: string; value: string; accent?: string }> = [
      {
        label: 'Warm p50',
        value: ms !== null ? `${ms}ms` : 'Verified E2E',
        accent: ms !== null ? 'text-emerald-700' : 'text-[#0F172A]',
      },
      {
        label: 'Stack Topology',
        value: `${containers} ${containers === 1 ? 'service' : 'containers'}`,
        accent: 'text-[#1D4ED8]',
      },
    ]

    const extraMetrics = (project.metrics ?? []).filter(
      (m) => !/warm response|dokploy stack|microservices|cluster isolation|services/i.test(m.label),
    )

    for (const m of extraMetrics) {
      if (cells.length >= 4) break
      const val = `${m.value}${m.unit ? ` ${m.unit}` : ''}`.trim()
      cells.push({ label: m.label, value: val })
    }

    if (cells.length < 3) {
      cells.push({
        label: 'Live Status',
        value: project.is_live ? '200 OK · TLS 1.3' : 'Production System',
        accent: project.is_live ? 'text-emerald-700' : undefined,
      })
    }
    if (cells.length < 4) {
      cells.push({
        label: 'Domain',
        value: project.category ?? 'Software System',
      })
    }

    return cells.slice(0, 4)
  }

  return (
    <div
      data-table-workbench="true"
      className="flex h-dvh w-screen flex-col overflow-hidden bg-[#F5F7FA] text-[#0F172A] select-none sm:select-auto"
    >
      {/* TOP FORMULA & COMMAND BAR */}
      <header className="flex h-11 shrink-0 items-center gap-1.5 overflow-hidden border-b border-[#CBD5E1] bg-white px-2 sm:gap-2 sm:px-3">
        {/* Active Cell Coordinate Badge (maps 1-to-1 to A1, C4, etc.) */}
        <div
          aria-label={`Active cell ${activeCellCoord}`}
          className="inline-flex h-7 min-w-[36px] shrink-0 items-center justify-center rounded border border-[#BFDBFE] bg-[#EFF6FF] px-1.5 font-mono text-[11px] font-semibold tracking-tight text-[#1D4ED8]"
        >
          {activeCellCoord}
        </div>

        {/* Dynamic Live Formula Bar (md+) */}
        <div className="hidden min-w-0 flex-1 items-center gap-1.5 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 md:flex">
          <span className="shrink-0 font-mono text-[11px] font-semibold italic text-[#64748B]">
            fx
          </span>
          <code className="truncate font-mono text-[11px] text-[#0F172A]">
            {formulaString}
          </code>
        </div>

        {/* Instant Search Filter */}
        <div className="relative flex min-w-0 flex-1 items-center md:w-44 md:flex-none lg:w-48">
          <Search
            className="pointer-events-none absolute left-2 h-3.5 w-3.5 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="text"
            data-table-search="true"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              setSelectedIndex(0)
            }}
            placeholder="Filter rows..."
            aria-label="Filter worksheet rows"
            className="h-7 w-full min-w-0 rounded border border-[#CBD5E1] bg-[#F8FAFC] pr-6 pl-7 font-mono text-[11px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('')
                setSelectedIndex(0)
              }}
              aria-label="Clear filter"
              className="absolute right-1.5 inline-flex h-4 w-4 items-center justify-center rounded text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#0F172A]"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Mobile Table | Inspector Switcher (< lg) */}
        <div
          role="group"
          aria-label="Mobile view switcher"
          className="inline-flex h-7 shrink-0 items-center rounded border border-[#CBD5E1] bg-[#F1F5F9] p-0.5 lg:hidden"
        >
          <button
            type="button"
            aria-pressed={mobilePane === 'table'}
            onClick={() => setMobilePane('table')}
            className={cn(
              'h-full rounded-[3px] px-2 font-mono text-[10px] font-semibold transition-colors',
              mobilePane === 'table'
                ? 'bg-white text-[#1D4ED8] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]',
            )}
          >
            Table
          </button>
          <button
            type="button"
            aria-pressed={mobilePane === 'inspector'}
            onClick={() => setMobilePane('inspector')}
            className={cn(
              'h-full rounded-[3px] px-2 font-mono text-[10px] font-semibold transition-colors',
              mobilePane === 'inspector'
                ? 'bg-white text-[#1D4ED8] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]',
            )}
          >
            Inspector
          </button>
        </div>

        {/* Compact 75ms Report trigger */}
        <button
          type="button"
          onClick={onOpenBenchmarks}
          className="inline-flex h-7 shrink-0 items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 font-mono text-[11px] font-semibold whitespace-nowrap text-emerald-700 transition-colors hover:bg-emerald-100"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
          <span>{fastestMs}ms</span>
          <span className="hidden sm:inline">Report</span>
        </button>

        {/* /bio & /blogs links (preserved via useEditionHref) */}
        <nav aria-label="Secondary pages" className="flex shrink-0 items-center gap-1">
          <Link
            href={editionHref('/bio')}
            className="inline-flex h-7 items-center rounded border border-[#CBD5E1] bg-white px-2 font-mono text-[11px] font-medium text-[#334155] transition-colors hover:border-[#94A3B8] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
          >
            Bio
          </Link>
          <Link
            href={editionHref('/blogs')}
            className="inline-flex h-7 items-center rounded border border-[#CBD5E1] bg-white px-2 font-mono text-[11px] font-medium text-[#334155] transition-colors hover:border-[#94A3B8] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
          >
            Blogs
          </Link>
        </nav>
      </header>

      {/* CENTER SPLIT-PANE WORKSPACE */}
      <main className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
        {/* LEFT DENSE INTERACTIVE SPREADSHEET TABLE */}
        <section
          data-sheet-panel={activeSheet}
          aria-label={`${activeSheet} worksheet table`}
          className={cn(
            'min-h-0 flex-col overflow-hidden border-b border-[#CBD5E1] bg-white lg:col-span-6 lg:border-r lg:border-b-0 xl:col-span-7',
            mobilePane === 'inspector' ? 'hidden lg:flex' : 'flex',
          )}
        >
          {/* Compact Worksheet Meta Ribbon */}
          <div className="flex h-8 shrink-0 items-center justify-between gap-2 overflow-hidden border-b border-[#E2E8F0] bg-[#F8FAFC] px-3 font-mono text-[11px] text-[#475569]">
            <div className="flex min-w-0 items-center gap-2">
              <Table2 className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
              <span className="truncate font-semibold text-[#0F172A]">
                {sheetTabs.find((t) => t.id === activeSheet)?.label}
              </span>
              <span className="shrink-0 rounded bg-[#E2E8F0]/70 px-1.5 py-0.5 text-[10px] text-[#475569]">
                {activeRowCount} {activeRowCount === 1 ? 'ROW' : 'ROWS'}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 text-[10px] text-[#64748B]">
              {activeSheet === 'open-source' && (
                <div
                  role="group"
                  aria-label="Filter open source ecosystem"
                  className="inline-flex items-center rounded border border-[#CBD5E1] bg-white p-0.5"
                >
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'web', label: `Web (${taxonomy.openSourceWeb.length})` },
                      { id: 'quantum', label: `Quantum (${taxonomy.openSourceQuantum.length})` },
                    ] as const
                  ).map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => {
                        setOssFilter(pill.id)
                        setSelectedIndex(0)
                      }}
                      className={cn(
                        'rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-medium transition-colors',
                        ossFilter === pill.id
                          ? 'bg-[#1D4ED8] text-white'
                          : 'text-[#475569] hover:text-[#0F172A]',
                      )}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
              )}

              <span className="hidden xl:inline">↑/↓ ROW · ←/→ COL</span>
              {sortKey !== 'default' && (
                <button
                  type="button"
                  onClick={() => {
                    setSortKey('default')
                    setSortDir('asc')
                  }}
                  className="rounded border border-[#CBD5E1] bg-white px-1.5 py-0.5 text-[10px] text-[#1D4ED8] hover:bg-[#EFF6FF]"
                >
                  Reset Sort
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Table Viewport */}
          <div ref={tableScrollRef} className="min-h-0 flex-1 overflow-x-auto overflow-y-auto">
            {activeRowCount === 0 ? (
              <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-2 p-6 text-center">
                <p className="font-mono text-xs font-medium text-[#475569]">
                  No rows match &ldquo;{searchQuery}&rdquo; in this worksheet.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('')
                    setOssFilter('all')
                  }}
                  className="rounded border border-[#CBD5E1] bg-white px-3 py-1 font-mono text-[11px] font-medium text-[#1D4ED8] hover:bg-[#EFF6FF]"
                >
                  Clear Filter
                </button>
              </div>
            ) : (
              <table className="w-full border-collapse text-left text-xs">
                {/* 1. SYSTEMS (WORK) SHEET */}
                {activeSheet === 'work' && (
                  <>
                    <thead className="sticky top-0 z-10 shadow-[inset_0_-1px_0_#CBD5E1]">
                      {renderColumnLetterRow([
                        { letter: 'A' },
                        { letter: 'B', className: 'hidden sm:table-cell' },
                        { letter: 'C' },
                        { letter: 'D', className: 'hidden md:table-cell' },
                        { letter: 'E' },
                      ])}
                      <tr className="bg-[#F1F5F9] font-mono text-[10px] tracking-wider text-[#475569] uppercase">
                        <th className="w-9 border-r border-[#E2E8F0] px-1.5 py-1.5 text-center">#</th>
                        <th
                          className={cn(
                            'border-r border-[#E2E8F0] px-2.5 py-1.5',
                            activeCol === 'A' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('name')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>System</span>
                            {renderSortIcon('name')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'hidden border-r border-[#E2E8F0] px-2.5 py-1.5 sm:table-cell',
                            activeCol === 'B' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('category')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>Category</span>
                            {renderSortIcon('category')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'border-r border-[#E2E8F0] px-2.5 py-1.5',
                            activeCol === 'C' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('latency')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>p50 Latency</span>
                            {renderSortIcon('latency')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'hidden border-r border-[#E2E8F0] px-2.5 py-1.5 md:table-cell',
                            activeCol === 'D' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          Status
                        </th>
                        <th
                          className={cn(
                            'px-2.5 py-1.5 text-right',
                            activeCol === 'E' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProjects.map((project, idx) => {
                        const isSelected = idx === safeIndex
                        const ms = parseProjectLatency(project, latencyMap)
                        const barPct =
                          ms !== null
                            ? Math.max(12, Math.min(100, Math.round((ms / maxProjectLatency) * 100)))
                            : 0
                        const isLive = Boolean(project.is_live || ms !== null)

                        return (
                          <tr
                            key={project.id}
                            ref={(el) => {
                              rowRefs.current[idx] = el
                            }}
                            data-table-row="true"
                            aria-selected={isSelected}
                            onClick={() => handleSelectRow(idx, 'A')}
                            className={cn(
                              'cursor-pointer border-b border-[#E2E8F0] transition-colors',
                              isSelected
                                ? 'bg-[#EFF6FF] ring-1 ring-inset ring-[#1D4ED8]'
                                : 'bg-white hover:bg-[#F8FAFC]',
                            )}
                          >
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'A')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-1.5 py-2 text-center font-mono text-[11px] tabular-nums',
                                isSelected
                                  ? 'bg-[#DBEAFE]/70 font-semibold text-[#1D4ED8]'
                                  : 'bg-[#F8FAFC] text-[#64748B]',
                              )}
                            >
                              {padRowNum(idx)}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'A')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-2.5 py-2',
                                cellHighlight(isSelected, 'A'),
                              )}
                            >
                              <div className="font-medium text-[#0F172A]">{project.title}</div>
                              <div className="line-clamp-1 text-[11px] text-[#64748B]">
                                {project.tagline ?? project.description ?? ''}
                              </div>
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'B')
                              }}
                              className={cn(
                                'hidden border-r border-[#E2E8F0] px-2.5 py-2 whitespace-nowrap sm:table-cell',
                                cellHighlight(isSelected, 'B'),
                              )}
                            >
                              <span className="inline-flex rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#334155]">
                                {project.category ?? 'System'}
                              </span>
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'C')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-2.5 py-2 whitespace-nowrap',
                                cellHighlight(isSelected, 'C'),
                              )}
                            >
                              {ms !== null ? (
                                <div className="flex items-center gap-2">
                                  <span className="w-11 font-mono text-[11px] font-semibold tabular-nums text-[#0F172A]">
                                    {ms}ms
                                  </span>
                                  <div className="h-1.5 w-12 overflow-hidden rounded-full bg-[#E2E8F0]">
                                    <div
                                      className={cn('h-full rounded-full', getLatencyBarColor(ms))}
                                      style={{ width: `${barPct}%` }}
                                    />
                                  </div>
                                </div>
                              ) : (
                                <span className="font-mono text-[11px] text-[#94A3B8]">—</span>
                              )}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'D')
                              }}
                              className={cn(
                                'hidden border-r border-[#E2E8F0] px-2.5 py-2 whitespace-nowrap md:table-cell',
                                cellHighlight(isSelected, 'D'),
                              )}
                            >
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                                  isLive
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-[#CBD5E1] bg-[#F1F5F9] text-[#475569]',
                                )}
                              >
                                <span
                                  className={cn(
                                    'h-1.5 w-1.5 rounded-full',
                                    isLive ? 'bg-emerald-500' : 'bg-[#64748B]',
                                  )}
                                />
                                {isLive ? '200 OK' : 'SYSTEM'}
                              </span>
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'E')
                              }}
                              className={cn(
                                'px-2 py-2 text-right whitespace-nowrap',
                                cellHighlight(isSelected, 'E'),
                              )}
                            >
                              <div className="inline-flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  title="Inspect Architecture SVG natively in right pane"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleSelectRow(idx, 'E')
                                    setInspectorTab('architecture')
                                    setMobilePane('inspector')
                                  }}
                                  className={cn(
                                    'inline-flex h-6 items-center gap-1 rounded border px-1.5 font-mono text-[10px] font-semibold transition-colors',
                                    isSelected && inspectorTab === 'architecture'
                                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                                      : 'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#1D4ED8] hover:text-[#1D4ED8]',
                                  )}
                                >
                                  <Network className="h-3 w-3" aria-hidden="true" />
                                  <span>SVG</span>
                                </button>
                                <button
                                  type="button"
                                  title="Inspect in right pane"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleSelectRow(idx, 'E')
                                    setInspectorTab('reel')
                                    setMobilePane('inspector')
                                  }}
                                  className="inline-flex h-6 items-center gap-1 rounded border border-[#BFDBFE] bg-[#EFF6FF] px-1.5 font-mono text-[10px] font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE] lg:hidden"
                                >
                                  Inspect
                                </button>
                                <button
                                  type="button"
                                  title="Pop-out Full Case Study Modal"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleSelectRow(idx, 'E')
                                    onInspectProject(project, 'overview')
                                  }}
                                  className="hidden h-6 items-center gap-1 rounded border border-[#CBD5E1] bg-white px-1.5 font-mono text-[10px] font-medium text-[#334155] hover:border-[#1D4ED8] hover:text-[#1D4ED8] lg:inline-flex"
                                >
                                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </>
                )}

                {/* 2. BENCHMARKS SHEET */}
                {activeSheet === 'benchmarks' && (
                  <>
                    <thead className="sticky top-0 z-10 shadow-[inset_0_-1px_0_#CBD5E1]">
                      {renderColumnLetterRow([
                        { letter: 'A' },
                        { letter: 'B' },
                        { letter: 'C' },
                        { letter: 'D', className: 'hidden sm:table-cell' },
                        { letter: 'E', className: 'hidden md:table-cell' },
                        { letter: 'F' },
                      ])}
                      <tr className="bg-[#F1F5F9] font-mono text-[10px] tracking-wider text-[#475569] uppercase">
                        <th className="w-9 border-r border-[#E2E8F0] px-1.5 py-1.5 text-center">#</th>
                        <th
                          className={cn(
                            'border-r border-[#E2E8F0] px-2.5 py-1.5',
                            activeCol === 'A' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('name')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>Live App</span>
                            {renderSortIcon('name')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'border-r border-[#E2E8F0] px-2.5 py-1.5',
                            activeCol === 'B' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('latency')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>Warm p50</span>
                            {renderSortIcon('latency')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'border-r border-[#E2E8F0] px-2.5 py-1.5 whitespace-nowrap',
                            activeCol === 'C' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          Active Users
                        </th>
                        <th
                          className={cn(
                            'hidden border-r border-[#E2E8F0] px-2.5 py-1.5 whitespace-nowrap sm:table-cell',
                            activeCol === 'D' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          Total Users
                        </th>
                        <th
                          className={cn(
                            'hidden border-r border-[#E2E8F0] px-2.5 py-1.5 md:table-cell',
                            activeCol === 'E' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          Total Requests
                        </th>
                        <th
                          className={cn(
                            'px-2.5 py-1.5',
                            activeCol === 'F' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          Peak RPS
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBenchmarks.map((app, idx) => {
                        const isSelected = idx === safeIndex
                        const barPct = Math.max(
                          12,
                          Math.min(100, Math.round((app.warmMedianMs / maxBenchmarkLatency) * 100)),
                        )

                        return (
                          <tr
                            key={app.slug}
                            ref={(el) => {
                              rowRefs.current[idx] = el
                            }}
                            data-table-row="true"
                            aria-selected={isSelected}
                            onClick={() => handleSelectRow(idx, 'A')}
                            className={cn(
                              'cursor-pointer border-b border-[#E2E8F0] transition-colors',
                              isSelected
                                ? 'bg-[#EFF6FF] ring-1 ring-inset ring-[#1D4ED8]'
                                : 'bg-white hover:bg-[#F8FAFC]',
                            )}
                          >
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'A')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-1.5 py-2 text-center font-mono text-[11px] tabular-nums',
                                isSelected
                                  ? 'bg-[#DBEAFE]/70 font-semibold text-[#1D4ED8]'
                                  : 'bg-[#F8FAFC] text-[#64748B]',
                              )}
                            >
                              {padRowNum(idx)}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'A')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-2.5 py-2',
                                cellHighlight(isSelected, 'A'),
                              )}
                            >
                              <div className="font-medium text-[#0F172A]">{app.name}</div>
                              <div className="font-mono text-[10px] text-[#64748B]">
                                {app.url.replace(/^https?:\/\//, '')}
                              </div>
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'B')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-2.5 py-2 whitespace-nowrap',
                                cellHighlight(isSelected, 'B'),
                              )}
                            >
                              <div className="flex items-center gap-2">
                                <span className="w-11 font-mono text-[11px] font-semibold tabular-nums text-[#0F172A]">
                                  {app.warmMedianMs}ms
                                </span>
                                <div className="h-1.5 w-12 overflow-hidden rounded-full bg-[#E2E8F0]">
                                  <div
                                    className={cn('h-full rounded-full', getLatencyBarColor(app.warmMedianMs))}
                                    style={{ width: `${barPct}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'C')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-2.5 py-2 font-mono text-[11px] font-semibold whitespace-nowrap tabular-nums text-emerald-700',
                                cellHighlight(isSelected, 'C'),
                              )}
                            >
                              {formatCompactCount(app.activeUsersCapacity ?? 100)} active
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'D')
                              }}
                              className={cn(
                                'hidden border-r border-[#E2E8F0] px-2.5 py-2 font-mono text-[11px] font-semibold whitespace-nowrap tabular-nums text-[#1D4ED8] sm:table-cell',
                                cellHighlight(isSelected, 'D'),
                              )}
                            >
                              {formatCompactCount(app.totalUsersCapacity ?? 25000)}/d
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'E')
                              }}
                              className={cn(
                                'hidden border-r border-[#E2E8F0] px-2.5 py-2 font-mono text-[11px] whitespace-nowrap tabular-nums text-[#334155] md:table-cell',
                                cellHighlight(isSelected, 'E'),
                              )}
                            >
                              {formatCompactCount(app.dailyRequestsCapacity ?? 1000000)}/d ({app.verifiedRequestsExecuted ?? 201})
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'F')
                              }}
                              className={cn(
                                'px-2.5 py-2 whitespace-nowrap',
                                cellHighlight(isSelected, 'F'),
                              )}
                            >
                              <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                {app.peakRps ?? 20}/s · {app.status}
                              </span>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </>
                )}

                {/* 3. EXPERIENCE (CAREER) SHEET */}
                {activeSheet === 'career' && (
                  <>
                    <thead className="sticky top-0 z-10 shadow-[inset_0_-1px_0_#CBD5E1]">
                      {renderColumnLetterRow([
                        { letter: 'A' },
                        { letter: 'B' },
                        { letter: 'C' },
                        { letter: 'D', className: 'hidden md:table-cell' },
                      ])}
                      <tr className="bg-[#F1F5F9] font-mono text-[10px] tracking-wider text-[#475569] uppercase">
                        <th className="w-9 border-r border-[#E2E8F0] px-1.5 py-1.5 text-center">#</th>
                        <th
                          className={cn(
                            'border-r border-[#E2E8F0] px-2.5 py-1.5',
                            activeCol === 'A' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('name')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>Role</span>
                            {renderSortIcon('name')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'border-r border-[#E2E8F0] px-2.5 py-1.5',
                            activeCol === 'B' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('category')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>Organization</span>
                            {renderSortIcon('category')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'border-r border-[#E2E8F0] px-2.5 py-1.5 whitespace-nowrap',
                            activeCol === 'C' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('year')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>Period</span>
                            {renderSortIcon('year')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'hidden px-2.5 py-1.5 md:table-cell',
                            activeCol === 'D' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          Highlight
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredExperiences.map((exp, idx) => {
                        const isSelected = idx === safeIndex
                        return (
                          <tr
                            key={exp.id}
                            ref={(el) => {
                              rowRefs.current[idx] = el
                            }}
                            data-table-row="true"
                            aria-selected={isSelected}
                            onClick={() => handleSelectRow(idx, 'A')}
                            className={cn(
                              'cursor-pointer border-b border-[#E2E8F0] transition-colors',
                              isSelected
                                ? 'bg-[#EFF6FF] ring-1 ring-inset ring-[#1D4ED8]'
                                : 'bg-white hover:bg-[#F8FAFC]',
                            )}
                          >
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'A')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-1.5 py-2 text-center font-mono text-[11px] tabular-nums',
                                isSelected
                                  ? 'bg-[#DBEAFE]/70 font-semibold text-[#1D4ED8]'
                                  : 'bg-[#F8FAFC] text-[#64748B]',
                              )}
                            >
                              {padRowNum(idx)}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'A')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-2.5 py-2 font-medium text-[#0F172A]',
                                cellHighlight(isSelected, 'A'),
                              )}
                            >
                              {exp.title}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'B')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-2.5 py-2 text-[#334155]',
                                cellHighlight(isSelected, 'B'),
                              )}
                            >
                              {exp.company}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'C')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-2.5 py-2 font-mono text-[11px] whitespace-nowrap tabular-nums text-[#475569]',
                                cellHighlight(isSelected, 'C'),
                              )}
                            >
                              {formatPeriod(exp.start, exp.end)}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'D')
                              }}
                              className={cn(
                                'hidden px-2.5 py-2 text-[11px] text-[#475569] md:table-cell',
                                cellHighlight(isSelected, 'D'),
                              )}
                            >
                              <div className="line-clamp-2">{exp.highlight ?? exp.description ?? '—'}</div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </>
                )}

                {/* 4. OPEN SOURCE SHEET (Laravel & Flock clearly separated from Qiskit & iQuantum) */}
                {activeSheet === 'open-source' && (
                  <>
                    <thead className="sticky top-0 z-10 shadow-[inset_0_-1px_0_#CBD5E1]">
                      {renderColumnLetterRow([
                        { letter: 'A' },
                        { letter: 'B' },
                        { letter: 'C', className: 'hidden sm:table-cell' },
                        { letter: 'D' },
                      ])}
                      <tr className="bg-[#F1F5F9] font-mono text-[10px] tracking-wider text-[#475569] uppercase">
                        <th className="w-9 border-r border-[#E2E8F0] px-1.5 py-1.5 text-center">#</th>
                        <th
                          className={cn(
                            'border-r border-[#E2E8F0] px-2.5 py-1.5',
                            activeCol === 'A' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('name')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>Contribution / PR</span>
                            {renderSortIcon('name')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'border-r border-[#E2E8F0] px-2.5 py-1.5',
                            activeCol === 'B' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('category')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>Ecosystem</span>
                            {renderSortIcon('category')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'hidden border-r border-[#E2E8F0] px-2.5 py-1.5 sm:table-cell',
                            activeCol === 'C' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          Status
                        </th>
                        <th
                          className={cn(
                            'px-2.5 py-1.5 text-right',
                            activeCol === 'D' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          Link
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOss.map((item, idx) => {
                        const isSelected = idx === safeIndex
                        const ecosystem = getOssEcosystemLabel(item)
                        return (
                          <tr
                            key={item.id}
                            ref={(el) => {
                              rowRefs.current[idx] = el
                            }}
                            data-table-row="true"
                            aria-selected={isSelected}
                            onClick={() => handleSelectRow(idx, 'A')}
                            className={cn(
                              'cursor-pointer border-b border-[#E2E8F0] transition-colors',
                              isSelected
                                ? 'bg-[#EFF6FF] ring-1 ring-inset ring-[#1D4ED8]'
                                : 'bg-white hover:bg-[#F8FAFC]',
                            )}
                          >
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'A')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-1.5 py-2 text-center font-mono text-[11px] tabular-nums',
                                isSelected
                                  ? 'bg-[#DBEAFE]/70 font-semibold text-[#1D4ED8]'
                                  : 'bg-[#F8FAFC] text-[#64748B]',
                              )}
                            >
                              {padRowNum(idx)}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'A')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-2.5 py-2',
                                cellHighlight(isSelected, 'A'),
                              )}
                            >
                              <div className="font-medium text-[#0F172A]">{item.title}</div>
                              {item.publication && (
                                <div className="line-clamp-1 text-[11px] text-[#64748B]">
                                  {item.publication}
                                </div>
                              )}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'B')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-2.5 py-2 whitespace-nowrap',
                                cellHighlight(isSelected, 'B'),
                              )}
                            >
                              <span
                                className={cn(
                                  'inline-flex rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                                  getEcosystemPillStyle(ecosystem),
                                )}
                              >
                                {ecosystem}
                              </span>
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'C')
                              }}
                              className={cn(
                                'hidden border-r border-[#E2E8F0] px-2.5 py-2 font-mono text-[11px] whitespace-nowrap text-[#334155] sm:table-cell',
                                cellHighlight(isSelected, 'C'),
                              )}
                            >
                              {item.status ?? 'Upstream PR'}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'D')
                              }}
                              className={cn(
                                'px-2.5 py-2 text-right whitespace-nowrap',
                                cellHighlight(isSelected, 'D'),
                              )}
                            >
                              {item.link ? (
                                <a
                                  href={item.link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-1 rounded border border-[#CBD5E1] bg-white px-2 py-0.5 font-mono text-[10px] font-medium text-[#1D4ED8] hover:border-[#1D4ED8] hover:bg-[#EFF6FF]"
                                >
                                  <span>PR</span>
                                  <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                                </a>
                              ) : (
                                <span className="font-mono text-[10px] text-[#94A3B8]">—</span>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </>
                )}

                {/* 5. RESEARCH SHEET (ONLY researchPapers + researchCredentials) */}
                {activeSheet === 'research' && (
                  <>
                    <thead className="sticky top-0 z-10 shadow-[inset_0_-1px_0_#CBD5E1]">
                      {renderColumnLetterRow([
                        { letter: 'A' },
                        { letter: 'B' },
                        { letter: 'C', className: 'hidden sm:table-cell' },
                        { letter: 'D' },
                      ])}
                      <tr className="bg-[#F1F5F9] font-mono text-[10px] tracking-wider text-[#475569] uppercase">
                        <th className="w-9 border-r border-[#E2E8F0] px-1.5 py-1.5 text-center">#</th>
                        <th
                          className={cn(
                            'border-r border-[#E2E8F0] px-2.5 py-1.5',
                            activeCol === 'A' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('name')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>Title</span>
                            {renderSortIcon('name')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'border-r border-[#E2E8F0] px-2.5 py-1.5',
                            activeCol === 'B' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('category')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>Venue / Issuer</span>
                            {renderSortIcon('category')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'hidden border-r border-[#E2E8F0] px-2.5 py-1.5 sm:table-cell',
                            activeCol === 'C' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('year')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>Metric / Rank</span>
                            {renderSortIcon('year')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'px-2.5 py-1.5 text-right',
                            activeCol === 'D' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          Link
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredResearch.map((item, idx) => {
                        const isSelected = idx === safeIndex
                        return (
                          <tr
                            key={item.id}
                            ref={(el) => {
                              rowRefs.current[idx] = el
                            }}
                            data-table-row="true"
                            aria-selected={isSelected}
                            onClick={() => handleSelectRow(idx, 'A')}
                            className={cn(
                              'cursor-pointer border-b border-[#E2E8F0] transition-colors',
                              isSelected
                                ? 'bg-[#EFF6FF] ring-1 ring-inset ring-[#1D4ED8]'
                                : 'bg-white hover:bg-[#F8FAFC]',
                            )}
                          >
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'A')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-1.5 py-2 text-center font-mono text-[11px] tabular-nums',
                                isSelected
                                  ? 'bg-[#DBEAFE]/70 font-semibold text-[#1D4ED8]'
                                  : 'bg-[#F8FAFC] text-[#64748B]',
                              )}
                            >
                              {padRowNum(idx)}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'A')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-2.5 py-2',
                                cellHighlight(isSelected, 'A'),
                              )}
                            >
                              <div className="font-medium text-[#0F172A]">{item.title}</div>
                              <div className="font-mono text-[10px] text-[#64748B] uppercase">
                                {item.category ?? 'paper'}
                              </div>
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'B')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-2.5 py-2 whitespace-nowrap',
                                cellHighlight(isSelected, 'B'),
                              )}
                            >
                              <span className="inline-flex rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#334155]">
                                {getResearchVenue(item)}
                              </span>
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'C')
                              }}
                              className={cn(
                                'hidden border-r border-[#E2E8F0] px-2.5 py-2 font-mono text-[11px] whitespace-nowrap text-[#334155] sm:table-cell',
                                cellHighlight(isSelected, 'C'),
                              )}
                            >
                              {getResearchMetricRank(item)}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'D')
                              }}
                              className={cn(
                                'px-2.5 py-2 text-right whitespace-nowrap',
                                cellHighlight(isSelected, 'D'),
                              )}
                            >
                              {item.link ? (
                                <a
                                  href={item.link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-1 rounded border border-[#CBD5E1] bg-white px-2 py-0.5 font-mono text-[10px] font-medium text-[#1D4ED8] hover:border-[#1D4ED8] hover:bg-[#EFF6FF]"
                                >
                                  <span>Open</span>
                                  <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                                </a>
                              ) : (
                                <span className="font-mono text-[10px] text-[#94A3B8]">—</span>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </>
                )}

                {/* 6. EDUCATION SHEET */}
                {activeSheet === 'education' && (
                  <>
                    <thead className="sticky top-0 z-10 shadow-[inset_0_-1px_0_#CBD5E1]">
                      {renderColumnLetterRow([
                        { letter: 'A' },
                        { letter: 'B' },
                        { letter: 'C' },
                        { letter: 'D', className: 'hidden md:table-cell' },
                      ])}
                      <tr className="bg-[#F1F5F9] font-mono text-[10px] tracking-wider text-[#475569] uppercase">
                        <th className="w-9 border-r border-[#E2E8F0] px-1.5 py-1.5 text-center">#</th>
                        <th
                          className={cn(
                            'border-r border-[#E2E8F0] px-2.5 py-1.5',
                            activeCol === 'A' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('name')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>Degree</span>
                            {renderSortIcon('name')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'border-r border-[#E2E8F0] px-2.5 py-1.5',
                            activeCol === 'B' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('category')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>Institution</span>
                            {renderSortIcon('category')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'border-r border-[#E2E8F0] px-2.5 py-1.5 whitespace-nowrap',
                            activeCol === 'C' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('year')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>Years</span>
                            {renderSortIcon('year')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'hidden px-2.5 py-1.5 md:table-cell',
                            activeCol === 'D' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          Distinction
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredEducations.map((edu, idx) => {
                        const isSelected = idx === safeIndex
                        return (
                          <tr
                            key={edu.id}
                            ref={(el) => {
                              rowRefs.current[idx] = el
                            }}
                            data-table-row="true"
                            aria-selected={isSelected}
                            onClick={() => handleSelectRow(idx, 'A')}
                            className={cn(
                              'cursor-pointer border-b border-[#E2E8F0] transition-colors',
                              isSelected
                                ? 'bg-[#EFF6FF] ring-1 ring-inset ring-[#1D4ED8]'
                                : 'bg-white hover:bg-[#F8FAFC]',
                            )}
                          >
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'A')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-1.5 py-2 text-center font-mono text-[11px] tabular-nums',
                                isSelected
                                  ? 'bg-[#DBEAFE]/70 font-semibold text-[#1D4ED8]'
                                  : 'bg-[#F8FAFC] text-[#64748B]',
                              )}
                            >
                              {padRowNum(idx)}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'A')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-2.5 py-2 font-medium text-[#0F172A]',
                                cellHighlight(isSelected, 'A'),
                              )}
                            >
                              {edu.title}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'B')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-2.5 py-2 text-[#334155]',
                                cellHighlight(isSelected, 'B'),
                              )}
                            >
                              {edu.institution}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'C')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-2.5 py-2 font-mono text-[11px] whitespace-nowrap tabular-nums text-[#475569]',
                                cellHighlight(isSelected, 'C'),
                              )}
                            >
                              {edu.start} – {edu.end}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'D')
                              }}
                              className={cn(
                                'hidden px-2.5 py-2 text-[11px] text-[#475569] md:table-cell',
                                cellHighlight(isSelected, 'D'),
                              )}
                            >
                              <div className="line-clamp-2">{getEducationDistinction(edu)}</div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </>
                )}

                {/* 7. NATIVE BIO WORKSHEET */}
                {activeSheet === 'bio' && (
                  <>
                    <thead className="sticky top-0 z-10 shadow-[inset_0_-1px_0_#CBD5E1]">
                      {renderColumnLetterRow([
                        { letter: 'A' },
                        { letter: 'B' },
                        { letter: 'C', className: 'hidden md:table-cell' },
                        { letter: 'D', className: 'hidden sm:table-cell' },
                      ])}
                      <tr className="bg-[#F1F5F9] font-mono text-[10px] tracking-wider text-[#475569] uppercase">
                        <th className="w-9 border-r border-[#E2E8F0] px-1.5 py-1.5 text-center">#</th>
                        <th
                          className={cn(
                            'border-r border-[#E2E8F0] px-2.5 py-1.5',
                            activeCol === 'A' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('name')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>Attribute</span>
                            {renderSortIcon('name')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'border-r border-[#E2E8F0] px-2.5 py-1.5',
                            activeCol === 'B' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('category')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>Value</span>
                            {renderSortIcon('category')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'hidden border-r border-[#E2E8F0] px-2.5 py-1.5 md:table-cell',
                            activeCol === 'C' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          Scope
                        </th>
                        <th
                          className={cn(
                            'hidden px-2.5 py-1.5 whitespace-nowrap sm:table-cell',
                            activeCol === 'D' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          Verification
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBio.map((row, idx) => {
                        const isSelected = idx === safeIndex
                        return (
                          <tr
                            key={row.id}
                            ref={(el) => {
                              rowRefs.current[idx] = el
                            }}
                            data-table-row="true"
                            aria-selected={isSelected}
                            onClick={() => handleSelectRow(idx, 'A')}
                            className={cn(
                              'cursor-pointer border-b border-[#E2E8F0] transition-colors',
                              isSelected
                                ? 'bg-[#EFF6FF] ring-1 ring-inset ring-[#1D4ED8]'
                                : 'bg-white hover:bg-[#F8FAFC]',
                            )}
                          >
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'A')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-1.5 py-2 text-center font-mono text-[11px] tabular-nums',
                                isSelected
                                  ? 'bg-[#DBEAFE]/70 font-semibold text-[#1D4ED8]'
                                  : 'bg-[#F8FAFC] text-[#64748B]',
                              )}
                            >
                              {padRowNum(idx)}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'A')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-2.5 py-2 font-mono text-[11px] font-semibold whitespace-nowrap text-[#1D4ED8]',
                                cellHighlight(isSelected, 'A'),
                              )}
                            >
                              {row.attribute}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'B')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-2.5 py-2 font-medium text-[#0F172A]',
                                cellHighlight(isSelected, 'B'),
                              )}
                            >
                              {row.value}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'C')
                              }}
                              className={cn(
                                'hidden border-r border-[#E2E8F0] px-2.5 py-2 text-[11px] text-[#475569] md:table-cell',
                                cellHighlight(isSelected, 'C'),
                              )}
                            >
                              <div className="line-clamp-1">{row.scope}</div>
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'D')
                              }}
                              className={cn(
                                'hidden px-2.5 py-2 whitespace-nowrap sm:table-cell',
                                cellHighlight(isSelected, 'D'),
                              )}
                            >
                              <span className="inline-flex rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700">
                                {row.verification}
                              </span>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </>
                )}

                {/* 8. NATIVE NOTES WORKSHEET */}
                {activeSheet === 'notes' && (
                  <>
                    <thead className="sticky top-0 z-10 shadow-[inset_0_-1px_0_#CBD5E1]">
                      {renderColumnLetterRow([
                        { letter: 'A' },
                        { letter: 'B' },
                        { letter: 'C', className: 'hidden sm:table-cell' },
                        { letter: 'D', className: 'hidden md:table-cell' },
                      ])}
                      <tr className="bg-[#F1F5F9] font-mono text-[10px] tracking-wider text-[#475569] uppercase">
                        <th className="w-9 border-r border-[#E2E8F0] px-1.5 py-1.5 text-center">#</th>
                        <th
                          className={cn(
                            'border-r border-[#E2E8F0] px-2.5 py-1.5',
                            activeCol === 'A' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('name')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>Engineering Note</span>
                            {renderSortIcon('name')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'border-r border-[#E2E8F0] px-2.5 py-1.5',
                            activeCol === 'B' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('category')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>Topic</span>
                            {renderSortIcon('category')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'hidden border-r border-[#E2E8F0] px-2.5 py-1.5 whitespace-nowrap sm:table-cell',
                            activeCol === 'C' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort('year')}
                            className="inline-flex items-center gap-1 uppercase hover:text-[#0F172A]"
                          >
                            <span>Date</span>
                            {renderSortIcon('year')}
                          </button>
                        </th>
                        <th
                          className={cn(
                            'hidden px-2.5 py-1.5 whitespace-nowrap md:table-cell',
                            activeCol === 'D' && 'bg-[#EFF6FF]/80 text-[#1D4ED8]',
                          )}
                        >
                          Read
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredNotes.map((note, idx) => {
                        const isSelected = idx === safeIndex
                        return (
                          <tr
                            key={note.id}
                            ref={(el) => {
                              rowRefs.current[idx] = el
                            }}
                            data-table-row="true"
                            aria-selected={isSelected}
                            onClick={() => handleSelectRow(idx, 'A')}
                            className={cn(
                              'cursor-pointer border-b border-[#E2E8F0] transition-colors',
                              isSelected
                                ? 'bg-[#EFF6FF] ring-1 ring-inset ring-[#1D4ED8]'
                                : 'bg-white hover:bg-[#F8FAFC]',
                            )}
                          >
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'A')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-1.5 py-2 text-center font-mono text-[11px] tabular-nums',
                                isSelected
                                  ? 'bg-[#DBEAFE]/70 font-semibold text-[#1D4ED8]'
                                  : 'bg-[#F8FAFC] text-[#64748B]',
                              )}
                            >
                              {padRowNum(idx)}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'A')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-2.5 py-2',
                                cellHighlight(isSelected, 'A'),
                              )}
                            >
                              <div className="font-medium text-[#0F172A]">{note.title}</div>
                              <div className="line-clamp-1 text-[11px] text-[#64748B]">
                                {note.summary}
                              </div>
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'B')
                              }}
                              className={cn(
                                'border-r border-[#E2E8F0] px-2.5 py-2 whitespace-nowrap',
                                cellHighlight(isSelected, 'B'),
                              )}
                            >
                              <span
                                className={cn(
                                  'inline-flex rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                                  getNoteTopicStyle(note.topic),
                                )}
                              >
                                {note.topic}
                              </span>
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'C')
                              }}
                              className={cn(
                                'hidden border-r border-[#E2E8F0] px-2.5 py-2 font-mono text-[11px] whitespace-nowrap tabular-nums text-[#475569] sm:table-cell',
                                cellHighlight(isSelected, 'C'),
                              )}
                            >
                              {note.date}
                            </td>
                            <td
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSelectRow(idx, 'D')
                              }}
                              className={cn(
                                'hidden px-2.5 py-2 font-mono text-[11px] whitespace-nowrap tabular-nums text-[#64748B] md:table-cell',
                                cellHighlight(isSelected, 'D'),
                              )}
                            >
                              {note.readTime}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </>
                )}
              </table>
            )}
          </div>

          {/* PINNED SUMMARY AGGREGATION FOOTER ROW */}
          <div
            data-table-agg-footer="true"
            className="flex h-8 shrink-0 items-center justify-between gap-2 overflow-hidden border-t border-[#CBD5E1] bg-[#F8FAFC] px-3 font-mono text-[11px] text-[#475569]"
          >
            <div className="flex min-w-0 items-center gap-2 overflow-hidden">
              <span className="shrink-0 rounded bg-[#E2E8F0] px-1.5 py-0.5 text-[9.5px] font-bold tracking-wider text-[#334155]">
                Σ
              </span>
              {footerAggregates.map((agg, idx) => (
                <span
                  key={agg.label}
                  className={cn(
                    'inline-flex items-center gap-1 whitespace-nowrap',
                    agg.hideOnSm && 'hidden sm:inline-flex',
                  )}
                >
                  {idx > 0 && (
                    <span className="mr-1 text-[#CBD5E1]" aria-hidden="true">
                      ·
                    </span>
                  )}
                  <span className="text-[10px] text-[#64748B]">{agg.label}:</span>
                  <strong className={cn('font-semibold tabular-nums text-[#0F172A]', agg.accent)}>
                    {agg.value}
                  </strong>
                </span>
              ))}
            </div>
            <span className="hidden shrink-0 font-mono text-[10px] text-[#64748B] xl:inline">
              CELL {activeCellCoord}
            </span>
          </div>
        </section>

        {/* RIGHT PINNED NATIVE MULTI-TAB WORKBENCH CANVAS */}
        <aside
          aria-label="Live stage and architecture inspector"
          className={cn(
            'min-h-0 flex-col overflow-hidden bg-[#F8FAFC] lg:col-span-6 xl:col-span-5',
            mobilePane === 'table' ? 'hidden lg:flex' : 'flex',
          )}
        >
          {/* NATIVE 3-TAB RIGHT WORKBENCH BAR (for Systems & Benchmarks) */}
          {(activeSheet === 'work' || activeSheet === 'benchmarks') && inspectedProject && (
            <div className="flex h-9 shrink-0 items-center justify-between gap-1.5 overflow-hidden border-b border-[#CBD5E1] bg-white px-2 sm:px-3">
              <div
                role="tablist"
                aria-label="Inspector canvas tabs"
                className="flex min-w-0 items-center gap-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={inspectorTab === 'reel'}
                  data-inspector-tab="reel"
                  onClick={() => setInspectorTab('reel')}
                  className={cn(
                    'inline-flex h-7 items-center gap-1 rounded border px-2 font-mono text-[10.5px] font-semibold whitespace-nowrap transition-colors',
                    inspectorTab === 'reel'
                      ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                      : 'border-transparent text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]',
                  )}
                >
                  <Play className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="sm:hidden">Reel</span>
                  <span className="hidden sm:inline">Live 16:9 Reel</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inspectorTab === 'architecture'}
                  data-inspector-tab="architecture"
                  onClick={() => setInspectorTab('architecture')}
                  className={cn(
                    'inline-flex h-7 items-center gap-1 rounded border px-2 font-mono text-[10.5px] font-semibold whitespace-nowrap transition-colors',
                    inspectorTab === 'architecture'
                      ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                      : 'border-transparent text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]',
                  )}
                >
                  <Hexagon className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="sm:hidden">SVG</span>
                  <span className="hidden sm:inline">Architecture SVG</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inspectorTab === 'spec'}
                  data-inspector-tab="spec"
                  onClick={() => setInspectorTab('spec')}
                  className={cn(
                    'inline-flex h-7 items-center gap-1 rounded border px-2 font-mono text-[10.5px] font-semibold whitespace-nowrap transition-colors',
                    inspectorTab === 'spec'
                      ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                      : 'border-transparent text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]',
                  )}
                >
                  <LayoutGrid className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="sm:hidden">Spec</span>
                  <span className="hidden sm:inline">Cell Spec Grid</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  onInspectProject(
                    inspectedProject,
                    inspectorTab === 'architecture' ? 'architecture' : 'overview',
                  )
                }
                title="Pop-out full-screen modal"
                className="inline-flex h-7 shrink-0 items-center gap-1 rounded border border-[#CBD5E1] bg-white px-2 font-mono text-[10.5px] font-semibold whitespace-nowrap text-[#334155] transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
              >
                <Maximize2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Pop-out</span>
              </button>
            </div>
          )}

          {/* SCROLLABLE RIGHT WORKBENCH CONTENT */}
          <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-3">
            {/* INSPECTOR FOR SYSTEMS (WORK) */}
            {activeSheet === 'work' && inspectedProject && (
              <div className="flex flex-col gap-2.5">
                {/* Compact Header Strip */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-[#64748B]">
                      <span className="rounded border border-[#BFDBFE] bg-[#EFF6FF] px-1.5 py-0.5 font-semibold text-[#1D4ED8]">
                        ROW {padRowNum(safeIndex)}
                      </span>
                      <span className="uppercase">{inspectedProject.category ?? 'System'}</span>
                      {parseProjectLatency(inspectedProject, latencyMap) !== null && (
                        <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700">
                          {parseProjectLatency(inspectedProject, latencyMap)}ms p50
                        </span>
                      )}
                    </div>
                    <h2
                      data-table-inspector-title="true"
                      className="mt-0.5 text-base font-semibold leading-tight tracking-tight text-[#0F172A]"
                    >
                      {inspectedProject.title}
                    </h2>
                  </div>

                  {(inspectedProject.live_url || inspectedProject.link) && (
                    <a
                      href={inspectedProject.live_url || inspectedProject.link || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-7 shrink-0 items-center gap-1 rounded border border-[#CBD5E1] bg-white px-2 font-mono text-[10.5px] font-medium text-[#0F172A] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                    >
                      <span>Live</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>

                {/* TAB 1: LIVE 16:9 REEL (Flush video + compact non-clipped 2x2 cell grid + tech pills) */}
                {inspectorTab === 'reel' && (
                  <>
                    <div className="border border-[#CBD5E1] bg-white p-1 shadow-xs">
                      <E2EVideoStage
                        project={inspectedProject}
                        priority
                        edition="table-workbench"
                        onInspect={() => onInspectProject(inspectedProject, 'overview')}
                      />
                    </div>

                    {/* Compact, Non-Clipped 2x2 Key-Metric Cell Grid */}
                    <div className="grid grid-cols-2 border border-[#CBD5E1] bg-white">
                      {buildReelMetricCells(inspectedProject).map((cell, idx) => (
                        <div
                          key={cell.label}
                          className={cn(
                            'min-w-0 px-2.5 py-2',
                            idx % 2 === 0 && 'border-r border-[#E2E8F0]',
                            idx < 2 && 'border-b border-[#E2E8F0]',
                          )}
                        >
                          <div className="font-mono text-[9.5px] tracking-wide text-[#64748B] uppercase">
                            {cell.label}
                          </div>
                          <div
                            className={cn(
                              'mt-0.5 font-mono text-xs font-semibold leading-snug break-words tabular-nums text-[#0F172A]',
                              cell.accent,
                            )}
                          >
                            {cell.value}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Concise Summary + Tech Stack Pills (fits 1366x768 & 1440x900 without clipping) */}
                    <div className="border border-[#CBD5E1] bg-white p-2.5">
                      <p className="text-xs leading-relaxed text-[#334155]">
                        {inspectedProject.tagline || inspectedProject.description}
                      </p>
                      {inspectedProject.tech && inspectedProject.tech.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {inspectedProject.tech.map((t) => (
                            <span
                              key={t}
                              className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[10px] text-[#334155]"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* TAB 2: NATIVE INLINE FULL ARCHITECTURE SVG */}
                {inspectorTab === 'architecture' && (
                  <div className="flex flex-col gap-2">
                    <div className="min-w-0 overflow-hidden border border-[#CBD5E1] bg-white shadow-xs">
                      <SystemArchitectureDiagram
                        slug={inspectedProject.slug}
                        title={inspectedProject.title}
                        architectureSummary={inspectedProject.architecture_summary}
                        edition="table-workbench"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-mono text-[10.5px] text-[#475569]">
                      <span>Click any node or (i) badge to trace live data flows.</span>
                      <button
                        type="button"
                        onClick={() => onInspectProject(inspectedProject, 'architecture')}
                        className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline"
                      >
                        <Maximize2 className="h-3 w-3" aria-hidden="true" />
                        <span>Expand Fullscreen</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* TAB 3: FULL CELL SPEC GRID */}
                {inspectorTab === 'spec' && (
                  <div className="border border-[#CBD5E1] bg-white">
                    <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F1F5F9] px-2.5 py-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#475569] uppercase">
                      <span>Cell Spec Grid · {inspectedProject.slug ?? `#${inspectedProject.id}`}</span>
                      <button
                        type="button"
                        onClick={() => setInspectorTab('architecture')}
                        className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline"
                      >
                        <Network className="h-3 w-3" aria-hidden="true" />
                        <span>View SVG</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 divide-x divide-[#E2E8F0] border-b border-[#E2E8F0]">
                      <div className="min-w-0 p-2.5">
                        <div className="font-mono text-[10px] text-[#64748B] uppercase">Slug / ID</div>
                        <div className="mt-0.5 font-mono text-xs font-semibold break-all text-[#0F172A]">
                          {inspectedProject.slug ?? `#${inspectedProject.id}`}
                        </div>
                      </div>
                      <div className="min-w-0 p-2.5">
                        <div className="font-mono text-[10px] text-[#64748B] uppercase">Containers</div>
                        <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[#0F172A]">
                          {parseProjectContainers(inspectedProject, liveApps)} services
                        </div>
                      </div>
                    </div>

                    {inspectedProject.metrics && inspectedProject.metrics.length > 0 && (
                      <div className="grid grid-cols-2 border-b border-[#E2E8F0]">
                        {inspectedProject.metrics.map((m, i) => (
                          <div
                            key={`${m.label}-${i}`}
                            className={cn(
                              'min-w-0 p-2.5',
                              i % 2 === 0 && 'border-r border-[#E2E8F0]',
                              i >= 2 && 'border-t border-[#E2E8F0]',
                            )}
                          >
                            <div className="font-mono text-[9.5px] text-[#64748B] uppercase">
                              {m.label}
                            </div>
                            <div className="mt-0.5 font-mono text-xs font-semibold break-words tabular-nums text-[#0F172A]">
                              {m.value}
                              {m.unit ? ` ${m.unit}` : ''}
                            </div>
                            {m.detail && (
                              <div className="mt-0.5 text-[10.5px] leading-snug text-[#64748B]">
                                {m.detail}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {inspectedProject.architecture_summary && (
                      <div className="border-b border-[#E2E8F0] p-2.5">
                        <div className="font-mono text-[10px] text-[#64748B] uppercase">
                          Architecture Topology
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#334155]">
                          {inspectedProject.architecture_summary}
                        </p>
                      </div>
                    )}

                    {inspectedProject.description && (
                      <div className="border-b border-[#E2E8F0] p-2.5">
                        <div className="font-mono text-[10px] text-[#64748B] uppercase">Overview</div>
                        <p className="mt-1 text-xs leading-relaxed text-[#334155]">
                          {inspectedProject.description}
                        </p>
                      </div>
                    )}

                    {inspectedProject.tech && inspectedProject.tech.length > 0 && (
                      <div className="border-b border-[#E2E8F0] p-2.5">
                        <div className="font-mono text-[10px] text-[#64748B] uppercase">Tech Stack</div>
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {inspectedProject.tech.map((t) => (
                            <span
                              key={t}
                              className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[10px] text-[#334155]"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2 p-2.5">
                      <button
                        type="button"
                        onClick={() => setInspectorTab('architecture')}
                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded border border-[#1D4ED8] bg-[#1D4ED8] px-2.5 font-mono text-[11px] font-semibold text-white hover:bg-[#1E40AF]"
                      >
                        <Network className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Architecture SVG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onInspectProject(inspectedProject, 'overview')}
                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded border border-[#CBD5E1] bg-white px-2.5 font-mono text-[11px] font-semibold text-[#0F172A] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                      >
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Case Study</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* INSPECTOR FOR BENCHMARKS */}
            {activeSheet === 'benchmarks' && selectedBenchmark && (
              <div className="flex flex-col gap-2.5">
                {/* Selected App Header */}
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] text-[#64748B] uppercase">
                      Telemetry Target · {selectedBenchmark.cluster}
                    </div>
                    <h2
                      data-table-inspector-title="true"
                      className="truncate text-base font-semibold text-[#0F172A]"
                    >
                      {selectedBenchmark.name}
                    </h2>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onOpenBenchmarks}
                      className="inline-flex h-7 items-center gap-1 rounded border border-[#CBD5E1] bg-white px-2 font-mono text-[10.5px] font-semibold text-[#334155] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                    >
                      <span>Raw Report</span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <a
                      href={selectedBenchmark.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-7 items-center gap-1 rounded border border-[#CBD5E1] bg-white px-2 font-mono text-[10.5px] font-medium text-[#1D4ED8] hover:border-[#1D4ED8]"
                    >
                      <span>Probe</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>

                {/* TAB 1: LIVE 16:9 REEL + SPEED RACE */}
                {inspectorTab === 'reel' && (
                  <>
                    {/* Interactive Inline Replay Speed Race Widget */}
                    <div className="border border-[#CBD5E1] bg-white">
                      <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F1F5F9] px-2.5 py-1.5">
                        <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#0F172A] uppercase">
                          <Gauge className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                          <span>Live Speed Race · {reqPerSec} req/s</span>
                        </div>
                        <button
                          type="button"
                          onClick={replaySpeedRace}
                          className="inline-flex h-6 items-center gap-1 rounded border border-[#BFDBFE] bg-[#EFF6FF] px-2 font-mono text-[10px] font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE]"
                        >
                          <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
                          <span>Replay</span>
                        </button>
                      </div>

                      <div key={raceRun} className="space-y-2 p-2.5">
                        {[
                          {
                            label: `${selectedBenchmark.name} (Warm p50)`,
                            ms: selectedBenchmark.warmMedianMs,
                            widthPct: Math.max(
                              8,
                              Math.round((selectedBenchmark.warmMedianMs / 1400) * 100),
                            ),
                            durationMs: 240,
                            barClass: 'bg-emerald-500',
                            highlight: true,
                          },
                          {
                            label: 'Human Eye Blink',
                            ms: 400,
                            widthPct: Math.round((400 / 1400) * 100),
                            durationMs: 700,
                            barClass: 'bg-[#1D4ED8]',
                            highlight: false,
                          },
                          {
                            label: 'Typical Business Web App',
                            ms: 1400,
                            widthPct: 100,
                            durationMs: 1400,
                            barClass: 'bg-[#94A3B8]',
                            highlight: false,
                          },
                        ].map((lane) => (
                          <div key={lane.label} className="space-y-0.5">
                            <div className="flex items-center justify-between font-mono text-[10.5px]">
                              <span
                                className={cn(
                                  'truncate',
                                  lane.highlight ? 'font-semibold text-[#0F172A]' : 'text-[#475569]',
                                )}
                              >
                                {lane.label}
                              </span>
                              <span
                                className={cn(
                                  'shrink-0 tabular-nums',
                                  lane.highlight ? 'font-bold text-emerald-700' : 'text-[#64748B]',
                                )}
                              >
                                {lane.ms}ms
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                              <div
                                className={cn(
                                  'h-full rounded-full transition-[width] ease-out',
                                  lane.barClass,
                                )}
                                style={{
                                  width: raceActive ? `${lane.widthPct}%` : '0%',
                                  transitionDuration: raceActive ? `${lane.durationMs}ms` : '0ms',
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {benchmarkInspectedProject && (
                      <div className="border border-[#CBD5E1] bg-white p-1 shadow-xs">
                        <E2EVideoStage
                          project={benchmarkInspectedProject}
                          priority
                          edition="table-workbench"
                          onInspect={() => onInspectProject(benchmarkInspectedProject, 'overview')}
                        />
                      </div>
                    )}

                    {/* Benchmark Telemetry 2x2 Grid */}
                    <div className="grid grid-cols-2 border border-[#CBD5E1] bg-white">
                      <div className="border-r border-b border-[#E2E8F0] p-2">
                        <div className="font-mono text-[9.5px] text-[#64748B] uppercase">Warm p50</div>
                        <div className="mt-0.5 font-mono text-xs font-bold tabular-nums text-emerald-700">
                          {selectedBenchmark.warmMedianMs}ms
                        </div>
                      </div>
                      <div className="border-b border-[#E2E8F0] p-2">
                        <div className="font-mono text-[9.5px] text-[#64748B] uppercase">Warm p95</div>
                        <div className="mt-0.5 font-mono text-xs font-bold tabular-nums text-[#0F172A]">
                          {selectedBenchmark.warmP95Ms}ms
                        </div>
                      </div>
                      <div className="border-r border-[#E2E8F0] p-2">
                        <div className="font-mono text-[9.5px] text-[#64748B] uppercase">Stack</div>
                        <div className="mt-0.5 font-mono text-xs font-bold tabular-nums text-[#1D4ED8]">
                          {selectedBenchmark.containers} containers
                        </div>
                      </div>
                      <div className="p-2">
                        <div className="font-mono text-[9.5px] text-[#64748B] uppercase">Protocol</div>
                        <div className="mt-0.5 font-mono text-xs font-bold text-[#0F172A]">
                          {selectedBenchmark.status} OK · {selectedBenchmark.tlsProtocol}
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* TAB 2: INLINE ARCHITECTURE SVG FOR BENCHMARKED APP */}
                {inspectorTab === 'architecture' && benchmarkInspectedProject && (
                  <div className="min-w-0 overflow-hidden border border-[#CBD5E1] bg-white shadow-xs">
                    <SystemArchitectureDiagram
                      slug={benchmarkInspectedProject.slug}
                      title={benchmarkInspectedProject.title}
                      architectureSummary={benchmarkInspectedProject.architecture_summary}
                      edition="table-workbench"
                    />
                  </div>
                )}

                {/* TAB 3: CELL SPEC GRID FOR BENCHMARKED APP */}
                {inspectorTab === 'spec' && (
                  <div className="border border-[#CBD5E1] bg-white">
                    <div className="border-b border-[#E2E8F0] bg-[#F1F5F9] px-2.5 py-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#475569] uppercase">
                      Telemetry Spec · {selectedBenchmark.slug}
                    </div>
                    <div className="grid grid-cols-2 divide-x divide-[#E2E8F0] border-b border-[#E2E8F0]">
                      <div className="p-2.5">
                        <div className="font-mono text-[10px] text-[#64748B] uppercase">Cluster</div>
                        <div className="mt-0.5 font-mono text-xs font-semibold text-[#0F172A]">
                          {selectedBenchmark.cluster}
                        </div>
                      </div>
                      <div className="p-2.5">
                        <div className="font-mono text-[10px] text-[#64748B] uppercase">vs Eye Blink</div>
                        <div className="mt-0.5 font-mono text-xs font-semibold text-emerald-700">
                          {(400 / Math.max(1, selectedBenchmark.warmMedianMs)).toFixed(1)}× faster
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 divide-x divide-[#E2E8F0] border-b border-[#E2E8F0]">
                      <div className="p-2.5">
                        <div className="font-mono text-[10px] text-[#64748B] uppercase">Endpoint</div>
                        <div className="mt-0.5 font-mono text-xs break-all text-[#1D4ED8]">
                          {selectedBenchmark.url.replace(/^https?:\/\//, '')}
                        </div>
                      </div>
                      <div className="p-2.5">
                        <div className="font-mono text-[10px] text-[#64748B] uppercase">Throughput</div>
                        <div className="mt-0.5 font-mono text-xs font-semibold text-[#0F172A]">
                          {reqPerSec} req/s verified
                        </div>
                      </div>
                    </div>
                    {benchmarkInspectedProject?.architecture_summary && (
                      <div className="p-2.5">
                        <div className="font-mono text-[10px] text-[#64748B] uppercase">
                          Architecture Summary
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#334155]">
                          {benchmarkInspectedProject.architecture_summary}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* INSPECTOR FOR EXPERIENCE (CAREER) */}
            {activeSheet === 'career' && selectedExperience && (
              <div className="flex flex-col gap-3">
                <div className="border border-[#CBD5E1] bg-white">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F1F5F9] px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#475569] uppercase">
                      <Briefcase className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                      <span>Experience Record · Row {padRowNum(safeIndex)}</span>
                    </span>
                    <span className="font-mono text-[10px] font-semibold text-[#1D4ED8]">
                      {formatPeriod(selectedExperience.start, selectedExperience.end)}
                    </span>
                  </div>
                  <div className="border-b border-[#E2E8F0] p-3">
                    <h2
                      data-table-inspector-title="true"
                      className="text-base font-semibold text-[#0F172A]"
                    >
                      {selectedExperience.title}
                    </h2>
                    <p className="mt-0.5 text-xs font-medium text-[#1D4ED8]">
                      {selectedExperience.company}
                    </p>
                    {selectedExperience.location && (
                      <p className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                        {selectedExperience.location}
                      </p>
                    )}
                  </div>

                  {selectedExperience.highlight && (
                    <div className="border-b border-[#E2E8F0] bg-[#EFF6FF]/60 p-3">
                      <div className="font-mono text-[10px] font-semibold text-[#1D4ED8] uppercase">
                        Key Highlight
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#0F172A]">
                        {selectedExperience.highlight}
                      </p>
                    </div>
                  )}

                  {selectedExperience.description && (
                    <div className="border-b border-[#E2E8F0] p-3">
                      <div className="font-mono text-[10px] text-[#64748B] uppercase">Scope</div>
                      <p className="mt-1 text-xs leading-relaxed text-[#334155]">
                        {selectedExperience.description}
                      </p>
                    </div>
                  )}

                  {selectedExperience.impact_bullets &&
                    selectedExperience.impact_bullets.length > 0 && (
                      <div className="border-b border-[#E2E8F0] p-3">
                        <div className="font-mono text-[10px] text-[#64748B] uppercase">
                          Deliverables & Impact
                        </div>
                        <ul className="mt-1.5 space-y-1.5 text-xs leading-relaxed text-[#334155]">
                          {selectedExperience.impact_bullets.map((bullet, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1D4ED8]" />
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                  {selectedExperience.metrics && selectedExperience.metrics.length > 0 && (
                    <div className="grid grid-cols-2 divide-x divide-[#E2E8F0] border-b border-[#E2E8F0]">
                      {selectedExperience.metrics.slice(0, 4).map((m, i) => (
                        <div key={i} className="p-2.5">
                          <div className="font-mono text-[10px] text-[#64748B] uppercase">
                            {m.label}
                          </div>
                          <div className="mt-0.5 font-mono text-xs font-semibold text-[#0F172A]">
                            {m.value}
                          </div>
                          {m.detail && (
                            <div className="mt-0.5 text-[10px] text-[#64748B]">{m.detail}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedExperience.tech && selectedExperience.tech.length > 0 && (
                    <div className="p-3">
                      <div className="font-mono text-[10px] text-[#64748B] uppercase">
                        Technologies
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {selectedExperience.tech.map((t) => (
                          <span
                            key={t}
                            className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[10px] text-[#334155]"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => jumpToSystemsStage()}
                  className="inline-flex h-9 items-center justify-center gap-2 rounded border border-[#1D4ED8] bg-white px-3 font-mono text-[11px] font-semibold text-[#1D4ED8] transition-colors hover:bg-[#EFF6FF]"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Jump to Live Systems Stage ({projects.length} Systems)</span>
                </button>
              </div>
            )}

            {/* INSPECTOR FOR OPEN SOURCE */}
            {activeSheet === 'open-source' && selectedOss && (
              <div className="flex flex-col gap-3">
                <div className="border border-[#CBD5E1] bg-white">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F1F5F9] px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#475569] uppercase">
                      <GitPullRequest className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                      <span>Upstream Contribution · Row {padRowNum(safeIndex)}</span>
                    </span>
                    <span
                      className={cn(
                        'rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                        getEcosystemPillStyle(getOssEcosystemLabel(selectedOss)),
                      )}
                    >
                      {getOssEcosystemLabel(selectedOss)}
                    </span>
                  </div>

                  <div className="border-b border-[#E2E8F0] p-3">
                    <h2
                      data-table-inspector-title="true"
                      className="text-base font-semibold leading-snug text-[#0F172A]"
                    >
                      {selectedOss.title}
                    </h2>
                  </div>

                  <div className="grid grid-cols-2 divide-x divide-[#E2E8F0] border-b border-[#E2E8F0]">
                    <div className="p-2.5">
                      <div className="font-mono text-[10px] text-[#64748B] uppercase">Status</div>
                      <div className="mt-0.5 font-mono text-xs font-semibold text-emerald-700">
                        {selectedOss.status ?? 'Upstream PR'}
                      </div>
                    </div>
                    <div className="p-2.5">
                      <div className="font-mono text-[10px] text-[#64748B] uppercase">Track</div>
                      <div className="mt-0.5 font-mono text-xs font-semibold text-[#0F172A]">
                        {isQuantumSdkContribution(selectedOss) ? 'Quantum SDK' : 'Web & Tooling'}
                      </div>
                    </div>
                  </div>

                  {selectedOss.metrics && selectedOss.metrics.length > 0 && (
                    <div className="grid grid-cols-2 divide-x divide-[#E2E8F0] border-b border-[#E2E8F0]">
                      {selectedOss.metrics.map((m, i) => (
                        <div key={i} className="p-2.5">
                          <div className="font-mono text-[10px] text-[#64748B] uppercase">
                            {m.label}
                          </div>
                          <div className="mt-0.5 font-mono text-xs font-semibold text-[#0F172A]">
                            {m.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedOss.publication && (
                    <div className="border-b border-[#E2E8F0] p-3">
                      <div className="font-mono text-[10px] text-[#64748B] uppercase">
                        Technical Summary
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#334155]">
                        {selectedOss.publication}
                      </p>
                    </div>
                  )}

                  {selectedOss.link && (
                    <div className="p-3">
                      <a
                        href={selectedOss.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded border border-[#1D4ED8] bg-[#1D4ED8] px-3 font-mono text-[11px] font-semibold text-white hover:bg-[#1E40AF]"
                      >
                        <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Inspect Upstream Pull Request</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>

                {/* Clean Taxonomy Breakdown Card */}
                <div className="grid grid-cols-2 divide-x divide-[#E2E8F0] border border-[#CBD5E1] bg-white font-mono text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      setOssFilter(ossFilter === 'web' ? 'all' : 'web')
                      setSelectedIndex(0)
                    }}
                    className={cn(
                      'p-2.5 text-left transition-colors hover:bg-[#F8FAFC]',
                      ossFilter === 'web' && 'bg-emerald-50/70',
                    )}
                  >
                    <div className="text-[10px] text-[#64748B] uppercase">Web & Tooling</div>
                    <div className="mt-0.5 font-semibold text-emerald-700">
                      {taxonomy.openSourceWeb.length} PRs · Laravel, Flock
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOssFilter(ossFilter === 'quantum' ? 'all' : 'quantum')
                      setSelectedIndex(0)
                    }}
                    className={cn(
                      'p-2.5 text-left transition-colors hover:bg-[#F8FAFC]',
                      ossFilter === 'quantum' && 'bg-indigo-50/70',
                    )}
                  >
                    <div className="text-[10px] text-[#64748B] uppercase">Quantum SDK</div>
                    <div className="mt-0.5 font-semibold text-indigo-700">
                      {taxonomy.openSourceQuantum.length} Records · Qiskit, iQuantum
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* INSPECTOR FOR RESEARCH */}
            {activeSheet === 'research' && selectedResearch && (
              <div className="flex flex-col gap-3">
                <div className="border border-[#CBD5E1] bg-white">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F1F5F9] px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#475569] uppercase">
                      {selectedResearch.category === 'certification' ? (
                        <Award className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                      ) : (
                        <FlaskConical className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                      )}
                      <span>
                        {selectedResearch.category === 'certification'
                          ? 'Research Credential'
                          : 'Research Paper / Harness'}{' '}
                        · Row {padRowNum(safeIndex)}
                      </span>
                    </span>
                    <span className="rounded border border-[#BFDBFE] bg-[#EFF6FF] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#1D4ED8] uppercase">
                      {selectedResearch.category ?? 'paper'}
                    </span>
                  </div>

                  <div className="border-b border-[#E2E8F0] p-3">
                    <h2
                      data-table-inspector-title="true"
                      className="text-base font-semibold leading-snug text-[#0F172A]"
                    >
                      {selectedResearch.title}
                    </h2>
                    {selectedResearch.authors && (
                      <p className="mt-1 font-mono text-[11px] text-[#475569]">
                        {selectedResearch.authors}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 divide-x divide-[#E2E8F0] border-b border-[#E2E8F0]">
                    <div className="p-2.5">
                      <div className="font-mono text-[10px] text-[#64748B] uppercase">
                        Venue / Issuer
                      </div>
                      <div className="mt-0.5 font-mono text-xs font-semibold text-[#0F172A]">
                        {getResearchVenue(selectedResearch)}
                      </div>
                    </div>
                    <div className="p-2.5">
                      <div className="font-mono text-[10px] text-[#64748B] uppercase">Status</div>
                      <div className="mt-0.5 font-mono text-xs font-semibold text-[#1D4ED8]">
                        {selectedResearch.status ?? 'Verified'}
                      </div>
                    </div>
                  </div>

                  {selectedResearch.metrics && selectedResearch.metrics.length > 0 && (
                    <div className="grid grid-cols-2 divide-x divide-[#E2E8F0] border-b border-[#E2E8F0]">
                      {selectedResearch.metrics.map((m, i) => (
                        <div key={i} className="p-2.5">
                          <div className="font-mono text-[10px] text-[#64748B] uppercase">
                            {m.label}
                          </div>
                          <div className="mt-0.5 font-mono text-xs font-semibold text-[#0F172A]">
                            {m.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedResearch.publication && (
                    <div className="border-b border-[#E2E8F0] p-3">
                      <div className="font-mono text-[10px] text-[#64748B] uppercase">
                        Abstract / Details
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#334155]">
                        {selectedResearch.publication}
                      </p>
                    </div>
                  )}

                  {selectedResearch.link && (
                    <div className="p-3">
                      <a
                        href={selectedResearch.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded border border-[#1D4ED8] bg-[#1D4ED8] px-3 font-mono text-[11px] font-semibold text-white hover:bg-[#1E40AF]"
                      >
                        <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Open Research Artifact</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => jumpToSystemsStage()}
                  className="inline-flex h-9 items-center justify-center gap-2 rounded border border-[#CBD5E1] bg-white px-3 font-mono text-[11px] font-semibold text-[#0F172A] transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                >
                  <Play className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                  <span>Jump to Live Systems Stage</span>
                </button>
              </div>
            )}

            {/* INSPECTOR FOR EDUCATION */}
            {activeSheet === 'education' && selectedEducation && (
              <div className="flex flex-col gap-3">
                <div className="border border-[#CBD5E1] bg-white">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F1F5F9] px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#475569] uppercase">
                      <GraduationCap className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                      <span>Academic Record · Row {padRowNum(safeIndex)}</span>
                    </span>
                    <span className="font-mono text-[10px] font-semibold tabular-nums text-[#1D4ED8]">
                      {selectedEducation.start} – {selectedEducation.end}
                    </span>
                  </div>

                  <div className="border-b border-[#E2E8F0] p-3">
                    <h2
                      data-table-inspector-title="true"
                      className="text-base font-semibold leading-snug text-[#0F172A]"
                    >
                      {selectedEducation.title}
                    </h2>
                    <p className="mt-1 text-xs font-medium text-[#1D4ED8]">
                      {selectedEducation.institution}
                    </p>
                  </div>

                  {selectedEducation.thesis && (
                    <div className="border-b border-[#E2E8F0] bg-[#EFF6FF]/60 p-3">
                      <div className="font-mono text-[10px] font-semibold text-[#1D4ED8] uppercase">
                        Thesis / Research Topic
                      </div>
                      <p className="mt-1 text-xs font-medium leading-relaxed text-[#0F172A]">
                        {selectedEducation.thesis}
                      </p>
                    </div>
                  )}

                  {selectedEducation.details && (
                    <div className="p-3">
                      <div className="font-mono text-[10px] text-[#64748B] uppercase">
                        Distinctions & Focus
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#334155]">
                        {selectedEducation.details}
                      </p>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => jumpToSystemsStage()}
                  className="inline-flex h-9 items-center justify-center gap-2 rounded border border-[#CBD5E1] bg-white px-3 font-mono text-[11px] font-semibold text-[#0F172A] transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                >
                  <Play className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                  <span>Jump to Live Systems Stage</span>
                </button>
              </div>
            )}

            {/* INSPECTOR FOR NATIVE BIO WORKSHEET */}
            {activeSheet === 'bio' && selectedBio && (
              <div className="flex flex-col gap-3">
                <div className="border border-[#CBD5E1] bg-white">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F1F5F9] px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#475569] uppercase">
                      <UserCheck className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                      <span>Profile Cell · Row {padRowNum(safeIndex)}</span>
                    </span>
                    <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700">
                      {selectedBio.verification}
                    </span>
                  </div>

                  <div className="border-b border-[#E2E8F0] p-3">
                    <div className="font-mono text-[10px] font-semibold text-[#1D4ED8] uppercase">
                      {selectedBio.attribute}
                    </div>
                    <h2
                      data-table-inspector-title="true"
                      className="mt-0.5 text-base font-semibold leading-snug text-[#0F172A]"
                    >
                      {selectedBio.value}
                    </h2>
                    <p className="mt-1 font-mono text-[11px] text-[#64748B]">{selectedBio.scope}</p>
                  </div>

                  <div className="border-b border-[#E2E8F0] p-3">
                    <div className="font-mono text-[10px] text-[#64748B] uppercase">
                      Verified Context
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#334155]">
                      {selectedBio.details}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 p-3">
                    {selectedBio.relatedSheet ? (
                      <button
                        type="button"
                        onClick={() => switchSheet(selectedBio.relatedSheet!)}
                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded border border-[#1D4ED8] bg-[#1D4ED8] px-2.5 font-mono text-[11px] font-semibold text-white hover:bg-[#1E40AF]"
                      >
                        <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Open {selectedBio.relatedSheet} Tab</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => jumpToSystemsStage()}
                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded border border-[#1D4ED8] bg-[#1D4ED8] px-2.5 font-mono text-[11px] font-semibold text-white hover:bg-[#1E40AF]"
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Open Systems</span>
                      </button>
                    )}

                    {selectedBio.externalUrl ? (
                      <a
                        href={selectedBio.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded border border-[#CBD5E1] bg-white px-2.5 font-mono text-[11px] font-semibold text-[#0F172A] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                      >
                        <span className="truncate">{selectedBio.externalLabel ?? 'Open Link'}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    ) : (
                      <Link
                        href={editionHref('/bio')}
                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded border border-[#CBD5E1] bg-white px-2.5 font-mono text-[11px] font-semibold text-[#0F172A] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                      >
                        <span>Full /bio Page</span>
                        <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>

                {/* Executive Bio Summary Block */}
                <div className="border border-[#CBD5E1] bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold tracking-wider text-[#475569] uppercase">
                      Executive Summary · Souala Elhoussine
                    </span>
                    <Link
                      href={editionHref('/bio')}
                      className="font-mono text-[10.5px] font-semibold text-[#1D4ED8] hover:underline"
                    >
                      Standalone /bio ↗
                    </Link>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#334155]">
                    Software Engineer at Akakus Oil Operations, Co-Founder of Kodotiq, and PhD
                    Researcher in Quantum Computing at USTHB (ranked #1 nationally out of 3,000+
                    candidates). Operating 51 active Docker containers across production SaaS, AI,
                    and real-time operational systems.
                  </p>
                </div>
              </div>
            )}

            {/* INSPECTOR FOR NATIVE NOTES WORKSHEET */}
            {activeSheet === 'notes' && selectedNote && (
              <div className="flex flex-col gap-3">
                <div className="border border-[#CBD5E1] bg-white">
                  <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F1F5F9] px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#475569] uppercase">
                      <FileText className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                      <span>Note Preview · Row {padRowNum(safeIndex)}</span>
                    </span>
                    <span
                      className={cn(
                        'rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                        getNoteTopicStyle(selectedNote.topic),
                      )}
                    >
                      {selectedNote.topic}
                    </span>
                  </div>

                  <div className="border-b border-[#E2E8F0] p-3">
                    <div className="flex items-center gap-2 font-mono text-[10px] text-[#64748B]">
                      <span>{selectedNote.date}</span>
                      <span>·</span>
                      <span>{selectedNote.readTime} read</span>
                    </div>
                    <h2
                      data-table-inspector-title="true"
                      className="mt-1 text-base font-semibold leading-snug text-[#0F172A]"
                    >
                      {selectedNote.title}
                    </h2>
                  </div>

                  {/* 2x2 Proof Cells */}
                  <div className="grid grid-cols-2 border-b border-[#E2E8F0]">
                    {selectedNote.proofCells.slice(0, 4).map((cell, idx) => (
                      <div
                        key={cell.label}
                        className={cn(
                          'min-w-0 px-2.5 py-2',
                          idx % 2 === 0 && 'border-r border-[#E2E8F0]',
                          idx < 2 && 'border-b border-[#E2E8F0]',
                        )}
                      >
                        <div className="font-mono text-[9.5px] text-[#64748B] uppercase">
                          {cell.label}
                        </div>
                        <div className="mt-0.5 font-mono text-xs font-semibold break-words text-[#0F172A]">
                          {cell.value}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="border-b border-[#E2E8F0] p-3">
                    <div className="font-mono text-[10px] text-[#64748B] uppercase">Summary</div>
                    <p className="mt-1 text-xs leading-relaxed text-[#334155]">
                      {selectedNote.summary}
                    </p>
                  </div>

                  <div className="border-b border-[#E2E8F0] p-3">
                    <div className="font-mono text-[10px] text-[#64748B] uppercase">
                      Key Engineering Takeaways
                    </div>
                    <ul className="mt-1.5 space-y-1.5 text-xs leading-relaxed text-[#334155]">
                      {selectedNote.highlights.map((bullet, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1D4ED8]" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="grid grid-cols-2 gap-2 p-3">
                    {selectedNote.relatedSystemSlug ? (
                      <button
                        type="button"
                        onClick={() => jumpToSystemsStage(selectedNote.relatedSystemSlug, 'architecture')}
                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded border border-[#1D4ED8] bg-[#1D4ED8] px-2.5 font-mono text-[11px] font-semibold text-white hover:bg-[#1E40AF]"
                      >
                        <Network className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Inspect System SVG</span>
                      </button>
                    ) : selectedNote.relatedSheet ? (
                      <button
                        type="button"
                        onClick={() => switchSheet(selectedNote.relatedSheet!)}
                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded border border-[#1D4ED8] bg-[#1D4ED8] px-2.5 font-mono text-[11px] font-semibold text-white hover:bg-[#1E40AF]"
                      >
                        <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Open {selectedNote.relatedSheet}</span>
                      </button>
                    ) : (
                      <Link
                        href={editionHref(
                          selectedNote.isCmsBlog ? `/blogs/${selectedNote.slug}` : '/blogs',
                        )}
                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded border border-[#1D4ED8] bg-[#1D4ED8] px-2.5 font-mono text-[11px] font-semibold text-white hover:bg-[#1E40AF]"
                      >
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Read Full Article</span>
                      </Link>
                    )}

                    {selectedNote.externalUrl ? (
                      <a
                        href={selectedNote.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded border border-[#CBD5E1] bg-white px-2.5 font-mono text-[11px] font-semibold text-[#0F172A] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                      >
                        <span>Source Repo</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ) : (
                      <Link
                        href={editionHref('/blogs')}
                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded border border-[#CBD5E1] bg-white px-2.5 font-mono text-[11px] font-semibold text-[#0F172A] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                      >
                        <span>All /blogs</span>
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      </main>

      {/* BOTTOM EXCEL / AIRTABLE WORKSHEET TABS & STATUS BAR */}
      <footer className="flex h-10 shrink-0 items-center justify-between gap-2 overflow-hidden border-t border-[#CBD5E1] bg-[#E9EEF5] px-2">
        <div
          role="tablist"
          aria-label="Portfolio worksheets"
          className="flex h-full min-w-0 flex-1 items-end gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {sheetTabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeSheet === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-sheet-tab={tab.id}
                onClick={() => switchSheet(tab.id)}
                className={cn(
                  'inline-flex h-8 shrink-0 items-center gap-1.5 border-x px-2.5 font-mono text-[11px] whitespace-nowrap transition-colors',
                  isActive
                    ? 'border-t-2 border-x-[#CBD5E1] border-t-[#1D4ED8] bg-white font-semibold text-[#1D4ED8]'
                    : 'border-x-transparent bg-transparent text-[#475569] hover:bg-white/60 hover:text-[#0F172A]',
                )}
              >
                <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Right Status Cells + Blended BMC Support */}
        <div className="hidden shrink-0 items-center gap-3 font-mono text-[11px] text-[#475569] lg:flex">
          <BmcFooterSupport edition="table-workbench" variant="compact-hud" />
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
            <span>51 CONTAINERS · {fastestMs}MS P50</span>
          </span>
        </div>
      </footer>
    </div>
  )
}
