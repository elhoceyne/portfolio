import * as THREE from 'three'

export type DistrictId =
  | 'work'
  | 'benchmarks'
  | 'career'
  | 'open-source'
  | 'research'
  | 'education'
  | 'garden'

export type GardenSectionId = 'cafeteria' | 'sakura-koi' | 'fireside' | 'conservatory'
export type CameraMode = 'pan' | 'orbit' | 'walk'
export type HatId = 'visor' | 'hardhat' | 'gradcap' | 'halo' | 'crown'

export interface CameraPreset {
  target: [number, number, number]
  yaw: number
  pitch: number
  distance: number
}

export interface LandmarkMeta {
  id: string
  district: DistrictId
  label: string
  pinLabel?: string
  subtitle: string
  projectSlug?: string
  gardenSection?: GardenSectionId
  position: [number, number, number]
  pinHeight: number
  accent: string
  camera: CameraPreset
}

export interface GardenSeat {
  id: string
  section: GardenSectionId
  label: string
  x: number
  seatY: number
  z: number
  standX: number
  standZ: number
  rotY: number
  holdsCup: boolean
}

export interface WalkableIslandDeck {
  id: string
  island: 1 | 2 | 3 | 4 | 5 | 6
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  y: number
}

export type BridgeStyle =
  | 'bosphorus'
  | 'golden-gate'
  | 'dragon'
  | 'cable-stayed'
  | 'arch'
  | 'city'
  | 'moon'
  | 'cedar'

export interface WalkableBridge {
  id: string
  axis: 'x' | 'z'
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  spanStart: number
  spanEnd: number
  deckY: number
  archPeakY?: number
  rampLen: number
  style: BridgeStyle
  heightFn: (x: number, z: number) => number
}

export interface SolidCollider {
  id: string
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  maxY: number
}

export interface CommunityBlock {
  key: string
  gx: number
  gy: number
  gz: number
  color: string
  ownerId: string
}

export const VALID_DISTRICTS: readonly DistrictId[] = [
  'work',
  'benchmarks',
  'career',
  'open-source',
  'research',
  'education',
  'garden',
] as const

export const BUILD_PAD_CENTER: [number, number] = [14, -4]
export const BUILD_BLOCK_UNIT = 0.35
export const BUILD_PAD_TOP_Y = 0.1
export const AVATAR_RADIUS = 0.36
export const SPAWN_POINT: [number, number, number] = [0, 0, 6]
export const GARDEN_SHIFT_X = 38

// Exact integer multiples of VOXEL_UNIT (0.24) for zero-drift cluster spacing & 78m–87m monumental bridges
export const WEST_SHIFT_X = -55.2 // -230 * 0.24
export const SOUTH_SHIFT_Z = 52.8 // +220 * 0.24
export const GARDEN_EXTRA_X = 52.8 // +220 * 0.24 (Garden x: 72..130 -> 124.8..182.8)
export const OSS_SHIFT_X = 18.0 // +75 * 0.24 (OSS x: 54..80 -> 72..98)

export function getOrigClusterShift(origX: number, origZ: number): [number, number] {
  if (origX >= 52 && origZ <= -33) return [OSS_SHIFT_X, 0]
  if (origX >= 68 && origZ > -38) return [GARDEN_EXTRA_X, 0]
  if (origX <= -60 && origZ <= 28) return [WEST_SHIFT_X, 0]
  if (origX <= -48 && origZ >= 42) return [WEST_SHIFT_X, SOUTH_SHIFT_Z]
  if (origX > -48 && origZ >= 42) return [0, SOUTH_SHIFT_Z]
  return [0, 0]
}

export function remapOrigXZ(origX: number, origZ: number): [number, number] {
  const [dx, dz] = getOrigClusterShift(origX, origZ)
  return [Number((origX + dx).toFixed(3)), Number((origZ + dz).toFixed(3))]
}

function remapCameraPreset(cam: CameraPreset): CameraPreset {
  const [tx, tz] = remapOrigXZ(cam.target[0], cam.target[2])
  return { ...cam, target: [tx, cam.target[1], tz] }
}

export const OVERVIEW_CAMERA: CameraPreset = {
  target: [-22, 7.5, 8],
  yaw: 0.38,
  pitch: 0.43,
  distance: 168,
}

export const DISTRICT_CAMERAS: Record<DistrictId, CameraPreset> = {
  work: remapCameraPreset({ target: [-98, 7.5, -14], yaw: 0.52, pitch: 0.46, distance: 66 }),
  benchmarks: remapCameraPreset({ target: [-6, 13.0, -40], yaw: 0.48, pitch: 0.38, distance: 52 }),
  career: remapCameraPreset({ target: [28, 7.5, -4], yaw: 0.58, pitch: 0.44, distance: 28 }),
  'open-source': remapCameraPreset({ target: [66, 5.0, -50], yaw: 0.52, pitch: 0.44, distance: 30 }),
  research: remapCameraPreset({ target: [25, 6.5, -38], yaw: 0.55, pitch: 0.42, distance: 30 }),
  education: remapCameraPreset({ target: [-66, 4.5, 66], yaw: 0.48, pitch: 0.45, distance: 26 }),
  garden: remapCameraPreset({ target: [100, 3.6, 2], yaw: 0.48, pitch: 0.5, distance: 54 }),
}

export const GARDEN_SECTION_META: Record<
  GardenSectionId,
  {
    title: string
    subtitle: string
    badge: string
    accent: string
    teleport: [number, number]
    camera: CameraPreset
  }
> = {
  cafeteria: {
    title: 'Open-Air Cafeteria & Espresso Bar',
    subtitle: '24 seats · Barista bar, 4 umbrella café tables & garden sofa booths',
    badge: '24 Seats',
    accent: '#F59E0B',
    teleport: remapOrigXZ(48 + GARDEN_SHIFT_X, -6),
    camera: remapCameraPreset({ target: [48 + GARDEN_SHIFT_X, 2.2, -14], yaw: 0.48, pitch: 0.48, distance: 24 }),
  },
  'sakura-koi': {
    title: 'Sakura Cliff & Koi Moon-Bridge Courtyard',
    subtitle: '8 seats · 8 blooming cherry trees, waterfall cliff, Koi channel & Moon-Bridge',
    badge: '8 Seats',
    accent: '#F472B6',
    teleport: remapOrigXZ(74 + GARDEN_SHIFT_X, -12),
    camera: remapCameraPreset({ target: [76 + GARDEN_SHIFT_X, 2.6, -14], yaw: 0.56, pitch: 0.48, distance: 26 }),
  },
  fireside: {
    title: 'Sunken Fireside & Open-Mic Stage',
    subtitle: '6 seats · Crackling stone firepit, embers & acoustic live stage on Island 4B',
    badge: '6 Seats',
    accent: '#F97316',
    teleport: remapOrigXZ(72 + GARDEN_SHIFT_X, 20),
    camera: remapCameraPreset({ target: [78 + GARDEN_SHIFT_X, 2.0, 20], yaw: 0.5, pitch: 0.48, distance: 23 }),
  },
  conservatory: {
    title: 'Rose Conservatory & Chess Terrace',
    subtitle: '4 seats · Wrought-iron botanical arches, flowerbeds & tea chess tables',
    badge: '4 Seats',
    accent: '#34D399',
    teleport: remapOrigXZ(48 + GARDEN_SHIFT_X, 22),
    camera: remapCameraPreset({ target: [48 + GARDEN_SHIFT_X, 2.2, 28], yaw: 0.46, pitch: 0.48, distance: 22 }),
  },
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

export function isInsideGarden(x: number, z: number): boolean {
  return x >= 71.5 + GARDEN_EXTRA_X && x <= 134 + GARDEN_EXTRA_X && z >= -38 && z <= 40
}

// =========================================================================
// 8-ISLAND ARCHIPELAGO TOPOLOGY (NATURAL MOUNTAIN ISLANDS + 79m–87m MONUMENTAL BRIDGES)
// =========================================================================
const RAW_ISLAND_DECKS: WalkableIslandDeck[] = [
  // --- MAIN ISLAND 1: NORTH-CENTRAL HYPERSCALE CORE, QUANTUM LAB & CENTRAL PLAZA ---
  { id: 'isl1-tech-core', island: 1, minX: -32, maxX: 38, minZ: -60, maxZ: -14, y: 0 },
  { id: 'isl1-north-headland', island: 1, minX: -18, maxX: 24, minZ: -76, maxZ: -60, y: 0 },
  { id: 'isl1-west-anchorage', island: 1, minX: -38, maxX: -32, minZ: -30, maxZ: -6, y: 0 },
  { id: 'isl5-central-plaza', island: 5, minX: -32, maxX: 38, minZ: -14, maxZ: 14, y: 0 },
  { id: 'isl1-east-gateway', island: 5, minX: 38, maxX: 44, minZ: -10, maxZ: 14, y: 0 },

  // --- SUB-ISLAND 1B: NORTH-EAST OPEN-SOURCE FOUNDRY & EDGE RELAY ISLET ---
  { id: 'isl1b-oss', island: 1, minX: 54, maxX: 80, minZ: -64, maxZ: -36, y: 0 },

  // --- MAIN ISLAND 2: WEST METROPOLIS (AUTOHUB, SERVOS, OPENDESK, KODOTIQ, MAGIC, MATRIX, GEMGYM) ---
  { id: 'isl2-core', island: 2, minX: -134, maxX: -66, minZ: -52, maxZ: 22, y: 0 },
  { id: 'isl2-north-marina', island: 2, minX: -120, maxX: -76, minZ: -64, maxZ: -52, y: 0 },
  { id: 'isl2-west-bluff', island: 2, minX: -142, maxX: -134, minZ: -36, maxZ: 8, y: 0 },
  // Sub-Island 2B Northwest Harbor Quay
  { id: 'isl2b-harbor', island: 2, minX: -144, maxX: -124, minZ: -64, maxZ: -44, y: 0 },

  // --- MAIN ISLAND 3 WEST: COMPLETE NIRO SMALL VILLAGE, SGE PALACE & ACADEMIC #1 ---
  { id: 'isl3-west-village', island: 3, minX: -134, maxX: -56, minZ: 48, maxZ: 104, y: 0 },
  { id: 'isl3-lighthouse-cape', island: 3, minX: -98, maxX: -78, minZ: 104, maxZ: 114, y: 0 },
  // Sub-Island 3B: Niro Waterfront Summit & Graduation Amphitheater Islet
  { id: 'isl3b-summit', island: 3, minX: -132, maxX: -108, minZ: 108, maxZ: 124, y: 0 },

  // --- MAIN ISLAND 3 EAST: FENTEC MOBILITY IOT, GCM HOSPITAL + RADASSIST MRI & HARBOR ---
  { id: 'isl3-east-medical-iot', island: 4, minX: -42, maxX: 36, minZ: 48, maxZ: 102, y: 0 },

  // --- ISLANDS 4A & 4B: EASTERN 2-ISLAND HANGOUT GARDEN & VOICE SANCTUARY ---
  { id: 'isl6a-main', island: 6, minX: 72, maxX: 100, minZ: -28, maxZ: 38, y: 0 },
  { id: 'isl6a-roastery-cove', island: 6, minX: 78, maxX: 94, minZ: -36, maxZ: -28, y: 0 },
  { id: 'isl6b-main', island: 6, minX: 106, maxX: 130, minZ: -26, maxZ: 32, y: 0 },
  { id: 'isl6b-sakura-cliff', island: 6, minX: 110, maxX: 126, minZ: -36, maxZ: -26, y: 0 },
]

// Direct world-coordinate expansion decks for the 6 compact Giant Islands (zero cluster shift!)
const WORLD_MACRO_ISLAND_DECKS: WalkableIslandDeck[] = [
  // Giant Island 1 — West Metropolis: Dense Skyscraper CBD, Commercial Shops & Central Park
  { id: 'west-cbd-skyscrapers', island: 2, minX: -276, maxX: -199.2, minZ: -72, maxZ: 18, y: 0 },
  { id: 'west-north-uptown', island: 2, minX: -244, maxX: -128, minZ: -114, maxZ: -64, y: 0 },

  // Giant Island 2A — North-Central Google-Style Hyperscale AI Datacenter Campus
  { id: 'north-google-ai-campus', island: 1, minX: -58, maxX: 42, minZ: -148, maxZ: -76, y: 0 },

  // Giant Island 2B — North-East Smart Manufacturing & Industrial Peninsula
  { id: 'ne-industrial-manufacturing', island: 1, minX: 72, maxX: 152, minZ: -142, maxZ: -36, y: 0 },

  // Giant Island 3 — East National Nature Habitat Reserve, Wildlife Lake & Botanical Parks
  { id: 'east-nature-valley', island: 6, minX: 182.8, maxX: 256, minZ: -64, maxZ: 64, y: 0 },
  { id: 'east-north-woods', island: 6, minX: 134, maxX: 182.8, minZ: -68, maxZ: -36, y: 0 },
  { id: 'east-south-park', island: 6, minX: 134, maxX: 182.8, minZ: 38, maxZ: 68, y: 0 },

  // Giant Island 4A — South-West University Town, Shops & Mediterranean Coastal Park
  { id: 'sw-campus-town-park', island: 3, minX: -254, maxX: -189.2, minZ: 104, maxZ: 184, y: 0 },

  // Giant Island 4B — South-East Biotech Towers, Harbor Logistics & Waterfront Healing Park
  { id: 'se-biotech-harbor', island: 4, minX: 36, maxX: 82, minZ: 104, maxZ: 154.8, y: 0 },
  { id: 'se-waterfront-park', island: 4, minX: -36, maxX: 78, minZ: 154.8, maxZ: 196, y: 0 },
]

export const WALKABLE_ISLAND_DECKS: WalkableIslandDeck[] = [
  ...RAW_ISLAND_DECKS.map((d) => {
    const [dx, dz] = getOrigClusterShift((d.minX + d.maxX) * 0.5, (d.minZ + d.maxZ) * 0.5)
    return {
      ...d,
      minX: Number((d.minX + dx).toFixed(3)),
      maxX: Number((d.maxX + dx).toFixed(3)),
      minZ: Number((d.minZ + dz).toFixed(3)),
      maxZ: Number((d.maxZ + dz).toFixed(3)),
    }
  }),
  ...WORLD_MACRO_ISLAND_DECKS,
]

function makeRampHeightFn(
  axis: 'x' | 'z',
  spanStart: number,
  spanEnd: number,
  deckY: number,
  rampLen: number,
): (x: number, z: number) => number {
  return (x: number, z: number) => {
    const coord = axis === 'x' ? x : z
    const dStart = coord - spanStart
    const dEnd = spanEnd - coord
    if (dStart <= 0 || dEnd <= 0) return 0
    const ramp = Math.min(1, Math.min(dStart, dEnd) / rampLen)
    return deckY * ramp
  }
}

// =========================================================================
// 9 INTER-ISLAND BRIDGES (4 LONG MONUMENTAL 79m–87m BRIDGES + 69m FJORD VIADUCT + 4 CONNECTORS)
// =========================================================================
export const WALKABLE_BRIDGES: WalkableBridge[] = [
  // 1. ISTANBUL BOSPHORUS SUSPENSION BRIDGE (83.2m span: Island 2 <-> Island 1, z = -18)
  {
    id: 'bridge-bosphorus',
    axis: 'x',
    minX: -121.7,
    maxX: -37.5,
    minZ: -22.2,
    maxZ: -13.8,
    spanStart: -121.2,
    spanEnd: -38.0,
    deckY: 2.6,
    rampLen: 10.5,
    style: 'bosphorus',
    heightFn: makeRampHeightFn('x', -121.2, -38.0, 2.6, 10.5),
  },
  // 2. US GOLDEN GATE / GEORGE WASHINGTON SUSPENSION BRIDGE (78.8m span: Island 2 <-> Island 3W, x = -157.2)
  {
    id: 'bridge-golden-gate',
    axis: 'z',
    minX: -161.4,
    maxX: -153.0,
    minZ: 21.5,
    maxZ: 101.3,
    spanStart: 22.0,
    spanEnd: 100.8,
    deckY: 2.6,
    rampLen: 10.0,
    style: 'golden-gate',
    heightFn: makeRampHeightFn('z', 22.0, 100.8, 2.6, 10.0),
  },
  // 3. CHINA IMPERIAL GOLDEN DRAGON BRIDGE (80.8m span: Island 1 <-> Hangout Garden Island 4A, z = +6)
  {
    id: 'bridge-dragon',
    axis: 'x',
    minX: 43.5,
    maxX: 125.3,
    minZ: 1.8,
    maxZ: 10.2,
    spanStart: 44.0,
    spanEnd: 124.8,
    deckY: 2.2,
    rampLen: 9.0,
    style: 'dragon',
    heightFn: makeRampHeightFn('x', 44.0, 124.8, 2.2, 9.0),
  },
  // 4. CENTRAL TWIN-PYLON CABLE-STAYED HIGHWAY BRIDGE (86.8m span: Island 1 <-> Island 3E, x = 0)
  {
    id: 'bridge-central-stayed',
    axis: 'z',
    minX: -3.8,
    maxX: 3.8,
    minZ: 13.5,
    maxZ: 101.3,
    spanStart: 14.0,
    spanEnd: 100.8,
    deckY: 2.6,
    rampLen: 10.5,
    style: 'cable-stayed',
    heightFn: makeRampHeightFn('z', 14.0, 100.8, 2.6, 10.5),
  },
  // 5. SOUTHERN FJORD SEA-ARCH HIGHWAY VIADUCT (69.2m span: Island 3W <-> Island 3E, z = 111.6)
  {
    id: 'bridge-south-fjord',
    axis: 'x',
    minX: -111.7,
    maxX: -41.5,
    minZ: 107.8,
    maxZ: 115.4,
    spanStart: -111.2,
    spanEnd: -42.0,
    deckY: 2.1,
    rampLen: 8.5,
    style: 'arch',
    heightFn: makeRampHeightFn('x', -111.2, -42.0, 2.1, 8.5),
  },
  // 6. OSS STEEL TIED-ARCH BRIDGE (34.0m span: Island 1 <-> Sub-Island 1B OSS Foundry, z = -48)
  {
    id: 'bridge-oss-arch',
    axis: 'x',
    minX: 37.5,
    maxX: 72.5,
    minZ: -50.5,
    maxZ: -45.5,
    spanStart: 38.0,
    spanEnd: 72.0,
    deckY: 1.15,
    rampLen: 4.5,
    style: 'arch',
    heightFn: makeRampHeightFn('x', 38.0, 72.0, 1.15, 4.5),
  },
  // 7. NIRO WATERFRONT SUMMIT AMPHITHEATER STONE BRIDGE (Island 3W <-> Sub-Island 3B, x = -175.2)
  {
    id: 'bridge-niro-foot',
    axis: 'z',
    minX: Number((-122.4 + WEST_SHIFT_X).toFixed(3)),
    maxX: Number((-117.6 + WEST_SHIFT_X).toFixed(3)),
    minZ: Number((103.5 + SOUTH_SHIFT_Z).toFixed(3)),
    maxZ: Number((108.5 + SOUTH_SHIFT_Z).toFixed(3)),
    spanStart: Number((104 + SOUTH_SHIFT_Z).toFixed(3)),
    spanEnd: Number((108 + SOUTH_SHIFT_Z).toFixed(3)),
    deckY: 0.36,
    rampLen: 1.2,
    style: 'city',
    heightFn: makeRampHeightFn('z', 104 + SOUTH_SHIFT_Z, 108 + SOUTH_SHIFT_Z, 0.36, 1.2),
  },
  // 8. ARCHED RED LACQUER MOON-BRIDGE (Garden Island 4A <-> 4B across Koi Channel, z = -12)
  {
    id: 'bridge-koi-moon',
    axis: 'x',
    minX: Number((99.3 + GARDEN_EXTRA_X).toFixed(3)),
    maxX: Number((106.7 + GARDEN_EXTRA_X).toFixed(3)),
    minZ: -13.6,
    maxZ: -10.4,
    spanStart: Number((99.5 + GARDEN_EXTRA_X).toFixed(3)),
    spanEnd: Number((106.5 + GARDEN_EXTRA_X).toFixed(3)),
    deckY: 0.98,
    archPeakY: 0.98,
    rampLen: 3.5,
    style: 'moon',
    heightFn: (x: number) => {
      const t = (x - (99.5 + GARDEN_EXTRA_X)) / 7.0
      if (t <= 0 || t >= 1) return 0
      return 0.98 * 4 * t * (1 - t)
    },
  },
  // 9. SOUTH CEDAR LANTERN BRIDGE (Garden Island 4A <-> 4B across Koi Channel, z = +20)
  {
    id: 'bridge-koi-cedar',
    axis: 'x',
    minX: Number((99.3 + GARDEN_EXTRA_X).toFixed(3)),
    maxX: Number((106.7 + GARDEN_EXTRA_X).toFixed(3)),
    minZ: 18.4,
    maxZ: 21.6,
    spanStart: Number((99.5 + GARDEN_EXTRA_X).toFixed(3)),
    spanEnd: Number((106.5 + GARDEN_EXTRA_X).toFixed(3)),
    deckY: 0.42,
    rampLen: 1.6,
    style: 'cedar',
    heightFn: makeRampHeightFn('x', 99.5 + GARDEN_EXTRA_X, 106.5 + GARDEN_EXTRA_X, 0.42, 1.6),
  },
]

export function isOnAnyBridge(x: number, z: number): WalkableBridge | null {
  for (let i = 0; i < WALKABLE_BRIDGES.length; i++) {
    const b = WALKABLE_BRIDGES[i]
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) {
      return b
    }
  }
  return null
}

