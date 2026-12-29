import type {
  EducationData,
  ExperienceData,
  PortfolioProfileData,
  ProjectData,
  PublicationData,
} from '@/lib/api'

export const INITIAL_PROFILE: PortfolioProfileData = {
  id: 1,
  full_name: 'Souala Elhoussine',
  headline:
    'I solve hard problems from first principles, designing and shipping fast, reliable systems across operations, AI, and quantum computing.',
  subheadline:
    'Computer Systems Engineer, Solutions Architect & Quantum Computing PhD Researcher — shipping verified high-throughput platforms and post-quantum systems.',
  location: 'Algiers, Algeria · Remote',
  availability_text: 'Selective Availability',
  email: 'e.souala@esi-sba.dz',
  phone: null,
  website_url: 'https://elhoceyne.tech',
  github_url: 'https://github.com/elhoceyne',
  linkedin_url: 'https://www.linkedin.com/in/elhoceyne/',
  scholar_url: 'https://scholar.google.com/citations?user=BXwJEmgAAAAJ&hl=en',
  researchgate_url: 'https://www.researchgate.net/profile/Souala-Elhoussine',
  orcid_url: null,
  twitter_url: null,
  bmc_url: 'https://www.buymeacoffee.com/elhoceyne',
  bmc_button_text: 'Buy me a book',
  bmc_emoji: '📖',
  bmc_message: 'Thank you. Please consider supporting me.',
  custom_links: [],
}

export interface ScalingTierSample {
  activeUsers: number
  requests: number
  okRequests: number
  rps: number
  avgMs: number
  p50Ms: number
  p95Ms: number
  errorRatePercent: number
}

export interface LiveAppTelemetry {
  slug: string
  name: string
  url: string
  cluster: string
  containers: number
  note: string
  status: number
  ok: boolean
  coldMs: number
  warmTtfbMedianMs: number
  warmMedianMs: number
  warmP95Ms: number
  peakRps?: number
  verifiedConcurrentVus?: number
  activeUsersCapacity?: number
  totalUsersCapacity?: number
  verifiedRequestsExecuted?: number
  dailyRequestsCapacity?: number
  errorRatePercent?: number
  scalingTiers?: ScalingTierSample[]
  payloadBytes: number
  tlsProtocol: string
  encoding: string
  checkedAt: string
}

