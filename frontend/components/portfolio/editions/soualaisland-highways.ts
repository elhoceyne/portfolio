import * as THREE from 'three'
import {
  GARDEN_EXTRA_X,
  SOUTH_SHIFT_Z,
  WALKABLE_BRIDGES,
  WEST_SHIFT_X,
  getSurfaceHeight,
  remapOrigXZ,
  type WalkableBridge,
} from './soualaisland-archipelago-layout'
import { batchStaticMeshesInGroup } from './soualaisland-static-batcher'
import {
  createOwnedSoundEmitter,
  updateEmitterTransform,
  type OwnedSoundEmitter,
  type WorldSoundKind,
} from './soualaisland-spatial-audio'

export interface HighwaySolidBox {
  id: string
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  maxY: number
}

export interface HighwayBuildResult {
  group: THREE.Group
  walkableMeshes: THREE.Object3D[]
  colliders: HighwaySolidBox[]
  disposableTextures: THREE.Texture[]
  soundEmitters: OwnedSoundEmitter[]
  update: (
    elapsedTime: number,
    nightState: boolean | number,
    viewFrustum?: THREE.Frustum,
    camPos?: THREE.Vector3,
  ) => void
}

// =========================================================================
// GROUND HIGHWAY, BRIDGE & MARINE CONSTANTS
// =========================================================================
const ROAD_SURFACE_Y = 0.05 // Top of ground-level 4-lane asphalt roads
const ROAD_THICKNESS = 0.06
const ROAD_CENTER_Y = ROAD_SURFACE_Y - ROAD_THICKNESS * 0.5 // 0.02
const SIDEWALK_TOP_Y = 0.075
const PROMENADE_TOP_Y = 0.045
const GROUND_VEHICLE_BASE_Y = 0.055
const OCEAN_SURFACE_Y = -0.72

type VehicleKind =
  | 'taxi'
  | 'towlink'
  | 'autospares'
  | 'niro-bus'
  | 'niro-shuttle'
  | 'gcm-ambulance'
  | 'fentec-van'
  | 'sedan'
  | 'coupe'

interface RectLoop {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  clockwise: boolean
}

interface AnimatedVehicle {
  kind: VehicleKind
  mesh: THREE.Group
  loop: RectLoop
  speed: number
  phase: number
  perimeter: number
  segTop: number
  segRight: number
  segBottom: number
  emitter: OwnedSoundEmitter
}

interface AnimatedShip {
  kind: 'boat' | 'ferry' | 'cargo'
  mesh: THREE.Group
  axis: 'x' | 'z'
  fixedCoord: number
  minCoord: number
  maxCoord: number
  speed: number
  phase: number
  bobAmp: number
  bobFreq: number
  baseY: number
  emitter: OwnedSoundEmitter
}

interface DragonBreathParticle {
  mesh: THREE.Mesh
  phase: number
  speed: number
  spreadZ: number
  arcLift: number
  baseScale: number
  spinSpeed: number
}

// =========================================================================
// CANVAS TEXTURE GENERATORS (HIGHWAY GANTRY SIGNS & BUS SHELTER ROUTE MAPS)
// =========================================================================
function createHighwayGantryTexture(
  headline: string,
  subline: string,
  badgeText: string,
  accentHex = '#FACC15',
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const grad = ctx.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, '#046C4E')
  grad.addColorStop(1, '#03543F')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 1024, 256)

  ctx.strokeStyle = '#F8FAFC'
  ctx.lineWidth = 10
  ctx.strokeRect(14, 14, 996, 228)

  ctx.fillStyle = '#0F172A'
  ctx.fillRect(36, 30, 196, 46)
  ctx.strokeStyle = accentHex
  ctx.lineWidth = 4
  ctx.strokeRect(36, 30, 196, 46)

  ctx.fillStyle = accentHex
  ctx.font = 'bold 24px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(badgeText, 134, 54)

  ctx.fillStyle = '#D1FAE5'
  ctx.font = 'bold 23px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(subline, 252, 54)

  ctx.fillStyle = 'rgba(248, 250, 252, 0.35)'
  ctx.fillRect(36, 88, 952, 3)

  ctx.fillStyle = '#FFFFFF'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  let fontSize = 42
  ctx.font = `800 ${fontSize}px system-ui, -apple-system, Segoe UI, sans-serif`
  while (ctx.measureText(headline).width > 936 && fontSize > 22) {
    fontSize -= 2
    ctx.font = `800 ${fontSize}px system-ui, -apple-system, Segoe UI, sans-serif`
  }
  ctx.fillText(headline, 512, 150)

  ctx.fillStyle = accentHex
  ctx.font = 'bold 28px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText('▼        ▼        ▼        ▼', 512, 212)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