// =========================================================================
// 12 INTERACTIVE BRIDGE TRANSIT PORTALS (CLICK TO CRUISE ACROSS MONUMENTAL BRIDGES)
// =========================================================================
export interface BridgeTravelPortal {
  id: string
  bridgeId: string
  gantryPos: [number, number]
  axis: 'x' | 'z'
  fromPos: [number, number]
  toPos: [number, number]
  destTitle: string
  destSubtitle: string
  badge: string
  accentHex: string
  arrivalYaw: number
}

export const BRIDGE_TRAVEL_PORTALS: readonly BridgeTravelPortal[] = [
  // 1. Bosphorus Suspension Bridge (83.2m: West Metropolis <-> North AI Datacenter Core)
  {
    id: 'portal-bosphorus-to-west',
    bridgeId: 'bridge-bosphorus',
    gantryPos: [-35.5, -18],
    axis: 'x',
    fromPos: [-36.5, -18],
    toPos: [-126.5, -18],
    destTitle: '← DOWNTOWN CBD · SKYSCRAPERS & SHOPS',
    destSubtitle: 'BOSPHORUS EXPRESS · 83m SPAN',
    badge: 'WEST CBD',
    accentHex: '#38BDF8',
    arrivalYaw: 0.42,
  },
  {
    id: 'portal-bosphorus-to-east',
    bridgeId: 'bridge-bosphorus',
    gantryPos: [-123.5, -18],
    axis: 'x',
    fromPos: [-122.5, -18],
    toPos: [-31.5, -18],
    destTitle: '→ GOOGLE AI DATACENTER & INDUSTRIAL ZONE',
    destSubtitle: 'BOSPHORUS EXPRESS · 83m SPAN',
    badge: 'AI CORE',
    accentHex: '#10B981',
    arrivalYaw: 0.36,
  },

  // 2. Golden Gate Suspension Bridge (78.8m: West Metropolis <-> SW Niro University Town)
  {
    id: 'portal-goldengate-to-south',
    bridgeId: 'bridge-golden-gate',
    gantryPos: [-157.2, 19.5],
    axis: 'z',
    fromPos: [-157.2, 20.5],
    toPos: [-157.2, 106.5],
    destTitle: '↓ NIRO CAMPUS, TOWN SHOPS & COASTAL PARK',
    destSubtitle: 'GOLDEN GATE EXPRESS · 79m SPAN',
    badge: 'SW TOWN',
    accentHex: '#F97316',
    arrivalYaw: 0.45,
  },
  {
    id: 'portal-goldengate-to-north',
    bridgeId: 'bridge-golden-gate',
    gantryPos: [-157.2, 103.5],
    axis: 'z',
    fromPos: [-157.2, 102.5],
    toPos: [-157.2, 16.5],
    destTitle: '↑ DOWNTOWN CBD · OFFICES & CENTRAL PARK',
    destSubtitle: 'GOLDEN GATE EXPRESS · 79m SPAN',
    badge: 'WEST CBD',
    accentHex: '#38BDF8',
    arrivalYaw: 0.48,
  },

  // 3. China Golden Dragon Bridge (80.8m: AI Core <-> East National Nature Reserve & Voice Garden)
  {
    id: 'portal-dragon-to-east',
    bridgeId: 'bridge-dragon',
    gantryPos: [41.5, 6],
    axis: 'x',
    fromPos: [42.5, 6],
    toPos: [130.5, 6],
    destTitle: '→ NATIONAL NATURE RESERVE & VOICE GARDEN',
    destSubtitle: 'GOLDEN DRAGON EXPRESS · 81m SPAN',
    badge: 'NATURE PARK',
    accentHex: '#34D399',
    arrivalYaw: -0.42,
  },
  {
    id: 'portal-dragon-to-west',
    bridgeId: 'bridge-dragon',
    gantryPos: [127.0, 6],
    axis: 'x',
    fromPos: [126.0, 6],
    toPos: [38.5, 6],
    destTitle: '← HYPERSCALE AI CAMPUS & CENTRAL PLAZA',
    destSubtitle: 'GOLDEN DRAGON EXPRESS · 81m SPAN',
    badge: 'AI CORE',
    accentHex: '#F59E0B',
    arrivalYaw: 0.42,
  },

  // 4. Central Twin-Pylon Cable-Stayed Bridge (86.8m: AI Core <-> SE Biotech & Medical Harbor)
  {
    id: 'portal-central-to-south',
    bridgeId: 'bridge-central-stayed',
    gantryPos: [0, 11.5],
    axis: 'z',
    fromPos: [0, 12.5],
    toPos: [0, 106.5],
    destTitle: '↓ BIOTECH, MEDICAL CITY & HEALING PARK',
    destSubtitle: 'CABLE-STAYED EXPRESS · 87m SPAN',
    badge: 'SE HARBOR',
    accentHex: '#14B8A6',
    arrivalYaw: 0.32,
  },
  {
    id: 'portal-central-to-north',
    bridgeId: 'bridge-central-stayed',
    gantryPos: [0, 103.5],
    axis: 'z',
    fromPos: [0, 102.5],
    toPos: [0, 8.5],
    destTitle: '↑ GOOGLE AI DATACENTER & QUANTUM LAB',
    destSubtitle: 'CABLE-STAYED EXPRESS · 87m SPAN',
    badge: 'AI CORE',
    accentHex: '#10B981',
    arrivalYaw: 0.38,
  },

  // 5. Southern Fjord 3-Arch Viaduct (69.2m: SW University Town <-> SE Biotech & Harbor)
  {
    id: 'portal-fjord-to-east',
    bridgeId: 'bridge-south-fjord',
    gantryPos: [-113.5, 111.6],
    axis: 'x',
    fromPos: [-112.5, 111.6],
    toPos: [-36.5, 111.6],
    destTitle: '→ BIOTECH OFFICES, HARBOR & WATERFRONT PARK',
    destSubtitle: 'SOUTHERN FJORD EXPRESS · 69m SPAN',
    badge: 'SE HARBOR',
    accentHex: '#06B6D4',
    arrivalYaw: -0.35,
  },
  {
    id: 'portal-fjord-to-west',
    bridgeId: 'bridge-south-fjord',
    gantryPos: [-39.5, 111.6],
    axis: 'x',
    fromPos: [-40.5, 111.6],
    toPos: [-116.5, 111.6],
    destTitle: '← NIRO UNIVERSITY VILLAGE & COASTAL PARK',
    destSubtitle: 'SOUTHERN FJORD EXPRESS · 69m SPAN',
    badge: 'SW TOWN',
    accentHex: '#FACC15',
    arrivalYaw: 0.48,
  },

  // 6. OSS Steel Tied-Arch Bridge (34.0m: AI Datacenter Core <-> NE Smart Manufacturing & Industrial Island)
  {
    id: 'portal-oss-to-east',
    bridgeId: 'bridge-oss-arch',
    gantryPos: [36.0, -48],
    axis: 'x',
    fromPos: [36.8, -48],
    toPos: [76.5, -48],
    destTitle: '→ SMART MANUFACTURING & INDUSTRIAL ZONE',
    destSubtitle: 'INDUSTRIAL ARCH EXPRESS · 34m SPAN',
    badge: 'INDUSTRY',
    accentHex: '#F59E0B',
    arrivalYaw: -0.4,
  },
  {
    id: 'portal-oss-to-west',
    bridgeId: 'bridge-oss-arch',
    gantryPos: [74.0, -48],
    axis: 'x',
    fromPos: [73.2, -48],
    toPos: [33.5, -48],
    destTitle: '← GOOGLE AI DATACENTER & QUANTUM LAB',
    destSubtitle: 'INDUSTRIAL ARCH EXPRESS · 34m SPAN',
    badge: 'AI CORE',
    accentHex: '#38BDF8',
    arrivalYaw: 0.42,
  },
]

