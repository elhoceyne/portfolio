import * as THREE from 'three'
import {
  WALKABLE_BRIDGES,
  WALKABLE_ISLAND_DECKS,
  clamp,
  registerNaturalTerrainSampler,
} from './soualaisland-archipelago-layout'

export interface NaturalTerrainHandle {
  group: THREE.Group
  terrainMesh: THREE.Mesh
  terrainMeshes: THREE.Mesh[]
  terrainMat: THREE.MeshStandardMaterial
  walkableMeshes: THREE.Object3D[]
  disposableTextures: THREE.Texture[]
  update: (t: number, nightFactor: number, viewFrustum?: THREE.Frustum, camPos?: THREE.Vector3) => void
}

const OCEAN_Y = -0.72

// =========================================================================
// DETERMINISTIC 2D VALUE NOISE, FBM & RIDGED-MULTIFRACTAL ALPINE NOISE
// =========================================================================
function hash2(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123
  return n - Math.floor(n)
}

function noise2(x: number, z: number): number {
  const ix = Math.floor(x)
  const iz = Math.floor(z)
  const fx = x - ix
  const fz = z - iz
  const ux = fx * fx * (3 - 2 * fx)
  const uz = fz * fz * (3 - 2 * fz)

  const a = hash2(ix, iz)
  const b = hash2(ix + 1, iz)
  const c = hash2(ix, iz + 1)
  const d = hash2(ix + 1, iz + 1)
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz
}

function fbm2(x: number, z: number, octaves = 4): number {
  let v = 0
  let amp = 0.5
  let freq = 1
  for (let i = 0; i < octaves; i++) {
    v += amp * noise2(x * freq, z * freq)
    freq *= 2.03
    amp *= 0.5
  }
  return v
}

function ridgedFbm2(x: number, z: number, octaves = 4): number {
  let v = 0
  let amp = 0.55
  let freq = 1
  let weight = 1
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(noise2(x * freq, z * freq) * 2 - 1)
    const ridge = n * n * weight
    weight = clamp(ridge * 1.85, 0.25, 1)
    v += ridge * amp
    freq *= 2.08
    amp *= 0.48
  }
  return v
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

// Signed distance to axis-aligned box (< 0 inside, > 0 outside)
function sdBox2(x: number, z: number, minX: number, maxX: number, minZ: number, maxZ: number): number {
  const cx = (minX + maxX) * 0.5
  const cz = (minZ + maxZ) * 0.5
  const hx = (maxX - minX) * 0.5
  const hz = (maxZ - minZ) * 0.5
  const dx = Math.abs(x - cx) - hx
  const dz = Math.abs(z - cz) - hz
  return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0)
}

// =========================================================================
// ARCHIPELAGO MOUNTAIN MASSIFS, COASTAL HEADLANDS & VERDANT RESERVE RIDGES
// =========================================================================
interface MountainPeakSpec {
  cx: number
  cz: number
  rx: number
  rz: number
  height: number
  ridgeFreq: number
  cragPower: number
}

const MOUNTAIN_PEAKS: readonly MountainPeakSpec[] = [
  // 1. NORTH-CENTRAL GIANT ISLAND: MOUNT SOUALA ALPINE MASSIF (behind Google AI Datacenter Campus)
  { cx: -12, cz: -178, rx: 42, rz: 26, height: 40.0, ridgeFreq: 0.048, cragPower: 1.35 },
  { cx: 30, cz: -172, rx: 28, rz: 20, height: 31.0, ridgeFreq: 0.055, cragPower: 1.3 },
  { cx: -54, cz: -166, rx: 26, rz: 20, height: 26.0, ridgeFreq: 0.056, cragPower: 1.25 },
  { cx: -70, cz: -118, rx: 14, rz: 22, height: 10.5, ridgeFreq: 0.068, cragPower: 1.12 },

  // 2. NORTHEAST INDUSTRIAL BACKDROP HILLS (behind NE Industrial Manufacturing Island)
  { cx: 154, cz: -148, rx: 20, rz: 20, height: 23.0, ridgeFreq: 0.064, cragPower: 1.26 },
  { cx: 116, cz: -156, rx: 28, rz: 16, height: 20.0, ridgeFreq: 0.062, cragPower: 1.22 },

  // 3. WEST METROPOLIS: PACIFIC COASTAL MOUNTAINS (behind West CBD & Uptown)
  { cx: -286, cz: -34, rx: 22, rz: 44, height: 35.0, ridgeFreq: 0.048, cragPower: 1.32 },
  { cx: -272, cz: -118, rx: 30, rz: 24, height: 29.0, ridgeFreq: 0.054, cragPower: 1.28 },
  { cx: -202, cz: -134, rx: 38, rz: 18, height: 24.0, ridgeFreq: 0.058, cragPower: 1.22 },
  { cx: -284, cz: 10, rx: 20, rz: 18, height: 19.0, ridgeFreq: 0.066, cragPower: 1.2 },

  // 4. SOUTH-WEST NIRO VILLAGE: MEDITERRANEAN MOUNTAINS
  { cx: -262, cz: 146, rx: 18, rz: 36, height: 29.0, ridgeFreq: 0.052, cragPower: 1.28 },
  { cx: -192, cz: 198, rx: 38, rz: 18, height: 24.0, ridgeFreq: 0.058, cragPower: 1.24 },
  { cx: -130, cz: 194, rx: 22, rz: 18, height: 18.0, ridgeFreq: 0.066, cragPower: 1.18 },

  // 5. SOUTH-EAST BIOTECH & HARBOR: EMERALD HARBOR MOUNTAINS
  { cx: 22, cz: 204, rx: 40, rz: 19, height: 29.0, ridgeFreq: 0.052, cragPower: 1.3 },
  { cx: 90, cz: 158, rx: 18, rz: 32, height: 24.0, ridgeFreq: 0.058, cragPower: 1.25 },
  // Dramatic natural granite sea-stacks rising out of the Southern Fjord flanking the 69m viaduct
  { cx: -86, cz: 135, rx: 11, rz: 10, height: 11.8, ridgeFreq: 0.11, cragPower: 1.4 },
  { cx: -66, cz: 92, rx: 10, rz: 9, height: 10.2, ridgeFreq: 0.12, cragPower: 1.4 },

  // 6. EAST NATIONAL NATURE RESERVE: MOUNT SAKURA & RESERVE PEAKS
  { cx: 266, cz: -24, rx: 22, rz: 42, height: 35.0, ridgeFreq: 0.048, cragPower: 1.32 },
  { cx: 264, cz: 46, rx: 22, rz: 38, height: 30.0, ridgeFreq: 0.052, cragPower: 1.28 },
  { cx: 218, cz: -88, rx: 34, rz: 20, height: 24.0, ridgeFreq: 0.056, cragPower: 1.24 },
  { cx: 214, cz: 88, rx: 34, rz: 20, height: 22.0, ridgeFreq: 0.058, cragPower: 1.22 },
]

// Rolling verdant nature ridges inside the East National Nature Reserve (y ~ 5..11m) framing the Wildlife Lake at (216, 8)
const EAST_RESERVE_RIDGES: readonly MountainPeakSpec[] = [
  { cx: 240, cz: -40, rx: 18, rz: 15, height: 9.8, ridgeFreq: 0.068, cragPower: 1.08 },
  { cx: 198, cz: -48, rx: 16, rz: 14, height: 7.8, ridgeFreq: 0.072, cragPower: 1.05 },
  { cx: 242, cz: 46, rx: 18, rz: 15, height: 10.4, ridgeFreq: 0.065, cragPower: 1.08 },
  { cx: 196, cz: 52, rx: 16, rz: 14, height: 7.4, ridgeFreq: 0.072, cragPower: 1.05 },
  { cx: 248, cz: 8, rx: 12, rz: 16, height: 6.2, ridgeFreq: 0.075, cragPower: 1.04 },
]

// 6 Giant Islands + Southern Fjord sea-stacks (each rendered as an individually frustum-culled mesh)
interface IslandRegionBounds {
  id: string
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  step: number
  style: 'alpine' | 'pacific' | 'mediterranean' | 'emerald' | 'sakura' | 'basalt'
  treeCap: number
  rockCap: number
  shrubCap: number
}

const ISLAND_REGIONS: readonly IslandRegionBounds[] = [
  {
    id: 'region-core',
    minX: -82,
    maxX: 54,
    minZ: -198,
    maxZ: 24,
    step: 2.2,
    style: 'alpine',
    treeCap: 380,
    rockCap: 80,
    shrubCap: 95,
  },
  {
    id: 'region-oss',
    minX: 60,
    maxX: 172,
    minZ: -172,
    maxZ: -20,
    step: 2.2,
    style: 'basalt',
    treeCap: 240,
    rockCap: 65,
    shrubCap: 65,
  },
  {
    id: 'region-west',
    minX: -304,
    maxX: -108,
    minZ: -152,
    maxZ: 34,
    step: 2.3,
    style: 'pacific',
    treeCap: 480,
    rockCap: 95,
    shrubCap: 110,
  },
  {
    id: 'region-niro',
    minX: -278,
    maxX: -100,
    minZ: 88,
    maxZ: 214,
    step: 2.3,
    style: 'mediterranean',
    treeCap: 380,
    rockCap: 85,
    shrubCap: 95,
  },
  {
    id: 'region-medical',
    minX: -52,
    maxX: 106,
    minZ: 88,
    maxZ: 222,
    step: 2.3,
    style: 'emerald',
    treeCap: 360,
    rockCap: 80,
    shrubCap: 95,
  },
  {
    id: 'region-garden',
    minX: 114,
    maxX: 286,
    minZ: -108,
    maxZ: 108,
    step: 2.3,
    style: 'sakura',
    treeCap: 560,
    rockCap: 95,
    shrubCap: 130,
  },
  {
    id: 'region-fjord-stacks',
    minX: -100,
    maxX: -52,
    minZ: 80,
    maxZ: 148,
    step: 1.85,
    style: 'basalt',
    treeCap: 24,
    rockCap: 24,
    shrubCap: 18,
  },
]