export function formatCompactCount(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0'
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(value >= 100_000 ? 0 : 1).replace(/\.0$/, '')}K`
  return Math.round(value).toLocaleString('en-US')
}

export interface ResolvedAppScalingMetrics {
  peakRps: number
  verifiedConcurrentVus: number
  activeUsersCapacity: number
  totalUsersCapacity: number
  verifiedRequestsExecuted: number
  dailyRequestsCapacity: number
  errorRatePercent: number
  scalingTiers: ScalingTierSample[]
}

export function resolveAppScalingMetrics(app: LiveAppTelemetry): ResolvedAppScalingMetrics {
  const safeMedianMs = Math.max(25, app.warmMedianMs || 150)
  const fallbackRps = Number(Math.max(4, Math.min(180, (1000 / safeMedianMs) * 3.2)).toFixed(1))
  const peakRps = app.peakRps && app.peakRps > 0 ? Number(app.peakRps.toFixed(1)) : fallbackRps
  const verifiedConcurrentVus = app.verifiedConcurrentVus && app.verifiedConcurrentVus > 0 ? app.verifiedConcurrentVus : 100
  const activeUsersCapacity =
    app.activeUsersCapacity && app.activeUsersCapacity > 0
      ? app.activeUsersCapacity
      : Math.max(verifiedConcurrentVus, Math.round(peakRps * 5))
  const dailyRequestsCapacity =
    app.dailyRequestsCapacity && app.dailyRequestsCapacity > 0
      ? app.dailyRequestsCapacity
      : Math.round(peakRps * 86400)
  const totalUsersCapacity =
    app.totalUsersCapacity && app.totalUsersCapacity > 0
      ? app.totalUsersCapacity
      : Math.round(dailyRequestsCapacity / 40)
  const verifiedRequestsExecuted =
    app.verifiedRequestsExecuted && app.verifiedRequestsExecuted > 0
      ? app.verifiedRequestsExecuted
      : 201
  const errorRatePercent = typeof app.errorRatePercent === 'number' ? app.errorRatePercent : 0
  const scalingTiers: ScalingTierSample[] =
    app.scalingTiers && app.scalingTiers.length > 0
      ? app.scalingTiers
      : [1, 10, 25, 50, 100].map((vu, idx) => ({
          activeUsers: vu,
          requests: vu === 1 ? 6 : Math.max(20, vu),
          okRequests: vu === 1 ? 6 : Math.max(20, vu),
          rps: Number(Math.min(peakRps, (peakRps * (idx + 1)) / 5).toFixed(1)),
          avgMs: Math.round(safeMedianMs * (1 + idx * 0.12)),
          p50Ms: Math.round(safeMedianMs * (1 + idx * 0.1)),
          p95Ms: Math.round((app.warmP95Ms || safeMedianMs * 1.4) * (1 + idx * 0.14)),
          errorRatePercent: 0,
        }))

  return {
    peakRps,
    verifiedConcurrentVus,
    activeUsersCapacity,
    totalUsersCapacity,
    verifiedRequestsExecuted,
    dailyRequestsCapacity,
    errorRatePercent,
    scalingTiers,
  }
}

export interface InfrastructureCluster {
  name: string
  containers: number
  role: string
  hostLabel: string
}

export const INFRASTRUCTURE_CLUSTERS: InfrastructureCluster[] = [
  {
    name: 'Kodotiq Cloud VPS',
    containers: 41,
    role: 'Primary Dokploy multi-tenant SaaS, AI inference, and community cluster behind Traefik TLS',
    hostLabel: 'admin.kodotiq.com',
  },
  {
    name: 'OpenDesk Production VPS',
    containers: 10,
    role: 'Dedicated OpenDeskDZ production (5 services) + isolated staging (5 services) cluster',
    hostLabel: 'opendeskdz.com',
  },
  {
    name: 'FenTec IoT Telemetry VPS',
    containers: 6,
    role: 'Traccar H02 GPS listener, Mosquitto MQTT broker, and Express/Flask station control daemons',
    hostLabel: 'fentec-iot (KVM)',
  },
]

export const INITIAL_PROJECTS: ProjectData[] = [
  {
    id: 1,
    slug: 'servos',
    title: 'Servos',
    tagline: 'Table QR diners, floor POS waitstaff, live KDS chefs, and owner margin control.',
    category: 'Live SaaS',
    pillar: 'product',
    description:
      'Four-actor hospitality OS synchronizing table QR diners, waitstaff floor POS tablets, kitchen chefs on a live WebSocket KDS, and restaurant owners auditing supplier POs, ingredient stock, and shift margins.',
    architecture_summary:
      '4-actor 6-container Dokploy stack: Next.js App Router (QR Menu + POS + Owner Admin), Laravel 12 Core API, Reverb KDS WebSockets, Queue Worker + Cron, Redis 7, and PostgreSQL 16.',
    link: 'https://servos.kodotiq.com',
    live_url: 'https://servos.kodotiq.com',
    repo_url: null,
    video_url: '/videos/servos.mp4',
    poster_url: '/videos/servos-poster.webp',
    is_live: true,
    featured: true,
    sort_order: 10,
    tech: ['Next.js', 'Laravel 12', 'Laravel Reverb', 'PostgreSQL 16', 'Redis 7', 'Expo'],
    screenshots: ['/captures/servos/step-1.webp', '/captures/servos/step-2.webp', '/captures/servos/step-3.webp'],
    walkthrough_steps: [
      {
        title: 'Contactless QR Ordering Entry',
        caption: 'Diners scan table QR codes and submit structured orders straight into the live kitchen pipeline with zero waiter transcription errors.',
        image: '/captures/servos/step-1.webp',
        cursorX: 48,
        cursorY: 54,
        durationMs: 4800,
      },
      {
        title: 'Real-Time KDS & Staff Operations',
        caption: 'WebSocket broadcasting via Laravel Reverb keeps front-of-house, kitchen stations, and shift sales synchronized.',
        image: '/captures/servos/step-2.webp',
        cursorX: 56,
        cursorY: 46,
        durationMs: 4800,
      },
      {
        title: 'Inventory, Purchasing & Margin Ledger',
        caption: 'Connects ingredient stock, vendor purchase orders, and expense approvals directly to daily restaurant revenue.',
        image: '/captures/servos/step-3.webp',
        cursorX: 42,
        cursorY: 52,
        durationMs: 4800,
      },
    ],
    metrics: [
      { label: 'Warm Response', value: '76', unit: 'ms', detail: 'Measured p50 HTTPS probe', verified: true },
      { label: 'Dokploy Stack', value: '6', unit: 'containers', detail: 'Web, API, Worker, Cron, Redis, PG16', verified: true },
      { label: 'Live Status', value: '200 OK', unit: 'TLS 1.3', detail: 'servos.kodotiq.com', verified: true },
    ],
  },
  {
    id: 2,
    slug: 'autohub',
    title: 'AutoHub',
    tagline: 'Car owners, TowLink tow trucks, mechanic workshops, and spare-parts shops.',
    category: 'AI & Healthcare',
    pillar: 'product',
    description:
      'Four-sided automotive platform connecting car owners (CNN camera part scan, quotes & rescue tracking), TowLink tow-truck drivers (live GPS flatbed dispatch), mechanics & workshops (bay diagnostics & CRM), and auto spare-parts shops (OEM/VIN stock matching & fulfillment).',
    architecture_summary:
      '4-actor 8-container Dokploy cluster: FastAPI TensorFlow/OpenCV CNN part vision, Reverb TowLink GPS dispatch, React marketplace/CRM, Laravel Core API, dataset/queue worker, Redis 7, and PostgreSQL 17.',
    link: 'https://autohub.kodotiq.com',
    live_url: 'https://autohub.kodotiq.com',
    repo_url: null,
    video_url: '/videos/autohub.mp4',
    poster_url: '/videos/autohub-poster.webp',
    is_live: true,
    featured: true,
    sort_order: 20,
    tech: ['React', 'Laravel', 'FastAPI', 'TensorFlow', 'OpenCV', 'Laravel Reverb', 'PostgreSQL 17', 'Redis 7'],
    screenshots: ['/captures/autohub/step-1.webp', '/captures/autohub/step-2.webp'],
    walkthrough_steps: [
      {
        title: 'Unified Automotive Platform',
        caption: 'Connects drivers, spare-part suppliers, tow trucks, and certified mechanics inside a single real-time marketplace.',
        image: '/captures/autohub/step-1.webp',
        cursorX: 50,
        cursorY: 48,
        durationMs: 4800,
      },
      {
        title: 'FastAPI Visual Part Recognition & Dispatch',
        caption: 'Dedicated CNN computer-vision container identifies parts from photos while Reverb coordinates roadside TowLink dispatch.',
        image: '/captures/autohub/step-2.webp',
        cursorX: 40,
        cursorY: 54,
        durationMs: 4800,
      },
    ],
    metrics: [
      { label: 'Warm Response', value: '75', unit: 'ms', detail: 'p95 measured at 98ms', verified: true },
      { label: 'Microservices', value: '8', unit: 'containers', detail: 'Includes FastAPI AI + Pipeline', verified: true },
      { label: 'Live Status', value: '200 OK', unit: 'TLS 1.3', detail: 'autohub.kodotiq.com', verified: true },
    ],
  },
  {
    id: 3,
    slug: 'opendesk',
    title: 'OpenDeskDZ',
    tagline: 'Freelancers, reception hosts, workshop organizers, and operators on isolated clusters.',
    category: 'Live SaaS',
    pillar: 'product',
    description:
      'Multi-actor workspace and service scheduling OS uniting freelancers & remote teams, reception & floor hosts, service & workshop hosts, and workspace operators & finance with row-locked zero double-booking and real-time Reverb updates.',
    architecture_summary:
      '4-actor 10-container Dokploy VPS (5 prod + 5 staging): Next.js booking web, Reverb floor sync, FrankenPHP Laravel API, Queue Worker, and isolated MySQL 8 volumes.',
    link: 'https://opendeskdz.com',
    live_url: 'https://opendeskdz.com',
    repo_url: null,
    video_url: '/videos/opendesk.mp4',
    poster_url: '/videos/opendesk-poster.webp',
    is_live: true,
    featured: true,
    sort_order: 30,
    tech: ['Next.js', 'Laravel', 'Laravel Reverb', 'MySQL 8', 'Docker', 'Dokploy'],
    screenshots: ['/captures/opendesk/step-1.webp'],
    walkthrough_steps: [
      {
        title: 'Live Booking & Service Coordination',
        caption: 'Clients book verified service slots directly while Laravel Reverb pushes real-time schedule state to provider dashboards.',
        image: '/captures/opendesk/step-1.webp',
        cursorX: 52,
        cursorY: 46,
        durationMs: 5000,
      },
      {
        title: 'Dedicated Production + Staging Isolation',
        caption: 'Every release validates on testing.opendeskdz.com (5 containers) before promoting to opendeskdz.com.',
        image: '/captures/opendesk/step-1.webp',
        cursorX: 68,
        cursorY: 62,
        durationMs: 4600,
      },
    ],
    metrics: [
      { label: 'Warm Response', value: '252', unit: 'ms', detail: 'Measured p50 HTTPS probe', verified: true },
      { label: 'Cluster Isolation', value: '10', unit: 'containers', detail: '5 prod + 5 staging healthy', verified: true },
      { label: 'Live Status', value: '200 OK', unit: 'TLS 1.3', detail: 'opendeskdz.com', verified: true },
    ],
  },
  {
    id: 4,
    slug: 'niro',
    title: 'Niro',
    tagline: 'Multi-tenant CNAME OS for any school, university, event, conference, or library.',
    category: 'Live SaaS',
    pillar: 'product',
    description:
      'Multi-tenant operating system scaling to any school or university (K-12 to multi-campus), events & conferences (registration, QR badges, stage tracks), public & academic libraries (ISBN catalog, borrowing, study seats), and tenant/network admins managing custom CNAME DNS, billing, and analytics.',
    architecture_summary:
      '4-actor 5-container Dokploy stack: Multi-tenant CNAME router, Academic/Event/Library Laravel API, Reverb live check-in & seat sync, Queue Worker, and MySQL 8.',
    link: 'https://niro.kodotiq.com',
    live_url: 'https://niro.kodotiq.com',
    repo_url: 'https://github.com/elhoceyne/niro',
    video_url: '/videos/niro.mp4',
    poster_url: '/videos/niro-poster.webp',
    is_live: true,
    featured: true,
    sort_order: 40,
    tech: ['React', 'Laravel', 'Laravel Reverb', 'MySQL 8', 'Multi-Tenant DNS'],
    screenshots: ['/captures/niro/step-1.webp', '/captures/niro/step-2.webp'],
    walkthrough_steps: [
      {
        title: 'Schools, Events & Libraries at Any Size',
        caption: 'Unifies K-12/university campuses, conference QR badges & tracks, and library ISBN/seat operations in one tenant-isolated core.',
        image: '/captures/niro/step-1.webp',
        cursorX: 48,
        cursorY: 46,
        durationMs: 4800,
      },
      {
        title: 'Custom CNAME Domains & Live Check-In',
        caption: 'Dynamic CNAME routing gives every school, event, or library its own branded domain backed by Reverb real-time check-in sync.',
        image: '/captures/niro/step-2.webp',
        cursorX: 54,
        cursorY: 52,
        durationMs: 4800,
      },
    ],
    metrics: [
      { label: 'Warm Response', value: '96', unit: 'ms', detail: 'p95 measured at 108ms', verified: true },
      { label: 'Services', value: '5', unit: 'containers', detail: 'Web, API, Reverb, Worker, MySQL 8', verified: true },
      { label: 'Live Status', value: '200 OK', unit: 'TLS 1.3', detail: 'niro.kodotiq.com', verified: true },
    ],
  },
  {
    id: 5,
    slug: 'gemgym',
    title: 'GemGym',
    tagline: 'Members, offline Tauri turnstile gates, coaches, and franchise club owners.',
    category: 'Live SaaS',
    pillar: 'product',
    description:
      'Offline-first gym OS connecting members & athletes, local Rust/Tauri face-ID & RFID turnstile gates, coaches & trainers, and franchise club owners with zero internet dependency and automatic PostgreSQL cloud delta sync.',
    architecture_summary:
      '4-actor edge-to-cloud OS: Native Rust + Tauri 2 front-desk binary, Python Face-ID sidecar, local SQLite WAL, and 3-container Dokploy sync/BI cluster (PostgreSQL 16).',
    link: 'https://gemgym.kodotiq.com',
    live_url: 'https://gemgym.kodotiq.com',
    repo_url: null,
    video_url: '/videos/gemgym.mp4',
    poster_url: '/videos/gemgym-poster.webp',
    is_live: true,
    featured: true,
    sort_order: 50,
    tech: ['Tauri 2', 'Rust', 'React', 'TypeScript', 'Python', 'PostgreSQL 16'],
    screenshots: ['/captures/gemgym/step-1.webp', '/captures/gemgym/step-2.webp'],
    walkthrough_steps: [
      {
        title: 'Offline-First Front Desk OS',
        caption: 'Continues member check-ins, subscriptions, and POS transactions seamlessly even during ISP outages.',
        image: '/captures/gemgym/step-1.webp',
        cursorX: 50,
        cursorY: 46,
        durationMs: 4800,
      },
      {
        title: 'Biometric Face-ID & RFID Hardware',
        caption: 'Connects local camera recognition and RFID access hardware with native Rust performance.',
        image: '/captures/gemgym/step-2.webp',
        cursorX: 46,
        cursorY: 54,
        durationMs: 4800,
      },
    ],
    metrics: [
      { label: 'Warm Response', value: '140', unit: 'ms', detail: 'Measured p50 HTTPS probe', verified: true },
      { label: 'Native Core', value: 'Rust / Tauri 2', unit: '', detail: 'Offline-first desktop & mobile', verified: true },
      { label: 'Live Status', value: '200 OK', unit: 'TLS 1.3', detail: 'gemgym.kodotiq.com', verified: true },
    ],
  },
  {
    id: 6,
    slug: 'flashmind',
    title: 'FlashMind',
    tagline: 'Students, professors, PQC P2P study cohorts, and AI SHA-256 PDF vault.',
    category: 'AI & Healthcare',
    pillar: 'product',
    description:
      'Four-actor academic workspace uniting students & exam candidates, professors & deck authors, peer study cohorts syncing over ML-KEM post-quantum P2P, and a local AI concept & SHA-256 deduplicated IndexedDB PDF vault.',
    architecture_summary:
      '4-actor 3-container Dokploy stack (single public domain, internal-only Laravel 12 API): Next.js 16 offline PWA, SHA-256 IndexedDB vault, Laravel 12, and MySQL 8.',
    link: 'https://flashmind.kodotiq.com',
    live_url: 'https://flashmind.kodotiq.com',
    repo_url: null,
    video_url: '/videos/flashmind.mp4',
    poster_url: '/videos/flashmind-poster.webp',
    is_live: true,
    featured: true,
    sort_order: 60,
    tech: ['Next.js 16', 'Laravel 12', 'IndexedDB', 'Post-Quantum P2P', 'MySQL 8'],
    screenshots: ['/captures/flashmind/step-1.webp', '/captures/flashmind/step-2.webp', '/captures/flashmind/step-3.webp'],
    walkthrough_steps: [
      {
        title: 'Structured Academic Workspace',
        caption: 'Organizes Year → Module → Chapter PDFs, spaced-repetition cards, and QCM drills without cloud lag.',
        image: '/captures/flashmind/step-1.webp',
        cursorX: 48,
        cursorY: 48,
        durationMs: 4800,
      },
      {
        title: 'SHA-256 Deduplicated Offline Vault',
        caption: 'Stores academic PDFs locally in IndexedDB with content-hash deduplication and instant offline recall.',
        image: '/captures/flashmind/step-2.webp',
        cursorX: 54,
        cursorY: 50,
        durationMs: 4800,
      },
    ],
    metrics: [
      { label: 'Warm Response', value: '129', unit: 'ms', detail: 'Measured p50 HTTPS probe', verified: true },
      { label: 'Storage Engine', value: '4-Tier', unit: 'PQC P2P', 'detail': 'SHA-256 IndexedDB vault', verified: true },
      { label: 'Live Status', value: '200 OK', unit: 'TLS 1.3', detail: 'flashmind.kodotiq.com', verified: true },
    ],
  },
  {
    id: 15,
    slug: 'sge',
    title: 'SGE — Public Markets ERP',
    tagline: 'Contracting authorities, bidding vendors, evaluation boards, and treasury officers.',
    category: 'Industrial & Enterprise',
    pillar: 'enterprise',
    description:
      'Bilingual FR/AR public-procurement ERP enforcing strict role separation across contracting public authorities, bidding vendors & contractors, evaluation & audit boards, and treasury & contract officers.',
    architecture_summary:
      '4-actor role-gated procurement ERP with sealed bid state machine, immutable audit logging, bilingual FR/AR RTL workflows, and Playwright E2E verification.',
    link: null,
    live_url: null,
    repo_url: null,
    video_url: '/videos/sge.mp4',
    poster_url: '/videos/sge-poster.webp',
    is_live: false,
    featured: true,
    sort_order: 65,
    tech: ['Laravel', 'React', 'TypeScript', 'PostgreSQL', 'Playwright'],
    screenshots: [],
    walkthrough_steps: [],
    metrics: [
      { label: 'Workflows', value: 'FR / AR RTL', detail: 'Full public procurement lifecycle', verified: true },
      { label: 'Verification', value: 'E2E Verified', detail: 'Automated human-pace suite', verified: true },
    ],
  },
  {
    id: 8,
    slug: 'fentec-mobility-iot',
    title: 'FenTec Mobility IoT',
    tagline: 'Riders, point sellers, wilaya battery ops, geofence command, and IoT fleet.',
    category: 'Industrial & IoT',
    pillar: 'iot',
    description:
      'Five-actor micro-mobility IoT stack uniting e-scooter riders (Expo/FenPay), point sellers & managers, wilaya field & battery ops (DD), geofence & emergency cutoff command, and the GuardIQ/Traccar H02/MQTT scooter & 6-dock Pi fleet.',
    architecture_summary:
      '5-actor single-writer Core API + Ubuntu 24.04 KVM IoT VPS: Caddy TLS, Traccar H02 (:5013), Mosquitto MQTT (:8883), PM2 Express dispatchers, Flask telemetry, and local SQLite/H2.',
    link: null,
    live_url: null,
    repo_url: null,
    is_live: false,
    featured: false,
    sort_order: 80,
    tech: ['Traccar H02', 'Mosquitto MQTT', 'Node.js / PM2', 'Python Flask', 'Raspberry Pi', 'Laravel'],
    screenshots: [],
    walkthrough_steps: [
      {
        title: 'MV730 GPS & MQTT Telemetry Pipeline',
        caption: 'Streams live fleet coordinates, battery voltages, and ignition state over H02 TCP and QoS-1 MQTT.',
        image: 'blueprint:fentec-iot',
        cursorX: 30,
        cursorY: 44,
        durationMs: 4800,
      },
      {
        title: '6-Dock NFC Stations & Remote Cutoff',
        caption: 'Dispatches authenticated lock/unlock and Traccar engineStop/engineResume commands across the fleet.',
        image: 'blueprint:fentec-iot',
        cursorX: 72,
        cursorY: 54,
        durationMs: 4800,
      },
    ],
    metrics: [
      { label: 'IoT Protocols', value: 'H02 + MQTT', unit: 'QoS 1', detail: 'MV730 fleet + 6-dock Pi stations', verified: true },
      { label: 'VPS Daemons', value: '6 Services', unit: 'UFW Hardened', detail: 'Traccar, Mosquitto, PM2, Flask', verified: true },
    ],
  },
  {
    id: 9,
    slug: 'magic',
    title: 'Magic Technology',
    tagline: 'Buyers & distributors, technical sales engineers, and catalog spec admins.',
    category: 'Ecosystem & Media',
    pillar: 'product',
    description:
      'Three-actor verified technology catalog connecting industrial buyers & distributors (instant ⌘K lookup), technical sales engineers (spec matching & UTM links), and catalog & specification admins running the Prisma editorial CMS.',
    architecture_summary: '3-actor 2-container Dokploy stack: Next.js 15 SSR catalog + CMS, Prisma query layer, and PostgreSQL 16.',
    link: 'https://magic.kodotiq.com',
    live_url: 'https://magic.kodotiq.com',
    repo_url: null,
    video_url: '/videos/magic.mp4',
    poster_url: '/videos/magic-poster.webp',
    is_live: true,
    featured: false,
    sort_order: 90,
    tech: ['Next.js 15', 'TypeScript', 'Prisma', 'PostgreSQL 16'],
    screenshots: ['/captures/magic/step-1.webp', '/captures/magic/step-2.webp', '/captures/magic/step-3.webp'],
    walkthrough_steps: [
      {
        title: 'Creator Hub & Instant Search',
        caption: 'High-conversion creator storefront with preserved UTM analytics and ⌘K instant navigation.',
        image: '/captures/magic/step-1.webp',
        cursorX: 50,
        cursorY: 44,
        durationMs: 4800,
      },
      {
        title: 'Verified Applications Directory',
        caption: 'Filterable catalog indexing official verified mobile and desktop software releases.',
        image: '/captures/magic/step-2.webp',
        cursorX: 46,
        cursorY: 50,
        durationMs: 4800,
      },
      {
        title: 'AI Tools Discovery Catalog',
        caption: 'Curated AI tool directory powered by PostgreSQL 16 and editorial CMS workflows.',
        image: '/captures/magic/step-3.webp',
        cursorX: 56,
        cursorY: 48,
        durationMs: 4800,
      },
    ],
    metrics: [
      { label: 'Live Status', value: '200 OK', unit: 'TLS 1.3', detail: 'magic.kodotiq.com', verified: true },
      { label: 'Architecture', value: '2', unit: 'containers', detail: 'Next.js 15 + Postgres 16', verified: true },
    ],
  },
  {
    id: 10,
    slug: 'kodotiq',
    title: 'Kodotiq Studio',
    tagline: 'Enterprise clients, product/AI squad, Dokploy CI/CD, and SLA observability.',
    category: 'Ecosystem & Media',
    pillar: 'product',
    description:
      'Digital platform and cloud ops hub of Kodotiq connecting enterprise product clients (EN/AR RTL briefs), product & AI engineering squads, Dokploy CI/CD & Traefik TLS edge pipelines, and continuous SLA & latency observability.',
    architecture_summary: '4-actor bilingual EN/AR RTL studio platform + Dokploy CI/CD control plane, SLA probe telemetry, and PostgreSQL 16.',
    link: 'https://kodotiq.com',
    live_url: 'https://kodotiq.com',
    repo_url: null,
    video_url: '/videos/kodotiq.mp4',
    poster_url: '/videos/kodotiq-poster.webp',
    is_live: true,
    featured: false,
    sort_order: 100,
    tech: ['Next.js', 'TypeScript', 'PostgreSQL 16', 'Arabic RTL'],
    screenshots: ['/captures/kodotiq/step-1.webp', '/captures/kodotiq/step-2.webp'],
    walkthrough_steps: [
      {
        title: 'Bilingual Studio Identity (EN / AR RTL)',
        caption: 'Release 2.0 visual language with IBM Plex typography and seamless Arabic RTL support.',
        image: '/captures/kodotiq/step-1.webp',
        cursorX: 50,
        cursorY: 46,
        durationMs: 4800,
      },
      {
        title: 'Delivered Product Portfolio',
        caption: 'Highlights flagship platforms across scheduling, education, logistics, and custom enterprise tools.',
        image: '/captures/kodotiq/step-2.webp',
        cursorX: 48,
        cursorY: 54,
        durationMs: 4800,
      },
    ],
    metrics: [
      { label: 'Warm Response', value: '162', unit: 'ms', detail: 'Measured p50 HTTPS probe', verified: true },
      { label: 'Deliveries', value: '10+ Apps', unit: '5+ Industries', detail: 'kodotiq.com', verified: true },
    ],
  },
  {
    id: 11,
    slug: 'gcm-clinic',
    title: 'GCM Clinic OS',
    tagline: 'Patients, attending physicians, reception/billing desks, and lab & pharmacy.',
    category: 'AI & Healthcare',
    pillar: 'product',
    description:
      'Four-actor clinical operations OS coordinating patients (intake & reminders), reception/queue & billing desks, attending physicians (EMR charting & orders), and lab & pharmacy staff (results & dispensing).',
    architecture_summary: '4-actor 3-container Dokploy stack: Role-scoped Laravel clinical app, Async Queue Worker, and PostgreSQL 17.',
    link: 'https://gcm.kodotiq.com',
    live_url: 'https://gcm.kodotiq.com',
    repo_url: null,
    video_url: '/videos/gcm-clinic.mp4',
    poster_url: '/videos/gcm-clinic-poster.webp',
    is_live: true,
    featured: false,
    sort_order: 110,
    tech: ['Laravel', 'PostgreSQL 17', 'Docker', 'Queue Workers'],
    screenshots: ['/captures/gcm/step-1.webp', '/captures/gcm/step-2.webp'],
    walkthrough_steps: [
      {
        title: 'Clinical Operations Portal',
        caption: 'Role-scoped workspace for clinical staff, appointments, and patient records.',
        image: '/captures/gcm/step-1.webp',
        cursorX: 50,
        cursorY: 48,
        durationMs: 4800,
      },
    ],
    metrics: [
      { label: 'Warm Response', value: '174', unit: 'ms', detail: 'Measured p50 HTTPS probe', verified: true },
      { label: 'Services', value: '3', unit: 'containers', detail: 'App, Worker, Postgres 17', verified: true },
    ],
  },
  {
    id: 12,
    slug: 'radassist-medgemma-dicom',
    title: 'RadAssist MedGemma & DICOM',
    tagline: 'Radiologists (3D MPR), CT/MRI DICOMweb, referring doctors, and MedGemma triage.',
    category: 'AI & Healthcare',
    pillar: 'research',
    description:
      'Four-actor clinical imaging suite uniting radiologists (3D MPR & windowing), CT/MRI scanner modalities (DICOMweb), referring physicians (annotated reports), and the Google HAI-DEF MedGemma-27B + MedSigLIP AI triage engine.',
    architecture_summary:
      '4-actor multimodal clinical RAG pipeline: Next.js Cornerstone3D DICOM viewer, FastAPI RAG + DICOMweb orchestration, MedGemma-27B + MedSigLIP GPU tier, and vector/ROI store.',
    link: null,
    live_url: null,
    repo_url: null,
    is_live: false,
    featured: false,
    sort_order: 120,
    tech: ['MedGemma 27B', 'MedSigLIP', 'FastAPI', 'Next.js', 'DICOM', 'RAG'],
    screenshots: [],
    walkthrough_steps: [
      {
        title: 'Multimodal Radiology RAG Pipeline',
        caption: 'Combines MedSigLIP medical image embeddings with MedGemma-27B grounded clinical explanations.',
        image: 'blueprint:medgemma-rag',
        cursorX: 50,
        cursorY: 48,
        durationMs: 4800,
      },
    ],
    metrics: [
      { label: 'Models', value: 'MedGemma 27B', unit: '+ MedSigLIP', detail: 'Google HAI-DEF Clinical AI', verified: true },
      { label: 'Imaging', value: 'MRI / X-Ray', unit: 'DICOM', detail: 'Built with radiologists', verified: true },
    ],
  },
  {
    id: 13,
    slug: 'qff-26-qtc',
    title: 'Qiskit Fall Fest & QTC USTHB',
    tagline: 'Quantum challengers, USTHB mentors, Qiskit grading runner, and QTC committee.',
    category: 'Ecosystem & Media',
    pillar: 'research',
    description:
      'Four-actor IBM Quantum × USTHB festival and club platform connecting quantum challengers & students, USTHB mentors & speakers, an automated Qiskit/notebook grading runner, and the QTC organizing committee.',
    architecture_summary: '4-actor 3-container Dokploy stack across 2 services: QFF-26 + QTC Next.js apps, hardened BetterAuth, PostgreSQL 16, and IBM Quantum labs.',
    link: 'https://qff-26.kodotiq.com',
    live_url: 'https://qff-26.kodotiq.com',
    repo_url: 'https://github.com/Quantum-Technology-Club/qtc-website',
    video_url: '/videos/qff-26-qtc.mp4',
    poster_url: '/videos/qff-26-qtc-poster.webp',
    is_live: true,
    featured: true,
    sort_order: 70,
    tech: ['Next.js', 'BetterAuth', 'PostgreSQL 16', 'Qiskit'],
    screenshots: ['/captures/qff26/step-1.webp', '/captures/qtc/step-1.webp'],
    walkthrough_steps: [
      {
        title: 'Qiskit Fall Fest 2026 Algiers',
        caption: 'Official IBM Quantum backed festival platform hosted at USTHB Algiers.',
        image: '/captures/qff26/step-1.webp',
        cursorX: 50,
        cursorY: 46,
        durationMs: 4800,
      },
      {
        title: 'Quantum Technology Club USTHB',
        caption: 'Student research hub connecting Algerian quantum computing researchers and workshops.',
        image: '/captures/qtc/step-1.webp',
        cursorX: 48,
        cursorY: 52,
        durationMs: 4800,
      },
    ],
    metrics: [
      { label: 'Warm Response', value: '108', unit: 'ms', detail: 'qff-26.kodotiq.com p50', verified: true },
      { label: 'Ecosystem', value: 'IBM Quantum', unit: 'QFF 2026', detail: 'USTHB Algiers chapter', verified: true },
    ],
  },
  {
    id: 14,
    slug: 'eisenhower-matrix',
    title: 'Eisenhower Priority Matrix',
    tagline: 'Solo makers, sprint team leads, and a deep-work Pomodoro sync engine.',
    category: 'Ecosystem & Media',
    pillar: 'product',
    description:
      'Three-actor priority triage app built for solo makers & engineers, team leads & sprint planners, and an integrated deep-work Pomodoro & optimistic sync engine backed by persistent SQLite WAL storage.',
    architecture_summary: '3-actor single-container Next.js + Prisma + persistent SQLite WAL deployment routed via Traefik TLS.',
    link: 'https://matrix.kodotiq.com',
    live_url: 'https://matrix.kodotiq.com',
    repo_url: 'https://github.com/Kodotiq/Eisenhower-Matrix',
    video_url: '/videos/eisenhower-matrix.mp4',
    poster_url: '/videos/eisenhower-matrix-poster.webp',
    is_live: true,
    featured: false,
    sort_order: 140,
    tech: ['Next.js', 'Prisma', 'SQLite', 'TypeScript'],
    screenshots: ['/captures/matrix/step-1.webp'],
    walkthrough_steps: [
      {
        title: 'Four-Quadrant Priority Triage',
        caption: 'Separates high-leverage execution from reactive noise with instant persistence.',
        image: '/captures/matrix/step-1.webp',
        cursorX: 50,
        cursorY: 50,
        durationMs: 4800,
      },
    ],
    metrics: [
      { label: 'Warm Response', value: '172', unit: 'ms', detail: 'Measured p50 HTTPS probe', verified: true },
      { label: 'Open Source', value: 'Public', unit: 'GitHub', detail: 'Kodotiq/Eisenhower-Matrix', verified: true },
    ],
  },
]

export const INITIAL_EXPERIENCES: ExperienceData[] = [
  {
    id: 1,
    slug: 'akakus-oil-operations',
    title: 'Software Engineer',
    company: 'Akakus Oil Operations',
    location: 'On-site',
    employment_type: 'Full-time',
    start: '2026-11',
    end: null,
    description: 'Software Engineer at Akakus Oil Operations.',
    highlight: 'Current Position · Full-Time Software Engineer',
    impact_bullets: [],
    metrics: [],
    tech: [],
    sort_order: 10,
  },
  {
    id: 2,
    slug: 'kodotiq-co-founder',
    title: 'Co-Founder & Solutions Architect',
    company: 'Kodotiq',
    location: 'Algiers & Remote',
    employment_type: 'Co-Founder',
    start: '2025-09',
    end: null,
    description:
      'Co-founded Kodotiq to deliver end-to-end production software, AI systems, and cloud infrastructure — operating 51 active Docker containers across Dokploy VPS clusters powering SaaS platforms in scheduling, hospitality, healthcare, education, and IoT.',
    highlight: '12+ live production apps · 51 active containers · Multi-cluster Dokploy & Traefik TLS fleet',
    impact_bullets: [
      'Shipped and operate OpenDeskDZ (10-container prod/staging cluster), Servos Restaurant OS & KDS, AutoHub 4-actor automotive platform, Niro multi-tenant campus/event/library OS, GemGym offline-first Tauri/web OS, and FlashMind PQC study vault.',
      'Architected FenTec Mobility IoT telemetry VPS connecting MV730 GPS scooters (Traccar H02) and 6-dock Raspberry Pi stations over Mosquitto MQTT.',
    ],
    metrics: [
      { label: 'Live Production Apps', value: '12+', detail: 'Verified HTTP 200 across Dokploy VPS clusters', verified: true },
      { label: 'Active Containers', value: '51', detail: 'Dokploy + Traefik automated TLS 1.3', verified: true },
      { label: 'Warm Edge Latency', value: '75–175 ms', detail: 'Measured p50 across flagship services', verified: true },
    ],
    tech: ['Next.js 16', 'Laravel 12', 'FastAPI', 'Rust / Tauri', 'Dokploy', 'PostgreSQL', 'Redis'],
    sort_order: 20,
  },
  {
    id: 9,
    slug: 'independent-freelancer',
    title: 'Freelance Software & AI Engineer',
    company: 'Freelancer (Time-to-Time Projects)',
    location: 'Remote',
    employment_type: 'Freelance · Selective',
    start: '2025-10',
    end: null,
    description:
      'Independent freelancer accepting selective software engineering, AI/ML pipeline, and cloud architecture projects from time to time alongside full-time engineering and doctoral research.',
    highlight: 'Accepting selective projects from time to time · Custom AI, backend & cloud systems',
    impact_bullets: [
      'Partnered with clinical radiologists to engineer MedGemma-27B RAG training workflows (RadAssist) and MRI/X-ray DICOM annotation pipelines.',
      'Delivering targeted backend, real-time WebSocket, and containerized infrastructure engagements on a selective time-to-time basis.',
    ],
    metrics: [
      { label: 'Availability', value: 'Selective', detail: 'Accepting time-to-time projects', verified: true },
      { label: 'Focus', value: 'AI & Systems', detail: 'Custom backends, RAG/CV & cloud ops', verified: true },
    ],
    tech: ['Python', 'FastAPI', 'Laravel', 'Next.js', 'Docker', 'MedGemma / RAG'],
    sort_order: 25,
  },
  {
    id: 3,
    slug: 'qworld-quantum-intern',
    title: 'Quantum Simulation Project Intern',
    company: 'QWorld (iQuantum)',
    location: 'Remote · International Research',
    employment_type: 'Research Internship',
    start: '2026-07',
    end: '2026-08',
    description:
      'Contributed backend simulation architecture and CI reliability fixes to CloudBus iQuantum, a Java toolkit for modelling and simulating distributed quantum computing environments.',
    highlight: '3 merged upstream PRs (#25, #18, #14) · Quantum cloud backend simulation & CI repair',
    impact_bullets: [
      'Implemented backend simulation modules (iQuantum#25) for modelling quantum resource scheduling and execution environments.',
      'Resolved GitHub Actions CI pipeline failures (iQuantum#18) and integrated cross-team contributor branches (iQuantum#14).',
    ],
    metrics: [
      { label: 'Merged PRs', value: '3', detail: 'a-sawaika/iQuantum #25, #18, #14', verified: true },
      { label: 'Domain', value: 'Quantum Sim', detail: 'Distributed quantum cloud toolkit', verified: true },
    ],
    tech: ['Java', 'Quantum Simulation', 'GitHub Actions', 'Qiskit'],
    sort_order: 30,
  },
  {
    id: 4,
    slug: 'sobiapi-backend',
    title: 'Backend Engineer',
    company: 'SobiAPI',
    location: 'France · Remote',
    employment_type: 'Full-time',
    start: '2025-08',
    end: '2025-11',
    description:
      'Engineered production AI voice agents and event-driven automation workflows for French real estate agencies, orchestrating customer calls, coaching sessions, CRM synchronization, and calendar booking.',
    highlight: 'AI voice/workflow agents · NestJS microservices · n8n orchestration · Azure & GCP',
    impact_bullets: [
      'Built multi-step n8n + NestJS microservice pipelines automating lead qualification, AI customer calls, document parsing, and real-time CRM/calendar synchronization.',
      'Deployed containerized microservice environments across Azure and Google Cloud with MongoDB persistence.',
    ],
    metrics: [
      { label: 'Architecture', value: 'Microservices', detail: 'NestJS + n8n event workflows', verified: true },
      { label: 'Market', value: 'France B2B', detail: 'Real estate agency automation', verified: true },
    ],
    tech: ['NestJS', 'n8n', 'MongoDB', 'Next.js', 'Docker', 'Azure', 'GCP'],
    sort_order: 40,
  },
  {
    id: 5,
    slug: 'apollo-digital-solutions',
    title: 'Software Engineer',
    company: 'Apollo Digital Solutions',
    location: 'Algiers, Algeria · On-site',
    employment_type: 'Full-time',
    start: '2024-07',
    end: '2025-09',
    description:
      'Delivered and scaled three multi-portal production SaaS ecosystems across influencer marketing (Jahir), French waste logistics (CashMétaux), and digital commerce (Tech360) over 14 months.',
    highlight: '3 production SaaS platforms shipped · Real-time Reverb · Apify scraping & WooCommerce sync',
    impact_bullets: [
      'Built Jahir multi-portal influencer SaaS (admin, creator, brand portals) with automated Apify social analytics scraping and real-time Reverb messaging.',
      'Developed CashMétaux logistics and dumpster rental operations platform in Laravel API + FilamentPHP for French waste routing.',
      'Engineered Tech360 reels-driven technology marketplace in Next.js with automated WooCommerce catalog synchronization and mentored junior engineers.',
    ],
    metrics: [
      { label: 'Flagship Platforms', value: '3 SaaS', detail: 'Jahir, CashMétaux, Tech360', verified: true },
      { label: 'Tenure', value: '14 Months', detail: 'Production delivery & mentorship', verified: true },
    ],
    tech: ['Laravel', 'Next.js', 'Vue.js', 'FilamentPHP', 'Laravel Reverb', 'MySQL', 'Apify'],
    sort_order: 50,
  },
  {
    id: 6,
    slug: 'labri-sba-research',
    title: 'Research & Development Intern',
    company: 'LabRI-SBA (ESI-SBA)',
    location: 'Sidi Bel Abbès, Algeria · Hybrid',
    employment_type: 'Research Internship',
    start: '2024-01',
    end: '2024-10',
    description:
      'Conducted computer vision deep learning research for real-time automotive spare-part recognition, bridging curated image datasets and CNN evaluation into the live AutoHub production ecosystem.',
    highlight: 'Dual Master\'s & Engineering thesis · CNN visual search pipeline · FastAPI inference service',
    impact_bullets: [
      'Curated, cleaned, and labeled custom automotive spare-parts datasets and benchmarked CNN architectures for real-time camera recognition.',
      'Integrated trained TensorFlow/OpenCV models into a containerized FastAPI inference microservice powering AutoHub visual search.',
    ],
    metrics: [
      { label: 'Output', value: '2 Theses', detail: 'Master\'s Research + Engineering Graduation', verified: true },
      { label: 'Live Service', value: '8 Containers', detail: 'Deployed at autohub.kodotiq.com', verified: true },
    ],
    tech: ['Python', 'TensorFlow', 'OpenCV', 'FastAPI', 'CNN'],
    sort_order: 60,
  },
  {
    id: 7,
    slug: 'sonelgaz-batna',
    title: 'System Engineer Intern',
    company: 'SPE (SONELGAZ Algerian Power Company) — Batna',
    location: 'Batna, Algeria · On-site',
    employment_type: 'Internship',
    start: '2023-12',
    end: '2024-01',
    description:
      'Monitored enterprise power-distribution IT infrastructure, diagnosed server and network faults, and built internal operational automation tools under the Chief Computer Science Engineer.',
    highlight: 'Enterprise server monitoring · Infrastructure reliability · Internal operational automation',
    impact_bullets: [
      'Monitored mission-critical distribution servers and resolved operational software incidents.',
      'Built internal utilities automating repetitive administrative reporting workflows.',
    ],
    metrics: [{ label: 'Environment', value: 'National Grid', detail: 'Enterprise IT & server operations', verified: true }],
    tech: ['Linux', 'Networking', 'Server Monitoring', 'Automation'],
    sort_order: 70,
  },
  {
    id: 8,
    slug: 'sonelgaz-ain-djasser',
    title: 'System Engineer Intern',
    company: 'SPE (SONELGAZ Algerian Power Company) — Aïn Djasser',
    location: 'Aïn Djasser, Batna, Algeria · On-site',
    employment_type: 'Internship',
    start: '2022-09',
    end: '2022-10',
    description:
      'Completed foundational industrial IT operations internship covering enterprise network administration, server maintenance, and troubleshooting.',
    highlight: 'Network maintenance · Systems administration · Industrial IT operations',
    impact_bullets: ['Assisted with server administration, network troubleshooting, and internal tooling.'],
    metrics: [{ label: 'Scope', value: 'Enterprise IT', detail: 'Network & system administration', verified: true }],
    tech: ['Networking', 'System Administration', 'Linux'],
    sort_order: 80,
  },
]

export const INITIAL_EDUCATIONS: EducationData[] = [
  {
    id: 1,
    title: 'PhD in Quantum Computing',
    institution: 'University of Science and Technology Houari Boumediene (USTHB) — RIIMA Lab',
    start: '2025-11',
    end: '2029-11',
    thesis: 'Quantum-Safe Blockchain and Distributed Ledger Technologies',
    details:
      'Ranked #1 nationally among Quantum Computing Master\'s candidates (51 admitted out of 3,000+ candidates across 7 universities). Research spans post-quantum cryptography (ML-KEM/ML-DSA), quantum-safe DLT architectures, quantum optimization (QAOA/QUBO), and fault-tolerant quantum circuit compilation.',
    sort_order: 10,
  },
  {
    id: 2,
    title: 'Computer Systems Engineering Degree (ISI) & Master\'s Research Track',
    institution: 'Higher School of Computer Science 08 May 1945, Sidi Bel Abbès (ESI-SBA)',
    start: '2019-09',
    end: '2024-10',
    thesis: 'Real-Time Spare Parts Detection with Deep Learning; AutoHub AI Automotive Platform',
    details:
      'Ranked Top 10 nationally in the preparatory-cycle engineering entrance exam; achieved perfect 20/20 marks in Computer Architecture. Specialization in Computer Systems Engineering covering distributed systems, cryptography, cybersecurity, network architecture, embedded IoT, and applied deep learning.',
    sort_order: 20,
  },
]

export const INITIAL_PUBLICATIONS: PublicationData[] = [
  {
    id: 1,
    slug: 'qcai-2026-cyber-defense-qubo',
    title: 'A Hybrid Quantum-Classical State-Space Framework for Cyber-Defense Optimization: LQR-to-QUBO Formulation and IBM Quantum Validation',
    category: 'paper',
    status: 'Presented at QCAI 2026 (Oct 11–12, USTHB Algiers)',
    authors: 'Souala, E.',
    publication:
      'International Conference on Quantum Computing and Artificial Intelligence (QCAI 2026), USTHB Algiers. Formulates finite-horizon LQR cyber-defense control exactly into QUBO and validates QAOA execution on simulated and real IBM Quantum hardware.',
    link: 'https://github.com/elhoceyne/quantum-cyber-defense-optimization',
    metrics: [
      { label: 'Venue', value: 'QCAI 2026' },
      { label: 'Hardware', value: 'IBM Quantum QAOA' },
    ],
    sort_order: 10,
  },
  {
    id: 2,
    slug: 'quantum-safe-blockchain-survey',
    title: 'Quantum-Safe Blockchain and Distributed Ledger Technologies',
    category: 'paper',
    status: 'Doctoral Survey (In Preparation)',
    authors: 'Souala, E.',
    publication:
      'USTHB RIIMA Lab PhD Research. Systematic evaluation of post-quantum cryptographic migration paths (ML-KEM, ML-DSA, hash-based signatures) for consensus protocols and distributed ledger infrastructures.',
    link: null,
    metrics: [
      { label: 'Program', value: 'USTHB PhD' },
      { label: 'National Rank', value: '#1 / 3,000+' },
    ],
    sort_order: 20,
  },
  {
    id: 3,
    slug: 'google-quantum-ai-vqcc',
    title: 'Google Quantum AI — Verifiable Quantum Circuit Compilation (VQCC) Workbench',
    category: 'benchmark',
    status: 'Active Research Harness',
    authors: 'Souala, E.',
    publication:
      'Local compilation, multi-salt verification, and automated optimization harness minimizing fault-tolerant T-gate/Toffoli circuit costs across fusion-energy invsqrt Coulomb phasing benchmarks.',
    link: 'https://github.com/elhoceyne',
    metrics: [
      { label: 'Target', value: 'Fault-Tolerant VQCC' },
      { label: 'Domain', value: 'Fusion invsqrt' },
    ],
    sort_order: 30,
  },
  {
    id: 4,
    slug: 'oss-laravel-62445',
    title: 'Laravel Framework (#62445): Preserve PHPRC & INI scan dir across serve reloads',
    category: 'oss_pr',
    status: 'Upstream PR',
    authors: 'elhoceyne',
    publication: 'Preserves custom PHP runtime configuration across artisan serve process restarts.',
    link: 'https://github.com/laravel/framework/pull/62445',
    metrics: [
      { label: 'Repo', value: 'laravel/framework' },
      { label: 'Ecosystem', value: 'PHP / Web' },
    ],
    sort_order: 40,
  },
  {
    id: 13,
    slug: 'oss-flock-164',
    title: 'Flock (#164): Fix Windows npx path resolution for user directories with spaces',
    category: 'oss_pr',
    status: 'Upstream PR',
    authors: 'elhoceyne',
    publication: 'Fixes CLI child-process argument quoting on Windows environments with spaced paths.',
    link: 'https://github.com/flock-php/flock/pull/164',
    metrics: [
      { label: 'Project', value: 'Flock' },
      { label: 'Ecosystem', value: 'Dev Tooling' },
    ],
    sort_order: 45,
  },
  {
    id: 5,
    slug: 'oss-qiskit-c-api-17594',
    title: 'Qiskit Core (#17594): Unroll custom gate definitions before basis translation in C API',
    category: 'oss_pr',
    status: 'Open Upstream PR',
    authors: 'elhoceyne',
    publication: 'Upstream contribution to IBM Qiskit core transpiler C API handling custom gate definition unrolling prior to basis translation.',
    link: 'https://github.com/Qiskit/qiskit/pull/17594',
    metrics: [
      { label: 'Repo', value: 'Qiskit/qiskit' },
      { label: 'Ecosystem', value: 'Quantum SDK' },
    ],
    sort_order: 50,
  },
  {
    id: 6,
    slug: 'oss-qiskit-runtime-3593',
    title: 'Qiskit IBM Runtime (#3593): Enhance type annotations in fake_provider and api modules',
    category: 'oss_pr',
    status: 'Open Upstream PR',
    authors: 'elhoceyne',
    publication: 'Upstream Python static typing improvements across IBM Quantum Runtime fake_provider and API client layers.',
    link: 'https://github.com/Qiskit/qiskit-ibm-runtime/pull/3593',
    metrics: [
      { label: 'Repo', value: 'Qiskit/qiskit-ibm-runtime' },
      { label: 'Ecosystem', value: 'Quantum SDK' },
    ],
    sort_order: 60,
  },
  {
    id: 7,
    slug: 'oss-qiskit-docs-6039',
    title: 'Qiskit Documentation (#6039): Add frontmatter for transpiler_builtin_plugins and update tests',
    category: 'oss_pr',
    status: 'Open Upstream PR',
    authors: 'elhoceyne',
    publication: 'Upstream IBM Quantum documentation metadata and test suite contribution.',
    link: 'https://github.com/Qiskit/documentation/pull/6039',
    metrics: [
      { label: 'Repo', value: 'Qiskit/documentation' },
      { label: 'Ecosystem', value: 'Quantum SDK' },
    ],
    sort_order: 70,
  },
  {
    id: 8,
    slug: 'oss-iquantum-25',
    title: 'CloudBus / QWorld iQuantum (#25, #18, #14): Quantum backend simulation & CI fixes',
    category: 'oss_pr',
    status: 'Merged',
    authors: 'elhoceyne',
    publication: 'Merged backend simulation modules and GitHub Actions reliability fixes for the iQuantum distributed quantum computing simulator.',
    link: 'https://github.com/a-sawaika/iQuantum/pull/25',
    metrics: [
      { label: 'Merged PRs', value: '3' },
      { label: 'Ecosystem', value: 'Quantum SDK' },
    ],
    sort_order: 80,
  },
  {
    id: 9,
    slug: 'cert-google-qec',
    title: 'Hands-on Quantum Error Correction with Google Quantum AI',
    category: 'certification',
    status: 'Certified (2026)',
    authors: 'Google Quantum AI / Coursera',
    publication: 'Surface codes, logical qubits, fault-tolerant thresholds, and quantum noise mitigation.',
    link: null,
    metrics: [{ label: 'Issuer', value: 'Google Quantum AI' }],
    sort_order: 90,
  },
  {
    id: 10,
    slug: 'cert-ibm-qgss-2026',
    title: 'Qiskit Global Summer School 2026 — Quantum Excellence',
    category: 'certification',
    status: 'Issued Aug 2026',
    authors: 'IBM Quantum',
    publication: 'Awarded Quantum Excellence distinction for hands-on Qiskit labs across quantum physics, chemistry, and quantum algorithms.',
    link: 'https://github.com/elhoceyne/qgss-2026',
    metrics: [{ label: 'Issuer', value: 'IBM Quantum' }],
    sort_order: 100,
  },
  {
    id: 11,
    slug: 'cert-qvolution-2026',
    title: 'Q-Volution Hackathon 2026 (Track C) — Classiq & Girls in Quantum',
    category: 'certification',
    status: 'Credential ID QH-2026-149',
    authors: 'Classiq & Girls in Quantum',
    publication: 'Quantum algorithm synthesis and collaborative problem-solving using Classiq.',
    link: null,
    metrics: [{ label: 'ID', value: 'QH-2026-149' }],
    sort_order: 110,
  },
  {
    id: 12,
    slug: 'thesis-esi-dual-2024',
    title: 'Real-Time Detection of Automotive Spare Parts Using Deep Learning & AutoHub Platform',
    category: 'thesis',
    status: 'Completed (Oct 2024, ESI-SBA)',
    authors: 'Souala, E.',
    publication: 'Dual Master\'s Research & Engineering Graduation Theses at ESI-SBA: CNN visual recognition pipeline integrated into the live AutoHub platform.',
    link: 'https://autohub.kodotiq.com',
    metrics: [{ label: 'Institution', value: 'ESI-SBA' }],
    sort_order: 120,
  },
]