export const BRIDGE_PORTAL_BY_ID = new Map<string, BridgeTravelPortal>(
  BRIDGE_TRAVEL_PORTALS.map((p) => [p.id, p]),
)

// =========================================================================
// WALK-IN ENTERABLE BUILDINGS REGISTRY (12 SHOWCASE INTERIORS)
// =========================================================================
export interface EnterableBuilding {
  landmarkId: string
  title: string
  ctaLabel: string
  accentHex: string
  doorMatPos: [number, number]
  doorRotY: number
  enterPos: [number, number]
  enterRotY: number
  exitPos: [number, number]
  exitRotY: number
  interiorBounds: { minX: number; maxX: number; minZ: number; maxZ: number }
  ceilingY: number
}

const RAW_ENTERABLE_BUILDINGS: EnterableBuilding[] = [
  {
    landmarkId: 'bldg-gemgym',
    title: 'GemGym Fitness & Weights Club',
    ctaLabel: 'Enter Gym Interior',
    accentHex: '#10B981',
    doorMatPos: [-118.56, 9.2],
    doorRotY: 0,
    enterPos: [-118.56, 11.4],
    enterRotY: 0,
    exitPos: [-118.56, 8.5],
    exitRotY: Math.PI,
    interiorBounds: { minX: -122.2, maxX: -114.9, minZ: 10.15, maxZ: 14.9 },
    ceilingY: 3.6,
  },
  {
    landmarkId: 'bldg-servos',
    title: 'Servos Restaurant, Pizza & POS Bistro',
    ctaLabel: 'Enter Bistro',
    accentHex: '#EF4444',
    doorMatPos: [-118.56, -3.2],
    doorRotY: 0,
    enterPos: [-118.56, -4.8],
    enterRotY: Math.PI,
    exitPos: [-118.56, -2.4],
    exitRotY: 0,
    interiorBounds: { minX: -121.5, maxX: -115.6, minZ: -7.1, maxZ: -4.0 },
    ceilingY: 2.85,
  },
  {
    landmarkId: 'bldg-autohub',
    title: 'AutoHub AI Car Diagnostics Showroom',
    ctaLabel: 'Enter Showroom',
    accentHex: '#F97316',
    doorMatPos: [-83.04, 1.45],
    doorRotY: 0,
    enterPos: [-83.04, 0.15],
    enterRotY: Math.PI,
    exitPos: [-83.04, 2.1],
    exitRotY: 0,
    interiorBounds: { minX: -86.9, maxX: -79.1, minZ: -2.75, maxZ: 0.8 },
    ceilingY: 3.25,
  },
  {
    landmarkId: 'bldg-magic',
    title: 'Magic Tech ⌘K PC & Hardware Store',
    ctaLabel: 'Enter PC Store',
    accentHex: '#EC4899',
    doorMatPos: [-74.16, -28.8],
    doorRotY: 0,
    enterPos: [-74.16, -30.4],
    enterRotY: Math.PI,
    exitPos: [-74.16, -28.0],
    exitRotY: 0,
    interiorBounds: { minX: -76.4, maxX: -71.9, minZ: -33.4, maxZ: -29.45 },
    ceilingY: 3.05,
  },
  {
    landmarkId: 'bldg-opendesk',
    title: 'OpenDeskDZ Coworking Lounge',
    ctaLabel: 'Enter Coworking',
    accentHex: '#38BDF8',
    doorMatPos: [-123.36, -27.6],
    doorRotY: 0,
    enterPos: [-123.36, -29.2],
    enterRotY: Math.PI,
    exitPos: [-123.36, -26.9],
    exitRotY: 0,
    interiorBounds: { minX: -125.35, maxX: -121.35, minZ: -31.75, maxZ: -28.25 },
    ceilingY: 3.05,
  },
  {
    landmarkId: 'bldg-kodotiq',
    title: 'Kodotiq Software & AI Studio Lobby',
    ctaLabel: 'Enter Studio',
    accentHex: '#6366F1',
    doorMatPos: [-88.32, -36.7],
    doorRotY: 0,
    enterPos: [-88.32, -38.2],
    enterRotY: Math.PI,
    exitPos: [-88.32, -35.8],
    exitRotY: 0,
    interiorBounds: { minX: -90.05, maxX: -86.55, minZ: -40.85, maxZ: -37.35 },
    ceilingY: 3.1,
  },
  {
    landmarkId: 'bldg-flashmind',
    title: 'FlashMind AI Flashcard Study Lab',
    ctaLabel: 'Enter Study Lab',
    accentHex: '#EAB308',
    doorMatPos: [-16.5, -6.24],
    doorRotY: Math.PI / 2,
    enterPos: [-18.1, -6.24],
    enterRotY: -Math.PI / 2,
    exitPos: [-15.8, -6.24],
    exitRotY: Math.PI / 2,
    interiorBounds: { minX: -20.7, maxX: -17.2, minZ: -7.5, maxZ: -4.95 },
    ceilingY: 3.1,
  },
  {
    landmarkId: 'district-benchmarks',
    title: 'Dokploy Hyperscale Data Center NOC',
    ctaLabel: 'Enter Data Center NOC',
    accentHex: '#10B981',
    doorMatPos: [-6.0, -24.6],
    doorRotY: 0,
    enterPos: [-6.0, -26.2],
    enterRotY: Math.PI,
    exitPos: [-6.0, -23.8],
    exitRotY: 0,
    interiorBounds: { minX: -10.35, maxX: -1.65, minZ: -27.95, maxZ: -25.35 },
    ceilingY: 3.05,
  },
  {
    landmarkId: 'bldg-niro',
    title: 'Niro Grand Public Library',
    ctaLabel: 'Enter Library',
    accentHex: '#3B82F6',
    doorMatPos: [-71.0, 85.8],
    doorRotY: 0,
    enterPos: [-71.0, 87.6],
    enterRotY: 0,
    exitPos: [-71.0, 84.9],
    exitRotY: Math.PI,
    interiorBounds: { minX: -75.1, maxX: -66.9, minZ: 86.55, maxZ: 92.65 },
    ceilingY: 3.9,
  },
  {
    landmarkId: 'bldg-fentec',
    title: 'FenTec Solar E-Scooter & FenPay Hub',
    ctaLabel: 'Enter Scooter Hub',
    accentHex: '#0EA5E9',
    doorMatPos: [-24.5, 70.6],
    doorRotY: 0,
    enterPos: [-24.5, 73.8],
    enterRotY: 0,
    exitPos: [-24.5, 69.8],
    exitRotY: Math.PI,
    interiorBounds: { minX: -29.2, maxX: -19.8, minZ: 71.6, maxZ: 77.0 },
    ceilingY: 3.1,
  },
  {
    landmarkId: 'bldg-gcm',
    title: 'GCM Clinic Hospital ER & Reception',
    ctaLabel: 'Enter Hospital ER',
    accentHex: '#14B8A6',
    doorMatPos: [9.9, 74.5],
    doorRotY: 0,
    enterPos: [9.9, 76.6],
    enterRotY: 0,
    exitPos: [9.9, 73.6],
    exitRotY: Math.PI,
    interiorBounds: { minX: 7.35, maxX: 12.25, minZ: 75.35, maxZ: 80.5 },
    ceilingY: 3.3,
  },
  {
    landmarkId: 'bldg-radassist',
    title: 'RadAssist AI MRI & DICOM Suite',
    ctaLabel: 'Enter MRI Suite',
    accentHex: '#06B6D4',
    doorMatPos: [19.0, 73.5],
    doorRotY: 0,
    enterPos: [17.6, 75.6],
    enterRotY: 0.4,
    exitPos: [19.0, 72.6],
    exitRotY: Math.PI,
    interiorBounds: { minX: 16.85, maxX: 21.1, minZ: 74.3, maxZ: 81.9 },
    ceilingY: 3.6,
  },
]

export const ENTERABLE_BUILDINGS: EnterableBuilding[] = RAW_ENTERABLE_BUILDINGS.map((b) => {
  const [dx, dz] = getOrigClusterShift(b.doorMatPos[0], b.doorMatPos[1])
  return {
    ...b,
    doorMatPos: [Number((b.doorMatPos[0] + dx).toFixed(3)), Number((b.doorMatPos[1] + dz).toFixed(3))],
    enterPos: [Number((b.enterPos[0] + dx).toFixed(3)), Number((b.enterPos[1] + dz).toFixed(3))],
    exitPos: [Number((b.exitPos[0] + dx).toFixed(3)), Number((b.exitPos[1] + dz).toFixed(3))],
    interiorBounds: {
      minX: Number((b.interiorBounds.minX + dx).toFixed(3)),
      maxX: Number((b.interiorBounds.maxX + dx).toFixed(3)),
      minZ: Number((b.interiorBounds.minZ + dz).toFixed(3)),
      maxZ: Number((b.interiorBounds.maxZ + dz).toFixed(3)),
    },
  }
})

export const ENTERABLE_BY_LANDMARK = new Map<string, EnterableBuilding>(
  ENTERABLE_BUILDINGS.map((b) => [b.landmarkId, b]),
)

export function getInteriorBuildingAt(x: number, z: number): EnterableBuilding | null {
  for (let i = 0; i < ENTERABLE_BUILDINGS.length; i++) {
    const b = ENTERABLE_BUILDINGS[i]
    const r = b.interiorBounds
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
      return b
    }
  }
  return null
}

function makeRoomColliders(
  idPrefix: string,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  maxY: number,
  doorSide: 'N' | 'S' | 'E' | 'W',
  doorStart: number,
  doorEnd: number,
  wallThick = 0.52,
): SolidCollider[] {
  const out: SolidCollider[] = []
  // North wall (minZ)
  if (doorSide === 'N') {
    if (doorStart > minX + 0.1) {
      out.push({ id: `${idPrefix}-nw`, minX, maxX: doorStart, minZ, maxZ: minZ + wallThick, maxY })
    }
    if (doorEnd < maxX - 0.1) {
      out.push({ id: `${idPrefix}-ne`, minX: doorEnd, maxX, minZ, maxZ: minZ + wallThick, maxY })
    }
  } else {
    out.push({ id: `${idPrefix}-n`, minX, maxX, minZ, maxZ: minZ + wallThick, maxY })
  }
  // South wall (maxZ)
  if (doorSide === 'S') {
    if (doorStart > minX + 0.1) {
      out.push({ id: `${idPrefix}-sw`, minX, maxX: doorStart, minZ: maxZ - wallThick, maxZ, maxY })
    }
    if (doorEnd < maxX - 0.1) {
      out.push({ id: `${idPrefix}-se`, minX: doorEnd, maxX, minZ: maxZ - wallThick, maxZ, maxY })
    }
  } else {
    out.push({ id: `${idPrefix}-s`, minX, maxX, minZ: maxZ - wallThick, maxZ, maxY })
  }
  // West wall (minX)
  if (doorSide === 'W') {
    if (doorStart > minZ + 0.1) {
      out.push({ id: `${idPrefix}-wn`, minX, maxX: minX + wallThick, minZ, maxZ: doorStart, maxY })
    }
    if (doorEnd < maxZ - 0.1) {
      out.push({ id: `${idPrefix}-ws`, minX, maxX: minX + wallThick, minZ: doorEnd, maxZ, maxY })
    }
  } else {
    out.push({ id: `${idPrefix}-w`, minX, maxX: minX + wallThick, minZ, maxZ, maxY })
  }
  // East wall (maxX)
  if (doorSide === 'E') {
    if (doorStart > minZ + 0.1) {
      out.push({ id: `${idPrefix}-en`, minX: maxX - wallThick, maxX, minZ, maxZ: doorStart, maxY })
    }
    if (doorEnd < maxZ - 0.1) {
      out.push({ id: `${idPrefix}-es`, minX: maxX - wallThick, maxX, minZ: doorEnd, maxZ, maxY })
    }
  } else {
    out.push({ id: `${idPrefix}-e`, minX: maxX - wallThick, maxX, minZ, maxZ, maxY })
  }
  return out
}