// Bridge water channels where ocean must remain deeply open underneath bridges (outside island decks)
interface WaterChannelBox {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  margin: number
}

const WATER_CHANNELS: readonly WaterChannelBox[] = [
  // Bosphorus Strait
  { minX: -118.0, maxX: -41.0, minZ: -44.0, maxZ: 18.0, margin: 7.0 },
  // Golden Gate Bay Strait
  { minX: -280.0, maxX: -128.0, minZ: 25.0, maxZ: 97.5, margin: 7.0 },
  // China Dragon Strait
  { minX: 47.0, maxX: 121.8, minZ: -24.0, maxZ: 40.0, margin: 7.0 },
  // Central Cable-Stayed Bay
  { minX: -36.0, maxX: 36.0, minZ: 17.5, maxZ: 97.5, margin: 7.0 },
  // Southern Fjord Channel
  { minX: -108.0, maxX: -45.0, minZ: 100.5, maxZ: 235.0, margin: 6.0 },
  // OSS Industrial Strait (extends north between Google AI Campus maxX=42 and NE Industrial Island minX=72)
  { minX: 45.0, maxX: 69.0, minZ: -175.0, maxZ: -32.0, margin: 5.5 },
  // Garden Koi River Channel
  { minX: 152.7, maxX: 158.9, minZ: -35.0, maxZ: 34.0, margin: 1.6 },
  // Niro Summit Footbridge Lagoon Inlet
  { minX: -186.0, maxX: -162.0, minZ: 157.0, maxZ: 160.6, margin: 1.5 },
]

// Compute minimum signed distance to any WALKABLE_ISLAND_DECK (<= 0 inside any inhabited deck)
function signedDistToDecks(x: number, z: number): { dist: number; island: number } {
  let best = 9999
  let bestIsland = 1
  for (let i = 0; i < WALKABLE_ISLAND_DECKS.length; i++) {
    const d = WALKABLE_ISLAND_DECKS[i]
    const sd = sdBox2(x, z, d.minX, d.maxX, d.minZ, d.maxZ)
    if (sd < best) {
      best = sd
      bestIsland = d.island
    }
  }
  return { dist: best, island: bestIsland }
}

// Check if point is strictly inside the carved Garden Koi River
function koiRiverDepth(x: number, z: number): number {
  const sd = sdBox2(x, z, 152.9, 158.7, -34.5, 33.5)
  if (sd >= 2.0) return 0
  return 1 - smoothstep(-0.3, 1.8, sd)
}

// Organic FBM-warped Emerald Freshwater Wildlife Lake inside Giant Island 3 (East National Nature Reserve)
export function wildlifeLakeMask(x: number, z: number): number {
  const dx = (x - 216) / 18
  const dz = (z - 8) / 13
  const dRaw = Math.hypot(dx, dz)
  if (dRaw > 1.45) return 0
  const warp =
    (fbm2(x * 0.045 + 9.2, z * 0.045 - 6.4, 3) - 0.5) * 0.34 +
    (fbm2(x * 0.11 - 2.7, z * 0.11 + 4.1, 2) - 0.5) * 0.1
  const d = dRaw + warp
  if (d >= 1.05) return 0
  return 1 - smoothstep(0.55, 1.05, d)
}

// Rolling verdant nature ridges inside the East Reserve around the Wildlife Lake
function evaluateEastReserveRidge(x: number, z: number, lakeMask: number): number {
  if (x < 176 || x > 274 || z < -86 || z > 86) return 0
  const lakeRadial = Math.hypot((x - 216) / 18, (z - 8) / 13)
  if (lakeMask > 0.01 || lakeRadial < 1.15) return 0

  const westProtect = smoothstep(178, 194, x)
  const lakeProtect = smoothstep(1.15, 1.55, lakeRadial)
  const warpLow = (fbm2(x * 0.035 + 2.4, z * 0.035 - 5.1, 3) - 0.5) * 7.5

  let ridgeSum = 0
  for (let i = 0; i < EAST_RESERVE_RIDGES.length; i++) {
    const pk = EAST_RESERVE_RIDGES[i]
    const wx = (x - pk.cx + warpLow) / pk.rx
    const wz = (z - pk.cz - warpLow * 0.7) / pk.rz
    const r2 = wx * wx + wz * wz
    if (r2 >= 2.2) continue
    const env = Math.exp(-r2 * 1.48)
    const ridge = ridgedFbm2(x * pk.ridgeFreq + i * 2.9, z * pk.ridgeFreq - i * 1.7, 3)
    const h = pk.height * env * Math.pow(clamp(0.45 + ridge * 0.72, 0, 1.25), pk.cragPower)
    if (h > ridgeSum) {
      ridgeSum = h + ridgeSum * 0.18
    } else {
      ridgeSum += h * 0.18
    }
  }
  return ridgeSum * westProtect * lakeProtect
}

// Compute organic natural terrain elevation at any world (x, z)
export function evaluateNaturalTerrainHeight(x: number, z: number): {
  y: number
  deckDist: number
  nearestIsland: number
  mountainSignal: number
  koiMask: number
  lakeMask: number
  eastRidgeY: number
} {
  const { dist: deckDist, island: nearestIsland } = signedDistToDecks(x, z)
  const koiMask = koiRiverDepth(x, z)
  const lakeMask = wildlifeLakeMask(x, z)

  // Inside the carved Koi river channel between Garden Island 4A & 4B
  if (koiMask > 0.01 && deckDist > -0.8) {
    return {
      y: -0.68 * koiMask,
      deckDist,
      nearestIsland,
      mountainSignal: 0,
      koiMask,
      lakeMask,
      eastRidgeY: 0,
    }
  }

  // Strictly inside an inhabited plaza/campus/garden deck
  if (deckDist <= 0) {
    const koiDepress = koiMask * -0.66
    if (lakeMask > 0.01) {
      // Smoothly carve the Emerald Freshwater Wildlife Lake basin inside east-nature-valley
      const lakeY = -0.015 * (1 - lakeMask) + -0.66 * lakeMask
      return {
        y: Math.min(-0.015, koiDepress, lakeY),
        deckDist,
        nearestIsland,
        mountainSignal: 0,
        koiMask,
        lakeMask,
        eastRidgeY: 0,
      }
    }
    const eastRidgeY = evaluateEastReserveRidge(x, z, lakeMask)
    if (eastRidgeY > 0.02) {
      return {
        y: -0.015 + eastRidgeY,
        deckDist,
        nearestIsland,
        mountainSignal: eastRidgeY,
        koiMask,
        lakeMask,
        eastRidgeY,
      }
    }
    return {
      y: Math.min(-0.015, koiDepress),
      deckDist,
      nearestIsland,
      mountainSignal: 0,
      koiMask,
      lakeMask,
      eastRidgeY: 0,
    }
  }

  // Domain-warped organic shoreline expansion around built decks (completely eliminates 90° box corners!)
  const coastNoiseLow = fbm2(x * 0.026 + 4.3, z * 0.026 - 2.1, 4) - 0.5
  const coastNoiseFine = fbm2(x * 0.078 - 7.4, z * 0.078 + 5.2, 3) - 0.5
  // Organic natural coastal apron extends 9..24m beyond built areas with natural coves & headlands
  const apronWidth = 14.5 + coastNoiseLow * 18.0 + coastNoiseFine * 5.2
  const coastRatio = deckDist / Math.max(4.5, apronWidth)

  // Smooth natural coastal profile: 0.0m near plaza -> gentle grassy bluff / golden beach -> subsea shelf (-2.4m)
  let baseCoastY = -2.4
  if (coastRatio < 1.35) {
    const landCurve = 1 - smoothstep(0.18, 1.18, coastRatio)
    const hillUndulation = (fbm2(x * 0.055 + 1.2, z * 0.055 + 3.4, 3) - 0.35) * 3.4
    const coastalRoll = smoothstep(0.08, 0.55, coastRatio) * (1 - smoothstep(0.65, 1.05, coastRatio))
    baseCoastY = -2.35 + landCurve * 2.45 + coastalRoll * Math.max(0, hillUndulation)
  }

  // Accumulate sculpted 3D alpine/coastal mountain ranges & sea-stacks
  let mtnSum = 0
  let mtnEnvelopeMax = 0
  for (let i = 0; i < MOUNTAIN_PEAKS.length; i++) {
    const pk = MOUNTAIN_PEAKS[i]
    // Organic FBM warp on peak footprint so ridges are irregular & geological, never circular cones
    const wx = (x - pk.cx + coastNoiseLow * 12.0) / pk.rx
    const wz = (z - pk.cz + coastNoiseFine * 10.0) / pk.rz
    const r2 = wx * wx + wz * wz
    if (r2 >= 2.4) continue
    const env = Math.exp(-r2 * 1.42)
    const ridge = ridgedFbm2(x * pk.ridgeFreq + i * 3.7, z * pk.ridgeFreq - i * 2.3, 4)
    const crag = Math.pow(clamp(0.42 + ridge * 0.85, 0, 1.35), pk.cragPower)
    const h = pk.height * env * crag
    if (h > mtnSum) {
      // Smooth-max blending creates authentic intersecting alpine mountain ridges & saddles
      mtnSum = h + mtnSum * 0.22
    } else {
      mtnSum += h * 0.22
    }
    if (env > mtnEnvelopeMax) mtnEnvelopeMax = env
  }

  // Smoothly suppress mountains right next to built roads/buildings (ramp starts at deckDist > 2.2m)
  const mtnProtect = smoothstep(2.0, 13.5, deckDist)
  const mountainY = mtnSum * mtnProtect
  // Mountain foothills themselves also lift surrounding sea floor into rocky peninsulas
  const mountainLandBase = mtnEnvelopeMax > 0.08 ? -2.2 + smoothstep(0.08, 0.42, mtnEnvelopeMax) * 2.8 : -2.4
  const eastRidgeY = evaluateEastReserveRidge(x, z, lakeMask)
  let y = Math.max(baseCoastY, mountainLandBase) + mountainY + eastRidgeY

  // Guarantee deep open ocean water across all bridge channels & straits (outside decks)
  let waterCarve = 0
  for (let i = 0; i < WATER_CHANNELS.length; i++) {
    const wc = WATER_CHANNELS[i]
    const sd = sdBox2(x, z, wc.minX, wc.maxX, wc.minZ, wc.maxZ)
    if (sd < wc.margin) {
      const c = 1 - smoothstep(-1.0, wc.margin, sd)
      if (c > waterCarve) waterCarve = c
    }
  }
  if (waterCarve > 0) {
    // Only carve outside built decks, smoothly tapering toward the bridge abutments
    const carveWeight = waterCarve * smoothstep(0.2, 3.2, deckDist)
    y = y * (1 - carveWeight) + -2.25 * carveWeight
  }

  // Ensure smooth transition at deckDist -> 0 so terrain meets plazas with zero cliffs or seams
  if (deckDist < 2.2 && waterCarve < 0.25) {
    const edgeT = smoothstep(0.0, 2.2, deckDist)
    y = (-0.015 + eastRidgeY) * (1 - edgeT) + y * edgeT
  }

  if (lakeMask > 0.01) {
    y = y * (1 - lakeMask) + -0.66 * lakeMask
  }

  return {
    y,
    deckDist,
    nearestIsland,
    mountainSignal: mountainY + eastRidgeY,
    koiMask,
    lakeMask,
    eastRidgeY,
  }
}