function createBusShelterMapTexture(stopTitle: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 384
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#0F172A'
  ctx.fillRect(0, 0, 256, 384)

  ctx.fillStyle = '#0EA5E9'
  ctx.fillRect(0, 0, 256, 62)

  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 22px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('SOUALA TRANSIT', 128, 31)

  ctx.fillStyle = '#F8FAFC'
  ctx.font = 'bold 17px system-ui, sans-serif'
  ctx.fillText(stopTitle, 128, 92)

  // Stylized 3-Island Inter-Bridge Transit Loop Map
  ctx.lineWidth = 6
  ctx.strokeStyle = '#EF4444'
  ctx.beginPath()
  ctx.moveTo(46, 134)
  ctx.lineTo(210, 134)
  ctx.stroke()

  ctx.strokeStyle = '#F97316'
  ctx.beginPath()
  ctx.moveTo(46, 134)
  ctx.lineTo(46, 276)
  ctx.stroke()

  ctx.strokeStyle = '#38BDF8'
  ctx.beginPath()
  ctx.moveTo(210, 134)
  ctx.lineTo(210, 276)
  ctx.stroke()

  ctx.strokeStyle = '#FACC15'
  ctx.beginPath()
  ctx.moveTo(46, 276)
  ctx.lineTo(210, 276)
  ctx.stroke()

  const dots: Array<[number, number, string]> = [
    [46, 134, '#38BDF8'],
    [210, 134, '#10B981'],
    [46, 276, '#FACC15'],
    [210, 276, '#14B8A6'],
    [128, 134, '#EF4444'],
  ]
  for (const [dx, dy, col] of dots) {
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.arc(dx, dy, 7, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.fillStyle = '#94A3B8'
  ctx.font = '600 14px system-ui, sans-serif'
  ctx.fillText('BOSPHORUS · GOLDEN GATE', 128, 326)
  ctx.fillStyle = '#34D399'
  ctx.fillText('GROUND EXPRESS · 24/7', 128, 354)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

// Helper to create a slender structural strut / cable cylinder between two 3D points
function createStrutBetween(
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  radius: number,
  material: THREE.Material,
  radialSegments = 6,
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(p2, p1)
  const len = dir.length()
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, len, radialSegments),
    material,
  )
  mesh.position.copy(p1).addScaledVector(dir, 0.5)
  if (len > 1e-5) {
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
  }
  return mesh
}

// =========================================================================
// MAIN BUILDER
// =========================================================================
export function buildCityHighwaysAndTraffic(): HighwayBuildResult {
  const group = new THREE.Group()
  group.name = 'soualaisland-highways-and-traffic'

  const walkableMeshes: THREE.Object3D[] = []
  const colliders: HighwaySolidBox[] = []
  const disposableTextures: THREE.Texture[] = []
  const vehicles: AnimatedVehicle[] = []
  const ships: AnimatedShip[] = []
  const soundEmitters: OwnedSoundEmitter[] = []
  const dragonBreathParticles: DragonBreathParticle[] = []
  const gantrySignMaterials: THREE.MeshStandardMaterial[] = []

  const registerWalkable = <T extends THREE.Object3D>(obj: T): T => {
    walkableMeshes.push(obj)
    return obj
  }

  const getBridgeMeta = (id: string): WalkableBridge => {
    const found = WALKABLE_BRIDGES.find((b) => b.id === id)
    if (!found) {
      throw new Error(`Missing bridge definition in WALKABLE_BRIDGES: ${id}`)
    }
    return found
  }

  // =======================================================================
  // SHARED MATERIALS
  // =======================================================================
  const highwayAsphaltMat = new THREE.MeshStandardMaterial({
    color: 0x1e242d,
    roughness: 0.9,
    metalness: 0.04,
  })
  const localAsphaltMat = new THREE.MeshStandardMaterial({
    color: 0x252c37,
    roughness: 0.9,
    metalness: 0.03,
  })
  const imperialRoadMat = new THREE.MeshStandardMaterial({
    color: 0x2a272b,
    roughness: 0.85,
    metalness: 0.05,
  })
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.84,
    metalness: 0.04,
  })
  const cobbleMat = new THREE.MeshStandardMaterial({
    color: 0xb8a996,
    roughness: 0.88,
    metalness: 0.03,
  })
  const cobbleTrimMat = new THREE.MeshStandardMaterial({
    color: 0x8f816f,
    roughness: 0.9,
    metalness: 0.04,
  })
  const gardenStoneMat = new THREE.MeshStandardMaterial({
    color: 0xd9cdb8,
    roughness: 0.82,
    metalness: 0.03,
  })
  const gardenStoneBorderMat = new THREE.MeshStandardMaterial({
    color: 0xb5a48b,
    roughness: 0.86,
    metalness: 0.04,
  })
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    roughness: 0.85,
    metalness: 0.06,
  })
  const concreteDarkMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.88,
    metalness: 0.08,
  })
  const whiteConcreteMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.62,
    metalness: 0.08,
  })
  const graniteMat = new THREE.MeshStandardMaterial({
    color: 0x8d8881,
    roughness: 0.88,
    metalness: 0.05,
  })
  const sandstoneMat = new THREE.MeshStandardMaterial({
    color: 0xd4b483,
    roughness: 0.86,
    metalness: 0.04,
  })
  const cedarWoodMat = new THREE.MeshStandardMaterial({
    color: 0x8c5634,
    roughness: 0.82,
    metalness: 0.04,
  })
  const darkCedarMat = new THREE.MeshStandardMaterial({
    color: 0x5c361e,
    roughness: 0.84,
    metalness: 0.05,
  })
  const steelLightMat = new THREE.MeshStandardMaterial({
    color: 0xdbe3ec,
    roughness: 0.34,
    metalness: 0.72,
  })
  const steelCableMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.32,
    metalness: 0.78,
  })
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.48,
    metalness: 0.58,
  })
  const guardrailMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.4,
    metalness: 0.68,
  })

  // Iconic Bridge Palette Materials
  const goldenGateOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xc0362c,
    roughness: 0.44,
    metalness: 0.36,
  })
  const goldenGateDarkOrangeMat = new THREE.MeshStandardMaterial({
    color: 0x99261e,
    roughness: 0.5,
    metalness: 0.34,
  })
  const goldenGateCableMat = new THREE.MeshStandardMaterial({
    color: 0xc94236,
    roughness: 0.38,
    metalness: 0.54,
  })
  const redLacquerMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.32,
    metalness: 0.16,
  })
  const vermilionMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.36,
    metalness: 0.18,
  })
  const dragonGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.18,
    roughness: 0.28,
    metalness: 0.72,
  })
  const dragonBrightGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.24,
    roughness: 0.22,
    metalness: 0.78,
  })
  const dragonUnderGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.4,
  })
  const dragonEmeraldEyeMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.4,
    roughness: 0.12,
    metalness: 0.2,
  })
  const dragonPearlMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef3c7,
    emissiveIntensity: 1.2,
    roughness: 0.1,
    metalness: 0.1,
  })
  const ivoryFangMat = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    roughness: 0.3,
    metalness: 0.08,
  })

  // Road Markings
  const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  const whiteLineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc })
  const shoulderLineMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
  const goldLineMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })

  // Dynamic Night-Responsive Emissive Materials
  const bosphorusRubyLedMat = new THREE.MeshStandardMaterial({
    color: 0xfca5a5,
    emissive: 0xef4444,
    emissiveIntensity: 0.4,
    roughness: 0.2,
  })
  const bosphorusCyanLedMat = new THREE.MeshStandardMaterial({
    color: 0xa5f3fc,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.4,
    roughness: 0.2,
  })
  const ggAmberBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.1,
    roughness: 0.15,
  })
  const ggUplightMat = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xfb923c,
    emissiveIntensity: 0.3,
    roughness: 0.22,
  })
  const stayedCyanLedMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  })
  const warmLanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.45,
    roughness: 0.22,
    toneMapped: false,
  })
  const redLanternMat = new THREE.MeshStandardMaterial({
    color: 0xfca5a5,
    emissive: 0xef4444,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    toneMapped: false,
  })
  const streetLampWarmMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde68a,
    emissiveIntensity: 0.3,
    roughness: 0.2,
    toneMapped: false,
  })
  const streetLampCyanMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.3,
    roughness: 0.2,
    toneMapped: false,
  })
  const gantryWashLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xd1fae5,
    emissiveIntensity: 0.45,
    roughness: 0.2,
  })
  const shelterCanopyLedMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.3,
    roughness: 0.25,
  })
  const shelterGlassMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    roughness: 0.12,
    metalness: 0.15,
    transparent: true,
    opacity: 0.38,
  })

  // Shared Vehicle & Marine Lighting Materials
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfde047,
    emissiveIntensity: 0.8,
    roughness: 0.15,
    toneMapped: false,
  })
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xf87171,
    emissive: 0xef4444,
    emissiveIntensity: 0.7,
    roughness: 0.2,
    toneMapped: false,
  })

  // Procedural radial glow texture for ground light pools, lamp bulb halos & vehicle headlight cones
  const createRadialGlowTexture = (): THREE.CanvasTexture | null => {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
      grad.addColorStop(0.0, 'rgba(255,255,255,1.0)')
      grad.addColorStop(0.28, 'rgba(255,255,255,0.58)')
      grad.addColorStop(0.62, 'rgba(255,255,255,0.14)')
      grad.addColorStop(1.0, 'rgba(255,255,255,0.0)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 128, 128)
    }
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.needsUpdate = true
    disposableTextures.push(tex)
    return tex
  }

  const createConeFadeTexture = (): THREE.CanvasTexture | null => {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = 16
    canvas.height = 64
    const ctx = canvas.getContext('2d')
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, 64)
      grad.addColorStop(0.0, 'rgba(255,255,255,0.95)')
      grad.addColorStop(0.45, 'rgba(255,255,255,0.42)')
      grad.addColorStop(1.0, 'rgba(255,255,255,0.0)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 16, 64)
    }
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.needsUpdate = true
    disposableTextures.push(tex)
    return tex
  }

  const radialGlowTex = createRadialGlowTexture()
  const coneFadeTex = createConeFadeTexture()
  const vehicleHeadlightBeamMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
    map: radialGlowTex ?? undefined,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    toneMapped: false,
  })
  const vehicleHeadlightBeams: THREE.Mesh[] = []

  interface NightLightFixture {
    bx: number
    by: number
    bz: number
    gx: number
    gy: number
    gz: number
    colorHex: number
    poolRadius: number
    haloScale: number
    coneHeight: number
    hasCone: boolean
  }
  const nightLightFixtures: NightLightFixture[] = []
  const shipCabinGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfde047,
    emissiveIntensity: 0.4,
    roughness: 0.2,
  })
  const shipWakeMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.42,
  })
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.92 })
  const hubcapMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.35,
    metalness: 0.7,
  })
  const vehicleGlassMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.18,
    metalness: 0.45,
  })
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.25,
    metalness: 0.82,
  })
  const ambulanceBlueBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x2563eb,
    emissiveIntensity: 1.6,
    roughness: 0.15,
  })
  const ambulanceRedBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.6,
    roughness: 0.15,
  })
  const towAmberBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  })

  // =======================================================================
  // HELPER: OVERHEAD INTERSTATE GREEN GANTRY SIGN (MOUNTED AT BRIDGE/ROAD)
  // =======================================================================
  const addOverheadGantrySign = (
    parent: THREE.Group,
    opts: {
      axis: 'x' | 'z'
      x: number
      y: number
      z: number
      spanW: number
      headline: string
      subline: string
      badge: string
      accentHex?: string
    },
  ) => {
    const { axis, x, y, z, spanW, headline, subline, badge, accentHex = '#FACC15' } = opts
    const g = new THREE.Group()
    g.position.set(x, y, z)
    if (axis === 'x') {
      g.rotation.y = Math.PI / 2
    }
    parent.add(g)

    const halfSpan = spanW * 0.5
    const gantryH = 4.55

    for (const side of [-1, 1]) {
      const tx = side * halfSpan
      for (const dz of [-0.18, 0.18]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, gantryH, 0.16), steelLightMat)
        post.position.set(tx, gantryH * 0.5, dz)
        post.castShadow = true
        g.add(post)
      }
      for (let ry = 0.8; ry <= 4.0; ry += 0.9) {
        const rung = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.42), darkSteelMat)
        rung.position.set(tx, ry, 0)
        g.add(rung)
      }
    }

    for (const cy of [gantryH - 0.14, gantryH - 0.6]) {
      for (const dz of [-0.18, 0.18]) {
        const chord = new THREE.Mesh(new THREE.BoxGeometry(spanW + 0.28, 0.12, 0.12), steelLightMat)
        chord.position.set(0, cy, dz)
        g.add(chord)
      }
    }
    const strutCount = Math.max(4, Math.floor(spanW / 1.3))
    for (let i = 0; i <= strutCount; i++) {
      const sx = -halfSpan + 0.5 + (i / strutCount) * (spanW - 1.0)
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.42), darkSteelMat)
      strut.position.set(sx, gantryH - 0.37, 0)
      g.add(strut)
    }

    const boardW = Math.min(7.2, spanW - 0.8)
    const boardH = 1.48
    const tex = createHighwayGantryTexture(headline, subline, badge, accentHex)
    let signMat: THREE.MeshStandardMaterial
    if (tex) {
      disposableTextures.push(tex)
      signMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.42,
        roughness: 0.35,
      })
    } else {
      signMat = new THREE.MeshStandardMaterial({
        color: 0x047857,
        emissive: 0x065f46,
        emissiveIntensity: 0.42,
        roughness: 0.35,
      })
    }
    gantrySignMaterials.push(signMat)

    const boardFrame = new THREE.Mesh(
      new THREE.BoxGeometry(boardW + 0.14, boardH + 0.1, 0.18),
      darkSteelMat,
    )
    boardFrame.position.set(0, gantryH - 0.38, 0)
    boardFrame.castShadow = true
    g.add(boardFrame)

    const faceGeo = new THREE.PlaneGeometry(boardW, boardH)
    const frontFace = new THREE.Mesh(faceGeo, signMat)
    frontFace.position.set(0, gantryH - 0.38, 0.1)
    g.add(frontFace)

    const backFace = new THREE.Mesh(faceGeo, signMat)
    backFace.rotation.y = Math.PI
    backFace.position.set(0, gantryH - 0.38, -0.1)
    g.add(backFace)

    for (const faceDir of [-1, 1]) {
      const washBar = new THREE.Mesh(
        new THREE.BoxGeometry(boardW * 0.86, 0.08, 0.14),
        gantryWashLightMat,
      )
      washBar.position.set(0, gantryH + 0.42, faceDir * 0.36)
      g.add(washBar)
      for (const bx of [-boardW * 0.32, 0, boardW * 0.32]) {
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.36), darkSteelMat)
        bracket.position.set(bx, gantryH + 0.42, faceDir * 0.18)
        g.add(bracket)
      }
    }
  }

  // =======================================================================
  // HELPER: SEGMENTED CAMBERED BRIDGE DECK BUILDER (EXACT heightFn MATCH!)
  // =======================================================================
  const buildSegmentedBridgeDeck = (
    parent: THREE.Group,
    bridge: WalkableBridge,
    opts: {
      segments: number
      roadWidth: number
      walkwayWidth: number
      deckThickness: number
      roadMat: THREE.Material
      walkwayMat: THREE.Material
      girderMat: THREE.Material
      railMat: THREE.Material
      postMat: THREE.Material
      lanes: 4 | 2 | 0
      imperialGoldLines?: boolean
      railHeight?: number
      addUnderTruss?: boolean
    },
  ) => {
    const isX = bridge.axis === 'x'
    const totalLen = bridge.spanEnd - bridge.spanStart
    const segLen = totalLen / opts.segments
    const centerLat = isX
      ? (bridge.minZ + bridge.maxZ) * 0.5
      : (bridge.minX + bridge.maxX) * 0.5
    const totalW = opts.roadWidth + opts.walkwayWidth * 2
    const railH = opts.railHeight ?? 0.92

    for (let i = 0; i < opts.segments; i++) {
      const c0 = bridge.spanStart + i * segLen
      const c1 = c0 + segLen
      const cMid = (c0 + c1) * 0.5
      const y0 = isX ? bridge.heightFn(c0, centerLat) : bridge.heightFn(centerLat, c0)
      const y1 = isX ? bridge.heightFn(c1, centerLat) : bridge.heightFn(centerLat, c1)
      const yMid = (y0 + y1) * 0.5
      const dy = y1 - y0
      const slopeLen = Math.hypot(segLen, dy) + 0.03 // slight overlap prevents micro-seams
      const pitch = Math.atan2(dy, segLen)

      const segGroup = new THREE.Group()
      segGroup.position.set(isX ? cMid : centerLat, yMid, isX ? centerLat : cMid)
      if (isX) {
        segGroup.rotation.z = pitch
      } else {
        segGroup.rotation.x = -pitch
      }
      parent.add(segGroup)

      // Main drivable roadway slab (top surface sits flush at y = 0 in segGroup local coords)
      const roadMesh = new THREE.Mesh(
        new THREE.BoxGeometry(
          isX ? slopeLen : opts.roadWidth,
          opts.deckThickness,
          isX ? opts.roadWidth : slopeLen,
        ),
        opts.roadMat,
      )
      roadMesh.position.y = -opts.deckThickness * 0.5
      roadMesh.castShadow = true
      roadMesh.receiveShadow = true
      segGroup.add(registerWalkable(roadMesh))

      // Underside box girder beam for clean silhouette from ocean level
      if (opts.addUnderTruss !== false) {
        const girderH = 0.24
        const girder = new THREE.Mesh(
          new THREE.BoxGeometry(
            isX ? slopeLen : totalW - 0.5,
            girderH,
            isX ? totalW - 0.5 : slopeLen,
          ),
          opts.girderMat,
        )
        girder.position.y = -opts.deckThickness - girderH * 0.5
        segGroup.add(girder)
      }

      // Twin side pedestrian walkways + guardrails
      if (opts.walkwayWidth > 0) {
        for (const side of [-1, 1]) {
          const walkLat = side * (opts.roadWidth * 0.5 + opts.walkwayWidth * 0.5)
          const walkSlab = new THREE.Mesh(
            new THREE.BoxGeometry(
              isX ? slopeLen : opts.walkwayWidth,
              opts.deckThickness + 0.08,
              isX ? opts.walkwayWidth : slopeLen,
            ),
            opts.walkwayMat,
          )
          walkSlab.position.set(
            isX ? 0 : walkLat,
            -opts.deckThickness * 0.5 + 0.04,
            isX ? walkLat : 0,
          )
          walkSlab.castShadow = true
          walkSlab.receiveShadow = true
          segGroup.add(registerWalkable(walkSlab))

          // Outer side rail bars (top & mid)
          const railLat = side * (totalW * 0.5 - 0.08)
          for (const ry of [railH, railH * 0.55]) {
            const bar = new THREE.Mesh(
              new THREE.BoxGeometry(isX ? slopeLen : 0.09, 0.1, isX ? 0.09 : slopeLen),
              opts.railMat,
            )
            bar.position.set(isX ? 0 : railLat, ry, isX ? railLat : 0)
            segGroup.add(bar)
          }

          // Vertical guardrail post every 2nd segment (and ends)
          if (i % 2 === 0 || i === opts.segments - 1) {
            const post = new THREE.Mesh(
              new THREE.BoxGeometry(0.11, railH + 0.06, 0.11),
              opts.postMat,
            )
            post.position.set(isX ? 0 : railLat, railH * 0.5, isX ? railLat : 0)
            segGroup.add(post)
          }
        }
      } else {
        // Pure pedestrian bridge rails directly on deck edges
        for (const side of [-1, 1]) {
          const railLat = side * (opts.roadWidth * 0.5 - 0.08)
          for (const ry of [railH, railH * 0.52]) {
            const bar = new THREE.Mesh(
              new THREE.BoxGeometry(isX ? slopeLen : 0.1, 0.1, isX ? 0.1 : slopeLen),
              opts.railMat,
            )
            bar.position.set(isX ? 0 : railLat, ry, isX ? railLat : 0)
            segGroup.add(bar)
          }
          if (i % 2 === 0 || i === opts.segments - 1) {
            const post = new THREE.Mesh(
              new THREE.BoxGeometry(0.14, railH + 0.12, 0.14),
              opts.postMat,
            )
            post.position.set(isX ? 0 : railLat, railH * 0.5, isX ? railLat : 0)
            segGroup.add(post)
          }
        }
      }

      // Road lane markings
      const markY = 0.012
      if (opts.lanes === 4) {
        // Double solid yellow center line (or gold lines on imperial bridge)
        const centerMat = opts.imperialGoldLines ? goldLineMat : yellowLineMat
        for (const mSide of [-0.12, 0.12]) {
          const yLine = new THREE.Mesh(
            new THREE.PlaneGeometry(isX ? slopeLen : 0.09, isX ? 0.09 : slopeLen),
            centerMat,
          )
          yLine.rotation.x = -Math.PI / 2
          yLine.position.set(isX ? 0 : mSide, markY, isX ? mSide : 0)
          segGroup.add(yLine)
        }
        // Dashed white lane dividers separating fast & slow lanes
        if (i % 2 === 0) {
          const laneSplit = opts.roadWidth * 0.25
          for (const lSide of [-laneSplit, laneSplit]) {
            const dash = new THREE.Mesh(
              new THREE.PlaneGeometry(isX ? segLen * 0.62 : 0.1, isX ? 0.1 : segLen * 0.62),
              whiteLineMat,
            )
            dash.rotation.x = -Math.PI / 2
            dash.position.set(isX ? 0 : lSide, markY, isX ? lSide : 0)
            segGroup.add(dash)
          }
        }
        // Solid outer white/gold shoulder lines
        const shOffset = opts.roadWidth * 0.5 - 0.18
        for (const sSide of [-shOffset, shOffset]) {
          const sLine = new THREE.Mesh(
            new THREE.PlaneGeometry(isX ? slopeLen : 0.08, isX ? 0.08 : slopeLen),
            opts.imperialGoldLines ? goldLineMat : shoulderLineMat,
          )
          sLine.rotation.x = -Math.PI / 2
          sLine.position.set(isX ? 0 : sSide, markY, isX ? sSide : 0)
          segGroup.add(sLine)
        }
      } else if (opts.lanes === 2) {
        if (i % 2 === 0) {
          const dash = new THREE.Mesh(
            new THREE.PlaneGeometry(isX ? segLen * 0.58 : 0.11, isX ? 0.11 : segLen * 0.58),
            yellowLineMat,
          )
          dash.rotation.x = -Math.PI / 2
          dash.position.set(0, markY, 0)
          segGroup.add(dash)
        }
      }
    }
  }

  // =======================================================================
  // 1. ALL 8 INTER-ISLAND BRIDGES (3 WORLD-FAMOUS MONUMENTS + 5 CONNECTORS)
  // =======================================================================
  const bridgesGroup = new THREE.Group()
  bridgesGroup.name = 'world-famous-inter-island-bridges'
  group.add(bridgesGroup)

  // -----------------------------------------------------------------------
  // BRIDGE #1: ISTANBUL BOSPHORUS SUSPENSION BRIDGE (83.2m MONUMENTAL SPAN!)
  // x ∈ [-121.2, -38.0], z ∈ [-22.2, -13.8], center z = -18, deckY = 2.6
  // -----------------------------------------------------------------------
  {
    const bosphorus = getBridgeMeta('bridge-bosphorus')
    const bGroup = new THREE.Group()
    bGroup.name = 'bridge-bosphorus-istanbul'
    bridgesGroup.add(bGroup)

    buildSegmentedBridgeDeck(bGroup, bosphorus, {
      segments: 56,
      roadWidth: 6.2,
      walkwayWidth: 1.1,
      deckThickness: 0.34,
      roadMat: highwayAsphaltMat,
      walkwayMat: sidewalkMat,
      girderMat: steelLightMat,
      railMat: guardrailMat,
      postMat: darkSteelMat,
      lanes: 4,
      railHeight: 0.98,
    })

    // Exact 83.2m parabolic main suspension cable curve:
    // (-121.2, 2.4) -> (-99.0, 33.8) -> (-79.6, 6.2) -> (-60.2, 33.8) -> (-38.0, 2.4)
    const bosphorusCableY = (x: number): number => {
      if (x <= -99.0) {
        const u = (x - -121.2) / 22.2
        return 2.4 + (33.8 - 2.4) * (0.36 * u + 0.64 * u * u)
      }
      if (x <= -60.2) {
        const u = (x - -79.6) / 19.4
        return 6.2 + (33.8 - 6.2) * u * u
      }
      const u = (-38.0 - x) / 22.2
      return 2.4 + (33.8 - 2.4) * (0.36 * u + 0.64 * u * u)
    }

    const towerXs = [-99.0, -60.2]
    const legZs = [-22.55, -13.45]

    // Twin Monumental 34.5m-tall H-Frame Bosphorus Steel Suspension Towers
    for (let tIdx = 0; tIdx < towerXs.length; tIdx++) {
      const tx = towerXs[tIdx]
      const portalYs = [11.0, 19.0, 26.8, 33.4]

      for (let lIdx = 0; lIdx < legZs.length; lIdx++) {
        const lz = legZs[lIdx]
        // Massive marine concrete caisson plunging into the Bosphorus strait
        const caisson = new THREE.Mesh(new THREE.BoxGeometry(3.8, 5.4, 2.7), concreteDarkMat)
        caisson.position.set(tx, -0.4, lz)
        caisson.castShadow = true
        caisson.receiveShadow = true
        bGroup.add(caisson)

        const fender = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.2, 3.2), concreteMat)
        fender.position.set(tx, OCEAN_SURFACE_Y + 0.4, lz)
        bGroup.add(fender)

        // Tapered sleek white-silver Bosphorus H-frame steel leg (3 stepped tiers to 34.5m)
        const legLower = new THREE.Mesh(new THREE.BoxGeometry(1.75, 13.5, 1.5), steelLightMat)
        legLower.position.set(tx, 7.6, lz)
        legLower.castShadow = true
        bGroup.add(legLower)

        const legMid = new THREE.Mesh(new THREE.BoxGeometry(1.48, 11.4, 1.3), steelLightMat)
        legMid.position.set(tx, 19.6, lz)
        legMid.castShadow = true
        bGroup.add(legMid)

        const legUpper = new THREE.Mesh(new THREE.BoxGeometry(1.22, 9.2, 1.1), steelLightMat)
        legUpper.position.set(tx, 29.6, lz)
        legUpper.castShadow = true
        bGroup.add(legUpper)

        // Cable saddle housing + aviation beacon at y = 34.5
        const saddle = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.72, 1.35), darkSteelMat)
        saddle.position.set(tx, 34.2, lz)
        bGroup.add(saddle)

        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), bosphorusRubyLedMat)
        beacon.position.set(tx, 34.9, lz)
        bGroup.add(beacon)

        // Signature Istanbul Bosphorus vertical ruby-crimson & turquoise-cyan LED strips
        for (const faceX of [-1, 1]) {
          const ledMat = faceX < 0 ? bosphorusRubyLedMat : bosphorusCyanLedMat
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 31.2, 0.28), ledMat)
          strip.position.set(tx + faceX * 0.82, 17.8, lz)
          bGroup.add(strip)
        }

        colliders.push({
          id: `col-bosphorus-tower-${tIdx}-${lIdx}`,
          minX: Number((tx - 1.15).toFixed(2)),
          maxX: Number((tx + 1.15).toFixed(2)),
          minZ: Number((lz - 1.0).toFixed(2)),
          maxZ: Number((lz + 1.0).toFixed(2)),
          maxY: 35.0,
        })
      }

      // 4 Crisp Horizontal Steel Cross-Portals at y = 11, 19, 26.8, 33.4
      portalYs.forEach((py, pIdx) => {
        const portal = new THREE.Mesh(
          new THREE.BoxGeometry(1.28, pIdx === 3 ? 1.15 : 0.96, 9.1),
          steelLightMat,
        )
        portal.position.set(tx, py, -18.0)
        portal.castShadow = true
        bGroup.add(portal)

        const pLedMat = pIdx % 2 === 0 ? bosphorusRubyLedMat : bosphorusCyanLedMat
        for (const fDir of [-1, 1]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 8.3), pLedMat)
          bar.position.set(tx + fDir * 0.66, py, -18.0)
          bGroup.add(bar)
        }
      })
    }

    // Sweeping 83.2m Parabolic Main Suspension Steel Cables + 38 Vertical Suspender Pairs + LEDs
    const cableZs = [-22.35, -13.65]
    for (let cIdx = 0; cIdx < cableZs.length; cIdx++) {
      const cz = cableZs[cIdx]

      for (const anchorX of [-121.6, -37.6]) {
        const anchor = new THREE.Mesh(new THREE.BoxGeometry(2.0, 3.0, 1.5), concreteMat)
        anchor.position.set(anchorX, 1.3, cz + (cIdx === 0 ? -0.35 : 0.35))
        anchor.castShadow = true
        bGroup.add(anchor)
      }

      const curvePts: THREE.Vector3[] = []
      const sampleSteps = 56
      for (let s = 0; s <= sampleSteps; s++) {
        const sx = -121.2 + (s / sampleSteps) * 83.2
        curvePts.push(new THREE.Vector3(sx, bosphorusCableY(sx), cz))
      }
      const cableCurve = new THREE.CatmullRomCurve3(curvePts)
      const mainCable = new THREE.Mesh(
        new THREE.TubeGeometry(cableCurve, 96, 0.26, 8, false),
        steelCableMat,
      )
      mainCable.castShadow = true
      bGroup.add(mainCable)

      const ledCurvePts = curvePts.map((p) => new THREE.Vector3(p.x, p.y - 0.28, p.z))
      const ledCable = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ledCurvePts), 72, 0.09, 6, false),
        cIdx === 0 ? bosphorusRubyLedMat : bosphorusCyanLedMat,
      )
      bGroup.add(ledCable)

      for (let sx = -118.4; sx <= -40.8; sx += 2.2) {
        if (Math.abs(sx - -99.0) < 1.1 || Math.abs(sx - -60.2) < 1.1) continue
        const topY = bosphorusCableY(sx)
        const deckY = bosphorus.heightFn(sx, -18)
        const h = topY - deckY
        if (h > 0.4) {
          const suspender = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.05, h, 5),
            steelCableMat,
          )
          suspender.position.set(sx, deckY + h * 0.5, cz)
          bGroup.add(suspender)
        }
      }
    }

    addOverheadGantrySign(bGroup, {
      axis: 'x',
      x: -115.5,
      y: bosphorus.heightFn(-115.5, -18),
      z: -18.0,
      spanW: 8.6,
      headline: 'BOSPHORUS BRIDGE · WEST METROPOLIS ↔ HYPERSCALE CORE',
      subline: 'ISTANBUL STRAIT · 83M INTER-ISLAND SUSPENSION SPAN',
      badge: 'E-80 · TR',
      accentHex: '#22D3EE',
    })
  }

  // -----------------------------------------------------------------------
  // BRIDGE #2: US GOLDEN GATE / GEORGE WASHINGTON SUSPENSION BRIDGE (78.8m SPAN!)
  // x ∈ [-161.4, -153.0], z ∈ [22.0, 100.8], center x = -157.2, deckY = 2.6
  // -----------------------------------------------------------------------
  {
    const goldenGate = getBridgeMeta('bridge-golden-gate')
    const gGroup = new THREE.Group()
    gGroup.name = 'bridge-golden-gate-us'
    bridgesGroup.add(gGroup)

    buildSegmentedBridgeDeck(gGroup, goldenGate, {
      segments: 54,
      roadWidth: 6.2,
      walkwayWidth: 1.1,
      deckThickness: 0.34,
      roadMat: highwayAsphaltMat,
      walkwayMat: sidewalkMat,
      girderMat: goldenGateDarkOrangeMat,
      railMat: goldenGateOrangeMat,
      postMat: goldenGateDarkOrangeMat,
      lanes: 4,
      railHeight: 0.98,
    })

    const ggCenterX = -157.2
    const ggCableY = (z: number): number => {
      if (z <= 42.0) {
        const u = (z - 22.0) / 20.0
        return 2.4 + (34.8 - 2.4) * (0.36 * u + 0.64 * u * u)
      }
      if (z <= 80.8) {
        const u = (z - 61.4) / 19.4
        return 6.4 + (34.8 - 6.4) * u * u
      }
      const u = (100.8 - z) / 20.0
      return 2.4 + (34.8 - 2.4) * (0.36 * u + 0.64 * u * u)
    }

    const towerZs = [42.0, 80.8]
    const legXs = [ggCenterX - 4.55, ggCenterX + 4.55]

    // Twin Monumental 35.5m-tall Art-Deco Stepped International Orange Towers
    for (let tIdx = 0; tIdx < towerZs.length; tIdx++) {
      const tz = towerZs[tIdx]
      const portalYs = [10.0, 17.2, 24.0, 29.8, 34.4]

      for (let lIdx = 0; lIdx < legXs.length; lIdx++) {
        const lx = legXs[lIdx]

        const fenderBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 4.8), graniteMat)
        fenderBase.position.set(lx, OCEAN_SURFACE_Y + 0.5, tz)
        gGroup.add(fenderBase)

        const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.5, 5.2, 3.6), concreteMat)
        plinth.position.set(lx, -0.2, tz)
        plinth.castShadow = true
        plinth.receiveShadow = true
        gGroup.add(plinth)

        const tiers: Array<[number, number, number, number]> = [
          [7.2, 11.2, 1.88, 2.35],
          [16.8, 9.2, 1.62, 2.04],
          [24.8, 7.6, 1.38, 1.72],
          [31.4, 6.2, 1.14, 1.42],
        ]
        for (const [cy, h, sx, sz] of tiers) {
          const tier = new THREE.Mesh(new THREE.BoxGeometry(sx, h, sz), goldenGateOrangeMat)
          tier.position.set(lx, cy, tz)
          tier.castShadow = true
          gGroup.add(tier)

          const flute = new THREE.Mesh(
            new THREE.BoxGeometry(sx + 0.18, h - 0.3, sz * 0.46),
            goldenGateDarkOrangeMat,
          )
          flute.position.set(lx, cy, tz)
          gGroup.add(flute)
        }

        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.6, 1.65), goldenGateDarkOrangeMat)
        cap.position.set(lx, 34.8, tz)
        gGroup.add(cap)

        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), ggAmberBeaconMat)
        beacon.position.set(lx, 35.4, tz)
        gGroup.add(beacon)

        for (const fDir of [-1, 1]) {
          const uplight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 31.0, 0.12), ggUplightMat)
          uplight.position.set(lx, 18.5, tz + fDir * 0.96)
          gGroup.add(uplight)
        }

        colliders.push({
          id: `col-gg-tower-${tIdx}-${lIdx}`,
          minX: Number((lx - 1.15).toFixed(2)),
          maxX: Number((lx + 1.15).toFixed(2)),
          minZ: Number((tz - 1.25).toFixed(2)),
          maxZ: Number((tz + 1.25).toFixed(2)),
          maxY: 36.0,
        })
      }

      // 5 Steel Cross-Braced Art-Deco Portals + X-bracing between legs
      for (let pIdx = 0; pIdx < portalYs.length; pIdx++) {
        const py = portalYs[pIdx]
        const beamH = pIdx === 4 ? 1.22 : 1.0
        const portal = new THREE.Mesh(
          new THREE.BoxGeometry(9.1, beamH, 1.35),
          goldenGateOrangeMat,
        )
        portal.position.set(ggCenterX, py, tz)
        portal.castShadow = true
        gGroup.add(portal)

        const trim = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.22, 1.48), ggUplightMat)
        trim.position.set(ggCenterX, py - beamH * 0.35, tz)
        gGroup.add(trim)

        if (pIdx > 0) {
          const prevY = portalYs[pIdx - 1]
          const pA = new THREE.Vector3(ggCenterX - 3.7, prevY + 0.4, tz)
          const pB = new THREE.Vector3(ggCenterX + 3.7, py - 0.4, tz)
          const pC = new THREE.Vector3(ggCenterX + 3.7, prevY + 0.4, tz)
          const pD = new THREE.Vector3(ggCenterX - 3.7, py - 0.4, tz)
          gGroup.add(createStrutBetween(pA, pB, 0.15, goldenGateDarkOrangeMat, 6))
          gGroup.add(createStrutBetween(pC, pD, 0.15, goldenGateDarkOrangeMat, 6))
        }
      }
    }

    const cableXs = [ggCenterX - 4.35, ggCenterX + 4.35]
    for (let cIdx = 0; cIdx < cableXs.length; cIdx++) {
      const cx = cableXs[cIdx]

      for (const anchorZ of [21.6, 101.2]) {
        const anchor = new THREE.Mesh(new THREE.BoxGeometry(1.7, 3.2, 2.0), graniteMat)
        anchor.position.set(cx + (cIdx === 0 ? -0.35 : 0.35), 1.4, anchorZ)
        anchor.castShadow = true
        gGroup.add(anchor)
      }

      const curvePts: THREE.Vector3[] = []
      const sampleSteps = 54
      for (let s = 0; s <= sampleSteps; s++) {
        const sz = 22.0 + (s / sampleSteps) * 78.8
        curvePts.push(new THREE.Vector3(cx, ggCableY(sz), sz))
      }
      const cableCurve = new THREE.CatmullRomCurve3(curvePts)
      const mainCable = new THREE.Mesh(
        new THREE.TubeGeometry(cableCurve, 96, 0.27, 8, false),
        goldenGateCableMat,
      )
      mainCable.castShadow = true
      gGroup.add(mainCable)

      const glowPts = curvePts.map((p) => new THREE.Vector3(p.x, p.y - 0.29, p.z))
      const glowCable = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(glowPts), 72, 0.075, 6, false),
        ggUplightMat,
      )
      gGroup.add(glowCable)

      for (let sz = 24.4; sz <= 98.4; sz += 2.2) {
        if (Math.abs(sz - 42.0) < 1.1 || Math.abs(sz - 80.8) < 1.1) continue
        const topY = ggCableY(sz)
        const deckY = goldenGate.heightFn(ggCenterX, sz)
        const h = topY - deckY
        if (h > 0.4) {
          const rope = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.05, h, 5),
            steelCableMat,
          )
          rope.position.set(cx, deckY + h * 0.5, sz)
          gGroup.add(rope)
        }
      }
    }

    addOverheadGantrySign(gGroup, {
      axis: 'z',
      x: ggCenterX,
      y: goldenGate.heightFn(ggCenterX, 26.5),
      z: 26.5,
      spanW: 8.6,
      headline: 'GOLDEN GATE / US BRIDGE · WEST METROPOLIS ↔ NIRO VILLAGE',
      subline: 'US-101 · 79M ART-DECO INTERNATIONAL ORANGE SPAN',
      badge: 'US-101',
      accentHex: '#FACC15',
    })
  }

  // -----------------------------------------------------------------------
  // BRIDGE #3: CHINA IMPERIAL GOLDEN DRAGON BRIDGE (80.8m 5-ARCH DRAGON!)
  // x ∈ [44.0, 124.8], z ∈ [1.8, 10.2], center z = 6.0, deckY = 2.2
  // -----------------------------------------------------------------------
  {
    const dragonBridge = getBridgeMeta('bridge-dragon')
    const dGroup = new THREE.Group()
    dGroup.name = 'bridge-china-imperial-dragon'
    bridgesGroup.add(dGroup)

    buildSegmentedBridgeDeck(dGroup, dragonBridge, {
      segments: 54,
      roadWidth: 5.8,
      walkwayWidth: 1.3,
      deckThickness: 0.32,
      roadMat: imperialRoadMat,
      walkwayMat: sandstoneMat,
      girderMat: vermilionMat,
      railMat: redLacquerMat,
      postMat: dragonGoldMat,
      lanes: 4,
      imperialGoldLines: true,
      railHeight: 0.98,
    })

    // Ornate Crimson-and-Gold Imperial Lantern Posts every 4.5m along both walkways
    for (let lx = 46.5; lx <= 122.5; lx += 4.75) {
      const deckY = dragonBridge.heightFn(lx, 6.0)
      for (const side of [-1, 1]) {
        const lz = 6.0 + side * 4.05
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.35, 0.22), redLacquerMat)
        pillar.position.set(lx, deckY + 1.18, lz)
        pillar.castShadow = true
        dGroup.add(pillar)

        const goldCap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.36), dragonGoldMat)
        goldCap.position.set(lx, deckY + 2.4, lz)
        dGroup.add(goldCap)

        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.45), dragonGoldMat)
        arm.position.set(lx, deckY + 2.25, lz - side * 0.22)
        dGroup.add(arm)

        const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), redLanternMat)
        lantern.scale.set(1.0, 1.35, 1.0)
        lantern.position.set(lx, deckY + 1.92, lz - side * 0.38)
        dGroup.add(lantern)

        nightLightFixtures.push({
          bx: lx,
          by: deckY + 1.92,
          bz: lz - side * 0.38,
          gx: lx,
          gy: deckY + 0.08,
          gz: lz - side * 0.52,
          colorHex: 0xfb923c,
          poolRadius: 2.8,
          haloScale: 0.78,
          coneHeight: 1.7,
          hasCone: false,
        })

        const tassel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), dragonGoldMat)
        tassel.position.set(lx, deckY + 1.52, lz - side * 0.38)
        dGroup.add(tassel)
      }
    }

    // 4 Carved Imperial Stone Lagoon Piers plunging into the 80m Dragon Strait
    const dragonPierXs = [59.0, 75.5, 92.0, 108.5]
    for (let pIdx = 0; pIdx < dragonPierXs.length; pIdx++) {
      const px = dragonPierXs[pIdx]
      const deckY = dragonBridge.heightFn(px, 6.0)

      const lagoonPier = new THREE.Mesh(new THREE.BoxGeometry(2.8, 5.2, 9.4), graniteMat)
      lagoonPier.position.set(px, -0.5, 6.0)
      lagoonPier.castShadow = true
      dGroup.add(lagoonPier)

      const pedestal = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.9, 1.0), sandstoneMat)
      pedestal.position.set(px, deckY + 0.95, 6.0)
      pedestal.castShadow = true
      dGroup.add(pedestal)

      const pedestalCap = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.24, 1.15), redLacquerMat)
      pedestalCap.position.set(px, deckY + 1.92, 6.0)
      dGroup.add(pedestalCap)

      for (const side of [-1, 1]) {
        for (const cxOff of [-0.36, 0, 0.36]) {
          const claw = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.56, 5), dragonBrightGoldMat)
          claw.position.set(px + cxOff, deckY + 2.05, 6.0 + side * 0.5)
          claw.rotation.x = side * 0.55
          dGroup.add(claw)
        }
      }

      colliders.push({
        id: `col-dragon-pier-${pIdx}`,
        minX: Number((px - 0.98).toFixed(2)),
        maxX: Number((px + 0.98).toFixed(2)),
        minZ: 5.45,
        maxZ: 6.55,
        maxY: 5.5,
      })
    }

    // COLOSSAL 76-METER SCULPTED 5-ARCH UNDULATING GOLDEN-AMBER & VERMILION IMPERIAL DRAGON
    const dragonSpineWaypoints: THREE.Vector3[] = [
      new THREE.Vector3(46.2, 10.2, 6.0), // Western Lotus Tail Flourish
      new THREE.Vector3(48.2, 7.2, 6.24),
      new THREE.Vector3(51.8, 11.4, 5.72), // Arch #1 peak
      new THREE.Vector3(55.6, 7.4, 6.18),
      new THREE.Vector3(59.0, 4.15, 6.0), // Dip #1 on pier 1
      new THREE.Vector3(63.0, 8.1, 5.76),
      new THREE.Vector3(67.2, 11.6, 6.26), // Arch #2 peak
      new THREE.Vector3(71.5, 7.8, 5.8),
      new THREE.Vector3(75.5, 4.15, 6.0), // Dip #2 on pier 2
      new THREE.Vector3(79.6, 8.2, 6.26),
      new THREE.Vector3(83.8, 11.8, 5.74), // Arch #3 grand central peak
      new THREE.Vector3(88.0, 7.9, 6.22),
      new THREE.Vector3(92.0, 4.15, 6.0), // Dip #3 on pier 3
      new THREE.Vector3(96.1, 8.1, 5.78),
      new THREE.Vector3(100.2, 11.6, 6.24), // Arch #4 peak
      new THREE.Vector3(104.4, 7.7, 5.82),
      new THREE.Vector3(108.5, 4.15, 6.0), // Dip #4 on pier 4
      new THREE.Vector3(112.0, 8.4, 6.2),
      new THREE.Vector3(115.6, 11.5, 5.82), // Arch #5 peak
      new THREE.Vector3(119.0, 11.6, 6.0), // Ascending neck
      new THREE.Vector3(121.5, 12.6, 6.0), // Monumental 12.6m Roaring Head base
    ]
    const dragonCurve = new THREE.CatmullRomCurve3(dragonSpineWaypoints)

    const dragonBodyMesh = new THREE.Mesh(
      new THREE.TubeGeometry(dragonCurve, 148, 0.68, 10, false),
      dragonGoldMat,
    )
    dragonBodyMesh.castShadow = true
    dGroup.add(dragonBodyMesh)

    const underglowPts = dragonSpineWaypoints.map((p) => new THREE.Vector3(p.x, p.y - 0.62, p.z))
    const dragonUnderglowMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(underglowPts), 96, 0.24, 6, false),
      dragonUnderGlowMat,
    )
    dGroup.add(dragonUnderglowMesh)

    const ringGeo = new THREE.TorusGeometry(0.72, 0.12, 6, 12)
    const spineFinGeo = new THREE.ConeGeometry(0.26, 1.0, 4)
    const fwdZ = new THREE.Vector3(0, 0, 1)

    const scaleCount = 78
    for (let i = 1; i < scaleCount; i++) {
      const t = i / scaleCount
      const pos = dragonCurve.getPointAt(t)
      const tan = dragonCurve.getTangentAt(t).normalize()

      const ring = new THREE.Mesh(ringGeo, i % 2 === 0 ? dragonBrightGoldMat : dragonGoldMat)
      ring.position.copy(pos)
      ring.quaternion.setFromUnitVectors(fwdZ, tan)
      const taper = t < 0.06 ? 0.68 + t * 5.2 : t > 0.94 ? 1.15 : 1.0
      ring.scale.setScalar(taper)
      dGroup.add(ring)

      const fin = new THREE.Mesh(spineFinGeo, i % 3 === 0 ? dragonBrightGoldMat : vermilionMat)
      fin.position.set(pos.x, pos.y + 0.85 * taper, pos.z)
      fin.rotation.z = -0.22
      dGroup.add(fin)
    }

    // MONUMENTAL SCULPTED 3D ROARING DRAGON HEAD at x = 121.5, y = 12.6, z = 6.0
    const headGroup = new THREE.Group()
    headGroup.position.set(121.5, 12.6, 6.0)
    headGroup.rotation.z = 0.16
    headGroup.scale.setScalar(1.12)
    dGroup.add(headGroup)

    const cranium = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.45, 1.65), dragonGoldMat)
    cranium.position.set(0.3, 0.25, 0)
    cranium.castShadow = true
    headGroup.add(cranium)

    const browRidge = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 1.85), dragonBrightGoldMat)
    browRidge.position.set(0.95, 0.75, 0)
    headGroup.add(browRidge)

    const upperSnout = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.68, 1.32), dragonBrightGoldMat)
    upperSnout.position.set(1.75, 0.42, 0)
    upperSnout.castShadow = true
    headGroup.add(upperSnout)

    const noseCrest = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 1.48), dragonGoldMat)
    noseCrest.position.set(2.45, 0.62, 0)
    headGroup.add(noseCrest)

    const upperPalate = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.2, 1.12), vermilionMat)
    upperPalate.position.set(1.72, 0.04, 0)
    headGroup.add(upperPalate)

    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.48, 1.18), dragonGoldMat)
    lowerJaw.position.set(1.55, -0.68, 0)
    lowerJaw.rotation.z = -0.32
    lowerJaw.castShadow = true
    headGroup.add(lowerJaw)

    const crimsonTongue = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.18, 0.76), vermilionMat)
    crimsonTongue.position.set(1.55, -0.44, 0)
    crimsonTongue.rotation.z = -0.26
    headGroup.add(crimsonTongue)

    for (const side of [-1, 1]) {
      for (const fx of [1.45, 2.0, 2.45]) {
        const upperFang = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 4), ivoryFangMat)
        upperFang.position.set(fx, -0.1, side * 0.48)
        upperFang.rotation.z = Math.PI
        headGroup.add(upperFang)

        const lowerFang = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.28, 4), ivoryFangMat)
        lowerFang.position.set(fx - 0.12, -0.58, side * 0.44)
        headGroup.add(lowerFang)
      }
    }

    for (const side of [-1, 1]) {
      const eyeSocket = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.22), vermilionMat)
      eyeSocket.position.set(0.92, 0.56, side * 0.84)
      headGroup.add(eyeSocket)

      const emeraldEye = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 10, 10),
        dragonEmeraldEyeMat,
      )
      emeraldEye.position.set(0.98, 0.56, side * 0.92)
      headGroup.add(emeraldEye)
    }

    for (const side of [-1, 1]) {
      const hornCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.2, 0.85, side * 0.58),
        new THREE.Vector3(-0.6, 1.95, side * 0.95),
        new THREE.Vector3(-1.45, 2.65, side * 1.18),
        new THREE.Vector3(-2.15, 3.1, side * 0.98),
      ])
      headGroup.add(
        new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 18, 0.14, 6, false), dragonBrightGoldMat),
      )

      const tineCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.95, 2.25, side * 1.06),
        new THREE.Vector3(-0.65, 2.95, side * 1.38),
      ])
      headGroup.add(
        new THREE.Mesh(new THREE.TubeGeometry(tineCurve, 8, 0.08, 5, false), dragonBrightGoldMat),
      )

      const whiskerCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(2.35, 0.22, side * 0.62),
        new THREE.Vector3(3.15, 0.12, side * 1.35),
        new THREE.Vector3(3.55, 0.65, side * 1.85),
        new THREE.Vector3(3.15, 1.25, side * 1.65),
      ])
      headGroup.add(
        new THREE.Mesh(new THREE.TubeGeometry(whiskerCurve, 16, 0.065, 5, false), dragonBrightGoldMat),
      )
    }

    for (let m = 0; m < 10; m++) {
      const ang = -1.2 + (m / 9) * 2.4
      const maneSpike = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 1.35, 4),
        m % 2 === 0 ? vermilionMat : dragonGoldMat,
      )
      maneSpike.position.set(-0.35, 0.15 + Math.cos(ang) * 0.85, Math.sin(ang) * 0.95)
      maneSpike.rotation.z = 0.85
      maneSpike.rotation.x = ang * 0.65
      headGroup.add(maneSpike)
    }

    const pearlGroup = new THREE.Group()
    pearlGroup.position.set(2.95, -0.05, 0)
    pearlGroup.userData.dynamic = true
    headGroup.add(pearlGroup)

    const pearlSphere = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 14), dragonPearlMat)
    pearlGroup.add(pearlSphere)

    const pearlHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.05, 6, 18),
      dragonBrightGoldMat,
    )
    pearlHalo.userData.dynamic = true
    pearlGroup.add(pearlHalo)

    const breathMatFlame = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 1.8,
      roughness: 0.2,
      transparent: true,
      opacity: 0.88,
    })
    const breathMatGold = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.6,
      roughness: 0.2,
      transparent: true,
      opacity: 0.84,
    })
    const breathMatCrimson = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 1.7,
      roughness: 0.2,
      transparent: true,
      opacity: 0.82,
    })
    const breathGeo = new THREE.OctahedronGeometry(0.28, 0)
    const breathMats = [breathMatFlame, breathMatGold, breathMatCrimson]

    const dragonBreathGroup = new THREE.Group()
    dragonBreathGroup.name = 'dragon-breath-particles'
    dragonBreathGroup.userData.dynamic = true
    dGroup.add(dragonBreathGroup)

    for (let i = 0; i < 20; i++) {
      const pMesh = new THREE.Mesh(breathGeo, breathMats[i % 3])
      pMesh.userData.dynamic = true
      dragonBreathGroup.add(pMesh)
      dragonBreathParticles.push({
        mesh: pMesh,
        phase: i / 20,
        speed: 0.42 + (i % 5) * 0.055,
        spreadZ: ((i % 7) - 3) * 0.28,
        arcLift: 1.9 + (i % 4) * 0.72,
        baseScale: 0.7 + (i % 3) * 0.34,
        spinSpeed: 2.2 + (i % 4) * 0.8,
      })
    }

    const tailGroup = new THREE.Group()
    tailGroup.position.set(46.2, 10.3, 6.0)
    dGroup.add(tailGroup)

    for (let p = -2; p <= 2; p++) {
      const petal = new THREE.Mesh(
        new THREE.ConeGeometry(0.46, 2.6 - Math.abs(p) * 0.25, 4),
        Math.abs(p) % 2 === 0 ? dragonBrightGoldMat : vermilionMat,
      )
      petal.position.set(-0.35 - Math.abs(p) * 0.14, 0.95, p * 0.46)
      petal.rotation.z = 0.42
      petal.rotation.x = p * 0.28
      tailGroup.add(petal)
    }
    const tailGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), dragonEmeraldEyeMat)
    tailGem.position.set(-0.15, 0.52, 0)
    tailGroup.add(tailGem)

    dGroup.userData.pearlHalo = pearlHalo
    dGroup.userData.pearlGroup = pearlGroup
    dGroup.userData.breathGroup = dragonBreathGroup
  }

  // -----------------------------------------------------------------------
  // BRIDGE #4: CENTRAL TWIN-PYLON CABLE-STAYED HIGHWAY BRIDGE (86.8m SPAN!)
  // x ∈ [-3.8, 3.8], z ∈ [14.0, 100.8], center x = 0, deckY = 2.6
  // -----------------------------------------------------------------------
  {
    const centralStayed = getBridgeMeta('bridge-central-stayed')
    const cGroup = new THREE.Group()
    cGroup.name = 'bridge-central-cable-stayed'
    bridgesGroup.add(cGroup)

    buildSegmentedBridgeDeck(cGroup, centralStayed, {
      segments: 58,
      roadWidth: 5.8,
      walkwayWidth: 0.9,
      deckThickness: 0.34,
      roadMat: highwayAsphaltMat,
      walkwayMat: sidewalkMat,
      girderMat: whiteConcreteMat,
      railMat: steelLightMat,
      postMat: darkSteelMat,
      lanes: 4,
      railHeight: 0.96,
    })

    // Twin 31m White Concrete A-Frame Diamond Pylons at z = 36.5 and z = 78.3
    const pylonZs = [36.5, 78.3]
    for (let pIdx = 0; pIdx < pylonZs.length; pIdx++) {
      const pylonZ = pylonZs[pIdx]

      for (const side of [-1, 1]) {
        const baseX = side * 4.45
        const pier = new THREE.Mesh(new THREE.BoxGeometry(2.4, 5.2, 3.4), concreteDarkMat)
        pier.position.set(baseX, -0.4, pylonZ)
        pier.castShadow = true
        cGroup.add(pier)

        const legStart = new THREE.Vector3(baseX, 0.8, pylonZ)
        const legEnd = new THREE.Vector3(side * 0.45, 30.8, pylonZ)
        const legMesh = createStrutBetween(legStart, legEnd, 0.68, whiteConcreteMat, 8)
        legMesh.castShadow = true
        cGroup.add(legMesh)

        const ledStart = new THREE.Vector3(baseX + side * 0.52, 2.6, pylonZ)
        const ledEnd = new THREE.Vector3(side * 0.92, 30.2, pylonZ)
        cGroup.add(createStrutBetween(ledStart, ledEnd, 0.11, stayedCyanLedMat, 6))

        colliders.push({
          id: `col-stayed-pylon-${pIdx}-${side < 0 ? 'w' : 'e'}`,
          minX: Number((baseX - 0.95).toFixed(2)),
          maxX: Number((baseX + 0.95).toFixed(2)),
          minZ: Number((pylonZ - 1.1).toFixed(2)),
          maxZ: Number((pylonZ + 1.1).toFixed(2)),
          maxY: 31.5,
        })
      }

      const apexSpire = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.8, 6), whiteConcreteMat)
      apexSpire.position.set(0, 32.1, pylonZ)
      cGroup.add(apexSpire)

      const apexBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8), stayedCyanLedMat)
      apexBeacon.position.set(0, 33.7, pylonZ)
      cGroup.add(apexBeacon)

      for (const cy of [15.5, 23.5]) {
        const collarW = cy < 20 ? 4.4 : 2.6
        const collarBeam = new THREE.Mesh(
          new THREE.BoxGeometry(collarW, 0.78, 1.05),
          whiteConcreteMat,
        )
        collarBeam.position.set(0, cy, pylonZ)
        cGroup.add(collarBeam)
      }

      const underDeckStrut = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.85, 1.4), concreteMat)
      underDeckStrut.position.set(0, 1.85, pylonZ)
      cGroup.add(underDeckStrut)

      // Radiating Diagonal Steel Fan Cable-Stays (8 pairs North + 8 pairs South = 32 per pylon -> 64 total!)
      for (let k = 0; k < 8; k++) {
        const t = k / 7
        const anchorY = 17.5 + t * 12.2
        const distFromPylon = 2.8 + t * 17.2
        for (const zDir of [-1, 1]) {
          const deckZ = pylonZ + zDir * distFromPylon
          if (deckZ < 15.0 || deckZ > 99.8) continue
          const deckY = centralStayed.heightFn(0, deckZ) + 0.15
          for (const side of [-1, 1]) {
            const topPt = new THREE.Vector3(side * (0.32 + (1 - t) * 1.45), anchorY, pylonZ)
            const botPt = new THREE.Vector3(side * 3.68, deckY, deckZ)
            cGroup.add(createStrutBetween(topPt, botPt, 0.055, steelCableMat, 5))
          }
        }
      }
    }

    addOverheadGantrySign(cGroup, {
      axis: 'z',
      x: 0,
      y: centralStayed.heightFn(0, 18.5),
      z: 18.5,
      spanW: 7.8,
      headline: 'CENTRAL TWIN-PYLON BRIDGE · CORE ↔ MEDICAL & IOT',
      subline: 'M-1 SPINE · 87M CABLE-STAYED HARBOR CROSSING',
      badge: 'M-1',
      accentHex: '#38BDF8',
    })
  }

  // -----------------------------------------------------------------------
  // BRIDGE #5 (NEW!): SOUTHERN FJORD SEA-ARCH HIGHWAY VIADUCT (69.2m SPAN!)
  // x ∈ [-111.2, -42.0], z ∈ [107.8, 115.4], center z = 111.6, deckY = 2.1
  // -----------------------------------------------------------------------
  {
    const fjordBridge = getBridgeMeta('bridge-south-fjord')
    const fGroup = new THREE.Group()
    fGroup.name = 'bridge-south-fjord-viaduct'
    bridgesGroup.add(fGroup)

    buildSegmentedBridgeDeck(fGroup, fjordBridge, {
      segments: 46,
      roadWidth: 5.8,
      walkwayWidth: 0.9,
      deckThickness: 0.32,
      roadMat: highwayAsphaltMat,
      walkwayMat: sidewalkMat,
      girderMat: concreteMat,
      railMat: graniteMat,
      postMat: concreteDarkMat,
      lanes: 4,
      railHeight: 0.94,
    })

    // 3 Monumental Open-Spandrel Parabolic Granite & Concrete Sea Arches across the Southern Fjord
    const archSpans: Array<[number, number]> = [
      [-109.2, -87.4],
      [-87.4, -65.6],
      [-65.6, -43.8],
    ]
    for (const pierX of [-87.4, -65.6]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(2.6, 5.0, 8.2), graniteMat)
      pier.position.set(pierX, -0.35, 111.6)
      pier.castShadow = true
      fGroup.add(pier)
    }
    for (const [ax0, ax1] of archSpans) {
      const span = ax1 - ax0
      for (const side of [-1, 1]) {
        const az = 111.6 + side * 3.1
        const pts: THREE.Vector3[] = []
        for (let s = 0; s <= 18; s++) {
          const u = s / 18
          const x = ax0 + u * span
          const y = -1.1 + 3.0 * 4 * u * (1 - u)
          pts.push(new THREE.Vector3(x, y, az))
        }
        const rib = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.34, 8, false),
          whiteConcreteMat,
        )
        rib.castShadow = true
        fGroup.add(rib)

        // Subtle glowing amber night arch underline
        const ledPts = pts.map((p) => new THREE.Vector3(p.x, p.y - 0.34, p.z))
        fGroup.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ledPts), 22, 0.075, 6, false),
            ggUplightMat,
          ),
        )

        // Vertical concrete spandrel columns rising from arch to deck
        for (let k = 1; k <= 5; k++) {
          const u = k / 6
          const sx = ax0 + u * span
          const archY = -1.1 + 3.0 * 4 * u * (1 - u)
          const deckY = fjordBridge.heightFn(sx, 111.6) - 0.25
          const h = deckY - archY
          if (h > 0.25) {
            const col = new THREE.Mesh(new THREE.BoxGeometry(0.36, h, 0.36), concreteMat)
            col.position.set(sx, archY + h * 0.5, az)
            fGroup.add(col)
          }
        }
      }
    }

    addOverheadGantrySign(fGroup, {
      axis: 'x',
      x: -106.5,
      y: fjordBridge.heightFn(-106.5, 111.6),
      z: 111.6,
      spanW: 8.2,
      headline: 'SOUTHERN FJORD VIADUCT · NIRO VILLAGE ↔ FENTEC & MEDICAL',
      subline: 'S-3 COASTAL EXPRESS · 69M TRIPLE SEA-ARCH CROSSING',
      badge: 'S-3',
      accentHex: '#F59E0B',
    })
  }

  // -----------------------------------------------------------------------
  // BRIDGE #6: OSS STEEL ARCH BRIDGE (34.0m SPAN: x ∈ [38, 72], z = -48, deckY = 1.15)
  // -----------------------------------------------------------------------
  {
    const ossArch = getBridgeMeta('bridge-oss-arch')
    const oGroup = new THREE.Group()
    oGroup.name = 'bridge-oss-steel-arch'
    bridgesGroup.add(oGroup)

    buildSegmentedBridgeDeck(oGroup, ossArch, {
      segments: 24,
      roadWidth: 3.4,
      walkwayWidth: 0.8,
      deckThickness: 0.28,
      roadMat: localAsphaltMat,
      walkwayMat: sidewalkMat,
      girderMat: darkSteelMat,
      railMat: steelLightMat,
      postMat: darkSteelMat,
      lanes: 2,
      railHeight: 0.88,
    })

    // Twin sleek cyan-lit steel tied arches peaking at y = 10.6 at x = 55
    for (const side of [-1, 1]) {
      const az = -48.0 + side * 2.4
      const pts: THREE.Vector3[] = []
      for (let s = 0; s <= 28; s++) {
        const u = s / 28
        const ax = 38.6 + u * 32.8
        const ay = 0.3 + 10.3 * 4 * u * (1 - u)
        pts.push(new THREE.Vector3(ax, ay, az))
      }
      const archCurve = new THREE.CatmullRomCurve3(pts)
      const archRib = new THREE.Mesh(
        new THREE.TubeGeometry(archCurve, 44, 0.24, 8, false),
        steelLightMat,
      )
      archRib.castShadow = true
      oGroup.add(archRib)

      const ledPts = pts.map((p) => new THREE.Vector3(p.x, p.y - 0.25, p.z))
      oGroup.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ledPts), 36, 0.075, 6, false),
          stayedCyanLedMat,
        ),
      )

      for (let hx = 41.2; hx <= 68.8; hx += 2.3) {
        const u = (hx - 38.6) / 32.8
        const topY = 0.3 + 10.3 * 4 * u * (1 - u)
        const botY = ossArch.heightFn(hx, -48.0)
        const h = topY - botY
        if (h > 0.3) {
          const hanger = new THREE.Mesh(
            new THREE.CylinderGeometry(0.045, 0.045, h, 5),
            steelCableMat,
          )
          hanger.position.set(hx, botY + h * 0.5, az)
          oGroup.add(hanger)
        }
      }
    }

    for (const cx of [45.0, 50.0, 55.0, 60.0, 65.0]) {
      const u = (cx - 38.6) / 32.8
      const ay = 0.3 + 10.3 * 4 * u * (1 - u)
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 4.8), steelLightMat)
      brace.position.set(cx, ay, -48.0)
      oGroup.add(brace)
    }
  }

  // -----------------------------------------------------------------------
  // BRIDGE #7: NIRO WATERFRONT STONE FOOTBRIDGE (shifted with Island 3W)
  // -----------------------------------------------------------------------
  {
    const niroFoot = getBridgeMeta('bridge-niro-foot')
    const nGroup = new THREE.Group()
    nGroup.name = 'bridge-niro-stone-footbridge'
    bridgesGroup.add(nGroup)

    buildSegmentedBridgeDeck(nGroup, niroFoot, {
      segments: 8,
      roadWidth: 4.8,
      walkwayWidth: 0,
      deckThickness: 0.28,
      roadMat: sandstoneMat,
      walkwayMat: sandstoneMat,
      girderMat: cobbleTrimMat,
      railMat: sandstoneMat,
      postMat: cobbleTrimMat,
      lanes: 0,
      railHeight: 0.85,
    })

    for (const lz of [niroFoot.spanStart + 0.3, niroFoot.spanEnd - 0.3]) {
      for (const lx of [niroFoot.minX + 0.15, niroFoot.maxX - 0.15]) {
        const y = niroFoot.heightFn(lx, lz)
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.3, 0.42), cobbleTrimMat)
        plinth.position.set(lx, y + 0.65, lz)
        nGroup.add(plinth)

        const globe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.28), warmLanternMat)
        globe.position.set(lx, y + 1.46, lz)
        nGroup.add(globe)

        nightLightFixtures.push({
          bx: lx,
          by: y + 1.46,
          bz: lz,
          gx: lx,
          gy: y + 0.08,
          gz: lz,
          colorHex: 0xfde047,
          poolRadius: 2.3,
          haloScale: 0.72,
          coneHeight: 1.35,
          hasCone: false,
        })

        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.2, 4), darkCedarMat)
        roof.position.set(lx, y + 1.72, lz)
        roof.rotation.y = Math.PI / 4
        nGroup.add(roof)
      }
    }
  }

  // -----------------------------------------------------------------------
  // BRIDGE #8: ARCHED RED LACQUER MOON-BRIDGE (shifted with Hangout Garden)
  // -----------------------------------------------------------------------
  {
    const moonBridge = getBridgeMeta('bridge-koi-moon')
    const mGroup = new THREE.Group()
    mGroup.name = 'bridge-koi-moon-lacquer'
    bridgesGroup.add(mGroup)

    buildSegmentedBridgeDeck(mGroup, moonBridge, {
      segments: 14,
      roadWidth: 3.2,
      walkwayWidth: 0,
      deckThickness: 0.22,
      roadMat: cedarWoodMat,
      walkwayMat: cedarWoodMat,
      girderMat: redLacquerMat,
      railMat: redLacquerMat,
      postMat: redLacquerMat,
      lanes: 0,
      railHeight: 0.88,
      addUnderTruss: false,
    })

    const mStart = moonBridge.spanStart
    const mMid = (moonBridge.spanStart + moonBridge.spanEnd) * 0.5
    const mEnd = moonBridge.spanEnd
    for (const side of [-1, 1]) {
      const rz = -12.0 + side * 1.52
      const archPts: THREE.Vector3[] = []
      for (let s = 0; s <= 14; s++) {
        const t = s / 14
        const ax = mStart + t * (mEnd - mStart)
        const ay = 0.98 * 4 * t * (1 - t) - 0.16
        archPts.push(new THREE.Vector3(ax, ay, rz))
      }
      mGroup.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 24, 0.11, 6, false),
          redLacquerMat,
        ),
      )

      for (const px of [mStart + 0.3, mMid, mEnd - 0.3]) {
        const py = moonBridge.heightFn(px, -12.0)
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), dragonBrightGoldMat)
        finial.position.set(px, py + 0.98, rz)
        mGroup.add(finial)

        if (px === mMid) {
          const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), redLanternMat)
          lantern.position.set(px, py + 1.24, rz)
          mGroup.add(lantern)

          nightLightFixtures.push({
            bx: px,
            by: py + 1.24,
            bz: rz,
            gx: px,
            gy: py + 0.08,
            gz: -12.0,
            colorHex: 0xfca5a5,
            poolRadius: 2.2,
            haloScale: 0.7,
            coneHeight: 1.1,
            hasCone: false,
          })
        }
      }
    }
  }

  // -----------------------------------------------------------------------
  // BRIDGE #9: SOUTH CEDAR LANTERN BRIDGE (shifted with Hangout Garden)
  // -----------------------------------------------------------------------
  {
    const cedarBridge = getBridgeMeta('bridge-koi-cedar')
    const sGroup = new THREE.Group()
    sGroup.name = 'bridge-koi-cedar-lantern'
    bridgesGroup.add(sGroup)

    buildSegmentedBridgeDeck(sGroup, cedarBridge, {
      segments: 12,
      roadWidth: 3.2,
      walkwayWidth: 0,
      deckThickness: 0.22,
      roadMat: cedarWoodMat,
      walkwayMat: cedarWoodMat,
      girderMat: darkCedarMat,
      railMat: cedarWoodMat,
      postMat: darkCedarMat,
      lanes: 0,
      railHeight: 0.84,
      addUnderTruss: false,
    })

    for (const lx of [cedarBridge.spanStart + 0.7, cedarBridge.spanEnd - 0.7]) {
      const y = cedarBridge.heightFn(lx, 20.0)
      for (const side of [-1, 1]) {
        const lz = 20.0 + side * 1.52
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.45, 0.18), darkCedarMat)
        post.position.set(lx, y + 0.72, lz)
        sGroup.add(post)

        const glow = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.24), warmLanternMat)
        glow.position.set(lx, y + 1.54, lz)
        sGroup.add(glow)

        nightLightFixtures.push({
          bx: lx,
          by: y + 1.54,
          bz: lz,
          gx: lx,
          gy: y + 0.08,
          gz: 20.0 + side * 1.15,
          colorHex: 0xfbbf24,
          poolRadius: 2.2,
          haloScale: 0.68,
          coneHeight: 1.35,
          hasCone: false,
        })

        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.16, 4), darkCedarMat)
        cap.position.set(lx, y + 1.76, lz)
        cap.rotation.y = Math.PI / 4
        sGroup.add(cap)
      }
    }
  }

  // =======================================================================
  // 2. GROUND-LEVEL (y = 0.05) 4-LANE INTER-ISLAND HIGHWAYS, LOCAL STREETS,
  //    CROSSWALKS, NIRO COBBLESTONE LANES & GARDEN STONE PROMENADES
  // =======================================================================
  const groundRoadsGroup = new THREE.Group()
  groundRoadsGroup.name = 'ground-highways-streets-promenades'
  group.add(groundRoadsGroup)

  const addGroundHighway = (opts: {
    axis: 'x' | 'z'
    fixedCoord: number
    start: number
    end: number
    width?: number
    sidewalkW?: number
    withMarkings?: boolean
  }) => {
    const {
      axis,
      fixedCoord,
      start,
      end,
      width = 6.4,
      sidewalkW = 0.85,
      withMarkings = true,
    } = opts
    const isX = axis === 'x'
    const len = Math.abs(end - start)
    const mid = (start + end) * 0.5
    const cx = isX ? mid : fixedCoord
    const cz = isX ? fixedCoord : mid

    // 4-Lane Ground Asphalt Roadway (top flush at y = 0.05)
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(isX ? len : width, ROAD_THICKNESS, isX ? width : len),
      highwayAsphaltMat,
    )
    road.position.set(cx, ROAD_CENTER_Y, cz)
    road.receiveShadow = true
    groundRoadsGroup.add(registerWalkable(road))

    // Twin concrete sidewalks flanking the 4-lane highway
    if (sidewalkW > 0) {
      for (const side of [-1, 1]) {
        const swLat = side * (width * 0.5 + sidewalkW * 0.5)
        const sw = new THREE.Mesh(
          new THREE.BoxGeometry(isX ? len : sidewalkW, SIDEWALK_TOP_Y, isX ? sidewalkW : len),
          sidewalkMat,
        )
        sw.position.set(isX ? cx : cx + swLat, SIDEWALK_TOP_Y * 0.5, isX ? cz + swLat : cz)
        sw.receiveShadow = true
        groundRoadsGroup.add(registerWalkable(sw))
      }
    }

    if (!withMarkings) return

    const markY = ROAD_SURFACE_Y + 0.008
    // Double yellow center divider
    for (const mSide of [-0.12, 0.12]) {
      const yLine = new THREE.Mesh(
        new THREE.PlaneGeometry(isX ? len : 0.1, isX ? 0.1 : len),
        yellowLineMat,
      )
      yLine.rotation.x = -Math.PI / 2
      yLine.position.set(isX ? cx : cx + mSide, markY, isX ? cz + mSide : cz)
      groundRoadsGroup.add(yLine)
    }

    // Outer white shoulder lines
    const shOff = width * 0.5 - 0.2
    for (const sSide of [-shOff, shOff]) {
      const sLine = new THREE.Mesh(
        new THREE.PlaneGeometry(isX ? len : 0.09, isX ? 0.09 : len),
        shoulderLineMat,
      )
      sLine.rotation.x = -Math.PI / 2
      sLine.position.set(isX ? cx : cx + sSide, markY, isX ? cz + sSide : cz)
      groundRoadsGroup.add(sLine)
    }

    // Dashed white lane dividers
    const dashLen = 1.8
    const dashPitch = 3.8
    const dashCount = Math.max(1, Math.floor((len - 1.6) / dashPitch))
    const dashGeo = new THREE.PlaneGeometry(isX ? dashLen : 0.11, isX ? 0.11 : dashLen)
    const laneSplit = width * 0.25
    for (const lOff of [-laneSplit, laneSplit]) {
      for (let i = 0; i < dashCount; i++) {
        const off = -(dashCount - 1) * dashPitch * 0.5 + i * dashPitch
        const dash = new THREE.Mesh(dashGeo, whiteLineMat)
        dash.rotation.x = -Math.PI / 2
        dash.position.set(isX ? cx + off : cx + lOff, markY, isX ? cz + lOff : cz + off)
        groundRoadsGroup.add(dash)
      }
    }
  }

  const addIntersectionPad = (cx: number, cz: number, w = 6.6, d = 6.6) => {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(w, ROAD_THICKNESS + 0.004, d), highwayAsphaltMat)
    pad.position.set(cx, ROAD_CENTER_Y + 0.002, cz)
    pad.receiveShadow = true
    groundRoadsGroup.add(registerWalkable(pad))
  }

  const addCrosswalk = (axis: 'x' | 'z', cx: number, cz: number, roadW = 6.0) => {
    const isX = axis === 'x' // stripes cross a road traveling along `axis`
    const stripeCount = Math.max(4, Math.round(roadW / 0.95))
    const sGeo = new THREE.PlaneGeometry(isX ? 1.1 : 0.34, isX ? 0.34 : 1.1)
    for (let i = 0; i < stripeCount; i++) {
      const lat = -roadW * 0.4 + (i / (stripeCount - 1)) * (roadW * 0.8)
      const stripe = new THREE.Mesh(sGeo, whiteLineMat)
      stripe.rotation.x = -Math.PI / 2
      stripe.position.set(isX ? cx : cx + lat, ROAD_SURFACE_Y + 0.014, isX ? cz + lat : cz)
      groundRoadsGroup.add(stripe)
    }
  }

  const addLocalStreet = (opts: {
    axis: 'x' | 'z'
    fixedCoord: number
    start: number
    end: number
    width?: number
    cobble?: boolean
    withDashes?: boolean
  }) => {
    const {
      axis,
      fixedCoord,
      start,
      end,
      width = 2.6,
      cobble = false,
      withDashes = !cobble,
    } = opts
    const isX = axis === 'x'
    const len = Math.abs(end - start)
    const mid = (start + end) * 0.5
    const [cx, cz] = remapOrigXZ(isX ? mid : fixedCoord, isX ? fixedCoord : mid)

    const curb = new THREE.Mesh(
      new THREE.BoxGeometry(
        isX ? len + 0.2 : width + 0.46,
        0.042,
        isX ? width + 0.46 : len + 0.2,
      ),
      cobble ? cobbleTrimMat : sidewalkMat,
    )
    curb.position.set(cx, 0.021, cz)
    curb.receiveShadow = true
    groundRoadsGroup.add(registerWalkable(curb))

    const surface = new THREE.Mesh(
      new THREE.BoxGeometry(isX ? len : width, 0.05, isX ? width : len),
      cobble ? cobbleMat : localAsphaltMat,
    )
    surface.position.set(cx, 0.025, cz)
    surface.receiveShadow = true
    groundRoadsGroup.add(registerWalkable(surface))

    if (withDashes && len > 4) {
      const dashCount = Math.max(1, Math.floor((len - 1.8) / 2.6))
      const dGeo = new THREE.PlaneGeometry(isX ? 1.0 : 0.1, isX ? 0.1 : 1.0)
      for (let i = 0; i < dashCount; i++) {
        const off = -(dashCount - 1) * 1.3 + i * 2.6
        const dash = new THREE.Mesh(dGeo, whiteLineMat)
        dash.rotation.x = -Math.PI / 2
        dash.position.set(isX ? cx + off : cx, 0.056, isX ? cz : cz + off)
        groundRoadsGroup.add(dash)
      }
    }
  }

  const addStonePromenade = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    width: number,
  ) => {
    const isX = Math.abs(z2 - z1) < 0.01
    const len = isX ? Math.abs(x2 - x1) : Math.abs(z2 - z1)
    const [cx, cz] = remapOrigXZ((x1 + x2) * 0.5, (z1 + z2) * 0.5)

    const border = new THREE.Mesh(
      new THREE.BoxGeometry(
        isX ? len + 0.24 : width + 0.44,
        PROMENADE_TOP_Y - 0.008,
        isX ? width + 0.44 : len + 0.24,
      ),
      gardenStoneBorderMat,
    )
    border.position.set(cx, (PROMENADE_TOP_Y - 0.008) * 0.5, cz)
    border.receiveShadow = true
    groundRoadsGroup.add(registerWalkable(border))

    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(isX ? len : width, PROMENADE_TOP_Y, isX ? width : len),
      gardenStoneMat,
    )
    slab.position.set(cx, PROMENADE_TOP_Y * 0.5, cz)
    slab.receiveShadow = true
    groundRoadsGroup.add(registerWalkable(slab))
  }

  const addStonePatio = (origCx: number, origCz: number, w: number, d: number, isCobble = false) => {
    const [cx, cz] = remapOrigXZ(origCx, origCz)
    const border = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.45, 0.036, d + 0.45),
      isCobble ? cobbleTrimMat : gardenStoneBorderMat,
    )
    border.position.set(cx, 0.018, cz)
    border.receiveShadow = true
    groundRoadsGroup.add(registerWalkable(border))

    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.044, d),
      isCobble ? cobbleMat : gardenStoneMat,
    )
    deck.position.set(cx, 0.022, cz)
    deck.receiveShadow = true
    groundRoadsGroup.add(registerWalkable(deck))
  }

  // --- MAIN ISLAND 1 GROUND HIGHWAYS & CONNECTOR STREETS ---
  // 4-lane East-West Highway z = -18 (x = -38..+36) seamlessly off Bosphorus Bridge
  addGroundHighway({ axis: 'x', fixedCoord: -18, start: -38, end: 36, width: 6.4, sidewalkW: 0.9 })
  // 4-lane North-South Central Spine Highway x = 0 (z = -18..+14) onto Central Cable-Stayed Bridge
  addGroundHighway({ axis: 'z', fixedCoord: 0, start: -18, end: 14, width: 6.4, sidewalkW: 0.7 })
  // 4-lane East Gateway Highway z = +6 (x = -26..+44) onto China Dragon Bridge
  addGroundHighway({ axis: 'x', fixedCoord: 6, start: -26, end: 44, width: 6.2, sidewalkW: 0.8 })
  // Clean intersections & zebra crosswalks on Main Island 1
  addIntersectionPad(0, -18, 6.8, 6.8)
  addIntersectionPad(0, 6, 6.8, 6.6)
  addCrosswalk('x', -4.6, -18, 6.2)
  addCrosswalk('x', 4.6, -18, 6.2)
  addCrosswalk('z', 0, -13.4, 6.2)
  addCrosswalk('x', -4.6, 6, 6.0)
  addCrosswalk('x', 4.6, 6, 6.0)
  addCrosswalk('z', 0, 1.4, 6.2)
  addCrosswalk('z', 0, 10.6, 6.2)
  // Connector street along east edge x = 36.2 (clear of Quantum Lab maxX = 35.0) -> OSS Arch Bridge
  addLocalStreet({ axis: 'z', fixedCoord: 36.2, start: -48, end: -18, width: 2.3 })
  addLocalStreet({ axis: 'x', fixedCoord: -48, start: 35.2, end: 38.0, width: 2.6, withDashes: false })
  // Sub-Island 1B OSS Foundry arrival apron
  addLocalStreet({ axis: 'x', fixedCoord: -48, start: 54.0, end: 57.4, width: 3.2, withDashes: false })

  // --- MAIN ISLAND 2 GROUND HIGHWAYS & URBAN CROSS-STREETS (SHIFTED BY WEST_SHIFT_X = -55.2) ---
  const wX = WEST_SHIFT_X
  // 4-lane East-West Metropolis Highway z = -18 (x = -187.2..-121.2) off 83.2m Bosphorus Bridge
  addGroundHighway({ axis: 'x', fixedCoord: -18, start: -132 + wX, end: -66 + wX, width: 6.4, sidewalkW: 0.9 })
  // 4-lane North-South West Arterial x = -157.2 (z = -52..+22) onto 78.8m US Golden Gate Bridge
  addGroundHighway({ axis: 'z', fixedCoord: -102 + wX, start: -52, end: 22, width: 6.4, sidewalkW: 0.9 })
  addIntersectionPad(-102 + wX, -18, 6.8, 6.8)
  addCrosswalk('x', -106.8 + wX, -18, 6.2)
  addCrosswalk('x', -97.2 + wX, -18, 6.2)
  addCrosswalk('z', -102 + wX, -22.8, 6.2)
  addCrosswalk('z', -102 + wX, -13.2, 6.2)

  // Secondary urban cross-streets on Main Island 2 (auto-remapped by remapOrigXZ!)
  addLocalStreet({ axis: 'x', fixedCoord: -51.5, start: -132, end: -67.2, width: 2.5 })
  addLocalStreet({ axis: 'x', fixedCoord: 4.2, start: -132, end: -102, width: 2.3 })
  addLocalStreet({ axis: 'x', fixedCoord: 4.2, start: -102, end: -80, width: 2.0 })
  addLocalStreet({ axis: 'x', fixedCoord: 19.6, start: -131.5, end: -67.2, width: 2.3 })
  addLocalStreet({ axis: 'z', fixedCoord: -131.5, start: -51.5, end: 19.6, width: 2.5 })
  addLocalStreet({ axis: 'z', fixedCoord: -67.2, start: -51.5, end: 19.6, width: 2.0 })
  addCrosswalk('x', -130.0 + wX, -18, 6.0)
  addCrosswalk('x', -69.5 + wX, -18, 6.0)
  addCrosswalk('z', -102 + wX, 4.2, 6.0)
  addCrosswalk('z', -102 + wX, -49.2, 6.0)

  // --- MAIN ISLAND 3 (WEST & EAST) GROUND HIGHWAYS & NIRO VILLAGE COBBLESTONE LANES ---
  const sZ = SOUTH_SHIFT_Z
  // 4-lane South Highway on Island 3W z = 111.6 (x = -187.2..-111.2) meeting 69.2m Southern Fjord Viaduct
  addGroundHighway({ axis: 'x', fixedCoord: 58.8 + sZ, start: -132 + wX, end: -56 + wX, width: 6.0, sidewalkW: 0.45 })
  // 4-lane South Highway on Island 3E z = 111.6 (x = -42..+30) meeting 69.2m Southern Fjord Viaduct
  addGroundHighway({ axis: 'x', fixedCoord: 58.8 + sZ, start: -42, end: 30, width: 6.0, sidewalkW: 0.45 })
  // 4-lane Bridge Approaches at x = -157.2 (Golden Gate) and x = 0 (Central Twin-Pylon Stayed)
  addGroundHighway({ axis: 'z', fixedCoord: -102 + wX, start: 48 + sZ, end: 58.8 + sZ, width: 6.2, sidewalkW: 0.85 })
  addGroundHighway({ axis: 'z', fixedCoord: 0, start: 48 + sZ, end: 58.8 + sZ, width: 6.0, sidewalkW: 0.75 })
  addIntersectionPad(-102 + wX, 58.8 + sZ, 6.6, 6.4)
  addIntersectionPad(0, 58.8 + sZ, 6.6, 6.4)
  addCrosswalk('x', -106.6 + wX, 58.8 + sZ, 5.8)
  addCrosswalk('x', -97.4 + wX, 58.8 + sZ, 5.8)
  addCrosswalk('z', -102 + wX, 54.0 + sZ, 6.0)
  addCrosswalk('x', -4.6, 58.8 + sZ, 5.8)
  addCrosswalk('x', 4.6, 58.8 + sZ, 5.8)
  addCrosswalk('z', 0, 54.0 + sZ, 5.8)

  // Niro Village Cobblestone Avenues & Central Village Square (auto-remapped by remapOrigXZ!)
  addLocalStreet({ axis: 'z', fixedCoord: -108.5, start: 61.8, end: 102.2, width: 3.4, cobble: true })
  addLocalStreet({ axis: 'x', fixedCoord: 84.0, start: -130, end: -81.5, width: 3.5, cobble: true })
  addLocalStreet({ axis: 'z', fixedCoord: -82.0, start: 62.0, end: 101.8, width: 2.5, cobble: true })
  addLocalStreet({ axis: 'x', fixedCoord: 101.8, start: -124, end: -86, width: 2.4, cobble: true })
  addLocalStreet({ axis: 'z', fixedCoord: -120.0, start: 101.8, end: 104.2, width: 3.2, cobble: true })
  addStonePatio(-94.5, 83.0, 20.0, 8.2, true)
  addStonePatio(-120.0, 111.8, 12.0, 6.4, true)

  // Main Island 3 East: FenTec Mobility IoT & GCM Medical Avenues (auto-remapped by remapOrigXZ!)
  addLocalStreet({ axis: 'z', fixedCoord: -2.5, start: 61.8, end: 95.5, width: 4.0 })
  addLocalStreet({ axis: 'x', fixedCoord: 93.5, start: -37.5, end: 23.5, width: 3.2 })
  addLocalStreet({ axis: 'z', fixedCoord: -37.0, start: 61.8, end: 94.0, width: 2.6 })
  addCrosswalk('z', -2.5, 64.2 + sZ, 3.8)
  addCrosswalk('x', -6.8, 93.5 + sZ, 3.0)
  addCrosswalk('x', 2.2, 93.5 + sZ, 3.0)

  // --- GARDEN STONE PROMENADES & PATIOS (ISLANDS 4A & 4B, AUTO-REMAPPED + GARDEN_EXTRA_X) ---
  addStonePromenade(72.0, 6.0, 86.0, 6.0, 4.0)
  const fountainPlaza = new THREE.Mesh(
    new THREE.CylinderGeometry(5.2, 5.4, PROMENADE_TOP_Y, 16),
    gardenStoneMat,
  )
  fountainPlaza.position.set(86.0 + GARDEN_EXTRA_X, PROMENADE_TOP_Y * 0.5, 8.0)
  fountainPlaza.receiveShadow = true
  groundRoadsGroup.add(registerWalkable(fountainPlaza))

  addStonePromenade(86.0, -24.0, 86.0, 34.0, 3.2)
  addStonePatio(86.0, -15.5, 19.5, 16.5)
  addStonePatio(86.0, 28.2, 16.5, 11.2)
  addStonePromenade(86.0, -12.0, 99.6, -12.0, 2.8)
  addStonePromenade(86.0, 20.0, 99.6, 20.0, 2.8)

  addStonePromenade(106.4, -12.0, 116.0, -12.0, 2.8)
  addStonePromenade(106.4, 20.0, 116.0, 20.0, 2.8)
  addStonePromenade(116.0, -22.5, 116.0, 25.0, 3.0)
  addStonePatio(116.0, -14.5, 15.0, 13.0)

  const firesideTerrace = new THREE.Mesh(
    new THREE.CylinderGeometry(6.2, 6.4, PROMENADE_TOP_Y, 18),
    gardenStoneMat,
  )
  firesideTerrace.position.set(116.0 + GARDEN_EXTRA_X, PROMENADE_TOP_Y * 0.5, 20.0)
  firesideTerrace.receiveShadow = true
  groundRoadsGroup.add(registerWalkable(firesideTerrace))

  // =======================================================================
  // 3. 6 GROUND-LEVEL TRANSIT BUS SHELTERS & HIGHWAY STREETLAMPS
  // =======================================================================
  const furnitureGroup = new THREE.Group()
  furnitureGroup.name = 'transit-shelters-and-streetlamps'
  group.add(furnitureGroup)

  const addBusStopShelter = (
    id: string,
    origX: number,
    origZ: number,
    rotY: number,
    stopTitle: string,
  ) => {
    const [x, z] = remapOrigXZ(origX, origZ)
    const sg = new THREE.Group()
    sg.position.set(x, 0.04, z)
    sg.rotation.y = rotY
    furnitureGroup.add(sg)

    const pad = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 1.5), sidewalkMat)
    pad.position.y = 0.03
    pad.receiveShadow = true
    sg.add(registerWalkable(pad))

    for (const px of [-1.38, 0, 1.38]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.2, 0.09), darkSteelMat)
      post.position.set(px, 1.14, -0.58)
      post.castShadow = true
      sg.add(post)
    }

    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(2.74, 1.9, 0.05), shelterGlassMat)
    backGlass.position.set(0, 1.18, -0.56)
    sg.add(backGlass)

    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.9, 1.04), shelterGlassMat)
    sideGlass.position.set(-1.38, 1.18, -0.06)
    sg.add(sideGlass)

    const canopyFrame = new THREE.Mesh(new THREE.BoxGeometry(3.12, 0.1, 1.46), darkSteelMat)
    canopyFrame.position.set(0, 2.24, -0.02)
    canopyFrame.castShadow = true
    sg.add(canopyFrame)

    const canopyGlass = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.04, 1.24), shelterGlassMat)
    canopyGlass.position.set(0, 2.28, -0.02)
    sg.add(canopyGlass)

    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 0.12), shelterCanopyLedMat)
    ledStrip.position.set(0, 2.17, 0.04)
    sg.add(ledStrip)

    const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.09, 0.42), concreteMat)
    benchSeat.position.set(-0.22, 0.52, -0.26)
    sg.add(benchSeat)
    for (const bx of [-0.9, 0.46]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.36), darkSteelMat)
      leg.position.set(bx, 0.26, -0.26)
      sg.add(leg)
    }

    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.75, 0.18), darkSteelMat)
    kiosk.position.set(1.18, 1.05, -0.1)
    kiosk.castShadow = true
    sg.add(kiosk)

    const mapTex = createBusShelterMapTexture(stopTitle)
    if (mapTex) {
      disposableTextures.push(mapTex)
      const mapMat = new THREE.MeshStandardMaterial({
        map: mapTex,
        emissiveMap: mapTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.35,
        roughness: 0.25,
      })
      gantrySignMaterials.push(mapMat)
      const mapFace = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 1.1), mapMat)
      mapFace.position.set(1.18, 1.18, 0.0)
      sg.add(mapFace)
    }

    const isRot90 = Math.abs(Math.sin(rotY)) > 0.5
    const hx = isRot90 ? 0.72 : 1.52
    const hz = isRot90 ? 1.52 : 0.72
    colliders.push({
      id,
      minX: Number((x - hx).toFixed(2)),
      maxX: Number((x + hx).toFixed(2)),
      minZ: Number((z - hz).toFixed(2)),
      maxZ: Number((z + hz).toFixed(2)),
      maxY: 2.4,
    })
  }

  addBusStopShelter('shelter-core-plaza', 11.5, -13.1, Math.PI, 'HYPERSCALE CORE')
  addBusStopShelter('shelter-west-metro', -84.5, -13.1, Math.PI, 'AUTOHUB · METROPOLIS')
  addBusStopShelter('shelter-opendesk', -107.4, -11.8, Math.PI / 2, 'OPENDESK · SERVOS')
  addBusStopShelter('shelter-niro-village', -92.0, 63.6, Math.PI, 'NIRO VILLAGE')
  addBusStopShelter('shelter-fentec-hub', -22.0, 63.6, Math.PI, 'FENTEC IOT HUB')
  addBusStopShelter('shelter-gcm-medical', 13.5, 63.6, Math.PI, 'GCM MEDICAL BAY')

  // Ground Highway, Bridge, Urban, Heritage Village & Garden Streetlamps (safely on sidewalks/railings)
  const lampBaseGeo = new THREE.BoxGeometry(0.24, 0.28, 0.24)
  const lampPoleGeo = new THREE.CylinderGeometry(0.06, 0.08, 3.6, 6)
  const lampArmGeo = new THREE.BoxGeometry(0.95, 0.08, 0.08)
  const lampHeadGeo = new THREE.BoxGeometry(0.46, 0.11, 0.26)

  const heritagePedestalGeo = new THREE.BoxGeometry(0.32, 0.42, 0.32)
  const heritagePostGeo = new THREE.CylinderGeometry(0.06, 0.09, 2.15, 6)
  const heritageGlassGeo = new THREE.BoxGeometry(0.32, 0.38, 0.32)
  const heritageCapGeo = new THREE.ConeGeometry(0.3, 0.22, 4)

  const gardenPostGeo = new THREE.BoxGeometry(0.22, 1.72, 0.22)
  const gardenBoxGeo = new THREE.BoxGeometry(0.3, 0.34, 0.3)
  const gardenCapGeo = new THREE.ConeGeometry(0.36, 0.2, 4)

  const addStreetLamp = (
    rawX: number,
    rawZ: number,
    faceDirX: number,
    faceDirZ: number,
    cyan: boolean,
    customBaseY?: number,
  ) => {
    const [x, z] = customBaseY === undefined ? remapOrigXZ(rawX, rawZ) : [rawX, rawZ]
    const baseY = customBaseY ?? SIDEWALK_TOP_Y
    const lg = new THREE.Group()
    lg.position.set(x, baseY, z)
    lg.rotation.y = Math.atan2(faceDirX, faceDirZ) - Math.PI / 2
    furnitureGroup.add(lg)

    const base = new THREE.Mesh(lampBaseGeo, darkSteelMat)
    base.position.y = 0.14
    lg.add(base)

    const pole = new THREE.Mesh(lampPoleGeo, darkSteelMat)
    pole.position.y = 1.95
    lg.add(pole)

    const arm = new THREE.Mesh(lampArmGeo, steelLightMat)
    arm.position.set(0.45, 3.72, 0)
    lg.add(arm)

    const head = new THREE.Mesh(lampHeadGeo, cyan ? streetLampCyanMat : streetLampWarmMat)
    head.position.set(0.84, 3.66, 0)
    lg.add(head)

    const mag = Math.hypot(faceDirX, faceDirZ) || 1
    const nx = faceDirX / mag
    const nz = faceDirZ / mag
    const bx = x + nx * 0.84
    const bz = z + nz * 0.84
    const by = baseY + 3.62
    const surfY = customBaseY !== undefined ? customBaseY - 0.04 : getSurfaceHeight(bx, bz)

    nightLightFixtures.push({
      bx,
      by,
      bz,
      gx: bx,
      gy: surfY + 0.068,
      gz: bz,
      colorHex: cyan ? 0x7dd3fc : 0xfde68a,
      poolRadius: 3.6,
      haloScale: 0.96,
      coneHeight: 3.45,
      hasCone: true,
    })
  }

  const addHeritageLantern = (rawX: number, rawZ: number, customBaseY?: number) => {
    const [x, z] = customBaseY === undefined ? remapOrigXZ(rawX, rawZ) : [rawX, rawZ]
    const baseY = customBaseY ?? SIDEWALK_TOP_Y
    const lg = new THREE.Group()
    lg.position.set(x, baseY, z)
    furnitureGroup.add(lg)

    const ped = new THREE.Mesh(heritagePedestalGeo, darkSteelMat)
    ped.position.y = 0.21
    lg.add(ped)

    const post = new THREE.Mesh(heritagePostGeo, darkSteelMat)
    post.position.y = 1.48
    lg.add(post)

    const glass = new THREE.Mesh(heritageGlassGeo, warmLanternMat)
    glass.position.y = 2.68
    lg.add(glass)

    const cap = new THREE.Mesh(heritageCapGeo, darkSteelMat)
    cap.position.y = 2.98
    cap.rotation.y = Math.PI / 4
    lg.add(cap)

    const surfY = customBaseY !== undefined ? customBaseY - 0.02 : getSurfaceHeight(x, z)
    nightLightFixtures.push({
      bx: x,
      by: baseY + 2.68,
      bz: z,
      gx: x,
      gy: surfY + 0.068,
      gz: z,
      colorHex: 0xfde047,
      poolRadius: 3.0,
      haloScale: 0.84,
      coneHeight: 2.45,
      hasCone: true,
    })
  }

  const addGardenPathLantern = (rawX: number, rawZ: number) => {
    const [x, z] = remapOrigXZ(rawX, rawZ)
    const baseY = PROMENADE_TOP_Y
    const lg = new THREE.Group()
    lg.position.set(x, baseY, z)
    furnitureGroup.add(lg)

    const post = new THREE.Mesh(gardenPostGeo, darkCedarMat)
    post.position.y = 0.86
    lg.add(post)

    const box = new THREE.Mesh(gardenBoxGeo, warmLanternMat)
    box.position.y = 1.88
    lg.add(box)

    const cap = new THREE.Mesh(gardenCapGeo, darkCedarMat)
    cap.position.y = 2.15
    cap.rotation.y = Math.PI / 4
    lg.add(cap)

    nightLightFixtures.push({
      bx: x,
      by: baseY + 1.88,
      bz: z,
      gx: x,
      gy: getSurfaceHeight(x, z) + 0.068,
      gz: z,
      colorHex: 0xfbbf24,
      poolRadius: 2.75,
      haloScale: 0.78,
      coneHeight: 1.82,
      hasCone: true,
    })
  }

  // --- MAIN ISLAND 1 HIGHWAY & CONNECTOR STREETLAMPS ---
  for (const lx of [-32, -16, 16, 30]) {
    addStreetLamp(lx, -21.8, 0, 1, lx > 0)
    addStreetLamp(lx, -14.2, 0, -1, lx < 0)
  }
  for (const lx of [-18, 12, 26, 38]) {
    addStreetLamp(lx, 2.4, 0, 1, false)
    addStreetLamp(lx, 9.6, 0, -1, true)
  }
  // Island 1 Central N-S Spine (x = 0) & East Tech Connector (x = 36.2) & OSS Sub-Island 1B
  for (const lz of [-11, -3, 11]) {
    addStreetLamp(-3.8, lz, 1, 0, true)
    addStreetLamp(3.8, lz, -1, 0, false)
  }
  for (const lz of [-43, -33, -24]) {
    addStreetLamp(34.7, lz, 1, 0, true)
  }
  addStreetLamp(55.8, -46.1, 0, -1, true)
  addStreetLamp(55.8, -49.9, 0, 1, false)

  // --- MAIN ISLAND 2 HIGHWAY & ALL URBAN CROSS-STREET LAMPS ---
  for (const lx of [-124, -112, -92, -76]) {
    addStreetLamp(lx, -21.8, 0, 1, true)
    addStreetLamp(lx, -14.2, 0, -1, false)
  }
  for (const lz of [-44, -30, -4, 12]) {
    addStreetLamp(-105.8, lz, 1, 0, false)
    addStreetLamp(-98.2, lz, -1, 0, true)
  }
  // North Ave (z = -51.5), Mid Cross-Street (z = +4.2), South Ave (z = +19.6)
  for (const lx of [-126, -112, -90, -74]) {
    addStreetLamp(lx, -53.0, 0, 1, false)
  }
  for (const lx of [-124, -112]) {
    addStreetLamp(lx, 2.8, 0, 1, false)
  }
  addStreetLamp(-95, 5.4, 0, -1, false)
  addStreetLamp(-81, 5.4, 0, -1, false)
  for (const lx of [-124, -112, -90, -74]) {
    addStreetLamp(lx, 21.1, 0, -1, false)
  }
  // West Condo Blvd (x = -131.5) & East Waterfront St (x = -67.2)
  for (const lz of [-40, -28, -6, 12]) {
    addStreetLamp(-133.0, lz, 1, 0, false)
    addStreetLamp(-65.8, lz, -1, 0, lz < 0)
  }

  // --- VEHICULAR BRIDGE DECK NECKLACE STREETLAMPS ACROSS ALL 5 LONG MONUMENTAL BRIDGES + OSS ---
  {
    const bosphorus = getBridgeMeta('bridge-bosphorus')
    for (const lx of [-114, -102, -90, -79.6, -69, -57, -45]) {
      const by = bosphorus.heightFn(lx, -18) + 0.12
      addStreetLamp(lx, -21.95, 0, 1, false, by)
      addStreetLamp(lx, -14.05, 0, -1, true, by)
    }
    const goldenGate = getBridgeMeta('bridge-golden-gate')
    for (const lz of [29, 40, 51, 61.4, 72, 83, 94]) {
      const by = goldenGate.heightFn(-157.2, lz) + 0.12
      addStreetLamp(-161.15, lz, 1, 0, false, by)
      addStreetLamp(-153.25, lz, -1, 0, false, by)
    }
    const centralStayed = getBridgeMeta('bridge-central-stayed')
    for (const lz of [22, 33, 45, 57, 69, 81, 93]) {
      const by = centralStayed.heightFn(0, lz) + 0.12
      addStreetLamp(-3.6, lz, 1, 0, true, by)
      addStreetLamp(3.6, lz, -1, 0, false, by)
    }
    const southFjord = getBridgeMeta('bridge-south-fjord')
    for (const lx of [-103, -92, -81, -70, -59, -49]) {
      const by = southFjord.heightFn(lx, 111.6) + 0.12
      addStreetLamp(lx, 108.15, 0, 1, false, by)
      addStreetLamp(lx, 115.05, 0, -1, false, by)
    }
    const ossArch = getBridgeMeta('bridge-oss-arch')
    for (const lx of [44, 55, 66]) {
      const by = ossArch.heightFn(lx, -48) + 0.1
      addStreetLamp(lx, -50.25, 0, 1, true, by)
      addStreetLamp(lx, -45.75, 0, -1, true, by)
    }
  }

  // --- MAIN ISLAND 3 HIGHWAY, MEDICAL & IOT STREETLAMPS (EXCLUDING OLD -49 CAUSEWAY!) ---
  for (const lx of [-124, -110, -82, -62, -30, -12, 10, 24]) {
    addStreetLamp(lx, 55.6, 0, 1, lx > -42)
    addStreetLamp(lx, 62.0, 0, -1, lx <= -42)
  }
  // FenTec IoT & GCM Medical Avenues (x = -2.5, z = 93.5, x = -37.0)
  for (const lz of [66, 76, 86]) {
    addStreetLamp(-4.8, lz, 1, 0, true)
    addStreetLamp(0.2, lz, -1, 0, false)
  }
  for (const lx of [-32, -18, -6, 8, 20]) {
    addStreetLamp(lx, 95.3, 0, -1, lx < 0)
  }
  for (const lz of [68, 80, 90]) {
    addStreetLamp(-38.6, lz, 1, 0, true)
  }

  // --- NIRO SMALL VILLAGE, SGE PALACE & ACADEMIC #1 WROUGHT-IRON HERITAGE LANTERNS ---
  for (const lz of [66, 75, 89, 98]) {
    addHeritageLantern(-106.5, lz)
  }
  for (const lx of [-126, -115, -103, -86]) {
    addHeritageLantern(lx, 82.0)
  }
  for (const lz of [68, 78, 90, 99]) {
    addHeritageLantern(-80.4, lz)
  }
  for (const lx of [-118, -106, -94]) {
    addHeritageLantern(lx, 100.3)
  }
  // 4 Corner Lanterns framing Niro Central Fountain Town Square (-94.5, 83.0)
  for (const [fx, fz] of [
    [-99.5, 79.5],
    [-89.5, 79.5],
    [-99.5, 86.5],
    [-89.5, 86.5],
  ] as const) {
    addHeritageLantern(fx, fz)
  }
  // Sub-Island 3B Amphitheater Terrace, SGE Palace & Academic #1 Forecourts
  for (const [hx, hz] of [
    [-125.0, 111.8],
    [-115.0, 111.8],
    [-125.0, 55.6],
    [-115.0, 55.6],
    [-71.0, 62.0],
    [-62.0, 62.0],
  ] as const) {
    addHeritageLantern(hx, hz)
  }

  // --- HANGOUT GARDEN ISLANDS 4A & 4B CEDAR/STONE PATHWAY LANTERNS (CLEAR OF ALL 42 SEATS) ---
  for (const [gx, gz] of [
    // Torii Gate -> Marble Fountain Promenade
    [75.5, 3.6],
    [75.5, 8.4],
    [81.0, 3.6],
    [81.0, 8.4],
    // Marble Fountain Plaza Perimeter
    [82.0, 4.2],
    [90.0, 4.2],
    [82.0, 11.8],
    [90.0, 11.8],
    // Island 4A N-S Promenade & Bridge Spurs
    [83.8, -23.0],
    [88.2, -3.5],
    [83.8, 16.0],
    [88.2, 23.0],
    [94.0, -13.8],
    [94.0, 18.2],
    // Island 4B Stone Spine & Fireside Approach
    [113.8, -20.5],
    [118.2, -6.5],
    [113.8, 8.5],
    [118.2, 13.8],
  ] as const) {
    addGardenPathLantern(gx, gz)
  }

  // --- 34 ARCHITECTURAL BUILDING EXTERIOR & COURTYARD WASH POOLS (NIGHTFALL GLOW) ---
  const buildingWashPools: Array<[number, number, number, number]> = [
    // Main Island 1: Hyperscale DC, Quantum Lab, FlashMind, Career HQ, Build Pad & OSS Foundry
    [-6.0, -25.2, 7.2, 0x34d399],
    [-6.0, -40.0, 9.2, 0x38bdf8],
    [25.5, -38.0, 6.8, 0x22d3ee],
    [-20.0, -4.5, 5.8, 0xfde047],
    [28.0, -5.0, 5.8, 0xfbbf24],
    [10.0, 14.0, 5.8, 0x38bdf8],
    [66.0, -49.5, 6.4, 0x34d399],
    // Main Island 2: OpenDeskDZ, Kodotiq, Magic, Matrix, Servos, GemGym, AutoHub & Apartments
    [-118.0, -36.0, 7.4, 0x38bdf8],
    [-88.5, -38.0, 6.4, 0xa78bfa],
    [-74.0, -31.5, 5.4, 0xf472b6],
    [-74.0, -44.5, 5.4, 0x34d399],
    [-118.0, -3.5, 6.8, 0xfb923c],
    [-118.0, 12.5, 6.4, 0xfbbf24],
    [-83.0, -1.0, 7.0, 0x22d3ee],
    [-74.5, 9.5, 5.6, 0xfbbf24],
    [-89.5, 9.5, 5.6, 0xf59e0b],
    [-136.5, -14.0, 6.8, 0xfde68a],
    [-98.0, -56.5, 7.2, 0xfde68a],
    // Main Island 3 West: Niro Small Village (5 Institutions + Plaza + Amphitheater), SGE, Academic & Lighthouse
    [-122.0, 75.5, 6.6, 0xfde68a],
    [-122.0, 93.0, 6.6, 0x7dd3fc],
    [-94.0, 93.5, 7.2, 0xfde047],
    [-71.0, 88.5, 7.4, 0xfbbf24],
    [-94.0, 72.5, 6.4, 0xc084fc],
    [-94.5, 83.0, 7.4, 0xfde68a],
    [-120.0, 117.0, 6.8, 0xfde047],
    [-120.5, 53.0, 6.4, 0xfbbf24],
    [-66.5, 67.5, 5.8, 0xfde047],
    [-88.0, 109.0, 5.4, 0xfef08a],
    // Main Island 3 East: FenTec Mobility IoT, GCM 7-Story Hospital & RadAssist MRI
    [-24.0, 74.5, 7.0, 0x38bdf8],
    [-13.0, 70.0, 4.8, 0xfbbf24],
    [11.0, 78.0, 7.6, 0x5eead4],
    [19.0, 78.0, 6.0, 0x38bdf8],
    // Hangout Garden Islands 4A & 4B: Torii Gate, Open-Air Cafeteria, Rose Conservatory & Sakura Waterfall
    [72.0, 6.0, 6.4, 0xfb923c],
    [86.0, -14.0, 8.6, 0xfbbf24],
    [86.0, 28.0, 6.8, 0xf9a8d4],
    [110.5, -28.0, 6.0, 0x7dd3fc],
  ]

  // --- 3 BATCHED NIGHTFALL INSTANCED MESHES (HALOS + VOLUMETRIC CONES + GROUND LIGHT POOLS = 3 DRAW CALLS!) ---
  const nightLightingGroup = new THREE.Group()
  nightLightingGroup.name = 'nightfall-street-and-building-pools'
  group.add(nightLightingGroup)

  const lampHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  })
  const lampHaloMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.42, 8, 8),
    lampHaloMat,
    Math.max(1, nightLightFixtures.length),
  )
  lampHaloMesh.visible = false
  nightLightingGroup.add(lampHaloMesh)

  const coneFixtures = nightLightFixtures.filter((f) => f.hasCone)
  const lampConeMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: coneFadeTex ?? undefined,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  })
  const lampConeMesh = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.38, 1.0, 10, 1, true),
    lampConeMat,
    Math.max(1, coneFixtures.length),
  )
  lampConeMesh.visible = false
  nightLightingGroup.add(lampConeMesh)

  const totalGroundPools = nightLightFixtures.length + buildingWashPools.length
  const groundPoolMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: radialGlowTex ?? undefined,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    toneMapped: false,
  })
  const groundPoolMesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    groundPoolMat,
    Math.max(1, totalGroundPools),
  )
  groundPoolMesh.visible = false
  nightLightingGroup.add(groundPoolMesh)

  {
    const dummy = new THREE.Object3D()
    const col = new THREE.Color()

    for (let i = 0; i < nightLightFixtures.length; i++) {
      const f = nightLightFixtures[i]
      col.setHex(f.colorHex)

      // 1. Bulb Halo Sphere
      dummy.position.set(f.bx, f.by, f.bz)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(f.haloScale)
      dummy.updateMatrix()
      lampHaloMesh.setMatrixAt(i, dummy.matrix)
      lampHaloMesh.setColorAt(i, col)

      // 2. Ground Light Pool on Asphalt / Bridge Deck / Cobblestone / Garden Stone
      dummy.position.set(f.gx, f.gy, f.gz)
      dummy.rotation.set(-Math.PI / 2, 0, 0)
      dummy.scale.set(f.poolRadius * 2, f.poolRadius * 2, 1)
      dummy.updateMatrix()
      groundPoolMesh.setMatrixAt(i, dummy.matrix)
      groundPoolMesh.setColorAt(i, col)
    }

    // 3. Architectural Building Exterior Wash Pools (auto-remapped to shifted clusters!)
    for (let b = 0; b < buildingWashPools.length; b++) {
      const [rawWx, rawWz, radius, colorHex] = buildingWashPools[b]
      const [wx, wz] = remapOrigXZ(rawWx, rawWz)
      const idx = nightLightFixtures.length + b
      col.setHex(colorHex)
      dummy.position.set(wx, getSurfaceHeight(wx, wz) + 0.064, wz)
      dummy.rotation.set(-Math.PI / 2, 0, 0)
      dummy.scale.set(radius * 2, radius * 2, 1)
      dummy.updateMatrix()
      groundPoolMesh.setMatrixAt(idx, dummy.matrix)
      groundPoolMesh.setColorAt(idx, col)
    }

    // 4. Downward Volumetric Streetlamp & Lantern Light Cones
    for (let c = 0; c < coneFixtures.length; c++) {
      const f = coneFixtures[c]
      col.setHex(f.colorHex)
      const radiusScale = f.poolRadius / 3.2
      dummy.position.set(f.bx, f.by - f.coneHeight * 0.5, f.bz)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(radiusScale, f.coneHeight, radiusScale)
      dummy.updateMatrix()
      lampConeMesh.setMatrixAt(c, dummy.matrix)
      lampConeMesh.setColorAt(c, col)
    }

    lampHaloMesh.instanceMatrix.needsUpdate = true
    if (lampHaloMesh.instanceColor) lampHaloMesh.instanceColor.needsUpdate = true
    lampHaloMesh.computeBoundingSphere()
    lampHaloMesh.frustumCulled = true

    lampConeMesh.instanceMatrix.needsUpdate = true
    if (lampConeMesh.instanceColor) lampConeMesh.instanceColor.needsUpdate = true
    lampConeMesh.computeBoundingSphere()
    lampConeMesh.frustumCulled = true

    groundPoolMesh.instanceMatrix.needsUpdate = true
    if (groundPoolMesh.instanceColor) groundPoolMesh.instanceColor.needsUpdate = true
    groundPoolMesh.computeBoundingSphere()
    groundPoolMesh.frustumCulled = true
  }

  // =======================================================================
  // 4. 28 ANIMATED GROUND-LEVEL MULTI-ACTOR VEHICLES
  // Driving smoothly along the 3-Main-Island ground highway loop & city streets,
  // using getSurfaceHeight(x, z) + slope pitch across all bridges!
  // =======================================================================
  const trafficGroup = new THREE.Group()
  trafficGroup.name = 'animated-ground-traffic'
  group.add(trafficGroup)

  const wheelGeo = new THREE.BoxGeometry(0.14, 0.32, 0.32)
  const hubGeo = new THREE.BoxGeometry(0.16, 0.14, 0.14)
  const headGeo = new THREE.BoxGeometry(0.18, 0.11, 0.06)
  const tailGeo = new THREE.BoxGeometry(0.2, 0.1, 0.06)

  const addWheelSet = (vGroup: THREE.Group, halfTrackX: number, zPositions: number[]) => {
    for (const wz of zPositions) {
      for (const side of [-1, 1]) {
        const w = new THREE.Mesh(wheelGeo, tireMat)
        w.position.set(side * halfTrackX, 0.16, wz)
        vGroup.add(w)
        const hub = new THREE.Mesh(hubGeo, hubcapMat)
        hub.position.set(side * (halfTrackX + 0.01), 0.16, wz)
        vGroup.add(hub)
      }
    }
  }

  const headlightBeamGeo = new THREE.PlaneGeometry(1.55, 3.5)

  const addLights = (vGroup: THREE.Group, halfW: number, frontZ: number, rearZ: number, lightY: number) => {
    for (const side of [-1, 1]) {
      const hl = new THREE.Mesh(headGeo, headlightMat)
      hl.position.set(side * (halfW - 0.16), lightY, frontZ + 0.02)
      vGroup.add(hl)

      const tl = new THREE.Mesh(tailGeo, taillightMat)
      tl.position.set(side * (halfW - 0.16), lightY, rearZ - 0.02)
      vGroup.add(tl)
    }

    const beam = new THREE.Mesh(headlightBeamGeo, vehicleHeadlightBeamMat)
    beam.rotation.x = -Math.PI / 2
    beam.position.set(0, 0.06, frontZ + 1.85)
    beam.visible = false
    beam.userData.dynamic = true
    vGroup.add(beam)
    vehicleHeadlightBeams.push(beam)
  }

  const towYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42, metalness: 0.18 })
  const towBedMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.4 })
  const autoOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45, metalness: 0.15 })
  const niroBusYellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45, metalness: 0.12 })
  const niroCyanMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.38, metalness: 0.2 })
  const whiteBodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38, metalness: 0.15 })
  const gcmTealMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.4, metalness: 0.18 })
  const medicalRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 })
  const fentecEmeraldMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.4, metalness: 0.2 })

  const civilianPalette: Record<string, THREE.MeshStandardMaterial> = {
    red: new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.32, metalness: 0.32 }),
    blue: new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.32, metalness: 0.32 }),
    silver: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.58 }),
    white: whiteBodyMat,
    amber: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.34, metalness: 0.28 }),
    emerald: new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.32, metalness: 0.3 }),
  }

  const buildVehicleMesh = (kind: VehicleKind, colorKey?: string): THREE.Group => {
    const vg = new THREE.Group()
    vg.rotation.order = 'YXZ'

    if (kind === 'towlink') {
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 2.3), towBedMat)
      chassis.position.set(0, 0.3, 0)
      vg.add(chassis)

      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.68, 0.86), towYellowMat)
      cab.position.set(0, 0.68, 0.68)
      cab.castShadow = true
      vg.add(cab)

      const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.3, 0.12), vehicleGlassMat)
      windshield.position.set(0, 0.78, 1.09)
      vg.add(windshield)

      const flatbed = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.12, 1.38), towBedMat)
      flatbed.position.set(0, 0.46, -0.45)
      flatbed.castShadow = true
      vg.add(flatbed)

      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 1.32), towYellowMat)
        rail.position.set(side * 0.44, 0.54, -0.45)
        vg.add(rail)
      }

      const rack = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.56, 0.1), darkSteelMat)
      rack.position.set(0, 0.76, 0.2)
      vg.add(rack)

      const lightbar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.13, 0.18), towAmberBeaconMat)
      lightbar.position.set(0, 1.08, 0.68)
      vg.add(lightbar)

      addWheelSet(vg, 0.44, [0.76, -0.68])
      addLights(vg, 0.44, 1.14, -1.15, 0.42)
      return vg
    }

    if (kind === 'autospares') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.76, 2.0), autoOrangeMat)
      body.position.set(0, 0.62, -0.05)
      body.castShadow = true
      vg.add(body)

      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.44, 0.42), autoOrangeMat)
      nose.position.set(0, 0.46, 0.96)
      vg.add(nose)

      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.3, 0.12), vehicleGlassMat)
      glass.position.set(0, 0.76, 0.94)
      vg.add(glass)

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 1.38), darkSteelMat)
      stripe.position.set(0, 0.58, -0.3)
      vg.add(stripe)

      const roofRack = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.1, 1.15), chromeMat)
      roofRack.position.set(0, 1.05, -0.25)
      vg.add(roofRack)

      addWheelSet(vg, 0.44, [0.72, -0.66])
      addLights(vg, 0.43, 1.17, -1.06, 0.42)
      return vg
    }

    if (kind === 'niro-bus') {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.84, 2.75), niroBusYellowMat)
      hull.position.set(0, 0.66, 0)
      hull.castShadow = true
      vg.add(hull)

      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.42, 0.34), niroBusYellowMat)
      nose.position.set(0, 0.46, 1.46)
      vg.add(nose)

      const winBand = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.28, 2.25), vehicleGlassMat)
      winBand.position.set(0, 0.82, -0.06)
      vg.add(winBand)

      const frontWin = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.3, 0.08), vehicleGlassMat)
      frontWin.position.set(0, 0.82, 1.37)
      vg.add(frontWin)

      const rubRail = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.08, 2.6), darkSteelMat)
      rubRail.position.set(0, 0.56, 0)
      vg.add(rubRail)

      const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.42), whiteBodyMat)
      hatch.position.set(0, 1.11, -0.2)
      vg.add(hatch)

      addWheelSet(vg, 0.46, [0.95, -0.88])
      addLights(vg, 0.44, 1.63, -1.38, 0.44)
      return vg
    }

    if (kind === 'niro-shuttle') {
      const lower = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 2.25), niroCyanMat)
      lower.position.set(0, 0.45, 0)
      lower.castShadow = true
      vg.add(lower)

      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.44, 2.15), whiteBodyMat)
      upper.position.set(0, 0.86, -0.02)
      upper.castShadow = true
      vg.add(upper)

      const glassWrap = new THREE.Mesh(new THREE.BoxGeometry(0.91, 0.28, 1.85), vehicleGlassMat)
      glassWrap.position.set(0, 0.84, 0.08)
      vg.add(glassWrap)

      const acPod = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.11, 0.72), niroCyanMat)
      acPod.position.set(0, 1.13, -0.15)
      vg.add(acPod)

      addWheelSet(vg, 0.44, [0.74, -0.74])
      addLights(vg, 0.44, 1.13, -1.13, 0.44)
      return vg
    }

    if (kind === 'gcm-ambulance') {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.82, 1.56), whiteBodyMat)
      box.position.set(0, 0.66, -0.34)
      box.castShadow = true
      vg.add(box)

      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.62, 0.78), whiteBodyMat)
      cab.position.set(0, 0.56, 0.78)
      cab.castShadow = true
      vg.add(cab)

      const tealStripe = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.16, 2.24), gcmTealMat)
      tealStripe.position.set(0, 0.44, 0.02)
      vg.add(tealStripe)

      const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.28, 0.1), vehicleGlassMat)
      windshield.position.set(0, 0.72, 1.15)
      vg.add(windshield)

      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.34, 0.1), medicalRedMat)
      crossV.position.set(0, 0.76, -0.36)
      vg.add(crossV)
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.1, 0.34), medicalRedMat)
      crossH.position.set(0, 0.76, -0.36)
      vg.add(crossH)

      const blueBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.13, 0.18), ambulanceBlueBeaconMat)
      blueBeacon.position.set(-0.18, 1.14, 0.36)
      vg.add(blueBeacon)

      const redBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.13, 0.18), ambulanceRedBeaconMat)
      redBeacon.position.set(0.18, 1.14, 0.36)
      vg.add(redBeacon)

      addWheelSet(vg, 0.45, [0.76, -0.72])
      addLights(vg, 0.43, 1.17, -1.13, 0.42)
      return vg
    }

    if (kind === 'fentec-van') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.74, 2.02), fentecEmeraldMat)
      body.position.set(0, 0.61, 0)
      body.castShadow = true
      vg.add(body)

      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.28, 0.1), vehicleGlassMat)
      glass.position.set(0, 0.76, 0.99)
      vg.add(glass)

      const roofPod = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 1.1), darkSteelMat)
      roofPod.position.set(0, 1.05, -0.18)
      vg.add(roofPod)

      for (const bz of [-0.48, -0.18, 0.12]) {
        const cell = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 0.18), towYellowMat)
        cell.position.set(0, 1.14, bz)
        vg.add(cell)
      }

      const boltStripe = new THREE.Mesh(new THREE.BoxGeometry(0.93, 0.1, 1.35), towYellowMat)
      boltStripe.position.set(0, 0.56, -0.22)
      vg.add(boltStripe)

      addWheelSet(vg, 0.43, [0.68, -0.68])
      addLights(vg, 0.42, 1.01, -1.01, 0.42)
      return vg
    }

    if (kind === 'taxi') {
      const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.38, 1.96), niroBusYellowMat)
      lowerBody.position.set(0, 0.41, 0)
      lowerBody.castShadow = true
      vg.add(lowerBody)

      // Signature dark checker accent belt along cab doors
      const checkerBelt = new THREE.Mesh(new THREE.BoxGeometry(0.91, 0.09, 1.56), darkSteelMat)
      checkerBelt.position.set(0, 0.47, 0)
      vg.add(checkerBelt)

      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.34, 1.02), niroBusYellowMat)
      cabin.position.set(0, 0.74, -0.04)
      cabin.castShadow = true
      vg.add(cabin)

      const windows = new THREE.Mesh(new THREE.BoxGeometry(0.81, 0.24, 0.9), vehicleGlassMat)
      windows.position.set(0, 0.74, -0.04)
      vg.add(windows)

      // Glowing rooftop TAXI lantern sign
      const taxiSign = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.22), headlightMat)
      taxiSign.position.set(0, 0.97, 0.02)
      vg.add(taxiSign)

      addWheelSet(vg, 0.43, [0.59, -0.59])
      addLights(vg, 0.41, 0.98, -0.98, 0.41)
      return vg
    }

    const bodyMat = civilianPalette[colorKey ?? 'red'] ?? civilianPalette.red
    const isCoupe = kind === 'coupe'

    const lowerBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, isCoupe ? 0.34 : 0.38, isCoupe ? 1.82 : 1.92),
      bodyMat,
    )
    lowerBody.position.set(0, isCoupe ? 0.39 : 0.41, 0)
    lowerBody.castShadow = true
    vg.add(lowerBody)

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, isCoupe ? 0.28 : 0.34, isCoupe ? 0.86 : 1.0),
      bodyMat,
    )
    cabin.position.set(0, isCoupe ? 0.68 : 0.74, isCoupe ? -0.1 : -0.05)
    cabin.castShadow = true
    vg.add(cabin)

    const windows = new THREE.Mesh(
      new THREE.BoxGeometry(0.79, isCoupe ? 0.2 : 0.24, isCoupe ? 0.74 : 0.88),
      vehicleGlassMat,
    )
    windows.position.set(0, isCoupe ? 0.68 : 0.74, isCoupe ? -0.08 : -0.04)
    vg.add(windows)

    if (isCoupe) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.06, 0.16), darkSteelMat)
      wing.position.set(0, 0.66, -0.82)
      vg.add(wing)
    }

    addWheelSet(vg, 0.42, [0.58, -0.58])
    addLights(vg, 0.4, isCoupe ? 0.91 : 0.96, isCoupe ? -0.91 : -0.96, 0.4)
    return vg
  }

  const vehicleKindToSoundKind = (kind: VehicleKind): WorldSoundKind => {
    if (kind === 'taxi') return 'taxi'
    if (kind === 'gcm-ambulance') return 'ambulance'
    if (kind === 'niro-bus' || kind === 'niro-shuttle') return 'bus'
    if (kind === 'towlink' || kind === 'autospares' || kind === 'fentec-van') return 'truck'
    return 'car'
  }

  const spawnVehicleOnLoop = (
    kind: VehicleKind,
    loop: RectLoop,
    speed: number,
    phase: number,
    colorKey?: string,
  ) => {
    const mesh = buildVehicleMesh(kind, colorKey)
    mesh.userData.dynamic = true
    trafficGroup.add(mesh)
    const dx = loop.maxX - loop.minX
    const dz = loop.maxZ - loop.minZ
    const idx = vehicles.length
    const soundKind = vehicleKindToSoundKind(kind)
    const emitter = createOwnedSoundEmitter({
      id: `hw-${kind}-${idx}`,
      kind: soundKind,
      label: kind === 'taxi' ? `City Taxi #${idx + 1}` : `${kind} #${idx + 1}`,
      sirenActive: kind === 'gcm-ambulance',
    })
    soundEmitters.push(emitter)
    vehicles.push({
      kind,
      mesh,
      loop,
      speed,
      phase: ((phase % 1) + 1) % 1,
      perimeter: 2 * (dx + dz),
      segTop: dx,
      segRight: dz,
      segBottom: dx,
      emitter,
    })
  }

  // --- CONTINUOUS 4-BRIDGE MONUMENTAL INTER-ISLAND HIGHWAY LOOP (20 VEHICLES) ---
  // Main Island 1 <-> 83.2m Bosphorus (z=-18) <-> Island 2 <-> 78.8m Golden Gate (x=-157.2)
  // <-> Island 3W <-> 69.2m Southern Fjord Viaduct (z=111.6) <-> Island 3E <-> 86.8m Central Stayed (x=0)!
  const interCwFast: RectLoop = {
    minX: -101.2 + WEST_SHIFT_X,
    maxX: -0.8,
    minZ: -17.2,
    maxZ: 58.0 + SOUTH_SHIFT_Z,
    clockwise: true,
  }
  const interCwSlow: RectLoop = {
    minX: -100.0 + WEST_SHIFT_X,
    maxX: -2.0,
    minZ: -16.0,
    maxZ: 56.8 + SOUTH_SHIFT_Z,
    clockwise: true,
  }
  const interCcwFast: RectLoop = {
    minX: -102.8 + WEST_SHIFT_X,
    maxX: 0.8,
    minZ: -18.8,
    maxZ: 59.6 + SOUTH_SHIFT_Z,
    clockwise: false,
  }
  const interCcwSlow: RectLoop = {
    minX: -104.0 + WEST_SHIFT_X,
    maxX: 2.0,
    minZ: -20.0,
    maxZ: 60.8 + SOUTH_SHIFT_Z,
    clockwise: false,
  }

  // CW Fast Lane (6 vehicles including iconic Yellow City Taxis)
  spawnVehicleOnLoop('gcm-ambulance', interCwFast, 13.8, 0.0)
  spawnVehicleOnLoop('taxi', interCwFast, 13.4, 0.16)
  spawnVehicleOnLoop('coupe', interCwFast, 13.8, 0.34, 'red')
  spawnVehicleOnLoop('sedan', interCwFast, 13.8, 0.52, 'silver')
  spawnVehicleOnLoop('taxi', interCwFast, 13.4, 0.7)
  spawnVehicleOnLoop('sedan', interCwFast, 13.8, 0.86, 'white')

  // CW Slow Lane (5 vehicles)
  spawnVehicleOnLoop('niro-bus', interCwSlow, 9.6, 0.05)
  spawnVehicleOnLoop('autospares', interCwSlow, 9.6, 0.25)
  spawnVehicleOnLoop('fentec-van', interCwSlow, 9.6, 0.45)
  spawnVehicleOnLoop('towlink', interCwSlow, 9.6, 0.65)
  spawnVehicleOnLoop('niro-shuttle', interCwSlow, 9.6, 0.85)

  // CCW Fast Lane (6 vehicles including iconic Yellow City Taxis)
  spawnVehicleOnLoop('gcm-ambulance', interCcwFast, 14.2, 0.08)
  spawnVehicleOnLoop('taxi', interCcwFast, 13.6, 0.24)
  spawnVehicleOnLoop('sedan', interCcwFast, 14.2, 0.42, 'emerald')
  spawnVehicleOnLoop('coupe', interCcwFast, 14.2, 0.6, 'red')
  spawnVehicleOnLoop('taxi', interCcwFast, 13.6, 0.78)
  spawnVehicleOnLoop('sedan', interCcwFast, 14.2, 0.92, 'blue')

  // CCW Slow Lane (5 vehicles)
  spawnVehicleOnLoop('niro-bus', interCcwSlow, 9.9, 0.12)
  spawnVehicleOnLoop('fentec-van', interCcwSlow, 9.9, 0.32)
  spawnVehicleOnLoop('autospares', interCcwSlow, 9.9, 0.52)
  spawnVehicleOnLoop('niro-shuttle', interCcwSlow, 9.9, 0.72)
  spawnVehicleOnLoop('towlink', interCcwSlow, 9.9, 0.92)

  // --- LOCAL DISTRICT GROUND LOOPS (10 VEHICLES -> TOTAL 32 VEHICLES INCLUDING 8 TAXIS) ---
  const westMetroLoop: RectLoop = {
    minX: -130.9 + WEST_SHIFT_X,
    maxX: -103.0 + WEST_SHIFT_X,
    minZ: -50.9,
    maxZ: -19.2,
    clockwise: true,
  }
  spawnVehicleOnLoop('taxi', westMetroLoop, 8.1, 0.0)
  spawnVehicleOnLoop('niro-shuttle', westMetroLoop, 7.6, 0.25)
  spawnVehicleOnLoop('taxi', westMetroLoop, 8.1, 0.5)
  spawnVehicleOnLoop('autospares', westMetroLoop, 7.6, 0.75)

  const autoHubLoop: RectLoop = {
    minX: -100.8 + WEST_SHIFT_X,
    maxX: -67.8 + WEST_SHIFT_X,
    minZ: -16.6,
    maxZ: 19.0,
    clockwise: true,
  }
  spawnVehicleOnLoop('towlink', autoHubLoop, 7.2, 0.15)
  spawnVehicleOnLoop('taxi', autoHubLoop, 7.8, 0.42)
  spawnVehicleOnLoop('autospares', autoHubLoop, 7.2, 0.72)

  const medicalIotLoop: RectLoop = {
    minX: -36.4,
    maxX: -3.2,
    minZ: 60.2 + SOUTH_SHIFT_Z,
    maxZ: 92.8 + SOUTH_SHIFT_Z,
    clockwise: true,
  }
  spawnVehicleOnLoop('fentec-van', medicalIotLoop, 7.4, 0.18)
  spawnVehicleOnLoop('taxi', medicalIotLoop, 7.9, 0.5)
  spawnVehicleOnLoop('gcm-ambulance', medicalIotLoop, 7.4, 0.82)

  // =======================================================================
  // 5. 4 ANIMATED OCEAN VESSELS (2 PASSENGER FERRIES + 2 CONTAINER CARGO SHIPS)
  // Gliding smoothly through wide open ocean straits at OCEAN_SURFACE_Y = -0.72
  // =======================================================================
  const marineGroup = new THREE.Group()
  marineGroup.name = 'animated-ocean-strait-vessels'
  group.add(marineGroup)

  const shipHullNavyMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.55, metalness: 0.25 })
  const shipHullRedMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6, metalness: 0.18 })
  const ferryAccentMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4, metalness: 0.22 })
  const cargoPalette = [
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.52 }),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.52 }),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.52 }),
    new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.52 }),
    new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.52 }),
  ]
  const portLightMat = new THREE.MeshStandardMaterial({
    color: 0xfca5a5,
    emissive: 0xef4444,
    emissiveIntensity: 1.5,
  })
  const starboardLightMat = new THREE.MeshStandardMaterial({
    color: 0x86efac,
    emissive: 0x22c55e,
    emissiveIntensity: 1.5,
  })

  // Low-profile Bosphorus/Harbor Passenger Ferry (height 1.32m above waterline so it clears under 1.25m bridges!)
  const buildPassengerFerry = (): THREE.Group => {
    const fg = new THREE.Group()

    const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.46, 7.6), shipHullRedMat)
    lowerHull.position.set(0, 0.08, 0)
    fg.add(lowerHull)

    const mainHull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.44, 8.2), whiteBodyMat)
    mainHull.position.set(0, 0.44, 0)
    mainHull.castShadow = true
    fg.add(mainHull)

    const bow = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.8, 4), whiteBodyMat)
    bow.rotation.x = Math.PI / 2
    bow.rotation.y = Math.PI / 4
    bow.scale.set(1.0, 0.42, 1.0)
    bow.position.set(0, 0.42, 4.95)
    fg.add(bow)

    const blueStripe = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.14, 7.8), ferryAccentMat)
    blueStripe.position.set(0, 0.52, 0)
    fg.add(blueStripe)

    // Passenger saloon deck with glowing night windows
    const saloon = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.54, 5.4), whiteBodyMat)
    saloon.position.set(0, 0.9, -0.3)
    saloon.castShadow = true
    fg.add(saloon)

    const winBand = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.24, 4.8), shipCabinGlowMat)
    winBand.position.set(0, 0.94, -0.25)
    fg.add(winBand)

    // Compact low wheelhouse & funnel (max height 1.36m above waterline < 1.57m bridge air draft!)
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.34, 1.5), ferryAccentMat)
    bridge.position.set(0, 1.19, 1.65)
    fg.add(bridge)

    const funnel = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.32, 0.72), autoOrangeMat)
    funnel.position.set(0, 1.2, -1.6)
    fg.add(funnel)

    // Port & Starboard navigation lights + trailing foam wake
    const pLight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), portLightMat)
    pLight.position.set(-1.32, 0.75, 2.6)
    fg.add(pLight)
    const sLight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), starboardLightMat)
    sLight.position.set(1.32, 0.75, 2.6)
    fg.add(sLight)

    const wake = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 5.8), shipWakeMat)
    wake.rotation.x = -Math.PI / 2
    wake.position.set(0, 0.04, -6.8)
    fg.add(wake)

    return fg
  }

  // Grand Multi-Stack Ocean Container Cargo Ship
  const buildContainerShip = (): THREE.Group => {
    const cg = new THREE.Group()

    const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.8, 14.2), shipHullRedMat)
    lowerHull.position.set(0, 0.16, 0)
    cg.add(lowerHull)

    const upperHull = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.85, 14.8), shipHullNavyMat)
    upperHull.position.set(0, 0.92, 0)
    upperHull.castShadow = true
    cg.add(upperHull)

    const bow = new THREE.Mesh(new THREE.ConeGeometry(2.25, 3.2, 4), shipHullNavyMat)
    bow.rotation.x = Math.PI / 2
    bow.rotation.y = Math.PI / 4
    bow.scale.set(1.0, 0.45, 1.0)
    bow.position.set(0, 0.92, 8.9)
    cg.add(bow)

    // Stacked colorful shipping containers along deck
    const boxGeo = new THREE.BoxGeometry(1.15, 0.72, 2.3)
    let colorIdx = 0
    for (const cz of [-2.2, 0.4, 3.0, 5.6]) {
      for (const cx of [-1.32, 0, 1.32]) {
        const tiers = (Math.abs(cx) < 0.1 ? 3 : 2)
        for (let ty = 0; ty < tiers; ty++) {
          const box = new THREE.Mesh(boxGeo, cargoPalette[colorIdx % cargoPalette.length])
          box.position.set(cx, 1.7 + ty * 0.74, cz)
          box.castShadow = true
          cg.add(box)
          colorIdx++
        }
      }
    }

    // Tall rear white navigation bridge superstructure + glowing windows + funnel
    const tower = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.8, 2.5), whiteBodyMat)
    tower.position.set(0, 2.65, -5.2)
    tower.castShadow = true
    cg.add(tower)

    const bridgeWings = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.55, 1.15), whiteBodyMat)
    bridgeWings.position.set(0, 3.72, -4.85)
    cg.add(bridgeWings)

    const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.34, 1.24), shipCabinGlowMat)
    bridgeGlass.position.set(0, 3.72, -4.8)
    cg.add(bridgeGlass)

    const funnel = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.4, 1.3), autoOrangeMat)
    funnel.position.set(0, 4.35, -6.0)
    cg.add(funnel)

    const pLight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), portLightMat)
    pLight.position.set(-2.35, 3.8, -4.5)
    cg.add(pLight)
    const sLight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), starboardLightMat)
    sLight.position.set(2.35, 3.8, -4.5)
    cg.add(sLight)

    const wake = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 9.5), shipWakeMat)
    wake.rotation.x = -Math.PI / 2
    wake.position.set(0, 0.05, -12.0)
    cg.add(wake)

    return cg
  }

  // Sleek Agile Coastal Motorboat / Harbor Cruiser (3.8m)
  const buildHarborMotorboat = (): THREE.Group => {
    const bg = new THREE.Group()

    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.38, 3.6), whiteBodyMat)
    hull.position.set(0, 0.24, 0)
    hull.castShadow = true
    bg.add(hull)

    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.15, 4), whiteBodyMat)
    bow.rotation.x = Math.PI / 2
    bow.rotation.y = Math.PI / 4
    bow.scale.set(1.0, 0.45, 1.0)
    bow.position.set(0, 0.25, 2.35)
    bg.add(bow)

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.11, 3.45), ferryAccentMat)
    stripe.position.set(0, 0.34, 0)
    bg.add(stripe)

    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.34, 1.55), vehicleGlassMat)
    cockpit.position.set(0, 0.56, 0.18)
    bg.add(cockpit)

    const outboard = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.46, 0.44), darkSteelMat)
    outboard.position.set(0, 0.42, -1.85)
    bg.add(outboard)

    const wake = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 4.2), shipWakeMat)
    wake.rotation.x = -Math.PI / 2
    wake.position.set(0, 0.04, -3.9)
    bg.add(wake)

    return bg
  }

  const spawnShip = (
    kind: 'boat' | 'ferry' | 'cargo',
    opts: {
      axis: 'x' | 'z'
      fixedCoord: number
      minCoord: number
      maxCoord: number
      speed: number
      phase: number
    },
  ) => {
    const mesh =
      kind === 'boat'
        ? buildHarborMotorboat()
        : kind === 'ferry'
          ? buildPassengerFerry()
          : buildContainerShip()
    mesh.userData.dynamic = true
    marineGroup.add(mesh)
    const idx = ships.length
    const soundKind: WorldSoundKind =
      kind === 'boat' ? 'boat' : kind === 'ferry' ? 'ferry' : 'cargo-ship'
    const emitter = createOwnedSoundEmitter({
      id: `marine-${kind}-${idx}`,
      kind: soundKind,
      label:
        kind === 'boat'
          ? `Coastal Motorboat #${idx + 1}`
          : kind === 'ferry'
            ? `Passenger Ferry #${idx + 1}`
            : `Container Cargo Ship #${idx + 1}`,
    })
    soundEmitters.push(emitter)
    ships.push({
      kind,
      mesh,
      axis: opts.axis,
      fixedCoord: opts.fixedCoord,
      minCoord: opts.minCoord,
      maxCoord: opts.maxCoord,
      speed: opts.speed,
      phase: opts.phase,
      bobAmp: kind === 'boat' ? 0.09 : kind === 'ferry' ? 0.07 : 0.05,
      bobFreq: kind === 'boat' ? 2.6 : kind === 'ferry' ? 1.8 : 1.15,
      baseY: OCEAN_SURFACE_Y,
      emitter,
    })
  }

  // 1. Bosphorus Strait Passenger Ferry (gliding under 83.2m Istanbul Bosphorus Bridge at x = -79.6)
  spawnShip('ferry', {
    axis: 'z',
    fixedCoord: -79.6,
    minCoord: -92.0,
    maxCoord: 76.0,
    speed: 6.2,
    phase: 0.15,
  })
  // 2. Golden Gate Bay Passenger Ferry (gliding under 78.8m Golden Gate & 86.8m Central Stayed Bridges at z = 62)
  spawnShip('ferry', {
    axis: 'x',
    fixedCoord: 62.0,
    minCoord: -206.0,
    maxCoord: 52.0,
    speed: 6.8,
    phase: 0.55,
  })
  // 3. Dragon Strait Container Cargo Ship (gliding cleanly in wide 80.8m Dragon Strait at x = 84)
  spawnShip('cargo', {
    axis: 'z',
    fixedCoord: 84.0,
    minCoord: -16.0,
    maxCoord: 112.0,
    speed: 3.6,
    phase: 0.25,
  })
  // 4. Central Bay Container Cargo Ship (gliding across wide open bay between Golden Gate & Central Bridges at z = 54)
  spawnShip('cargo', {
    axis: 'x',
    fixedCoord: 54.0,
    minCoord: -135.0,
    maxCoord: -24.0,
    speed: 3.4,
    phase: 0.72,
  })
  // 5. Bosphorus Coastal Motorboat (cruising swiftly beside the Bosphorus bridge & central strait)
  spawnShip('boat', {
    axis: 'z',
    fixedCoord: -68.0,
    minCoord: -74.0,
    maxCoord: 42.0,
    speed: 9.8,
    phase: 0.38,
  })
  // 6. Central Bay Harbor Speedboat (cruising right near spawn bay & Central Cable-Stayed Bridge)
  spawnShip('boat', {
    axis: 'x',
    fixedCoord: 36.0,
    minCoord: -102.0,
    maxCoord: 96.0,
    speed: 10.6,
    phase: 0.62,
  })
  // 7. Dragon Strait Patrol Motorboat (gliding past the Golden Dragon Bridge & Garden shore)
  spawnShip('boat', {
    axis: 'z',
    fixedCoord: 98.0,
    minCoord: -32.0,
    maxCoord: 88.0,
    speed: 9.4,
    phase: 0.84,
  })

  // =======================================================================
  // 6. 60 FPS ANIMATION & CONTINUOUS NIGHT-FACTOR UPDATE LOOP
  // =======================================================================
  const dragonBridgeGroup = bridgesGroup.getObjectByName('bridge-china-imperial-dragon')
  const dragonPearlHalo = dragonBridgeGroup?.userData.pearlHalo as THREE.Mesh | undefined
  const dragonPearlGroup = dragonBridgeGroup?.userData.pearlGroup as THREE.Group | undefined
  const dragonBreathGroup = dragonBridgeGroup?.userData.breathGroup as THREE.Group | undefined

  // Preallocated scratch objects for zero-allocation per-frame frustum & distance culling
  const tmpVec = new THREE.Vector3()
  const tmpSphere = new THREE.Sphere(new THREE.Vector3(), 4.5)
  const dragonBridgeSphere = new THREE.Sphere(new THREE.Vector3(84.4, 8.0, 6.0), 50)

  const positionVehicleAt = (
    v: AnimatedVehicle,
    elapsedTime: number,
    dt: number,
    viewFrustum?: THREE.Frustum,
    camPos?: THREE.Vector3,
  ) => {
    const { loop, speed, phase, perimeter, segTop, segRight, segBottom } = v
    const dist = (((phase * perimeter + elapsedTime * speed) % perimeter) + perimeter) % perimeter

    let x = loop.minX
    let z = loop.minZ
    let rotY = 0
    let fwdX = 0
    let fwdZ = 1

    if (loop.clockwise) {
      if (dist < segTop) {
        x = loop.minX + dist
        z = loop.minZ
        rotY = Math.PI / 2
        fwdX = 1
        fwdZ = 0
      } else if (dist < segTop + segRight) {
        x = loop.maxX
        z = loop.minZ + (dist - segTop)
        rotY = 0
        fwdX = 0
        fwdZ = 1
      } else if (dist < segTop + segRight + segBottom) {
        x = loop.maxX - (dist - segTop - segRight)
        z = loop.maxZ
        rotY = -Math.PI / 2
        fwdX = -1
        fwdZ = 0
      } else {
        x = loop.minX
        z = loop.maxZ - (dist - segTop - segRight - segBottom)
        rotY = Math.PI
        fwdX = 0
        fwdZ = -1
      }
    } else {
      if (dist < segTop) {
        x = loop.maxX - dist
        z = loop.minZ
        rotY = -Math.PI / 2
        fwdX = -1
        fwdZ = 0
      } else if (dist < segTop + segRight) {
        x = loop.minX
        z = loop.minZ + (dist - segTop)
        rotY = 0
        fwdX = 0
        fwdZ = 1
      } else if (dist < segTop + segRight + segBottom) {
        x = loop.minX + (dist - segTop - segRight)
        z = loop.maxZ
        rotY = Math.PI / 2
        fwdX = 1
        fwdZ = 0
      } else {
        x = loop.maxX
        z = loop.maxZ - (dist - segTop - segRight - segBottom)
        rotY = Math.PI
        fwdX = 0
        fwdZ = -1
      }
    }

    const surfY = getSurfaceHeight(x, z)
    // Always update this vehicle's owned 3D spatial voice BEFORE frustum culling so cars behind you track in 360°!
    updateEmitterTransform(v.emitter, x, GROUND_VEHICLE_BASE_Y + surfY + 0.65, z, dt, {
      active: true,
      sirenActive: v.kind === 'gcm-ambulance',
    })

    if (
      (camPos && Math.hypot(x - camPos.x, z - camPos.z) > 255) ||
      (viewFrustum && !viewFrustum.intersectsSphere(tmpSphere.set(tmpVec.set(x, 1.5, z), 5.5)))
    ) {
      v.mesh.visible = false
      return
    }
    v.mesh.visible = true

    const hAhead = getSurfaceHeight(x + fwdX * 0.9, z + fwdZ * 0.9)
    const hBehind = getSurfaceHeight(x - fwdX * 0.9, z - fwdZ * 0.9)
    const slopePitch = -Math.atan2(hAhead - hBehind, 1.8)

    v.mesh.position.set(x, GROUND_VEHICLE_BASE_Y + surfY, z)
    v.mesh.rotation.y = rotY
    v.mesh.rotation.x = slopePitch
  }

  const positionShipAt = (
    s: AnimatedShip,
    elapsedTime: number,
    dt: number,
    viewFrustum?: THREE.Frustum,
    camPos?: THREE.Vector3,
  ) => {
    const span = s.maxCoord - s.minCoord
    const cycle = span * 2
    const raw = (((s.phase * cycle + elapsedTime * s.speed) % cycle) + cycle) % cycle
    const forward = raw <= span
    const coord = forward ? s.minCoord + raw : s.maxCoord - (raw - span)

    const sx = s.axis === 'x' ? coord : s.fixedCoord
    const sz = s.axis === 'x' ? s.fixedCoord : coord
    const bob = Math.sin(elapsedTime * s.bobFreq + s.phase * 12) * s.bobAmp

    // Always update this vessel's owned 3D spatial voice BEFORE frustum culling!
    updateEmitterTransform(
      s.emitter,
      sx,
      s.baseY + bob + (s.kind === 'cargo' ? 2.4 : s.kind === 'ferry' ? 1.1 : 0.6),
      sz,
      dt,
      { active: true },
    )

    if (
      (camPos && Math.hypot(sx - camPos.x, sz - camPos.z) > 380) ||
      (viewFrustum &&
        !viewFrustum.intersectsSphere(tmpSphere.set(tmpVec.set(sx, s.baseY + 1.5, sz), 14)))
    ) {
      s.mesh.visible = false
      return
    }
    s.mesh.visible = true

    const roll = Math.sin(elapsedTime * s.bobFreq * 0.7 + s.phase * 9) * 0.025

    s.mesh.position.set(sx, s.baseY + bob, sz)
    if (s.axis === 'x') {
      s.mesh.rotation.y = forward ? Math.PI / 2 : -Math.PI / 2
    } else {
      s.mesh.rotation.y = forward ? 0 : Math.PI
    }
    s.mesh.rotation.z = roll
  }

  // Protect all animated/dynamic subtrees before static sector batching
  for (let i = 0; i < vehicles.length; i++) {
    vehicles[i].mesh.userData.dynamic = true
  }
  for (let i = 0; i < ships.length; i++) {
    ships[i].mesh.userData.dynamic = true
  }
  for (let i = 0; i < vehicleHeadlightBeams.length; i++) {
    vehicleHeadlightBeams[i].userData.dynamic = true
  }
  if (dragonBreathGroup) dragonBreathGroup.userData.dynamic = true
  if (dragonPearlGroup) dragonPearlGroup.userData.dynamic = true
  if (dragonPearlHalo) dragonPearlHalo.userData.dynamic = true
  nightLightingGroup.userData.dynamic = true

  const walkableSet = new Set<THREE.Object3D>(walkableMeshes)
  const batched = batchStaticMeshesInGroup(group, { sectorSize: 88, walkableSet })
  // Rebuild walkableMeshes from any remaining unmerged walkables + the newly merged walkable sector meshes
  const finalWalkableMeshes: THREE.Object3D[] = Array.from(
    new Set<THREE.Object3D>([...Array.from(walkableSet), ...batched.mergedWalkables]),
  )

  let lastNightFactor = -1
  let lastElapsedTime = 0

  const update = (
    elapsedTime: number,
    nightState: boolean | number,
    viewFrustum?: THREE.Frustum,
    camPos?: THREE.Vector3,
  ) => {
    const dt = Math.max(0.001, Math.min(0.1, elapsedTime - lastElapsedTime))
    lastElapsedTime = elapsedTime
    const nf =
      typeof nightState === 'boolean'
        ? nightState
          ? 1
          : 0
        : Math.max(0, Math.min(1, nightState))

    // 1. Advance all 32 ground-level multi-actor vehicles (incl. 8 yellow taxis) smoothly over islands & bridges
    for (let i = 0; i < vehicles.length; i++) {
      positionVehicleAt(vehicles[i], elapsedTime, dt, viewFrustum, camPos)
    }

    // 2. Advance all 7 ocean strait vessels (3 motorboats + 2 ferries + 2 container cargo ships) with wave bobbing
    for (let i = 0; i < ships.length; i++) {
      positionShipAt(ships[i], elapsedTime, dt, viewFrustum, camPos)
    }

    // 3. Animate China Imperial Dragon's Fire & Golden Mist Breath Particles + Floating Pearl
    const dragonVisible =
      (!camPos || Math.hypot(84.4 - camPos.x, 6.0 - camPos.z) <= 240) &&
      (!viewFrustum || viewFrustum.intersectsSphere(dragonBridgeSphere))
    if (dragonBreathGroup) {
      dragonBreathGroup.visible = dragonVisible
    }
    if (dragonVisible) {
      for (let i = 0; i < dragonBreathParticles.length; i++) {
        const p = dragonBreathParticles[i]
        const life = (elapsedTime * p.speed + p.phase) % 1
        const mouthX = 124.2
        const mouthY = 13.05
        const mouthZ = 6.0

        const px = mouthX + life * 5.2
        const py = mouthY + Math.sin(life * Math.PI * 0.85) * p.arcLift + life * 1.4
        const pz = mouthZ + p.spreadZ * life + Math.sin(elapsedTime * 3.2 + i) * 0.24 * life

        const env = Math.sin(life * Math.PI)
        const sc = p.baseScale * (0.28 + env * 1.05)
        p.mesh.position.set(px, py, pz)
        p.mesh.scale.setScalar(sc)
        p.mesh.rotation.x = elapsedTime * p.spinSpeed + i
        p.mesh.rotation.y = elapsedTime * p.spinSpeed * 0.8
      }

      if (dragonPearlHalo) {
        dragonPearlHalo.rotation.y = elapsedTime * 1.6
        dragonPearlHalo.rotation.x = Math.sin(elapsedTime * 1.2) * 0.4
      }
      if (dragonPearlGroup) {
        dragonPearlGroup.position.y = -0.05 + Math.sin(elapsedTime * 2.4) * 0.14
      }
    }

    // 4. Smoothly interpolate day/twilight/night emissive lighting
    if (Math.abs(nf - lastNightFactor) > 0.002) {
      lastNightFactor = nf
      headlightMat.emissiveIntensity = 0.7 + 1.9 * nf
      taillightMat.emissiveIntensity = 0.6 + 1.7 * nf
      streetLampWarmMat.emissiveIntensity = 0.22 + 2.6 * nf
      streetLampCyanMat.emissiveIntensity = 0.22 + 2.5 * nf
      gantryWashLightMat.emissiveIntensity = 0.4 + 1.9 * nf
      shelterCanopyLedMat.emissiveIntensity = 0.28 + 1.9 * nf
      ggUplightMat.emissiveIntensity = 0.25 + 2.35 * nf
      stayedCyanLedMat.emissiveIntensity = 0.3 + 2.4 * nf
      warmLanternMat.emissiveIntensity = 0.4 + 2.2 * nf
      redLanternMat.emissiveIntensity = 0.48 + 2.1 * nf
      dragonGoldMat.emissiveIntensity = 0.14 + 0.85 * nf
      dragonBrightGoldMat.emissiveIntensity = 0.2 + 1.05 * nf
      dragonUnderGlowMat.emissiveIntensity = 0.38 + 2.1 * nf
      dragonEmeraldEyeMat.emissiveIntensity = 1.25 + 2.0 * nf
      dragonPearlMat.emissiveIntensity = 1.1 + 1.8 * nf
      shipCabinGlowMat.emissiveIntensity = 0.3 + 2.1 * nf

      const signGlow = 0.36 + 0.82 * nf
      for (let i = 0; i < gantrySignMaterials.length; i++) {
        gantrySignMaterials[i].emissiveIntensity = signGlow
      }

      // Batched Streetlamp Halos, Downward Volumetric Cones, Ground Light Pools & Vehicle Headlight Beams
      const glowAlpha = nf <= 0.03 ? 0 : Math.min(1, Math.max(0, (nf - 0.05) / 0.68))
      const nightOn = glowAlpha > 0.005
      lampHaloMesh.visible = nightOn
      lampConeMesh.visible = nightOn
      groundPoolMesh.visible = nightOn
      lampHaloMat.opacity = glowAlpha * 0.88
      lampConeMat.opacity = glowAlpha * 0.11
      groundPoolMat.opacity = glowAlpha * 0.48
      vehicleHeadlightBeamMat.opacity = glowAlpha * 0.42
      for (let i = 0; i < vehicleHeadlightBeams.length; i++) {
        vehicleHeadlightBeams[i].visible = nightOn
      }
    }

    // 5. Dynamic Bosphorus ruby-crimson / turquoise-cyan shimmer & emergency/aviation beacons
    const bosphorusShimmer = 0.82 + 0.18 * Math.sin(elapsedTime * 2.4)
    bosphorusRubyLedMat.emissiveIntensity = (0.35 + 2.55 * nf) * bosphorusShimmer
    bosphorusCyanLedMat.emissiveIntensity = (0.35 + 2.55 * nf) * (1.64 - bosphorusShimmer)

    const ggBeaconPulse = 0.5 + 0.5 * Math.sin(elapsedTime * 3.8)
    ggAmberBeaconMat.emissiveIntensity = 0.8 + 1.8 * nf + ggBeaconPulse * (1.1 + 1.2 * nf)

    const flashBlue = Math.sin(elapsedTime * 14.0) > 0
    const beaconHigh = 2.1 + 1.3 * nf
    const beaconLow = 0.2 + 0.1 * nf
    ambulanceBlueBeaconMat.emissiveIntensity = flashBlue ? beaconHigh : beaconLow
    ambulanceRedBeaconMat.emissiveIntensity = flashBlue ? beaconLow : beaconHigh

    const amberPulse = 0.5 + 0.5 * Math.sin(elapsedTime * 9.5)
    towAmberBeaconMat.emissiveIntensity = 0.7 + 0.5 * nf + amberPulse * (1.3 + 0.9 * nf)
  }

  // Initialize transforms & day lighting immediately at t = 0
  update(0, 0)

  return {
    group,
    walkableMeshes: finalWalkableMeshes,
    colliders,
    disposableTextures,
    soundEmitters,
    update,
  }
}