// =========================================================================
// SOLID 2.5D OBSTACLE COLLIDERS (BUILDINGS WITH WALK-IN DOORWAYS, BRIDGES, GARDEN)
// =========================================================================
const RAW_BUILDING_COLLIDERS: SolidCollider[] = [
  // --- MAIN ISLAND 1: COLOSSAL HYPERSCALE DATACENTER (WALK-IN NOC), QUANTUM LAB, FLASHMIND (WALK-IN), CAREER HQ ---
  { id: 'col-datacenter-core', minX: -25.5, maxX: 12.2, minZ: -54.5, maxZ: -28.35, maxY: 36.0 },
  ...makeRoomColliders('col-datacenter-noc', -10.8, -1.2, -28.32, -25.44, 4.0, 'S', -7.6, -4.4),
  { id: 'col-quantum-lab', minX: 16.5, maxX: 35.0, minZ: -51.5, maxZ: -26.5, maxY: 16.0 },
  { id: 'col-flashmind-vault', minX: -26.9, maxX: -24.0, minZ: -7.7, maxZ: -4.3, maxY: 6.0 },
  ...makeRoomColliders('col-flashmind-tower', -21.12, -17.28, -7.92, -4.56, 15.0, 'E', -7.1, -5.2),
  { id: 'col-career-hq', minX: 21.0, maxX: 35.5, minZ: -11.5, maxZ: 1.5, maxY: 16.0 },
  // Sub-Island 1B: OSS CI/CD Foundry
  { id: 'col-oss-foundry', minX: 57.5, maxX: 75.5, minZ: -58.5, maxZ: -41.5, maxY: 12.0 },

  // --- MAIN ISLAND 2: WEST METROPOLIS (ALL SHOWCASE BUILDINGS WALK-IN!) ---
  { id: 'col-opendesk-tower-w', minX: -125.1, maxX: -121.6, minZ: -41.2, maxZ: -38.0, maxY: 18.0 },
  { id: 'col-opendesk-tower-e', minX: -114.6, maxX: -111.0, minZ: -41.2, maxZ: -38.0, maxY: 18.0 },
  { id: 'col-opendesk-kiosk', minX: -116.0, maxX: -113.0, minZ: -31.3, maxZ: -29.2, maxY: 4.0 },
  ...makeRoomColliders('col-opendesk-pavilion', -125.76, -120.96, -32.16, -28.32, 5.0, 'S', -124.6, -122.1),
  ...makeRoomColliders('col-kodotiq', -90.48, -86.16, -41.28, -37.44, 18.0, 'S', -89.5, -87.1),
  ...makeRoomColliders('col-magic', -76.8, -71.52, -33.84, -29.52, 10.0, 'S', -75.5, -72.8),
  { id: 'col-matrix', minX: -79.5, maxX: -68.5, minZ: -49.5, maxZ: -39.5, maxY: 10.0 },
  ...makeRoomColliders('col-servos', -121.92, -115.2, -7.44, -4.08, 12.0, 'S', -120.5, -116.6),
  ...makeRoomColliders('col-gemgym', -122.64, -114.48, 10.08, 15.36, 10.0, 'N', -120.2, -116.9),
  ...makeRoomColliders('col-autohub-showroom', -87.36, -78.72, -3.12, 0.72, 10.0, 'S', -86.0, -80.0),
  ...makeRoomColliders('col-autohub-garage', -76.56, -72.24, 6.96, 12.24, 8.5, 'W', 7.4, 11.8),
  { id: 'col-autohub-spares', minX: -94.0, maxX: -85.0, minZ: 5.5, maxZ: 14.5, maxY: 8.0 },
  { id: 'col-isl2-west-condos', minX: -140.5, maxX: -134.5, minZ: -30.0, maxZ: 2.0, maxY: 14.0 },
  { id: 'col-isl2-north-apts', minX: -114.0, maxX: -82.0, minZ: -61.5, maxZ: -54.0, maxY: 12.0 },

  // --- MAIN ISLAND 3 WEST: COMPLETE NIRO VILLAGE (WALK-IN PUBLIC LIBRARY!), SGE PALACE & ACADEMIC #1 ---
  { id: 'col-sge-palace', minX: -129.0, maxX: -112.0, minZ: 50.0, maxZ: 55.5, maxY: 10.5 },
  { id: 'col-academic-citadel', minX: -74.0, maxX: -59.0, minZ: 62.5, maxZ: 72.5, maxY: 10.5 },
  { id: 'col-niro-primary', minX: -130.5, maxX: -114.0, minZ: 69.5, maxZ: 81.5, maxY: 10.0 },
  { id: 'col-niro-highschool', minX: -130.5, maxX: -114.0, minZ: 87.0, maxZ: 99.0, maxY: 11.5 },
  { id: 'col-niro-university', minX: -103.5, maxX: -84.5, minZ: 88.5, maxZ: 100.0, maxY: 13.0 },
  { id: 'col-niro-event-hall', minX: -102.5, maxX: -85.5, minZ: 67.5, maxZ: 77.5, maxY: 10.0 },
  ...makeRoomColliders('col-niro-library', -75.56, -66.44, 86.64, 93.12, 11.5, 'N', -72.9, -69.1),
  { id: 'col-lighthouse', minX: -90.5, maxX: -85.5, minZ: 106.5, maxZ: 111.5, maxY: 15.0 },
  { id: 'col-niro-amphitheater-stage', minX: -128.0, maxX: -112.0, minZ: 116.5, maxZ: 122.0, maxY: 6.5 },

  // --- MAIN ISLAND 3 EAST: WALK-IN FENTEC CANOPY, WALK-IN GCM HOSPITAL & WALK-IN RADASSIST MRI ---
  { id: 'col-fentec-kiosk', minX: -14.8, maxX: -11.2, minZ: 68.7, maxZ: 71.3, maxY: 4.0 },
  { id: 'col-fentec-battery', minX: -13.8, maxX: -11.2, minZ: 81.0, maxZ: 84.8, maxY: 6.0 },
  { id: 'col-fentec-van', minX: -27.5, maxX: -22.5, minZ: 82.7, maxZ: 85.3, maxY: 3.5 },
  { id: 'col-gcm-ambulance', minX: 6.7, maxX: 8.5, minZ: 68.9, maxZ: 72.3, maxY: 3.0 },
  ...makeRoomColliders('col-gcm-hospital', 6.92, 12.68, 75.42, 83.58, 15.0, 'N', 8.5, 11.3),
  { id: 'col-radassist-w', minX: 16.2, maxX: 16.8, minZ: 74.4, maxZ: 82.5, maxY: 6.0 },
  { id: 'col-radassist-s', minX: 16.2, maxX: 21.3, minZ: 82.0, maxZ: 82.6, maxY: 6.0 },
  { id: 'col-radassist-bore', minX: 18.0, maxX: 20.0, minZ: 75.5, maxZ: 77.5, maxY: 4.0 },
  { id: 'col-harbor-crane', minX: 25.0, maxX: 34.5, minZ: 72.0, maxZ: 95.0, maxY: 13.0 },

  // --- ISLANDS 4A & 4B: HANGOUT GARDEN PROPS (SHIFTED +38 ON X, ZERO OVERLAP WITH 42 SEATS!) ---
  { id: 'col-torii-north', minX: 33.4 + GARDEN_SHIFT_X, maxX: 34.8 + GARDEN_SHIFT_X, minZ: 1.0, maxZ: 2.2, maxY: 7.0 },
  { id: 'col-torii-south', minX: 33.4 + GARDEN_SHIFT_X, maxX: 34.8 + GARDEN_SHIFT_X, minZ: 9.8, maxZ: 11.0, maxY: 7.0 },
  { id: 'col-garden-fountain', minX: 45.8 + GARDEN_SHIFT_X, maxX: 50.2 + GARDEN_SHIFT_X, minZ: 5.8, maxZ: 10.2, maxY: 3.5 },
  { id: 'col-cafe-counter', minX: 41.5 + GARDEN_SHIFT_X, maxX: 54.5 + GARDEN_SHIFT_X, minZ: -23.4, maxZ: -21.8, maxY: 2.6 },
  { id: 'col-cafe-tbl1', minX: 42.4 + GARDEN_SHIFT_X, maxX: 43.6 + GARDEN_SHIFT_X, minZ: -17.4, maxZ: -16.2, maxY: 2.4 },
  { id: 'col-cafe-tbl2', minX: 52.4 + GARDEN_SHIFT_X, maxX: 53.6 + GARDEN_SHIFT_X, minZ: -17.4, maxZ: -16.2, maxY: 2.4 },
  { id: 'col-cafe-tbl3', minX: 42.4 + GARDEN_SHIFT_X, maxX: 43.6 + GARDEN_SHIFT_X, minZ: -11.4, maxZ: -10.2, maxY: 2.4 },
  { id: 'col-cafe-tbl4', minX: 52.4 + GARDEN_SHIFT_X, maxX: 53.6 + GARDEN_SHIFT_X, minZ: -11.4, maxZ: -10.2, maxY: 2.4 },
  { id: 'col-cafe-sofa1-back', minX: 36.8 + GARDEN_SHIFT_X, maxX: 37.6 + GARDEN_SHIFT_X, minZ: -18.4, maxZ: -15.2, maxY: 1.6 },
  { id: 'col-cafe-sofa2-back', minX: 36.8 + GARDEN_SHIFT_X, maxX: 37.6 + GARDEN_SHIFT_X, minZ: -12.4, maxZ: -9.2, maxY: 1.6 },
  { id: 'col-chess-tbl1', minX: 44.2 + GARDEN_SHIFT_X, maxX: 45.4 + GARDEN_SHIFT_X, minZ: 27.4, maxZ: 28.6, maxY: 1.5 },
  { id: 'col-chess-tbl2', minX: 50.6 + GARDEN_SHIFT_X, maxX: 51.8 + GARDEN_SHIFT_X, minZ: 27.4, maxZ: 28.6, maxY: 1.5 },
  { id: 'col-cons-flower-nw', minX: 40.4 + GARDEN_SHIFT_X, maxX: 42.0 + GARDEN_SHIFT_X, minZ: 23.6, maxZ: 26.2, maxY: 1.4 },
  { id: 'col-cons-flower-sw', minX: 40.4 + GARDEN_SHIFT_X, maxX: 42.0 + GARDEN_SHIFT_X, minZ: 29.8, maxZ: 32.4, maxY: 1.4 },
  { id: 'col-cons-flower-ne', minX: 54.0 + GARDEN_SHIFT_X, maxX: 55.6 + GARDEN_SHIFT_X, minZ: 23.6, maxZ: 26.2, maxY: 1.4 },
  { id: 'col-cons-flower-se', minX: 54.0 + GARDEN_SHIFT_X, maxX: 55.6 + GARDEN_SHIFT_X, minZ: 29.8, maxZ: 32.4, maxY: 1.4 },
  { id: 'col-sakura-cliff', minX: 72.2 + GARDEN_SHIFT_X, maxX: 87.8 + GARDEN_SHIFT_X, minZ: -35.8, maxZ: -28.0, maxY: 6.5 },
  { id: 'col-fireside-pit', minX: 76.8 + GARDEN_SHIFT_X, maxX: 79.2 + GARDEN_SHIFT_X, minZ: 18.8, maxZ: 21.2, maxY: 1.6 },
  { id: 'col-fireside-stage', minX: 73.8 + GARDEN_SHIFT_X, maxX: 82.2 + GARDEN_SHIFT_X, minZ: 25.2, maxZ: 29.2, maxY: 4.2 },
]

export const SOLID_COLLIDERS: SolidCollider[] = [
  ...RAW_BUILDING_COLLIDERS.map((c) => {
    const [dx, dz] = getOrigClusterShift((c.minX + c.maxX) * 0.5, (c.minZ + c.maxZ) * 0.5)
    return {
      ...c,
      minX: Number((c.minX + dx).toFixed(3)),
      maxX: Number((c.maxX + dx).toFixed(3)),
      minZ: Number((c.minZ + dz).toFixed(3)),
      maxZ: Number((c.maxZ + dz).toFixed(3)),
    }
  }),
  // --- PHYSICAL BRIDGE SIDE GUARDRAILS FOR ALL 9 BRIDGES (SOLID, ZERO GHOSTING!) ---
  ...WALKABLE_BRIDGES.flatMap((b): SolidCollider[] => {
    const railMaxY = b.deckY + 2.2
    if (b.axis === 'x') {
      return [
        {
          id: `col-br-${b.id}-n`,
          minX: b.spanStart,
          maxX: b.spanEnd,
          minZ: Number((b.minZ - 0.68).toFixed(3)),
          maxZ: Number((b.minZ - 0.05).toFixed(3)),
          maxY: railMaxY,
        },
        {
          id: `col-br-${b.id}-s`,
          minX: b.spanStart,
          maxX: b.spanEnd,
          minZ: Number((b.maxZ + 0.05).toFixed(3)),
          maxZ: Number((b.maxZ + 0.68).toFixed(3)),
          maxY: railMaxY,
        },
      ]
    }
    return [
      {
        id: `col-br-${b.id}-w`,
        minX: Number((b.minX - 0.68).toFixed(3)),
        maxX: Number((b.minX - 0.05).toFixed(3)),
        minZ: b.spanStart,
        maxZ: b.spanEnd,
        maxY: railMaxY,
      },
      {
        id: `col-br-${b.id}-e`,
        minX: Number((b.maxX + 0.05).toFixed(3)),
        maxX: Number((b.maxX + 0.68).toFixed(3)),
        minZ: b.spanStart,
        maxZ: b.spanEnd,
        maxY: railMaxY,
      },
    ]
  }),
]

export type NaturalTerrainSampleFn = (x: number, z: number) => { y: number; walkable: boolean }
let registeredTerrainSampler: NaturalTerrainSampleFn | null = null

export function registerNaturalTerrainSampler(fn: NaturalTerrainSampleFn | null): void {
  registeredTerrainSampler = fn
}

export function pointInAnySurface(x: number, z: number): boolean {
  for (let i = 0; i < WALKABLE_BRIDGES.length; i++) {
    const b = WALKABLE_BRIDGES[i]
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) return true
  }
  for (let i = 0; i < WALKABLE_ISLAND_DECKS.length; i++) {
    const d = WALKABLE_ISLAND_DECKS[i]
    if (x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ) return true
  }
  if (registeredTerrainSampler) {
    return registeredTerrainSampler(x, z).walkable
  }
  return false
}