// Strict validator for Double-Click Teleportation: allows flat plazas, streets, parks, and gentle sandy shores,
// while strictly rejecting open ocean, Koi river, Emerald Wildlife Lake water, alpine mountains, ridges, and steep cliffs.
export function isNaturalTerrainTeleportSafe(x: number, z: number): {
  ok: boolean
  y: number
  reason: 'ok' | 'ocean' | 'water' | 'mountain' | 'slope'
} {
  const center = evaluateNaturalTerrainHeight(x, z)
  if (center.y < -0.18) {
    return { ok: false, y: center.y, reason: 'ocean' }
  }
  if (center.koiMask > 0.16 || center.lakeMask > 0.24) {
    return { ok: false, y: center.y, reason: 'water' }
  }
  if (center.y > 1.85 || center.mountainSignal > 1.15 || center.eastRidgeY > 1.35) {
    return { ok: false, y: center.y, reason: 'mountain' }
  }
  const eps = 0.9
  const hx1 = evaluateNaturalTerrainHeight(x + eps, z).y
  const hx0 = evaluateNaturalTerrainHeight(x - eps, z).y
  const hz1 = evaluateNaturalTerrainHeight(x, z + eps).y
  const hz0 = evaluateNaturalTerrainHeight(x, z - eps).y
  if (Math.min(hx1, hx0, hz1, hz0) < -0.32) {
    return { ok: false, y: center.y, reason: 'ocean' }
  }
  if (Math.max(hx1, hx0, hz1, hz0) > 2.1) {
    return { ok: false, y: center.y, reason: 'mountain' }
  }
  const slope = Math.hypot((hx1 - hx0) / (2 * eps), (hz1 - hz0) / (2 * eps))
  if (slope > 0.34) {
    return { ok: false, y: center.y, reason: 'slope' }
  }
  return { ok: true, y: center.y, reason: 'ok' }
}

// Fast terrain sampler for player Walk Mode (allows walking right onto sandy beaches, gentle hills & lake shores!)
function sampleWalkableTerrain(x: number, z: number): { y: number; walkable: boolean } {
  const s = evaluateNaturalTerrainHeight(x, z)
  // Deep center of the Emerald Freshwater Wildlife Lake is non-walkable while shores stay walkable
  if (s.lakeMask > 0.45) {
    return { y: s.y, walkable: false }
  }
  if ((s.lakeMask <= 0.01 && s.y < -0.22) || s.y > 6.8) {
    return { y: s.y, walkable: false }
  }
  // Finite-difference slope check so steep cliffs & mountain faces act as natural solid barriers
  const eps = 0.85
  const hx = evaluateNaturalTerrainHeight(x + eps, z).y
  const hz = evaluateNaturalTerrainHeight(x, z + eps).y
  const slope = Math.hypot((hx - s.y) / eps, (hz - s.y) / eps)
  return {
    y: s.y,
    walkable: slope <= 0.46,
  }
}