export function getSurfaceHeight(x: number, z: number): number {
  let maxY = 0
  for (let i = 0; i < WALKABLE_BRIDGES.length; i++) {
    const b = WALKABLE_BRIDGES[i]
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) {
      const y = b.heightFn(x, z)
      if (y > maxY) maxY = y
    }
  }
  if (maxY > 0) return maxY
  for (let i = 0; i < WALKABLE_ISLAND_DECKS.length; i++) {
    const d = WALKABLE_ISLAND_DECKS[i]
    if (x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ) {
      return d.y
    }
  }
  if (registeredTerrainSampler) {
    const s = registeredTerrainSampler(x, z)
    if (s.walkable) return Math.max(-0.25, s.y)
  }
  return 0
}

export function isOnWalkableSurface(x: number, z: number): boolean {
  const m = 0.35
  return (
    pointInAnySurface(x, z) &&
    pointInAnySurface(x + m, z) &&
    pointInAnySurface(x - m, z) &&
    pointInAnySurface(x, z + m) &&
    pointInAnySurface(x, z - m)
  )
}

export function hitsSolidCollider(
  x: number,
  z: number,
  footY: number,
  extraBlocks?: Iterable<CommunityBlock>,
  extraColliders?: readonly SolidCollider[],
): boolean {
  const rSq = AVATAR_RADIUS * AVATAR_RADIUS
  for (let i = 0; i < SOLID_COLLIDERS.length; i++) {
    const c = SOLID_COLLIDERS[i]
    if (c.maxY <= footY + 0.34) continue
    const cx = clamp(x, c.minX, c.maxX)
    const cz = clamp(z, c.minZ, c.maxZ)
    const dx = x - cx
    const dz = z - cz
    if (dx * dx + dz * dz < rSq) return true
  }
  if (extraColliders) {
    for (let i = 0; i < extraColliders.length; i++) {
      const c = extraColliders[i]
      if (c.maxY <= footY + 0.34) continue
      const cx = clamp(x, c.minX, c.maxX)
      const cz = clamp(z, c.minZ, c.maxZ)
      const dx = x - cx
      const dz = z - cz
      if (dx * dx + dz * dz < rSq) return true
    }
  }
  if (extraBlocks) {
    const hs = BUILD_BLOCK_UNIT * 0.5
    for (const b of extraBlocks) {
      const bx = BUILD_PAD_CENTER[0] + b.gx * BUILD_BLOCK_UNIT
      const by = BUILD_PAD_TOP_Y + hs + b.gy * BUILD_BLOCK_UNIT
      const bz = BUILD_PAD_CENTER[1] + b.gz * BUILD_BLOCK_UNIT
      if (by + hs <= footY + 0.34 || by - hs >= footY + 1.65) continue
      const cx = clamp(x, bx - hs, bx + hs)
      const cz = clamp(z, bz - hs, bz + hs)
      const dx = x - cx
      const dz = z - cz
      if (dx * dx + dz * dz < rSq) return true
    }
  }
  return false
}

export function resolveAvatarMove(
  curX: number,
  curZ: number,
  curFootY: number,
  targetX: number,
  targetZ: number,
  extraBlocks?: Iterable<CommunityBlock>,
  extraColliders?: readonly SolidCollider[],
): { x: number; z: number; groundY: number; blocked: boolean } {
  const dx = targetX - curX
  const dz = targetZ - curZ
  const dist = Math.hypot(dx, dz)
  if (dist < 1e-6) {
    return { x: curX, z: curZ, groundY: getSurfaceHeight(curX, curZ), blocked: false }
  }
  const steps = Math.max(1, Math.ceil(dist / 0.16))
  const stepX = dx / steps
  const stepZ = dz / steps
  let x = curX
  let z = curZ
  let blocked = false

  for (let s = 0; s < steps; s++) {
    const tryX = x + stepX
    const footYX = Math.max(curFootY, getSurfaceHeight(tryX, z))
    if (
      isOnWalkableSurface(tryX, z) &&
      !hitsSolidCollider(tryX, z, footYX, extraBlocks, extraColliders)
    ) {
      x = tryX
    } else {
      blocked = true
    }

    const tryZ = z + stepZ
    const footYZ = Math.max(curFootY, getSurfaceHeight(x, tryZ))
    if (
      isOnWalkableSurface(x, tryZ) &&
      !hitsSolidCollider(x, tryZ, footYZ, extraBlocks, extraColliders)
    ) {
      z = tryZ
    } else {
      blocked = true
    }
  }

  return { x, z, groundY: getSurfaceHeight(x, z), blocked }
}

// =========================================================================
// 42 INTERACTIVE SIT-ABLE GARDEN SEATS (SHIFTED +38 ON X TO ISLANDS 4A & 4B)
// =========================================================================
export const GARDEN_SEATS: GardenSeat[] = (() => {
  const seats: GardenSeat[] = []
  const ox = GARDEN_SHIFT_X

  // Section A (Island 4A): Cafeteria Barista Barstools (4)
  for (let i = 0; i < 4; i++) {
    const sx = Number((43.2 + ox + i * 2.2).toFixed(2))
    seats.push({
      id: `cafe-stool-${i + 1}`,
      section: 'cafeteria',
      label: `Espresso Barstool #${i + 1}`,
      x: sx,
      seatY: 0.72,
      z: -20.4,
      standX: sx,
      standZ: -19.2,
      rotY: Math.PI,
      holdsCup: true,
    })
  }

  // Section A (Island 4A): 4 Umbrella Café Tables × 4 chairs (16)
  const cafeTables = [
    { key: 't1', name: 'Café Table 1', cx: 43.0 + ox, cz: -16.8 },
    { key: 't2', name: 'Café Table 2', cx: 53.0 + ox, cz: -16.8 },
    { key: 't3', name: 'Café Table 3', cx: 43.0 + ox, cz: -10.8 },
    { key: 't4', name: 'Café Table 4', cx: 53.0 + ox, cz: -10.8 },
  ]
  for (const tbl of cafeTables) {
    seats.push(
      {
        id: `cafe-${tbl.key}-n`,
        section: 'cafeteria',
        label: `${tbl.name} (North)`,
        x: tbl.cx,
        seatY: 0.56,
        z: Number((tbl.cz - 1.35).toFixed(2)),
        standX: tbl.cx,
        standZ: Number((tbl.cz - 2.1).toFixed(2)),
        rotY: 0,
        holdsCup: true,
      },
      {
        id: `cafe-${tbl.key}-s`,
        section: 'cafeteria',
        label: `${tbl.name} (South)`,
        x: tbl.cx,
        seatY: 0.56,
        z: Number((tbl.cz + 1.35).toFixed(2)),
        standX: tbl.cx,
        standZ: Number((tbl.cz + 2.1).toFixed(2)),
        rotY: Math.PI,
        holdsCup: true,
      },
      {
        id: `cafe-${tbl.key}-e`,
        section: 'cafeteria',
        label: `${tbl.name} (East)`,
        x: Number((tbl.cx + 1.35).toFixed(2)),
        seatY: 0.56,
        z: tbl.cz,
        standX: Number((tbl.cx + 2.1).toFixed(2)),
        standZ: tbl.cz,
        rotY: -Math.PI / 2,
        holdsCup: true,
      },
      {
        id: `cafe-${tbl.key}-w`,
        section: 'cafeteria',
        label: `${tbl.name} (West)`,
        x: Number((tbl.cx - 1.35).toFixed(2)),
        seatY: 0.56,
        z: tbl.cz,
        standX: Number((tbl.cx - 2.1).toFixed(2)),
        standZ: tbl.cz,
        rotY: Math.PI / 2,
        holdsCup: true,
      },
    )
  }

  // Section A (Island 4A): 2 Garden Sofa Booths (4)
  for (const [id, label, z] of [
    ['cafe-sofa-1a', 'Garden Sofa Booth 1A', -17.6],
    ['cafe-sofa-1b', 'Garden Sofa Booth 1B', -16.0],
    ['cafe-sofa-2a', 'Garden Sofa Booth 2A', -11.6],
    ['cafe-sofa-2b', 'Garden Sofa Booth 2B', -10.0],
  ] as const) {
    seats.push({
      id,
      section: 'cafeteria',
      label,
      x: 38.4 + ox,
      seatY: 0.56,
      z,
      standX: 39.6 + ox,
      standZ: z,
      rotY: Math.PI / 2,
      holdsCup: true,
    })
  }

  // Section B (Island 4B): Sakura Cliff & Koi — 4 Waterside Cedar Benches (8)
  for (const [id, label, bx, bz, sx, sz, ry] of [
    ['koi-bench-1a', 'Koi Channel Overlook 1A', 70.4, -17.0, 71.6, -17.0, -Math.PI / 2],
    ['koi-bench-1b', 'Koi Channel Overlook 1B', 70.4, -15.4, 71.6, -15.4, -Math.PI / 2],
    ['koi-bench-2a', 'Moon-Bridge South Bench 2A', 70.4, -8.6, 71.6, -8.6, -Math.PI / 2],
    ['koi-bench-2b', 'Moon-Bridge South Bench 2B', 70.4, -7.0, 71.6, -7.0, -Math.PI / 2],
    ['koi-bench-3a', 'Sakura Waterfall Bench 3A', 77.2, -21.5, 77.2, -20.3, 0],
    ['koi-bench-3b', 'Sakura Waterfall Bench 3B', 78.8, -21.5, 78.8, -20.3, 0],
    ['koi-bench-4a', 'Sakura Grove Bench 4A', 84.5, -14.8, 83.3, -14.8, -Math.PI / 2],
    ['koi-bench-4b', 'Sakura Grove Bench 4B', 84.5, -13.2, 83.3, -13.2, -Math.PI / 2],
  ] as const) {
    seats.push({
      id,
      section: 'sakura-koi',
      label,
      x: Number((bx + ox).toFixed(2)),
      seatY: 0.54,
      z: bz,
      standX: Number((sx + ox).toFixed(2)),
      standZ: sz,
      rotY: ry,
      holdsCup: false,
    })
  }

  // Section C (Island 4B): Sunken Fireside Amphitheater (6)
  const fireAngles = [-2.35, -1.75, -1.15, -0.55, 0.05, 0.65]
  for (let i = 0; i < 6; i++) {
    const a = fireAngles[i]
    const fx = 78 + ox + Math.cos(a) * 4.1
    const fz = 20 + Math.sin(a) * 4.1
    const sx = 78 + ox + Math.cos(a) * 3.0
    const sz = 20 + Math.sin(a) * 3.0
    const rotY = Math.atan2(78 + ox - fx, 20 - fz)
    seats.push({
      id: `fire-seat-${i + 1}`,
      section: 'fireside',
      label: `Fireside Lounge Seat #${i + 1}`,
      x: Number(fx.toFixed(2)),
      seatY: 0.54,
      z: Number(fz.toFixed(2)),
      standX: Number(sx.toFixed(2)),
      standZ: Number(sz.toFixed(2)),
      rotY: Number(rotY.toFixed(3)),
      holdsCup: false,
    })
  }

  // Section D (Island 4A): Rose Conservatory & Chess Terrace (4)
  for (const [id, label, cx, sx, ry] of [
    ['chess-1-w', 'Chess & Tea Table 1 (West)', 43.45, 42.7, Math.PI / 2],
    ['chess-1-e', 'Chess & Tea Table 1 (East)', 46.15, 46.9, -Math.PI / 2],
    ['chess-2-w', 'Chess & Tea Table 2 (West)', 49.85, 49.1, Math.PI / 2],
    ['chess-2-e', 'Chess & Tea Table 2 (East)', 52.55, 53.3, -Math.PI / 2],
  ] as const) {
    seats.push({
      id,
      section: 'conservatory',
      label,
      x: Number((cx + ox).toFixed(2)),
      seatY: 0.56,
      z: 28.0,
      standX: Number((sx + ox).toFixed(2)),
      standZ: 28.0,
      rotY: ry,
      holdsCup: true,
    })
  }

  return seats.map((s) => ({
    ...s,
    x: Number((s.x + GARDEN_EXTRA_X).toFixed(3)),
    standX: Number((s.standX + GARDEN_EXTRA_X).toFixed(3)),
  }))
})()

export const SEAT_BY_ID = new Map<string, GardenSeat>(GARDEN_SEATS.map((s) => [s.id, s]))

// =========================================================================
// ALL CLICKABLE LANDMARKS ACROSS ALL 8 ISLANDS & 14 PROJECTS
// =========================================================================
const RAW_LANDMARKS: LandmarkMeta[] = [
  // --- MAIN ISLAND 1 & SUB-ISLAND 1B ---
  {
    id: 'district-benchmarks',
    district: 'benchmarks',
    label: 'Dokploy Hyperscale 24-Story Data Center Citadel',
    pinLabel: 'Hyperscale DC · 51 · 75ms',
    subtitle: '24-story glass mainframe core (51+ visible racks), 6 liquid-cooling turbines & UPS wing',
    position: [-6, 0, -40],
    pinHeight: 33.5,
    accent: '#10B981',
    camera: DISTRICT_CAMERAS.benchmarks,
  },
  {
    id: 'district-research',
    district: 'research',
    label: 'IBM Quantum Cryogenics Lab & QFF-26 / QTC Courtyard',
    pinLabel: 'Quantum Lab · QFF-26',
    subtitle: '5-stage golden dilution chandelier, Bloch sphere & Qiskit Fall Fest grading courtyard',
    position: [25, 0, -38],
    pinHeight: 14.5,
    accent: '#38BDF8',
    camera: DISTRICT_CAMERAS.research,
  },
  {
    id: 'bldg-flashmind',
    district: 'work',
    projectSlug: 'flashmind',
    label: 'FlashMind 8-Story AI Neural Tower & SHA-256 Vault',
    pinLabel: 'FlashMind',
    subtitle: 'Students, Professors & ML-KEM P2P Study Cohorts · SHA-256 Vault · 129ms',
    position: [-20, 0, -4],
    pinHeight: 14.5,
    accent: '#EAB308',
    camera: { target: [-20, 5.0, -4], yaw: 0.5, pitch: 0.44, distance: 26 },
  },
  {
    id: 'district-career',
    district: 'career',
    label: 'Career HQ — Akakus Energy Derrick & 8-Story Tower',
    pinLabel: 'Career HQ',
    subtitle: 'Software Engineer @ Akakus Oil Operations · Co-Founder @ Kodotiq · Selective Freelancer',
    position: [28, 0, -4],
    pinHeight: 16.0,
    accent: '#F59E0B',
    camera: DISTRICT_CAMERAS.career,
  },
  {
    id: 'district-oss',
    district: 'open-source',
    label: 'Open-Source 5-Story CI/CD Foundry Islet',
    pinLabel: 'OSS Foundry',
    subtitle: 'Laravel #62445 · Flock #164 · IBM Qiskit & CloudBus iQuantum 3-lane merge foundry',
    position: [66, 0, -50],
    pinHeight: 11.8,
    accent: '#F43F5E',
    camera: DISTRICT_CAMERAS['open-source'],
  },

  // --- MAIN ISLAND 2: WEST METROPOLIS ---
  {
    id: 'bldg-opendesk',
    district: 'work',
    projectSlug: 'opendesk',
    label: 'OpenDeskDZ Twin 9-Story Coworking Towers & Workshop Plaza',
    pinLabel: 'OpenDeskDZ',
    subtitle: 'Freelancers, Reception Hosts & Workshop Organizers · 10-Container Cluster · 252ms',
    position: [-118, 0, -36],
    pinHeight: 17.5,
    accent: '#38BDF8',
    camera: { target: [-118, 6.5, -36], yaw: 0.52, pitch: 0.42, distance: 32 },
  },
  {
    id: 'bldg-kodotiq',
    district: 'work',
    projectSlug: 'kodotiq',
    label: 'Kodotiq 10-Story Bilingual Engineering Studio Tower',
    pinLabel: 'Kodotiq',
    subtitle: 'Enterprise Clients, AI Squads & Dokploy Zero-Downtime Delivery · 162ms',
    position: [-88, 0, -38],
    pinHeight: 18.0,
    accent: '#6366F1',
    camera: { target: [-88, 6.8, -38], yaw: 0.5, pitch: 0.42, distance: 30 },
  },
  {
    id: 'bldg-magic',
    district: 'work',
    projectSlug: 'magic',
    label: 'Magic Technology ⌘K Glass Showroom Pavilion',
    pinLabel: 'Magic ⌘K',
    subtitle: 'Industrial Buyers, Sales Engineers & Prisma Catalog CMS · magic.kodotiq.com',
    position: [-74, 0, -32],
    pinHeight: 9.8,
    accent: '#EC4899',
    camera: { target: [-74, 3.6, -32], yaw: 0.48, pitch: 0.44, distance: 22 },
  },
  {
    id: 'bldg-matrix',
    district: 'work',
    projectSlug: 'eisenhower-matrix',
    label: 'Eisenhower 4-Quadrant Kinetic Matrix Plaza',
    pinLabel: 'Matrix',
    subtitle: 'Solo Makers, Team Leads & Deep-Work Pomodoro SQLite WAL Engine · 172ms',
    position: [-74, 0, -44],
    pinHeight: 10.2,
    accent: '#22C55E',
    camera: { target: [-74, 3.8, -44], yaw: 0.5, pitch: 0.44, distance: 22 },
  },
  {
    id: 'bldg-servos',
    district: 'work',
    projectSlug: 'servos',
    label: 'Servos 4-Actor Hospitality Piazza & KDS Bistro',
    pinLabel: 'Servos',
    subtitle: 'QR Patio Diners, Waiter POS, Dual Brick-Oven KDS Chefs & Owner Rooftop · 76ms',
    position: [-118, 0, -2],
    pinHeight: 12.2,
    accent: '#EF4444',
    camera: { target: [-118, 4.4, -2], yaw: 0.56, pitch: 0.44, distance: 26 },
  },
  {
    id: 'bldg-gemgym',
    district: 'work',
    projectSlug: 'gemgym',
    label: 'GemGym 3-Story Biometric Glass Athletic Arena',
    pinLabel: 'GemGym',
    subtitle: 'Offline-First Rust/Tauri Face-ID Turnstiles, Coaches & Cloud Sync · 140ms',
    position: [-118, 0, 12],
    pinHeight: 9.5,
    accent: '#10B981',
    camera: { target: [-118, 3.4, 12], yaw: -0.46, pitch: 0.42, distance: 22 },
  },
  {
    id: 'bldg-autohub',
    district: 'work',
    projectSlug: 'autohub',
    label: 'AutoHub 4-Building Automotive & TowLink Rescue District',
    pinLabel: 'AutoHub',
    subtitle: 'Live Car Breakdown → TowLink Dispatch & Towing → MechanicHub CNN → AutoSpares · 75ms',
    position: [-82, 0, 2],
    pinHeight: 10.8,
    accent: '#F97316',
    camera: { target: [-84, 4.2, -1], yaw: 0.52, pitch: 0.42, distance: 32 },
  },

  // --- MAIN ISLAND 3 WEST: NIRO COMPLETE SMALL VILLAGE, SGE PALACE & ACADEMIC #1 ---
  {
    id: 'bldg-sge',
    district: 'work',
    projectSlug: 'sge',
    label: 'SGE Neoclassical Public Markets Procurement Palace',
    pinLabel: 'SGE Palace',
    subtitle: 'Contracting Authorities, Bidding Vendors, Audit Board & Treasury · FR/AR RTL',
    position: [-120, 0, 52],
    pinHeight: 10.2,
    accent: '#EA580C',
    camera: { target: [-120, 3.8, 52], yaw: 0.56, pitch: 0.44, distance: 24 },
  },
  {
    id: 'bldg-niro',
    district: 'work',
    projectSlug: 'niro',
    label: 'Niro Complete Multi-Institution Village (Schools, Library, Events)',
    pinLabel: 'Niro Village',
    subtitle: 'Primary School, STEM High School, University Clocktower, Public Library & Event Hall · 96ms',
    position: [-96, 0, 84],
    pinHeight: 13.8,
    accent: '#3B82F6',
    camera: { target: [-96, 6.0, 84], yaw: 0.5, pitch: 0.44, distance: 50 },
  },
  {
    id: 'district-education',
    district: 'education',
    label: 'Academic #1 Doctoral Citadel & Mortarboard',
    pinLabel: 'Academic #1',
    subtitle: 'USTHB Quantum PhD (#1 / 3,000+) & ESI-SBA Engineering Mortarboard',
    position: [-66, 0, 67],
    pinHeight: 10.2,
    accent: '#A855F7',
    camera: DISTRICT_CAMERAS.education,
  },

  // --- MAIN ISLAND 3 EAST: FENTEC MOBILITY IOT & GCM / RADASSIST MEDICAL CAMPUS ---
  {
    id: 'bldg-fentec',
    district: 'work',
    projectSlug: 'fentec-mobility-iot',
    label: 'FenTec 5-Actor Smart Mobility, FenPay & Battery-Swap District',
    pinLabel: 'FenTec IoT',
    subtitle: 'Riders, FenPay Seller Kiosk, Live E-Scooters, Field-Ops Battery Swap & MQTT Tower',
    position: [-22, 0, 77],
    pinHeight: 9.8,
    accent: '#0EA5E9',
    camera: { target: [-22, 3.8, 77], yaw: 0.5, pitch: 0.44, distance: 28 },
  },
  {
    id: 'bldg-gcm',
    district: 'work',
    projectSlug: 'gcm-clinic',
    label: 'GCM Clinic OS 7-Story Hospital & Emergency ER Bay',
    pinLabel: 'GCM Clinic',
    subtitle: 'Live Ambulance ER Intake, Patients, Physicians & Clinical Queue OS · 174ms',
    position: [10, 0, 78],
    pinHeight: 14.8,
    accent: '#14B8A6',
    camera: { target: [12, 5.0, 78], yaw: 0.5, pitch: 0.44, distance: 30 },
  },
  {
    id: 'bldg-radassist',
    district: 'work',
    projectSlug: 'radassist-medgemma-dicom',
    label: 'RadAssist MedGemma-27B & Cutaway MRI / DICOM Radiology Wing',
    pinLabel: 'RadAssist MRI',
    subtitle: 'Sliding MRI Bore, 3D Brain DICOM Hologram & MedGemma-27B Grounded Clinical RAG',
    position: [19, 0, 78],
    pinHeight: 10.6,
    accent: '#06B6D4',
    camera: { target: [17, 4.0, 78], yaw: 0.48, pitch: 0.44, distance: 24 },
  },

  // --- ISLANDS 4A & 4B: EASTERN HANGOUT GARDEN & VOICE SANCTUARY ---
  {
    id: 'garden-cafeteria',
    district: 'garden',
    gardenSection: 'cafeteria',
    label: 'Grand Open-Air Garden Cafeteria & Roastery',
    pinLabel: 'Garden Cafeteria',
    subtitle: '24 sit-able seats · Espresso bar, Edison pergola & Live Voice Zone',
    position: [48 + GARDEN_SHIFT_X, 0, -14],
    pinHeight: 6.4,
    accent: '#F59E0B',
    camera: GARDEN_SECTION_META.cafeteria.camera,
  },
  {
    id: 'garden-sakura',
    district: 'garden',
    gardenSection: 'sakura-koi',
    label: 'Sakura Cliff & Koi Moon-Bridge Courtyard',
    pinLabel: 'Sakura & Koi',
    subtitle: '8 blooming cherry trees, cascading waterfall, Koi channel & 8 seats',
    position: [78 + GARDEN_SHIFT_X, 0, -14],
    pinHeight: 7.4,
    accent: '#F472B6',
    camera: GARDEN_SECTION_META['sakura-koi'].camera,
  },
  {
    id: 'garden-fireside',
    district: 'garden',
    gardenSection: 'fireside',
    label: 'Sunken Fireside Open-Mic Amphitheater',
    pinLabel: 'Fireside Stage',
    subtitle: 'Crackling firepit, acoustic timber stage & 6 curved lounge seats',
    position: [78 + GARDEN_SHIFT_X, 0, 20],
    pinHeight: 5.8,
    accent: '#F97316',
    camera: GARDEN_SECTION_META.fireside.camera,
  },
  {
    id: 'garden-conservatory',
    district: 'garden',
    gardenSection: 'conservatory',
    label: 'Botanical Rose Conservatory & Chess Terrace',
    pinLabel: 'Rose Conservatory',
    subtitle: 'Wrought-iron botanical arches, rosebeds & 4 Chess/Tea seats',
    position: [48 + GARDEN_SHIFT_X, 0, 28],
    pinHeight: 6.4,
    accent: '#34D399',
    camera: GARDEN_SECTION_META.conservatory.camera,
  },
]

export const LANDMARKS: LandmarkMeta[] = RAW_LANDMARKS.map((lm) => {
  const [px, pz] = remapOrigXZ(lm.position[0], lm.position[2])
  // Note: DISTRICT_CAMERAS & GARDEN_SECTION_META cameras are already remapped; remap inline landmark cameras cleanly
  const isPreRemappedCam =
    lm.camera === DISTRICT_CAMERAS[lm.district] ||
    (lm.gardenSection ? lm.camera === GARDEN_SECTION_META[lm.gardenSection].camera : false)
  return {
    ...lm,
    position: [px, lm.position[1], pz],
    camera: isPreRemappedCam ? lm.camera : remapCameraPreset(lm.camera),
  }
})

export const PINNED_LANDMARKS = LANDMARKS.filter((lm) => Boolean(lm.pinLabel))

export const PROJECT_TO_LANDMARK_MAP: Record<string, string> = {
  autohub: 'bldg-autohub',
  servos: 'bldg-servos',
  opendesk: 'bldg-opendesk',
  niro: 'bldg-niro',
  gemgym: 'bldg-gemgym',
  flashmind: 'bldg-flashmind',
  sge: 'bldg-sge',
  'fentec-mobility-iot': 'bldg-fentec',
  kodotiq: 'bldg-kodotiq',
  magic: 'bldg-magic',
  'eisenhower-matrix': 'bldg-matrix',
  'gcm-clinic': 'bldg-gcm',
  'radassist-medgemma-dicom': 'bldg-radassist',
  'qff-26-qtc': 'district-research',
}

// =========================================================================
// 100% ORTHOGONAL GROUND FIBER-OPTIC TRUNKS RADIATING FROM HYPERSCALE DC ACROSS BRIDGES
// =========================================================================
const RAW_CONDUIT_TARGETS: Array<{
  slug: string
  waypoints: Array<[number, number]>
  defaultMs: number
}> = [
  { slug: 'qff-26-qtc', waypoints: [[-6, -38], [25, -38]], defaultMs: 108 },
  { slug: 'flashmind', waypoints: [[-6, -24], [-6, -18], [-20, -18], [-20, -4]], defaultMs: 129 },
  { slug: 'kodotiq', waypoints: [[-6, -18], [-88, -18], [-88, -38]], defaultMs: 162 },
  { slug: 'opendesk', waypoints: [[-6, -18], [-118, -18], [-118, -36]], defaultMs: 252 },
  { slug: 'autohub', waypoints: [[-6, -18], [-82, -18], [-82, 2]], defaultMs: 75 },
  { slug: 'servos', waypoints: [[-6, -18], [-102, -18], [-102, -2], [-118, -2]], defaultMs: 76 },
  { slug: 'gemgym', waypoints: [[-6, -18], [-102, -18], [-102, 12], [-118, 12]], defaultMs: 140 },
  { slug: 'niro', waypoints: [[-6, -18], [-102, -18], [-102, 58], [-96, 58], [-96, 84]], defaultMs: 96 },
  { slug: 'sge', waypoints: [[-6, -18], [-102, -18], [-102, 58], [-120, 58], [-120, 52]], defaultMs: 132 },
  { slug: 'fentec-mobility-iot', waypoints: [[-6, -18], [0, -18], [0, 58], [-22, 58], [-22, 77]], defaultMs: 118 },
  { slug: 'gcm-clinic', waypoints: [[-6, -18], [0, -18], [0, 58], [10, 58], [10, 78]], defaultMs: 174 },
]

export const CONDUIT_TARGETS = RAW_CONDUIT_TARGETS.map((ct) => ({
  ...ct,
  waypoints: ct.waypoints.map(([wx, wz]) => remapOrigXZ(wx, wz)),
}))