// =========================================================================
// ORGANIC MICRO-GRAIN SURFACE TEXTURE (ADDS TACTILE GRASS/SAND/ROCK DETAIL)
// =========================================================================
function createOrganicTerrainGrainTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#EAEAEA'
    ctx.fillRect(0, 0, size, size)
    const scale = size / 512
    const speckCount = Math.round(4800 * scale * scale)
    const blotchCount = Math.round(160 * scale * scale)
    // Subtle multi-scale mineral & foliage organic speckle (multiplied with vertex colors)
    for (let i = 0; i < speckCount; i++) {
      const rx = (i * 197 + ((i * 31) % 97)) % size
      const ry = (i * 353 + ((i * 47) % 89)) % size
      const sz = 1 + (i % (size <= 256 ? 3 : 4))
      const light = i % 3 === 0
      ctx.fillStyle = light ? 'rgba(255, 255, 255, 0.14)' : 'rgba(40, 48, 42, 0.11)'
      ctx.fillRect(rx, ry, sz, sz)
    }
    for (let i = 0; i < blotchCount; i++) {
      const rx = (i * 131) % size
      const ry = (i * 227) % size
      const rad = (14 + (i % 5) * 10) * scale
      const g = ctx.createRadialGradient(rx, ry, Math.max(1, 2 * scale), rx, ry, rad)
      g.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(30,45,35,0.10)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(rx, ry, rad, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.needsUpdate = true
  return tex
}

// =========================================================================
// BIOME VERTEX COLOR CLASSIFIER (LUSH EMERALD HILLS, PARKS, URBAN, ROCK, SNOW)
// =========================================================================
const cShoal = new THREE.Color(0x7ca297)
const cWetSand = new THREE.Color(0xc9b07e)
const cBeachSand = new THREE.Color(0xecd9a8)
const cParkEmerald = new THREE.Color(0x42ba5c)
const cGrassLush = new THREE.Color(0x4ca950)
const cGrassDeep = new THREE.Color(0x317c42)
const cGrassMeadow = new THREE.Color(0x6ec056)
const cGrassSakura = new THREE.Color(0x46bd68)
const cHighlandMoss = new THREE.Color(0x447846)
const cCliffBasalt = new THREE.Color(0x4c5868)
const cRockGranite = new THREE.Color(0x738192)
const cRockLight = new THREE.Color(0x96a5b9)
const cSnowCap = new THREE.Color(0xf4f8fc)
const cPlazaStone = new THREE.Color(0x9ca4ad)
const cPlazaWarm = new THREE.Color(0xc9c0ae)
const cIndConcrete = new THREE.Color(0xa5aeb8)
const cIndSlate = new THREE.Color(0x8d97a4)
const cUrbanGranite = new THREE.Color(0xb2bac4)
const cUrbanTravertine = new THREE.Color(0xcbc3b4)
const cKoiBed = new THREE.Color(0x3a7d76)

function computeBiomeVertexColor(
  x: number,
  y: number,
  z: number,
  ny: number,
  deckDist: number,
  nearestIsland: number,
  style: IslandRegionBounds['style'],
  koiMask: number,
  lakeMask: number,
  eastRidgeY: number,
  out: THREE.Color,
): void {
  const slope = 1 - clamp(ny, 0, 1)
  const m1 = fbm2(x * 0.08 + 5.1, z * 0.08 - 3.7, 3)
  const m2 = fbm2(x * 0.22 - 1.9, z * 0.22 + 8.3, 2)

  // Emerald Freshwater Wildlife Lake sandy shoal & clear turquoise-slate basin bed
  if (lakeMask > 0.08) {
    if (lakeMask < 0.48) {
      const shoreT = smoothstep(0.08, 0.48, lakeMask)
      out.copy(cBeachSand).lerp(cWetSand, shoreT * 0.65).lerp(cKoiBed, shoreT * 0.72)
    } else {
      out.copy(cKoiBed).lerp(cShoal, m1 * 0.32).lerp(cWetSand, m2 * 0.18)
    }
    return
  }

  // Carved Garden Koi Riverbed
  if (koiMask > 0.35 && y < -0.15) {
    out.copy(cKoiBed).lerp(cWetSand, m2 * 0.35)
    return
  }

  // Deep underwater seabed -> turquoise shoal -> wet sand
  if (y < -0.62) {
    out.copy(cShoal).lerp(cWetSand, smoothstep(-1.6, -0.62, y) * 0.65)
    return
  }

  // Inhabited macro decks (flat plazas, industrial campuses, downtown sidewalks & lush parks)
  if (deckDist <= 0.6 && eastRidgeY <= 0.35) {
    // 1. Metropolis Central Park (x in [-274, -206], z in [-14, 18]) -> vibrant emerald park lawn
    if (x >= -274 && x <= -206 && z >= -14 && z <= 18) {
      out.copy(cParkEmerald).lerp(cGrassMeadow, m1 * 0.52).lerp(cGrassLush, m2 * 0.25)
      return
    }

    // 2. Google AI Datacenter Campus (x in [-64, 42], z in [-154, -76]) -> light industrial concrete/slate framed by green grass verges
    if (x >= -64 && x <= 42 && z >= -154 && z <= -76) {
      const sd = sdBox2(x, z, -64, 42, -154, -76)
      const padT = smoothstep(-1.4, -5.2, sd)
      out.copy(cParkEmerald).lerp(cGrassLush, m1 * 0.45)
      if (padT > 0.01) {
        const padCol = tmpAuxColor.copy(cIndConcrete).lerp(cIndSlate, m1 * 0.48 + m2 * 0.18)
        out.lerp(padCol, padT)
      }
      return
    }

    // 3. NE Industrial Island (x in [72, 156], z in [-148, -36]) -> light industrial concrete/slate framed by green grass verges
    if (x >= 72 && x <= 156 && z >= -148 && z <= -36) {
      const sd = sdBox2(x, z, 72, 156, -148, -36)
      const padT = smoothstep(-1.4, -5.0, sd)
      out.copy(cParkEmerald).lerp(cGrassLush, m1 * 0.45)
      if (padT > 0.01) {
        const padCol = tmpAuxColor.copy(cIndConcrete).lerp(cIndSlate, m1 * 0.52 + m2 * 0.2)
        out.lerp(padCol, padT)
      }
      return
    }

    // 4. West Downtown CBD (x in [-284, -124], z in [-120, 20], outside Central Park) -> clean urban granite/travertine sidewalks
    if (x >= -284 && x <= -124 && z >= -120 && z <= 20) {
      const sdCbd = sdBox2(x, z, -284, -124, -120, 20)
      const vergeT = smoothstep(-0.8, -4.0, sdCbd)
      out.copy(cParkEmerald).lerp(cGrassMeadow, m1 * 0.45)
      if (vergeT > 0.01) {
        const urbanCol = tmpAuxColor.copy(cUrbanGranite).lerp(cUrbanTravertine, m1 * 0.46 + m2 * 0.2)
        out.lerp(urbanCol, vergeT * 0.94)
      }
      return
    }

    // 5. East National Nature Reserve & Hangout Garden -> vibrant emerald botanical lawn
    if (nearestIsland === 6 || style === 'sakura') {
      out.copy(cParkEmerald).lerp(cGrassSakura, 0.45).lerp(cGrassMeadow, m1 * 0.5)
      return
    }

    // 6. SW Niro Village, University Town & Mediterranean Coastal Park
    if (nearestIsland === 3 || style === 'mediterranean') {
      out.copy(cParkEmerald).lerp(cGrassMeadow, 0.5 + m1 * 0.35)
      if (m2 > 0.72) out.lerp(cPlazaWarm, 0.22)
      return
    }

    // 7. SE Biotech, Medical City & Waterfront Healing Park
    if (nearestIsland === 4 || style === 'emerald') {
      if (z >= 154.8) {
        // Waterfront Healing Park -> vibrant emerald park lawn
        out.copy(cParkEmerald).lerp(cGrassMeadow, m1 * 0.48)
      } else {
        out.copy(cParkEmerald).lerp(cGrassLush, 0.45 + m1 * 0.35)
        const craneStone = 1 - smoothstep(4, 20, Math.hypot(x - 28, z - 138))
        if (craneStone > 0) out.lerp(cPlazaStone, craneStone * 0.72)
        if (x >= 38 && x <= 84 && z >= 106 && z <= 152) {
          out.lerp(cIndConcrete, 0.35 + m1 * 0.18)
        }
      }
      return
    }

    // 8. North-Central Hyperscale Core & Central Plaza
    if (nearestIsland === 1 || nearestIsland === 5) {
      out.copy(cParkEmerald).lerp(cGrassLush, 0.5 + m1 * 0.35)
      const dcDist = Math.hypot((x + 6) * 0.85, (z + 39) * 1.05) + (m1 - 0.5) * 12
      const plazaDist = Math.hypot((x - 4) * 0.8, (z - 2) * 1.1) + (m1 - 0.5) * 10
      const stoneBlend = clamp(1 - smoothstep(14, 28, dcDist), 0, 1) * 0.7
      const warmBlend = clamp(1 - smoothstep(10, 24, plazaDist), 0, 1) * 0.66
      if (stoneBlend > 0) out.lerp(cPlazaStone, stoneBlend)
      if (warmBlend > 0) out.lerp(cPlazaWarm, warmBlend)
      return
    }

    // Fallback lush coastal lawn
    out.copy(cParkEmerald).lerp(cGrassMeadow, m1 * 0.5)
    return
  }

  // Coastal golden beach sand vs steep basalt sea cliffs
  if (y < 0.58) {
    if (slope > 0.32) {
      out.copy(cCliffBasalt).lerp(cRockGranite, m2 * 0.5)
    } else {
      const beachMix = smoothstep(-0.62, 0.25, y)
      out.copy(cWetSand).lerp(cBeachSand, beachMix)
      if (y > 0.28) {
        out.lerp(cGrassMeadow, smoothstep(0.28, 0.58, y) * 0.75)
      }
    }
    return
  }

  // High alpine snow-capped summits (snow line raised to y > 28.5 so foothills stay lush emerald green!)
  const snowLine = 28.5 + (m1 - 0.5) * 4.8
  if (y > snowLine && slope < 0.58) {
    const snowK = smoothstep(snowLine, snowLine + 4.8, y) * (1 - smoothstep(0.38, 0.58, slope))
    out.copy(cRockGranite).lerp(cRockLight, m2 * 0.45).lerp(cSnowCap, snowK)
    return
  }

  // Steep alpine cliffs & high mountain granite strata (bare rock threshold raised to slope > 0.50 || y > 21.5 + m1 * 3.5)
  if (slope > 0.5 || y > 21.5 + m1 * 3.5) {
    const rockDark = smoothstep(0.5, 0.72, slope)
    out.copy(cRockGranite).lerp(cCliffBasalt, rockDark * 0.5).lerp(cRockLight, m2 * 0.3)
    if (y < 23.0 && slope < 0.56) {
      out.lerp(cHighlandMoss, (1 - smoothstep(0.46, 0.56, slope)) * 0.58)
    }
    return
  }

  // Lush rolling emerald foothills & deeply forested mountain slopes
  const baseGrass =
    style === 'sakura'
      ? cGrassSakura
      : style === 'mediterranean'
        ? cGrassMeadow
        : style === 'emerald'
          ? cParkEmerald
          : cGrassLush
  out.copy(baseGrass).lerp(cGrassDeep, smoothstep(4.0, 17.5, y) * 0.58 + m1 * 0.26)
  if (y > 14.5) {
    out.lerp(cHighlandMoss, smoothstep(14.5, 21.5, y) * 0.55)
  }
}

const tmpAuxColor = new THREE.Color()

// =========================================================================
// MAIN BUILDER: PER-REGION FRUSTUM-CULLED TERRAIN, WILDLIFE LAKE, FORESTS & WATERFALL
// =========================================================================
export function buildNaturalArchipelagoTerrain(opts?: { compactMobile?: boolean }): NaturalTerrainHandle {
  const compactMobile = opts?.compactMobile ?? false
  const group = new THREE.Group()
  group.name = 'soualaisland-natural-terrain'

  const terrainMeshes: THREE.Mesh[] = []
  const walkableMeshes: THREE.Object3D[] = []
  const disposableTextures: THREE.Texture[] = []

  // Register walkable natural terrain callback so players can walk onto beaches, hills & lake shores
  registerNaturalTerrainSampler(sampleWalkableTerrain)

  const grainTex = createOrganicTerrainGrainTexture(compactMobile ? 256 : 512)
  disposableTextures.push(grainTex)

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: grainTex,
    roughness: 0.88,
    metalness: 0.03,
  })

  const surfMat = new THREE.MeshBasicMaterial({
    color: 0xe6f8ff,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  const tmpCol = new THREE.Color()

  // 1. GENERATE ONE FRUSTUM-CULLED TERRAIN MESH & SURF MESH PER ISLAND_REGION
  const regionTerrainEntries: Array<{ mesh: THREE.Mesh; surfMesh?: THREE.Mesh; center: THREE.Vector3; radius: number }> = []

  for (const region of ISLAND_REGIONS) {
    const positions: number[] = []
    const uvs: number[] = []
    const colors: number[] = []
    const indices: number[] = []
    const surfPositions: number[] = []
    const surfIndices: number[] = []

    const effectiveStep = compactMobile ? region.step * 1.55 : region.step
    const cols = Math.ceil((region.maxX - region.minX) / effectiveStep) + 1
    const rows = Math.ceil((region.maxZ - region.minZ) / effectiveStep) + 1
    const dx = (region.maxX - region.minX) / (cols - 1)
    const dz = (region.maxZ - region.minZ) / (rows - 1)

    const gridY = new Float32Array(cols * rows)
    const gridDeckDist = new Float32Array(cols * rows)
    const gridIsland = new Uint8Array(cols * rows)
    const gridKoi = new Float32Array(cols * rows)
    const gridLake = new Float32Array(cols * rows)
    const gridEastRidge = new Float32Array(cols * rows)

    for (let r = 0; r < rows; r++) {
      const z = region.minZ + r * dz
      for (let c = 0; c < cols; c++) {
        const x = region.minX + c * dx
        const idx = r * cols + c
        const s = evaluateNaturalTerrainHeight(x, z)
        gridY[idx] = s.y
        gridDeckDist[idx] = s.deckDist
        gridIsland[idx] = s.nearestIsland
        gridKoi[idx] = s.koiMask
        gridLake[idx] = s.lakeMask
        gridEastRidge[idx] = s.eastRidgeY
      }
    }

    const vMap = new Int32Array(cols * rows).fill(-1)
    let vertexOffset = 0

    const getOrCreateVertex = (c: number, r: number): number => {
      const idx = r * cols + c
      if (vMap[idx] !== -1) return vMap[idx]
      const x = region.minX + c * dx
      const z = region.minZ + r * dz
      let y = gridY[idx]

      // Prevent Z-fighting on the 1-cell border where region-oss meets region-garden
      if (region.id === 'region-oss' && x > 113.5 && z > -108.5) {
        y -= 0.025
      }

      const yL = gridY[r * cols + Math.max(0, c - 1)]
      const yR = gridY[r * cols + Math.min(cols - 1, c + 1)]
      const yD = gridY[Math.max(0, r - 1) * cols + c]
      const yU = gridY[Math.min(rows - 1, r + 1) * cols + c]
      const nx = (yL - yR) / (2 * dx)
      const nz = (yD - yU) / (2 * dz)
      const ny = 1 / Math.hypot(nx, 1, nz)

      computeBiomeVertexColor(
        x,
        gridY[idx],
        z,
        ny,
        gridDeckDist[idx],
        gridIsland[idx],
        region.style,
        gridKoi[idx],
        gridLake[idx],
        gridEastRidge[idx],
        tmpCol,
      )

      const vid = vertexOffset++
      vMap[idx] = vid
      positions.push(x, y, z)
      uvs.push(x * 0.08, z * 0.08)
      colors.push(tmpCol.r, tmpCol.g, tmpCol.b)
      return vid
    }

    const surfLevel = OCEAN_Y + 0.04 // -0.68

    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const x0 = region.minX + c * dx
        const z0 = region.minZ + r * dz

        // Skip quads strictly inside region-garden's overlap zone so region-oss & region-garden never Z-fight
        if (region.id === 'region-oss' && x0 >= 114 + dx && z0 >= -108 + dz) continue

        const i00 = r * cols + c
        const i10 = r * cols + (c + 1)
        const i01 = (r + 1) * cols + c
        const i11 = (r + 1) * cols + (c + 1)
        const y00 = gridY[i00]
        const y10 = gridY[i10]
        const y01 = gridY[i01]
        const y11 = gridY[i11]

        // Skip quads completely buried deep underwater
        if (y00 < -2.05 && y10 < -2.05 && y01 < -2.05 && y11 < -2.05) continue

        const v00 = getOrCreateVertex(c, r)
        const v10 = getOrCreateVertex(c + 1, r)
        const v01 = getOrCreateVertex(c, r + 1)
        const v11 = getOrCreateVertex(c + 1, r + 1)

        indices.push(v00, v01, v10)
        indices.push(v10, v01, v11)

        // Extract organic shoreline surf foam ribbon wherever quad crosses ocean level (y = -0.68)
        const aboveCount =
          (y00 >= surfLevel ? 1 : 0) +
          (y10 >= surfLevel ? 1 : 0) +
          (y01 >= surfLevel ? 1 : 0) +
          (y11 >= surfLevel ? 1 : 0)
        if (aboveCount > 0 && aboveCount < 4) {
          if (gridKoi[i00] > 0.2 || gridLake[i00] > 0.05) continue

          const crossPts: Array<[number, number]> = []
          const addEdgeCross = (
            ax: number,
            az: number,
            ay: number,
            bx: number,
            bz: number,
            by: number,
          ) => {
            if ((ay >= surfLevel) === (by >= surfLevel)) return
            const t = (surfLevel - ay) / (by - ay)
            crossPts.push([ax + (bx - ax) * t, az + (bz - az) * t])
          }
          addEdgeCross(x0, z0, y00, x0 + dx, z0, y10)
          addEdgeCross(x0 + dx, z0, y10, x0 + dx, z0 + dz, y11)
          addEdgeCross(x0 + dx, z0 + dz, y11, x0, z0 + dz, y01)
          addEdgeCross(x0, z0 + dz, y01, x0, z0, y00)

          if (crossPts.length >= 2) {
            const [p0x, p0z] = crossPts[0]
            const [p1x, p1z] = crossPts[1]
            const ex = p1x - p0x
            const ez = p1z - p0z
            const elen = Math.hypot(ex, ez)
            if (elen > 0.05) {
              const px = (-ez / elen) * 0.9
              const pz = (ex / elen) * 0.9
              const base = surfPositions.length / 3
              const sy = OCEAN_Y + 0.055
              surfPositions.push(
                p0x - px,
                sy,
                p0z - pz,
                p0x + px,
                sy,
                p0z + pz,
                p1x + px,
                sy,
                p1z + pz,
                p1x - px,
                sy,
                p1z - pz,
              )
              surfIndices.push(base, base + 1, base + 2, base, base + 2, base + 3)
            }
          }
        }
      }
    }

    const regionGeo = new THREE.BufferGeometry()
    regionGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    regionGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    regionGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    regionGeo.setIndex(indices)
    regionGeo.computeVertexNormals()
    regionGeo.computeBoundingBox()
    regionGeo.computeBoundingSphere()

    const regionMesh = new THREE.Mesh(regionGeo, terrainMat)
    regionMesh.name = `terrain-${region.id}`
    regionMesh.castShadow = true
    regionMesh.receiveShadow = true
    regionMesh.frustumCulled = true
    group.add(regionMesh)
    terrainMeshes.push(regionMesh)

    let regionSurfMesh: THREE.Mesh | undefined
    if (surfIndices.length > 0) {
      const surfGeo = new THREE.BufferGeometry()
      surfGeo.setAttribute('position', new THREE.Float32BufferAttribute(surfPositions, 3))
      surfGeo.setIndex(surfIndices)
      surfGeo.computeBoundingSphere()
      regionSurfMesh = new THREE.Mesh(surfGeo, surfMat)
      regionSurfMesh.name = `surf-${region.id}`
      regionSurfMesh.frustumCulled = true
      group.add(regionSurfMesh)
    }

    const bs = regionGeo.boundingSphere ?? new THREE.Sphere(new THREE.Vector3(), 60)
    regionTerrainEntries.push({
      mesh: regionMesh,
      surfMesh: regionSurfMesh,
      center: bs.center.clone(),
      radius: bs.radius,
    })
  }

  // Expose additional region meshes in walkableMeshes so legacy callers pushing [terrainMesh, ...walkableMeshes] hit all islands
  for (let i = 1; i < terrainMeshes.length; i++) {
    walkableMeshes.push(terrainMeshes[i])
  }

  // 2. ADD SCULPTED DISTANT HORIZON MOUNTAIN ISLANDS (RADIUS 330–390m; 6 ON DESKTOP, 3 LOWER-SEG ON COMPACT MOBILE)
  const allDistantMountainIslands: Array<[number, number, number, number, number]> = [
    // [cx, cz, radiusX, radiusZ, peakHeight] — compacted to 330–390m radius around the archipelago
    [-135, -330, 56, 44, 36],
    [165, -315, 56, 44, 36],
    [368, -45, 48, 56, 38],
    [275, 240, 56, 46, 36],
    [-45, 345, 62, 44, 34],
    [-365, 68, 48, 44, 36],
  ]
  const distantMountainIslands = compactMobile
    ? [allDistantMountainIslands[0], allDistantMountainIslands[2], allDistantMountainIslands[4]]
    : allDistantMountainIslands

  for (let di = 0; di < distantMountainIslands.length; di++) {
    const [cx, cz, rx, rz, maxH] = distantMountainIslands[di]
    const segs = compactMobile ? 10 : 16
    const hPos: number[] = []
    const hUvs: number[] = []
    const hCols: number[] = []
    const hIdx: number[] = []
    const vGrid: number[][] = []
    let vOff = 0

    for (let r = 0; r <= segs; r++) {
      const row: number[] = []
      const vz = -1.15 + (r / segs) * 2.3
      for (let c = 0; c <= segs; c++) {
        const vx = -1.15 + (c / segs) * 2.3
        const wx = cx + vx * rx
        const wz = cz + vz * rz
        const warp = (fbm2(wx * 0.02 + di * 3.1, wz * 0.02 - di * 1.9, 3) - 0.5) * 0.45
        const rad = Math.hypot(vx, vz) + warp
        const env = Math.max(0, 1 - smoothstep(0.15, 1.08, rad))
        const ridge = ridgedFbm2(wx * 0.036 + di * 5.2, wz * 0.036 + di * 2.7, 3)
        const h = env > 0 ? -1.4 + env * (2.2 + maxH * Math.pow(env, 0.85) * (0.55 + ridge * 0.65)) : -1.8

        const col = tmpCol
        if (h < 0.45) {
          col.copy(cBeachSand)
        } else if (h > 28.5) {
          col.copy(cRockGranite).lerp(cSnowCap, smoothstep(28.5, 34.5, h))
        } else if (h > 21.0) {
          col.copy(cRockGranite).lerp(cHighlandMoss, 0.35)
        } else {
          col.copy(cGrassDeep).lerp(cGrassLush, ridge * 0.58)
        }

        const vid = vOff++
        hPos.push(wx, h, wz)
        hUvs.push(wx * 0.04, wz * 0.04)
        hCols.push(col.r, col.g, col.b)
        row.push(vid)
      }
      vGrid.push(row)
    }

    for (let r = 0; r < segs; r++) {
      for (let c = 0; c < segs; c++) {
        const v00 = vGrid[r][c]
        const v10 = vGrid[r][c + 1]
        const v01 = vGrid[r + 1][c]
        const v11 = vGrid[r + 1][c + 1]
        hIdx.push(v00, v01, v10, v10, v01, v11)
      }
    }

    const horizonGeo = new THREE.BufferGeometry()
    horizonGeo.setAttribute('position', new THREE.Float32BufferAttribute(hPos, 3))
    horizonGeo.setAttribute('uv', new THREE.Float32BufferAttribute(hUvs, 2))
    horizonGeo.setAttribute('color', new THREE.Float32BufferAttribute(hCols, 3))
    horizonGeo.setIndex(hIdx)
    horizonGeo.computeVertexNormals()
    horizonGeo.computeBoundingBox()
    horizonGeo.computeBoundingSphere()

    const horizonMesh = new THREE.Mesh(horizonGeo, terrainMat)
    horizonMesh.name = `terrain-horizon-${di}`
    horizonMesh.castShadow = false
    horizonMesh.receiveShadow = false
    horizonMesh.frustumCulled = true
    group.add(horizonMesh)
  }

  // 3. EMERALD FRESHWATER WILDLIFE LAKE SURFACE MESH (Giant Island 3 — East National Nature Reserve, center 216, 8)
  const lakePos: number[] = []
  const lakeUvs: number[] = []
  const lakeIdx: number[] = []
  const lakeCols = compactMobile ? 20 : 28
  const lakeRows = compactMobile ? 16 : 22
  const lakeMinX = 190
  const lakeMaxX = 242
  const lakeMinZ = -11
  const lakeMaxZ = 27
  const ldx = (lakeMaxX - lakeMinX) / lakeCols
  const ldz = (lakeMaxZ - lakeMinZ) / lakeRows
  const lMap = new Int32Array((lakeCols + 1) * (lakeRows + 1)).fill(-1)
  let lOff = 0

  const getLakeVert = (c: number, r: number): number => {
    const id = r * (lakeCols + 1) + c
    if (lMap[id] !== -1) return lMap[id]
    const lx = lakeMinX + c * ldx
    const lz = lakeMinZ + r * ldz
    const vid = lOff++
    lMap[id] = vid
    lakePos.push(lx, 0, lz)
    lakeUvs.push(c / lakeCols, r / lakeRows)
    return vid
  }

  for (let r = 0; r < lakeRows; r++) {
    for (let c = 0; c < lakeCols; c++) {
      const x0 = lakeMinX + c * ldx
      const z0 = lakeMinZ + r * ldz
      const mMax = Math.max(
        wildlifeLakeMask(x0, z0),
        wildlifeLakeMask(x0 + ldx, z0),
        wildlifeLakeMask(x0, z0 + ldz),
        wildlifeLakeMask(x0 + ldx, z0 + ldz),
      )
      if (mMax <= 0.1) continue
      const v00 = getLakeVert(c, r)
      const v10 = getLakeVert(c + 1, r)
      const v01 = getLakeVert(c, r + 1)
      const v11 = getLakeVert(c + 1, r + 1)
      lakeIdx.push(v00, v01, v10, v10, v01, v11)
    }
  }

  const lakeGeo = new THREE.BufferGeometry()
  lakeGeo.setAttribute('position', new THREE.Float32BufferAttribute(lakePos, 3))
  lakeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(lakeUvs, 2))
  lakeGeo.setIndex(lakeIdx)
  lakeGeo.computeVertexNormals()
  lakeGeo.computeBoundingBox()
  lakeGeo.computeBoundingSphere()

  const lakeMat = new THREE.MeshStandardMaterial({
    color: 0x16b8a2,
    emissive: 0x0d9488,
    emissiveIntensity: 0.16,
    roughness: 0.15,
    metalness: 0.12,
    transparent: true,
    opacity: 0.84,
  })
  const wildlifeLakeMesh = new THREE.Mesh(lakeGeo, lakeMat)
  wildlifeLakeMesh.name = 'emerald-wildlife-lake-surface'
  wildlifeLakeMesh.position.y = -0.14
  wildlifeLakeMesh.receiveShadow = true
  wildlifeLakeMesh.frustumCulled = true
  group.add(wildlifeLakeMesh)

  // 4. COMPACT STONE HARBOR QUAY APRONS AT THE 2 MARITIME SHIPPING DOCKS
  const wharfStoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.84 })
  const wharfDeckMat = new THREE.MeshStandardMaterial({ color: 0x8a95a3, roughness: 0.82 })
  const harborDocks: Array<[number, number, number, number]> = [
    [-189.2, -54.0, 20.0, 20.0],
    [29.8, 136.5, 12.2, 26.0],
  ]
  for (const [hx, hz, hw, hd] of harborDocks) {
    const quayWall = new THREE.Mesh(new THREE.BoxGeometry(hw + 0.6, 0.78, hd + 0.6), wharfStoneMat)
    quayWall.position.set(hx, -0.4, hz)
    quayWall.receiveShadow = true
    quayWall.frustumCulled = true
    group.add(quayWall)

    const quayTop = new THREE.Mesh(new THREE.BoxGeometry(hw, 0.05, hd), wharfDeckMat)
    quayTop.position.set(hx, -0.01, hz)
    quayTop.receiveShadow = true
    quayTop.frustumCulled = true
    group.add(quayTop)
    walkableMeshes.push(quayTop)
  }

  // 5. PER-REGION SECTOR-CHUNKED FORESTS (~2,400 TREES, ~520 ROCKS, ~600 SHRUBS/WILDFLOWERS)
  interface TreePlacement {
    x: number
    y: number
    z: number
    scale: number
    rotY: number
    kind: 'pine' | 'cypress' | 'oak' | 'sakura'
    colorHex: number
  }
  interface RockPlacement {
    x: number
    y: number
    z: number
    sx: number
    sy: number
    sz: number
    rx: number
    ry: number
    rz: number
    colorHex: number
  }
  interface ShrubPlacement {
    x: number
    y: number
    z: number
    scale: number
    colorHex: number
  }
  interface RegionFoliageCluster {
    id: string
    center: THREE.Vector3
    boundsSphere: THREE.Sphere
    meshes: THREE.InstancedMesh[]
    shadowCasters: THREE.InstancedMesh[]
  }

  const nearAnyBridge = (x: number, z: number): boolean => {
    for (let i = 0; i < WALKABLE_BRIDGES.length; i++) {
      const b = WALKABLE_BRIDGES[i]
      if (x >= b.minX - 4.0 && x <= b.maxX + 4.0 && z >= b.minZ - 4.0 && z <= b.maxZ + 4.0) {
        return true
      }
    }
    return false
  }

  // Shared geometries & materials across all per-region InstancedMesh clusters
  const dummy = new THREE.Object3D()
  const col = new THREE.Color()
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.26, 1.8, 6)
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.92 })
  const coneGeo = new THREE.ConeGeometry(1.15, 2.75, 7)
  const foliageMat = new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0.02 })
  const roundGeo = new THREE.DodecahedronGeometry(1.25, 1)
  const rockGeo = new THREE.DodecahedronGeometry(1.0, 0)
  const rockMat = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0.05 })
  const shrubGeo = new THREE.IcosahedronGeometry(0.55, 0)
  const shrubMat = new THREE.MeshStandardMaterial({ roughness: 0.88 })

  const regionFoliageClusters: RegionFoliageCluster[] = []

  const expandPointBox = (box: THREE.Box3, x: number, y: number, z: number, rXZ: number, rYDown: number, rYUp: number) => {
    box.expandByPoint(tmpBoxPt.set(x - rXZ, y - rYDown, z - rXZ))
    box.expandByPoint(tmpBoxPt.set(x + rXZ, y + rYUp, z + rXZ))
  }
  const tmpBoxPt = new THREE.Vector3()

  for (let ri = 0; ri < ISLAND_REGIONS.length; ri++) {
    const reg = ISLAND_REGIONS[ri]
    const treeCap = compactMobile ? Math.round(reg.treeCap * 0.42) : reg.treeCap
    const rockCap = compactMobile ? Math.round(reg.rockCap * 0.42) : reg.rockCap
    const shrubCap = compactMobile ? Math.round(reg.shrubCap * 0.42) : reg.shrubCap
    const spanX = reg.maxX - reg.minX
    const spanZ = reg.maxZ - reg.minZ
    const areaSamples = Math.min(
      compactMobile ? 1600 : 2800,
      Math.max(compactMobile ? 180 : 260, Math.floor((spanX * spanZ) / (compactMobile ? 32 : 22))),
    )

    const trees: TreePlacement[] = []
    const rocks: RockPlacement[] = []
    const shrubs: ShrubPlacement[] = []

    for (let s = 0; s < areaSamples; s++) {
      if (trees.length >= treeCap && rocks.length >= rockCap && shrubs.length >= shrubCap) {
        break
      }

      const u1 = hash2(s * 1.37 + ri * 71.1, s * 2.91 + ri * 19.3)
      const u2 = hash2(s * 3.13 + ri * 43.7, s * 1.79 + ri * 83.9)
      const u3 = hash2(s * 5.07 + ri * 17.9, s * 4.21 + ri * 29.1)
      const x = reg.minX + u1 * spanX
      const z = reg.minZ + u2 * spanZ

      // Avoid double-scattering where region-oss overlaps region-garden
      if (reg.id === 'region-oss' && x >= 114 && z >= -108) continue
      if (nearAnyBridge(x, z)) continue
      // Keep Mount Souala Alpine Waterfall chute & plunge pool clear of trees
      if (Math.hypot(x + 22, z + 158.5) < 9.5) continue

      const sample = evaluateNaturalTerrainHeight(x, z)
      // Stay out of the Emerald Wildlife Lake & Koi River
      if (sample.lakeMask > 0.01 || sample.koiMask > 0.05) continue
      // Stay outside inhabited plazas/roads/buildings EXCEPT elevated verdant ridges inside the East Reserve
      const onEastRidge = reg.id === 'region-garden' && sample.eastRidgeY > 0.75
      if (sample.deckDist < 2.6 && !onEastRidge) continue
      if (sample.y < -0.45) continue

      const eps = 1.1
      const hx = evaluateNaturalTerrainHeight(x + eps, z).y
      const hz = evaluateNaturalTerrainHeight(x, z + eps).y
      const slope = Math.hypot((hx - sample.y) / eps, (hz - sample.y) / eps)

      // Coastal & Alpine Granite Boulders
      if (
        rocks.length < rockCap &&
        ((sample.y >= -0.45 && sample.y <= 1.25 && u3 < 0.2) ||
          (sample.y > 14.5 && sample.y < 27.5 && slope > 0.36 && u3 < 0.28))
      ) {
        const baseSc = 0.65 + u3 * 2.1
        rocks.push({
          x,
          y: sample.y + baseSc * 0.22,
          z,
          sx: baseSc * (0.9 + hash2(s, ri) * 0.6),
          sy: baseSc * (0.55 + hash2(ri, s) * 0.5),
          sz: baseSc * (0.85 + u1 * 0.55),
          rx: u1 * Math.PI,
          ry: u2 * Math.PI * 2,
          rz: u3 * 0.8,
          colorHex: sample.y < 0.8 ? 0x64748b : u3 > 0.16 ? 0x7c8a9b : 0x526071,
        })
        continue
      }

      // Lush 3D Mountain, Foothill & Nature Reserve Forests (y in [0.55, 19.8], moderate slope)
      if (trees.length < treeCap && sample.y >= 0.55 && sample.y <= 19.8 && slope <= 0.68 && u3 < 0.74) {
        let kind: TreePlacement['kind'] = 'pine'
        let colorHex = 0x2f7047
        if (reg.style === 'sakura') {
          kind = u3 < 0.26 ? 'sakura' : u3 < 0.52 ? 'oak' : 'pine'
          colorHex =
            kind === 'sakura'
              ? s % 2 === 0
                ? 0xf472b6
                : 0xf9a8d4
              : kind === 'oak'
                ? 0x45a853
                : 0x2b6e49
        } else if (reg.style === 'mediterranean') {
          kind = u3 < 0.3 ? 'cypress' : 'oak'
          colorHex = kind === 'cypress' ? 0x2d6a4f : 0x52a34c
        } else if (reg.style === 'pacific' || reg.style === 'emerald') {
          kind = u3 < 0.44 ? 'pine' : 'oak'
          colorHex = kind === 'pine' ? (s % 2 === 0 ? 0x266642 : 0x337f52) : 0x4aa850
        } else {
          kind = u3 < 0.72 ? 'pine' : 'oak'
          colorHex = sample.y > 13.5 ? 0x295b45 : s % 2 === 0 ? 0x2d7049 : 0x3d8858
        }

        trees.push({
          x,
          y: sample.y - 0.12,
          z,
          scale: 0.78 + hash2(s * 2.1, ri * 9.7) * 0.82,
          rotY: u3 * Math.PI * 2,
          kind,
          colorHex,
        })
        continue
      }

      // Coastal Shrubs, Alpine Ferns & Vibrant Wildflower Clusters
      if (shrubs.length < shrubCap && sample.y >= 0.35 && sample.y <= 15.0 && slope <= 0.58 && u3 > 0.64) {
        let colorHex = s % 2 === 0 ? 0x3b8f4d : 0x56b056
        if (reg.style === 'sakura' && s % 3 === 0) {
          colorHex = s % 6 === 0 ? 0xf472b6 : 0xfb7185
        } else if (s % 7 === 0) {
          colorHex = 0xfacc15 // sunny meadow wildflowers
        } else if (s % 9 === 0) {
          colorHex = 0xa78bfa // lavender/alpine heather wildflowers
        }
        shrubs.push({
          x,
          y: sample.y + 0.16,
          z,
          scale: 0.55 + u2 * 0.78,
          colorHex,
        })
      }
    }

    const clusterMeshes: THREE.InstancedMesh[] = []
    const clusterShadowCasters: THREE.InstancedMesh[] = []
    const clusterBox = new THREE.Box3()

    const pineTrees = trees.filter((t) => t.kind === 'pine' || t.kind === 'cypress')
    const roundTrees = trees.filter((t) => t.kind === 'oak' || t.kind === 'sakura')

    if (trees.length > 0) {
      const trunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length)
      trunkMesh.name = `forest-trunks-${reg.id}`
      trunkMesh.castShadow = true
      trunkMesh.receiveShadow = true
      trunkMesh.frustumCulled = true
      const box = new THREE.Box3()

      for (let i = 0; i < trees.length; i++) {
        const tr = trees[i]
        dummy.position.set(tr.x, tr.y + 0.85 * tr.scale, tr.z)
        dummy.rotation.set(0, tr.rotY, 0)
        dummy.scale.set(tr.scale, tr.scale, tr.scale)
        dummy.updateMatrix()
        trunkMesh.setMatrixAt(i, dummy.matrix)
        expandPointBox(box, tr.x, tr.y, tr.z, tr.scale * 0.5, 0.2, tr.scale * 2.0)
      }
      trunkMesh.instanceMatrix.needsUpdate = true
      trunkMesh.boundingBox = box
      trunkMesh.boundingSphere = box.getBoundingSphere(new THREE.Sphere())
      clusterBox.union(box)
      group.add(trunkMesh)
      clusterMeshes.push(trunkMesh)
      clusterShadowCasters.push(trunkMesh)
    }

    if (pineTrees.length > 0) {
      const coniferMesh = new THREE.InstancedMesh(coneGeo, foliageMat, pineTrees.length * 2)
      coniferMesh.name = `forest-conifers-${reg.id}`
      coniferMesh.castShadow = true
      coniferMesh.receiveShadow = true
      coniferMesh.frustumCulled = true
      const box = new THREE.Box3()

      for (let i = 0; i < pineTrees.length; i++) {
        const tr = pineTrees[i]
        const isCypress = tr.kind === 'cypress'
        const radSc = isCypress ? 0.56 : 1.0
        const hSc = isCypress ? 1.45 : 1.0
        col.setHex(tr.colorHex)

        // Lower tier cone
        dummy.position.set(tr.x, tr.y + 2.3 * tr.scale, tr.z)
        dummy.rotation.set(0, tr.rotY, 0)
        dummy.scale.set(tr.scale * radSc, tr.scale * hSc, tr.scale * radSc)
        dummy.updateMatrix()
        coniferMesh.setMatrixAt(i * 2, dummy.matrix)
        coniferMesh.setColorAt(i * 2, col)

        // Upper tier cone
        dummy.position.set(tr.x, tr.y + 3.55 * tr.scale, tr.z)
        dummy.rotation.set(0, tr.rotY + 0.5, 0)
        dummy.scale.set(tr.scale * radSc * 0.72, tr.scale * hSc * 0.85, tr.scale * radSc * 0.72)
        dummy.updateMatrix()
        coniferMesh.setMatrixAt(i * 2 + 1, dummy.matrix)
        col.offsetHSL(0, 0, 0.04)
        coniferMesh.setColorAt(i * 2 + 1, col)

        expandPointBox(box, tr.x, tr.y, tr.z, tr.scale * 1.4, 0, tr.scale * (3.6 + 1.6 * hSc))
      }
      coniferMesh.instanceMatrix.needsUpdate = true
      if (coniferMesh.instanceColor) coniferMesh.instanceColor.needsUpdate = true
      coniferMesh.boundingBox = box
      coniferMesh.boundingSphere = box.getBoundingSphere(new THREE.Sphere())
      clusterBox.union(box)
      group.add(coniferMesh)
      clusterMeshes.push(coniferMesh)
      clusterShadowCasters.push(coniferMesh)
    }

    if (roundTrees.length > 0) {
      const roundMesh = new THREE.InstancedMesh(roundGeo, foliageMat, roundTrees.length)
      roundMesh.name = `forest-crowns-${reg.id}`
      roundMesh.castShadow = true
      roundMesh.receiveShadow = true
      roundMesh.frustumCulled = true
      const box = new THREE.Box3()

      for (let i = 0; i < roundTrees.length; i++) {
        const tr = roundTrees[i]
        col.setHex(tr.colorHex)
        dummy.position.set(tr.x, tr.y + 2.55 * tr.scale, tr.z)
        dummy.rotation.set(0, tr.rotY, 0)
        dummy.scale.set(tr.scale * 1.15, tr.scale * 0.88, tr.scale * 1.15)
        dummy.updateMatrix()
        roundMesh.setMatrixAt(i, dummy.matrix)
        roundMesh.setColorAt(i, col)
        expandPointBox(box, tr.x, tr.y, tr.z, tr.scale * 1.6, 0, tr.scale * 4.2)
      }
      roundMesh.instanceMatrix.needsUpdate = true
      if (roundMesh.instanceColor) roundMesh.instanceColor.needsUpdate = true
      roundMesh.boundingBox = box
      roundMesh.boundingSphere = box.getBoundingSphere(new THREE.Sphere())
      clusterBox.union(box)
      group.add(roundMesh)
      clusterMeshes.push(roundMesh)
      clusterShadowCasters.push(roundMesh)
    }

    if (rocks.length > 0) {
      const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rocks.length)
      rockMesh.name = `forest-rocks-${reg.id}`
      rockMesh.castShadow = true
      rockMesh.receiveShadow = true
      rockMesh.frustumCulled = true
      const box = new THREE.Box3()

      for (let i = 0; i < rocks.length; i++) {
        const rk = rocks[i]
        col.setHex(rk.colorHex)
        dummy.position.set(rk.x, rk.y, rk.z)
        dummy.rotation.set(rk.rx, rk.ry, rk.rz)
        dummy.scale.set(rk.sx, rk.sy, rk.sz)
        dummy.updateMatrix()
        rockMesh.setMatrixAt(i, dummy.matrix)
        rockMesh.setColorAt(i, col)
        const maxR = Math.max(rk.sx, rk.sy, rk.sz) * 1.2
        expandPointBox(box, rk.x, rk.y, rk.z, maxR, maxR, maxR)
      }
      rockMesh.instanceMatrix.needsUpdate = true
      if (rockMesh.instanceColor) rockMesh.instanceColor.needsUpdate = true
      rockMesh.boundingBox = box
      rockMesh.boundingSphere = box.getBoundingSphere(new THREE.Sphere())
      clusterBox.union(box)
      group.add(rockMesh)
      clusterMeshes.push(rockMesh)
      clusterShadowCasters.push(rockMesh)
    }

    if (shrubs.length > 0) {
      const shrubMesh = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubs.length)
      shrubMesh.name = `forest-shrubs-${reg.id}`
      shrubMesh.receiveShadow = true
      shrubMesh.frustumCulled = true
      const box = new THREE.Box3()

      for (let i = 0; i < shrubs.length; i++) {
        const sh = shrubs[i]
        col.setHex(sh.colorHex)
        dummy.position.set(sh.x, sh.y, sh.z)
        dummy.rotation.set(0, i * 0.7, 0)
        dummy.scale.set(sh.scale * 1.2, sh.scale * 0.72, sh.scale * 1.1)
        dummy.updateMatrix()
        shrubMesh.setMatrixAt(i, dummy.matrix)
        shrubMesh.setColorAt(i, col)
        expandPointBox(box, sh.x, sh.y, sh.z, sh.scale * 0.85, sh.scale * 0.5, sh.scale * 0.85)
      }
      shrubMesh.instanceMatrix.needsUpdate = true
      if (shrubMesh.instanceColor) shrubMesh.instanceColor.needsUpdate = true
      shrubMesh.boundingBox = box
      shrubMesh.boundingSphere = box.getBoundingSphere(new THREE.Sphere())
      clusterBox.union(box)
      group.add(shrubMesh)
      clusterMeshes.push(shrubMesh)
    }

    if (clusterMeshes.length > 0 && !clusterBox.isEmpty()) {
      const boundsSphere = clusterBox.getBoundingSphere(new THREE.Sphere())
      regionFoliageClusters.push({
        id: reg.id,
        center: boundsSphere.center.clone(),
        boundsSphere,
        meshes: clusterMeshes,
        shadowCasters: clusterShadowCasters,
      })
    }
  }

  // 6. MOUNT SOUALA ALPINE WATERFALL & TURQUOISE PLUNGE POOL (x = -22.0, z = -165.0..-152.0)
  const waterfallGroup = new THREE.Group()
  waterfallGroup.name = 'mount-souala-alpine-waterfall'
  group.add(waterfallGroup)

  const waterfallWaterMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.32,
    transparent: true,
    opacity: 0.82,
    roughness: 0.16,
  })
  // 6 terrain-hugging cascade segments from z = -165.0 down to z = -152.0 behind the Google AI Datacenter Campus
  const wfStartZ = -165.0
  const wfEndZ = -152.0
  const wfSegCount = 6
  const wfStepZ = (wfEndZ - wfStartZ) / wfSegCount
  for (let seg = 0; seg < wfSegCount; seg++) {
    const z0 = wfStartZ + seg * wfStepZ
    const z1 = z0 + wfStepZ + 0.12
    const y0 = Math.max(0.18, evaluateNaturalTerrainHeight(-22.0, z0).y + 0.38)
    const y1 = Math.max(0.14, evaluateNaturalTerrainHeight(-22.0, z1).y + 0.32)
    const dy = y1 - y0
    const dz = z1 - z0
    const len = Math.hypot(dy, dz) + 0.38
    const segMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.6 + seg * 0.34, 0.56, len),
      waterfallWaterMat,
    )
    segMesh.position.set(-22.0, (y0 + y1) * 0.5, (z0 + z1) * 0.5)
    segMesh.rotation.x = -Math.atan2(dy, dz)
    segMesh.frustumCulled = true
    waterfallGroup.add(segMesh)
  }

  // Flanking granite boulders framing the Mount Souala waterfall chute
  const wfRockMat = new THREE.MeshStandardMaterial({ color: 0x526071, roughness: 0.9 })
  for (const [rx, rz, rsc] of [
    [-24.4, -163.2, 2.2],
    [-19.6, -162.8, 2.1],
    [-24.8, -158.2, 2.0],
    [-19.3, -157.8, 1.9],
    [-25.2, -153.2, 1.6],
    [-18.8, -153.4, 1.7],
  ]) {
    const ry = evaluateNaturalTerrainHeight(rx, rz).y
    const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(rsc, 0), wfRockMat)
    rk.position.set(rx, ry + rsc * 0.45, rz)
    rk.rotation.set(rx * 0.3, rz * 0.2, 0.4)
    rk.castShadow = true
    rk.frustumCulled = true
    waterfallGroup.add(rk)
  }

  const plungePool = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 6.0, 0.22, 18), waterfallWaterMat)
  plungePool.position.set(-22.0, 0.08, -151.0)
  plungePool.frustumCulled = true
  waterfallGroup.add(plungePool)

  const mistMat = new THREE.MeshBasicMaterial({
    color: 0xe0f7ff,
    transparent: true,
    opacity: 0.58,
  })
  const mistGeo = new THREE.DodecahedronGeometry(0.28, 0)
  const alpineDrops: Array<{ mesh: THREE.Mesh; offsetX: number; speed: number; phase: number }> = []
  const dropCount = compactMobile ? 14 : 24
  for (let i = 0; i < dropCount; i++) {
    const dm = new THREE.Mesh(mistGeo, mistMat)
    dm.frustumCulled = true
    waterfallGroup.add(dm)
    alpineDrops.push({
      mesh: dm,
      offsetX: ((i % 7) - 3) * 0.42,
      speed: 0.55 + (i % 5) * 0.08,
      phase: (i * 0.19) % 1,
    })
  }

  const waterfallCenter = new THREE.Vector3(-22.0, 6.0, -158.5)
  const waterfallBounds = new THREE.Sphere(waterfallCenter, 18.0)

  const update = (
    t: number,
    nightFactor: number,
    viewFrustum?: THREE.Frustum,
    camPos?: THREE.Vector3,
  ): void => {
    surfMat.opacity = (0.36 + Math.sin(t * 1.6) * 0.1) * (1 - nightFactor * 0.45)

    // Gently shimmer the Emerald Freshwater Wildlife Lake surface
    wildlifeLakeMesh.position.y = -0.14 + Math.sin(t * 1.35) * 0.015
    lakeMat.emissiveIntensity = 0.14 + nightFactor * 0.24 + Math.sin(t * 1.8) * 0.03
    lakeMat.opacity = 0.84 - nightFactor * 0.05

    // Per-region terrain visibility & shadow distance culling
    for (let i = 0; i < regionTerrainEntries.length; i++) {
      const entry = regionTerrainEntries[i]
      const bs = entry.mesh.geometry.boundingSphere
      const inFrustum = viewFrustum && bs ? viewFrustum.intersectsSphere(bs) : true
      entry.mesh.visible = inFrustum
      if (entry.surfMesh) entry.surfMesh.visible = inFrustum
      if (camPos) {
        const dist = Math.max(0, camPos.distanceTo(entry.center) - entry.radius * 0.35)
        entry.mesh.castShadow = inFrustum && dist < 260
      } else {
        entry.mesh.castShadow = inFrustum
      }
    }

    // Per-region sector-chunked forest & boulder frustum + shadow culling
    for (let i = 0; i < regionFoliageClusters.length; i++) {
      const cluster = regionFoliageClusters[i]
      const inFrustum = viewFrustum ? viewFrustum.intersectsSphere(cluster.boundsSphere) : true
      const dist = camPos ? Math.max(0, camPos.distanceTo(cluster.center) - cluster.boundsSphere.radius * 0.35) : 0
      const shouldCastShadow = inFrustum && dist < 210
      for (let j = 0; j < cluster.meshes.length; j++) {
        cluster.meshes[j].visible = inFrustum
      }
      for (let j = 0; j < cluster.shadowCasters.length; j++) {
        cluster.shadowCasters[j].castShadow = shouldCastShadow
      }
    }

    // Relocated Mount Souala Alpine Waterfall animation
    const wfVisible = viewFrustum ? viewFrustum.intersectsSphere(waterfallBounds) : true
    waterfallGroup.visible = wfVisible
    if (wfVisible) {
      waterfallWaterMat.emissiveIntensity = 0.26 + nightFactor * 0.42 + Math.sin(t * 3.0) * 0.06
      for (let i = 0; i < alpineDrops.length; i++) {
        const d = alpineDrops[i]
        const u = (t * d.speed + d.phase) % 1
        const z = wfStartZ + u * (wfEndZ - wfStartZ + 1.2)
        const ty = Math.max(0.2, evaluateNaturalTerrainHeight(-22.0, z).y + 0.55)
        d.mesh.position.set(-22.0 + d.offsetX, ty + Math.sin(u * Math.PI) * 0.35, z)
        const sc = 0.65 + u * 1.1
        d.mesh.scale.set(sc, sc * 0.9, sc)
      }
    }
  }

  return {
    group,
    terrainMesh: terrainMeshes[0],
    terrainMeshes,
    terrainMat,
    walkableMeshes,
    disposableTextures,
    update,
  }
}