// =========================================================================
// FINE-GRAIN 0.24-UNIT MICRO-VOXEL SCULPTING ENGINE (6-NEIGHBOR CULLED)
// =========================================================================
interface MicroVoxelCell {
  ix: number
  iy: number
  iz: number
  color: number
  nightColor?: number
  landmarkId?: string
  detail?: boolean
}

export interface VoxelSectorChunk {
  key: string
  mesh: THREE.InstancedMesh
  detailMesh: THREE.InstancedMesh | null
  glowMesh: THREE.InstancedMesh | null
  boundsSphere: THREE.Sphere
  instanceToLandmark: Map<number, string>
  litEntries: Array<{ index: number; dayColor: THREE.Color; nightColor: THREE.Color }>
  detailLitEntries: Array<{ index: number; dayColor: THREE.Color; nightColor: THREE.Color }>
  glowEntries: Array<{ glowIndex: number; nightColor: THREE.Color; turnOnAt: number }>
  appliedNightFactor: number
  voxelCount: number
}

export interface ChunkedVoxelWorld {
  chunks: VoxelSectorChunk[]
  sharedGeo: THREE.BoxGeometry
  sharedMat: THREE.MeshStandardMaterial
  sharedGlowGeo: THREE.BoxGeometry
  sharedGlowMat: THREE.MeshBasicMaterial
  totalVoxels: number
}

export class MicroVoxelBuilder {
  readonly unit: number
  private cells = new Map<number, MicroVoxelCell>()

  constructor(unit = 0.24) {
    this.unit = unit
  }

  private keyOf(ix: number, iy: number, iz: number): number {
    return ((ix + 4096) * 8192 + (iz + 4096)) * 256 + (iy & 0xff)
  }

  toGrid(worldVal: number): number {
    return Math.round(worldVal / this.unit)
  }

  addCell(
    ix: number,
    iy: number,
    iz: number,
    color: number,
    opts?: { landmarkId?: string; nightColor?: number; detail?: boolean },
  ) {
    const [dx, dz] = getOrigClusterShift(ix * this.unit, iz * this.unit)
    const rx = Math.round(ix + dx / this.unit)
    const ry = Math.round(iy)
    const rz = Math.round(iz + dz / this.unit)
    if (ry < 0 || ry > 250) return
    this.cells.set(this.keyOf(rx, ry, rz), {
      ix: rx,
      iy: ry,
      iz: rz,
      color,
      nightColor: opts?.nightColor,
      landmarkId: opts?.landmarkId,
      detail: opts?.detail,
    })
  }

  /** Direct final-world-coordinate cell placement (zero legacy cluster shift!) */
  addWorldCell(
    wxGrid: number,
    iy: number,
    wzGrid: number,
    color: number,
    opts?: { landmarkId?: string; nightColor?: number; detail?: boolean },
  ) {
    const rx = Math.round(wxGrid)
    const ry = Math.round(iy)
    const rz = Math.round(wzGrid)
    if (ry < 0 || ry > 250) return
    this.cells.set(this.keyOf(rx, ry, rz), {
      ix: rx,
      iy: ry,
      iz: rz,
      color,
      nightColor: opts?.nightColor,
      landmarkId: opts?.landmarkId,
      detail: opts?.detail,
    })
  }

  addWorldBox(
    wx: number,
    wz: number,
    lx: number,
    ly: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    color: number,
    opts?: { landmarkId?: string; hollow?: boolean; nightColor?: number; detail?: boolean },
  ) {
    const gx0 = this.toGrid(wx) + lx
    const gz0 = this.toGrid(wz) + lz
    const hollow = opts?.hollow ?? false
    for (let dx = 0; dx < w; dx++) {
      for (let dy = 0; dy < h; dy++) {
        for (let dz = 0; dz < d; dz++) {
          if (
            hollow &&
            dx > 0 &&
            dx < w - 1 &&
            dz > 0 &&
            dz < d - 1 &&
            dy < h - 1
          ) {
            continue
          }
          this.addWorldCell(gx0 + dx, ly + dy, gz0 + dz, color, opts)
        }
      }
    }
  }

  addWorldCylinder(
    wx: number,
    wz: number,
    lx: number,
    ly: number,
    lz: number,
    radius: number,
    height: number,
    color: number,
    opts?: { landmarkId?: string; hollow?: boolean; nightColor?: number; detail?: boolean },
  ) {
    const cx = this.toGrid(wx) + lx
    const cz = this.toGrid(wz) + lz
    const r = Math.ceil(radius)
    const rSq = radius * radius
    const innerSq = Math.max(0, (radius - 1.15) * (radius - 1.15))
    const hollow = opts?.hollow ?? false
    for (let dy = 0; dy < height; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          const dSq = dx * dx + dz * dz
          if (dSq > rSq) continue
          if (hollow && dSq < innerSq) continue
          this.addWorldCell(cx + dx, ly + dy, cz + dz, color, opts)
        }
      }
    }
  }

  removeCell(ix: number, iy: number, iz: number) {
    const [dx, dz] = getOrigClusterShift(ix * this.unit, iz * this.unit)
    const rx = Math.round(ix + dx / this.unit)
    const rz = Math.round(iz + dz / this.unit)
    this.cells.delete(this.keyOf(rx, Math.round(iy), rz))
  }

  addBox(
    ix0: number,
    iy0: number,
    iz0: number,
    w: number,
    h: number,
    d: number,
    color: number,
    opts?: { landmarkId?: string; hollow?: boolean; nightColor?: number },
  ) {
    const hollow = opts?.hollow ?? false
    for (let dx = 0; dx < w; dx++) {
      for (let dy = 0; dy < h; dy++) {
        for (let dz = 0; dz < d; dz++) {
          if (
            hollow &&
            dx > 0 &&
            dx < w - 1 &&
            dz > 0 &&
            dz < d - 1 &&
            dy < h - 1
          ) {
            continue
          }
          this.addCell(ix0 + dx, iy0 + dy, iz0 + dz, color, opts)
        }
      }
    }
  }

  addCylinder(
    cx: number,
    iy0: number,
    cz: number,
    radius: number,
    height: number,
    color: number,
    opts?: { landmarkId?: string; hollow?: boolean; nightColor?: number },
  ) {
    const r = Math.ceil(radius)
    const rSq = radius * radius
    const innerSq = Math.max(0, (radius - 1.15) * (radius - 1.15))
    const hollow = opts?.hollow ?? false
    for (let dy = 0; dy < height; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          const dSq = dx * dx + dz * dz
          if (dSq > rSq) continue
          if (hollow && dSq < innerSq) continue
          this.addCell(cx + dx, iy0 + dy, cz + dz, color, opts)
        }
      }
    }
  }

  addLocal(
    ox: number,
    oz: number,
    lx: number,
    ly: number,
    lz: number,
    color: number,
    opts?: { landmarkId?: string; nightColor?: number },
  ) {
    this.addCell(this.toGrid(ox) + lx, ly, this.toGrid(oz) + lz, color, opts)
  }

  addLocalBox(
    ox: number,
    oz: number,
    lx: number,
    ly: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    color: number,
    opts?: { landmarkId?: string; hollow?: boolean; nightColor?: number },
  ) {
    this.addBox(this.toGrid(ox) + lx, ly, this.toGrid(oz) + lz, w, h, d, color, opts)
  }

  addLocalCylinder(
    ox: number,
    oz: number,
    lx: number,
    ly: number,
    lz: number,
    radius: number,
    height: number,
    color: number,
    opts?: { landmarkId?: string; hollow?: boolean; nightColor?: number },
  ) {
    this.addCylinder(
      this.toGrid(ox) + lx,
      ly,
      this.toGrid(oz) + lz,
      radius,
      height,
      color,
      opts,
    )
  }

  addMicroTree(wx: number, wz: number, style: 'cypress' | 'olive' | 'pine' | 'sakura') {
    const gx = this.toGrid(wx)
    const gz = this.toGrid(wz)
    const trunk = style === 'sakura' ? 0x5c3a2e : 0x7c4d2b

    if (style === 'sakura') {
      this.addBox(gx, 0, gz, 2, 7, 2, trunk)
      this.addBox(gx - 2, 6, gz, 3, 2, 1, trunk)
      this.addBox(gx + 1, 7, gz - 1, 3, 2, 1, trunk)
      this.addBox(gx, 7, gz + 1, 1, 2, 3, trunk)
      this.addCylinder(gx, 9, gz, 4.6, 2, 0xf472b6, { hollow: true })
      this.addCylinder(gx - 2, 10, gz + 1, 3.3, 2, 0xf9a8d4)
      this.addCylinder(gx + 2, 10, gz - 1, 3.2, 2, 0xfbcfe8)
      this.addCylinder(gx, 12, gz, 3.4, 2, 0xf9a8d4)
      this.addCylinder(gx, 14, gz, 2.0, 1, 0xfdf2f8)
      return
    }

    if (style === 'cypress') {
      this.addBox(gx, 0, gz, 1, 4, 1, trunk)
      for (let y = 3; y <= 13; y++) {
        const rad = y <= 5 ? 1.8 : y <= 10 ? 1.45 : y <= 12 ? 1.0 : 0.4
        const col = y % 2 === 0 ? 0x2d6a4f : 0x3b8462
        this.addCylinder(gx, y, gz, rad, 1, col)
      }
      this.addCell(gx, 14, gz, 0x52b788)
      return
    }

    if (style === 'pine') {
      this.addBox(gx, 0, gz, 1, 5, 1, trunk)
      this.addCylinder(gx, 4, gz, 2.8, 2, 0x2b6e49)
      this.addCylinder(gx, 6, gz, 2.2, 2, 0x368459)
      this.addCylinder(gx, 8, gz, 1.5, 2, 0x459a69)
      this.addCell(gx, 10, gz, 0x5cb87d)
      return
    }

    this.addBox(gx, 0, gz, 1, 4, 1, trunk)
    this.addCell(gx + 1, 4, gz, trunk)
    this.addCell(gx - 1, 4, gz, trunk)
    this.addCylinder(gx, 5, gz, 2.9, 2, 0x4e9f50)
    this.addCylinder(gx, 7, gz, 2.3, 2, 0x67b85e)
    this.addCylinder(gx, 9, gz, 1.2, 1, 0x84cc6c)
  }

  addStreetLamp(wx: number, wz: number) {
    const gx = this.toGrid(wx)
    const gz = this.toGrid(wz)
    this.addBox(gx, 0, gz, 1, 10, 1, 0x334155)
    this.addCell(gx + 1, 9, gz, 0x475569)
    this.addCell(gx + 1, 8, gz, 0xfef08a, { nightColor: 0xfde047 })
  }

  build(): {
    mesh: THREE.InstancedMesh
    glowMesh: THREE.InstancedMesh
    instanceToLandmark: Map<number, string>
    litEntries: Array<{ index: number; dayColor: THREE.Color; nightColor: THREE.Color }>
    glowEntries: Array<{ glowIndex: number; nightColor: THREE.Color; turnOnAt: number }>
    voxelCount: number
  } {
    const visible: MicroVoxelCell[] = []
    for (const cell of this.cells.values()) {
      const { ix, iy, iz } = cell
      const covered =
        this.cells.has(this.keyOf(ix + 1, iy, iz)) &&
        this.cells.has(this.keyOf(ix - 1, iy, iz)) &&
        this.cells.has(this.keyOf(ix, iy + 1, iz)) &&
        (iy === 0 || this.cells.has(this.keyOf(ix, iy - 1, iz))) &&
        this.cells.has(this.keyOf(ix, iy, iz + 1)) &&
        this.cells.has(this.keyOf(ix, iy, iz - 1))
      if (!covered) {
        visible.push(cell)
      }
    }

    const isBrightNightEmitter = (hex: number): boolean => {
      const r = ((hex >> 16) & 0xff) / 255
      const g = ((hex >> 8) & 0xff) / 255
      const b = (hex & 0xff) / 255
      return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2
    }

    const size = this.unit - 0.01
    const geo = new THREE.BoxGeometry(size, size, size)
    const mat = new THREE.MeshStandardMaterial({
      roughness: 0.72,
      metalness: 0.14,
    })
    const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, visible.length))
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.frustumCulled = false

    const dummy = new THREE.Object3D()
    const col = new THREE.Color()
    const instanceToLandmark = new Map<number, string>()
    const litEntries: Array<{ index: number; dayColor: THREE.Color; nightColor: THREE.Color }> = []
    const glowCells: MicroVoxelCell[] = []

    for (let i = 0; i < visible.length; i++) {
      const e = visible[i]
      dummy.position.set(e.ix * this.unit, e.iy * this.unit + this.unit * 0.5, e.iz * this.unit)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      col.setHex(e.color)
      mesh.setColorAt(i, col)

      if (e.landmarkId) {
        instanceToLandmark.set(i, e.landmarkId)
      }
      if (e.nightColor !== undefined) {
        litEntries.push({
          index: i,
          dayColor: new THREE.Color(e.color),
          nightColor: new THREE.Color(e.nightColor),
        })
        if (isBrightNightEmitter(e.nightColor)) {
          glowCells.push(e)
        }
      }
    }

    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true

    // Companion HDR additive self-illuminated InstancedMesh for glowing windows, racks & lanterns
    const glowSize = this.unit - 0.002
    const glowGeo = new THREE.BoxGeometry(glowSize, glowSize, glowSize)
    const glowMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      toneMapped: false,
    })
    const glowMesh = new THREE.InstancedMesh(glowGeo, glowMat, Math.max(1, glowCells.length))
    glowMesh.frustumCulled = false
    glowMesh.visible = false

    const glowEntries: Array<{ glowIndex: number; nightColor: THREE.Color; turnOnAt: number }> = []
    col.setHex(0x000000)

    for (let gi = 0; gi < glowCells.length; gi++) {
      const e = glowCells[gi]
      dummy.position.set(e.ix * this.unit, e.iy * this.unit + this.unit * 0.5, e.iz * this.unit)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      glowMesh.setMatrixAt(gi, dummy.matrix)
      glowMesh.setColorAt(gi, col)

      const storyBucket = Math.floor(e.iy / 4)
      const h = ((e.ix * 73856093) ^ (storyBucket * 19349663) ^ (e.iz * 83492791)) >>> 0
      const turnOnAt = 0.06 + ((h & 63) / 63) * 0.42
      glowEntries.push({
        glowIndex: gi,
        nightColor: new THREE.Color(e.nightColor!),
        turnOnAt,
      })
    }

    glowMesh.instanceMatrix.needsUpdate = true
    if (glowMesh.instanceColor) glowMesh.instanceColor.needsUpdate = true

    return {
      mesh,
      glowMesh,
      instanceToLandmark,
      litEntries,
      glowEntries,
      voxelCount: visible.length,
    }
  }

  /**
   * Partition all 6-neighbor-culled micro-voxels into spatial sector InstancedMesh chunks
   * (`chunkSizeMeters × chunkSizeMeters`) with tight boundingSpheres for true GPU & CPU frustum/LOD culling.
   */
  buildChunked(
    chunkSizeMeters = 48,
    opts?: { skipDetailTier?: boolean },
  ): ChunkedVoxelWorld {
    const skipDetail = opts?.skipDetailTier ?? false
    const isBrightNightEmitter = (hex: number): boolean => {
      const r = ((hex >> 16) & 0xff) / 255
      const g = ((hex >> 8) & 0xff) / 255
      const b = (hex & 0xff) / 255
      return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2
    }

    interface Bucket {
      macro: MicroVoxelCell[]
      detail: MicroVoxelCell[]
      glow: MicroVoxelCell[]
      minX: number
      maxX: number
      minY: number
      maxY: number
      minZ: number
      maxZ: number
    }

    const buckets = new Map<string, Bucket>()
    let totalVoxels = 0

    for (const cell of this.cells.values()) {
      const { ix, iy, iz } = cell
      const covered =
        this.cells.has(this.keyOf(ix + 1, iy, iz)) &&
        this.cells.has(this.keyOf(ix - 1, iy, iz)) &&
        this.cells.has(this.keyOf(ix, iy + 1, iz)) &&
        (iy === 0 || this.cells.has(this.keyOf(ix, iy - 1, iz))) &&
        this.cells.has(this.keyOf(ix, iy, iz + 1)) &&
        this.cells.has(this.keyOf(ix, iy, iz - 1))
      if (covered) continue

      totalVoxels++
      const wx = ix * this.unit
      const wy = iy * this.unit + this.unit * 0.5
      const wz = iz * this.unit
      const cx = Math.floor(wx / chunkSizeMeters)
      const cz = Math.floor(wz / chunkSizeMeters)
      const key = `${cx},${cz}`

      let b = buckets.get(key)
      if (!b) {
        b = {
          macro: [],
          detail: [],
          glow: [],
          minX: wx,
          maxX: wx,
          minY: wy,
          maxY: wy,
          minZ: wz,
          maxZ: wz,
        }
        buckets.set(key, b)
      } else {
        if (wx < b.minX) b.minX = wx
        if (wx > b.maxX) b.maxX = wx
        if (wy < b.minY) b.minY = wy
        if (wy > b.maxY) b.maxY = wy
        if (wz < b.minZ) b.minZ = wz
        if (wz > b.maxZ) b.maxZ = wz
      }

      if (cell.detail) {
        if (!skipDetail) {
          b.detail.push(cell)
        }
      } else {
        b.macro.push(cell)
      }
      if (cell.nightColor !== undefined && isBrightNightEmitter(cell.nightColor)) {
        b.glow.push(cell)
      }
    }

    const size = this.unit - 0.01
    const sharedGeo = new THREE.BoxGeometry(size, size, size)
    const sharedMat = new THREE.MeshStandardMaterial({
      roughness: 0.72,
      metalness: 0.14,
    })

    const glowSize = this.unit - 0.002
    const sharedGlowGeo = new THREE.BoxGeometry(glowSize, glowSize, glowSize)
    const sharedGlowMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      toneMapped: false,
    })

    const dummy = new THREE.Object3D()
    const col = new THREE.Color()
    const chunks: VoxelSectorChunk[] = []

    for (const [key, b] of buckets.entries()) {
      const center = new THREE.Vector3(
        (b.minX + b.maxX) * 0.5,
        (b.minY + b.maxY) * 0.5,
        (b.minZ + b.maxZ) * 0.5,
      )
      const radius =
        Math.hypot(
          (b.maxX - b.minX) * 0.5,
          (b.maxY - b.minY) * 0.5,
          (b.maxZ - b.minZ) * 0.5,
        ) + 0.75
      const boundsSphere = new THREE.Sphere(center, radius)

      // Macro structural tier InstancedMesh
      const macroCells = b.macro.length > 0 ? b.macro : b.detail
      const mesh = new THREE.InstancedMesh(sharedGeo, sharedMat, Math.max(1, macroCells.length))
      mesh.castShadow = true
      mesh.receiveShadow = true
      mesh.frustumCulled = true
      mesh.boundingSphere = boundsSphere.clone()

      const instanceToLandmark = new Map<number, string>()
      const litEntries: Array<{ index: number; dayColor: THREE.Color; nightColor: THREE.Color }> = []

      for (let i = 0; i < macroCells.length; i++) {
        const e = macroCells[i]
        dummy.position.set(e.ix * this.unit, e.iy * this.unit + this.unit * 0.5, e.iz * this.unit)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
        col.setHex(e.color)
        mesh.setColorAt(i, col)
        if (e.landmarkId) instanceToLandmark.set(i, e.landmarkId)
        if (e.nightColor !== undefined) {
          litEntries.push({
            index: i,
            dayColor: new THREE.Color(e.color),
            nightColor: new THREE.Color(e.nightColor),
          })
        }
      }
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.userData.instanceToLandmark = instanceToLandmark

      // Optional fine-detail tier InstancedMesh (automatically distance-culled beyond 185m)
      let detailMesh: THREE.InstancedMesh | null = null
      const detailLitEntries: Array<{
        index: number
        dayColor: THREE.Color
        nightColor: THREE.Color
      }> = []
      if (b.macro.length > 0 && b.detail.length > 0) {
        detailMesh = new THREE.InstancedMesh(sharedGeo, sharedMat, b.detail.length)
        detailMesh.castShadow = false
        detailMesh.receiveShadow = true
        detailMesh.frustumCulled = true
        detailMesh.boundingSphere = boundsSphere.clone()
        const detailMap = new Map<number, string>()
        for (let i = 0; i < b.detail.length; i++) {
          const e = b.detail[i]
          dummy.position.set(
            e.ix * this.unit,
            e.iy * this.unit + this.unit * 0.5,
            e.iz * this.unit,
          )
          dummy.rotation.set(0, 0, 0)
          dummy.scale.set(1, 1, 1)
          dummy.updateMatrix()
          detailMesh.setMatrixAt(i, dummy.matrix)
          col.setHex(e.color)
          detailMesh.setColorAt(i, col)
          if (e.landmarkId) detailMap.set(i, e.landmarkId)
          if (e.nightColor !== undefined) {
            detailLitEntries.push({
              index: i,
              dayColor: new THREE.Color(e.color),
              nightColor: new THREE.Color(e.nightColor),
            })
          }
        }
        detailMesh.instanceMatrix.needsUpdate = true
        if (detailMesh.instanceColor) detailMesh.instanceColor.needsUpdate = true
        detailMesh.userData.instanceToLandmark = detailMap
      }

      // Optional HDR additive night glow InstancedMesh
      let glowMesh: THREE.InstancedMesh | null = null
      const glowEntries: Array<{ glowIndex: number; nightColor: THREE.Color; turnOnAt: number }> =
        []
      if (b.glow.length > 0) {
        glowMesh = new THREE.InstancedMesh(sharedGlowGeo, sharedGlowMat, b.glow.length)
        glowMesh.frustumCulled = true
        glowMesh.boundingSphere = boundsSphere.clone()
        glowMesh.visible = false
        col.setHex(0x000000)
        for (let gi = 0; gi < b.glow.length; gi++) {
          const e = b.glow[gi]
          dummy.position.set(
            e.ix * this.unit,
            e.iy * this.unit + this.unit * 0.5,
            e.iz * this.unit,
          )
          dummy.rotation.set(0, 0, 0)
          dummy.scale.set(1, 1, 1)
          dummy.updateMatrix()
          glowMesh.setMatrixAt(gi, dummy.matrix)
          glowMesh.setColorAt(gi, col)
          const storyBucket = Math.floor(e.iy / 4)
          const h = ((e.ix * 73856093) ^ (storyBucket * 19349663) ^ (e.iz * 83492791)) >>> 0
          const turnOnAt = 0.06 + ((h & 63) / 63) * 0.42
          glowEntries.push({
            glowIndex: gi,
            nightColor: new THREE.Color(e.nightColor!),
            turnOnAt,
          })
        }
        glowMesh.instanceMatrix.needsUpdate = true
        if (glowMesh.instanceColor) glowMesh.instanceColor.needsUpdate = true
      }

      chunks.push({
        key,
        mesh,
        detailMesh,
        glowMesh,
        boundsSphere,
        instanceToLandmark,
        litEntries,
        detailLitEntries,
        glowEntries,
        appliedNightFactor: -1,
        voxelCount: b.macro.length + b.detail.length,
      })
    }

    return {
      chunks,
      sharedGeo,
      sharedMat,
      sharedGlowGeo,
      sharedGlowMat,
      totalVoxels,
    }
  }
}

export interface ApartmentStyle {
  w: number
  d: number
  stories: number
  wallColor: number
  trimColor: number
  baseColor: number
  awningColor: number
  windowDay: number
  windowNight: number
  hasWaterTank?: boolean
  balconyFront?: boolean
}

export function sculptApartmentTower(
  builder: MicroVoxelBuilder,
  ox: number,
  oz: number,
  cfg: ApartmentStyle,
) {
  const { w, d, stories, wallColor, trimColor, baseColor, awningColor, windowDay, windowNight } =
    cfg
  const hw = Math.floor(w / 2)
  const hd = Math.floor(d / 2)
  const floorH = 4
  const totalH = stories * floorH + 2

  builder.addLocalBox(ox, oz, -hw, 0, -hd, w, 4, d, baseColor, { hollow: true })
  builder.addLocalBox(ox, oz, -3, 3, hd, 6, 1, 2, awningColor)
  builder.addLocalBox(ox, oz, -2, 1, hd - 1, 4, 2, 1, 0x38bdf8, { nightColor: 0xfef08a })
  builder.addLocalBox(ox, oz, -hw, 4, -hd, w, totalH - 4, d, wallColor, { hollow: true })

  for (let st = 1; st < stories; st++) {
    const fy = st * floorH + 1
    builder.addLocalBox(ox, oz, -hw, fy - 1, -hd, w, 1, 1, trimColor)
    builder.addLocalBox(ox, oz, -hw, fy - 1, hd - 1, w, 1, 1, trimColor)

    for (let lx = -hw + 2; lx <= hw - 4; lx += 4) {
      const litNight = (lx + st * 3) % 3 !== 0 ? windowNight : 0x1e293b
      builder.addLocalBox(ox, oz, lx, fy, hd - 1, 2, 2, 1, windowDay, { nightColor: litNight })
      builder.addLocalBox(ox, oz, lx, fy, -hd, 2, 2, 1, windowDay, { nightColor: litNight })
      if (cfg.balconyFront !== false && ((lx + st) & 1) === 0) {
        builder.addLocalBox(ox, oz, lx - 1, fy - 1, hd, 4, 1, 1, trimColor)
      }
    }
    for (let lz = -hd + 2; lz <= hd - 4; lz += 4) {
      const litNight = (lz + st * 2) % 3 !== 0 ? windowNight : 0x1e293b
      builder.addLocalBox(ox, oz, -hw, fy, lz, 1, 2, 2, windowDay, { nightColor: litNight })
      builder.addLocalBox(ox, oz, hw - 1, fy, lz, 1, 2, 2, windowDay, { nightColor: litNight })
    }
  }

  builder.addLocalBox(ox, oz, -hw, totalH, -hd, w, 1, d, trimColor, { hollow: true })
  builder.addLocalBox(ox, oz, -hw + 2, totalH, -hd + 2, 3, 2, 3, 0x475569, { hollow: true })
  // Glowing rooftop penthouse/stairwell crown window & aviation beacon on taller residential towers
  builder.addLocalBox(ox, oz, -hw + 3, totalH + 1, -hd + 4, 1, 1, 1, windowDay, {
    nightColor: windowNight,
  })
  if (stories >= 6) {
    builder.addLocal(ox, oz, -hw, totalH + 1, -hd, 0xef4444, { nightColor: 0xfb7185 })
    builder.addLocal(ox, oz, hw - 1, totalH + 1, hd - 1, 0xef4444, { nightColor: 0xfb7185 })
  }
  if (cfg.hasWaterTank !== false) {
    builder.addLocalBox(ox, oz, 1, totalH, -2, 1, 2, 1, 0x475569)
    builder.addLocalBox(ox, oz, 3, totalH, -2, 1, 2, 1, 0x475569)
    builder.addLocalBox(ox, oz, 1, totalH + 2, -3, 3, 3, 3, 0x92400e, { hollow: true })
  }
}

export function createLedSignTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  bgHex = '#07101D',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = bgHex
    ctx.fillRect(0, 0, 1024, 256)

    ctx.fillStyle = 'rgba(255,255,255,0.035)'
    for (let y = 0; y < 256; y += 8) {
      ctx.fillRect(0, y, 1024, 2)
    }

    ctx.strokeStyle = accentHex
    ctx.lineWidth = 10
    ctx.strokeRect(14, 14, 996, 228)

    ctx.fillStyle = accentHex
    ctx.fillRect(36, 36, 14, 184)

    ctx.fillStyle = '#F8FAFC'
    ctx.font = '900 48px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.textAlign = 'left'
    ctx.fillText(title, 76, 114, 912)

    ctx.fillStyle = accentHex
    ctx.font = '700 32px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.fillText(subtitle, 76, 182, 912)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}
