import * as THREE from 'three'
import { getOrigClusterShift, getSurfaceHeight } from './soualaisland-archipelago-layout'
import {
  createOwnedSoundEmitter,
  updateEmitterTransform,
  type OwnedSoundEmitter,
  type WorldSoundKind,
} from './soualaisland-spatial-audio'

export interface ScenarioCallout {
  id: string
  projectSlug: string
  label: string
  accent: string
  worldPos: THREE.Vector3
}

export interface NpcScenariosHandle {
  group: THREE.Group
  callouts: ScenarioCallout[]
  soundEmitters: OwnedSoundEmitter[]
  update: (
    t: number,
    dt: number,
    nightFactor: number,
    viewFrustum?: THREE.Frustum,
    camPos?: THREE.Vector3,
  ) => void
}

type NpcHatType = 'none' | 'hardhat' | 'chef' | 'cap' | 'doctor' | 'grad'

interface MiniNpc {
  group: THREE.Group
  leftLeg: THREE.Group
  rightLeg: THREE.Group
  leftArm: THREE.Group
  rightArm: THREE.Group
  head: THREE.Group
  propSlot: THREE.Group
  propMesh?: THREE.Object3D
}

interface CompactCar {
  group: THREE.Group
  hood: THREE.Group
  hazardL: THREE.Mesh
  hazardR: THREE.Mesh
  hazardMat: THREE.MeshStandardMaterial
  headlightMat: THREE.MeshStandardMaterial
}

interface TowLinkTruck {
  group: THREE.Group
  beaconL: THREE.Mesh
  beaconR: THREE.Mesh
  beaconMat: THREE.MeshStandardMaterial
  bedGlowMat: THREE.MeshStandardMaterial
  boom: THREE.Group
}

interface NiroSchoolBus {
  group: THREE.Group
  beaconMat: THREE.MeshStandardMaterial
  headlightMat: THREE.MeshStandardMaterial
}

interface GcmAmbulance {
  group: THREE.Group
  beaconRedMat: THREE.MeshStandardMaterial
  beaconBlueMat: THREE.MeshStandardMaterial
  headlightMat: THREE.MeshStandardMaterial
}

interface EScooter {
  group: THREE.Group
  riderMount: THREE.Group
  glowMat: THREE.MeshStandardMaterial
}

interface PolylineSample {
  x: number
  z: number
  rotY: number
}

interface PolylinePath {
  pts: ReadonlyArray<readonly [number, number]>
  segLens: number[]
  cumLens: number[]
  totalLen: number
  closed: boolean
}

type ScenarioUpdater = (t: number, dt: number, nightFactor: number) => void

// =========================================================================
// SHARED GEOMETRY & MATERIAL POOLS (ZERO PER-FRAME ALLOCATION)
// =========================================================================
interface ResourcePools {
  box: (w: number, h: number, d: number) => THREE.BoxGeometry
  mat: (
    hex: number,
    opts?: {
      roughness?: number
      metalness?: number
      emissive?: number
      emissiveIntensity?: number
      transparent?: boolean
      opacity?: number
    },
  ) => THREE.MeshStandardMaterial
  dynMat: (
    hex: number,
    opts?: {
      roughness?: number
      metalness?: number
      emissive?: number
      emissiveIntensity?: number
      transparent?: boolean
      opacity?: number
    },
  ) => THREE.MeshStandardMaterial
}

function createResourcePools(): ResourcePools {
  const boxCache = new Map<string, THREE.BoxGeometry>()
  const matCache = new Map<string, THREE.MeshStandardMaterial>()

  return {
    box(w: number, h: number, d: number): THREE.BoxGeometry {
      const k = `${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}`
      let g = boxCache.get(k)
      if (!g) {
        g = new THREE.BoxGeometry(w, h, d)
        boxCache.set(k, g)
      }
      return g
    },
    mat(hex, opts) {
      const r = opts?.roughness ?? 0.68
      const m = opts?.metalness ?? 0.14
      const e = opts?.emissive ?? 0x000000
      const ei = opts?.emissiveIntensity ?? 0
      const tr = opts?.transparent ?? false
      const op = opts?.opacity ?? 1
      const k = `${hex}_${r}_${m}_${e}_${ei}_${tr ? 1 : 0}_${op}`
      let material = matCache.get(k)
      if (!material) {
        material = new THREE.MeshStandardMaterial({
          color: hex,
          roughness: r,
          metalness: m,
          emissive: e,
          emissiveIntensity: ei,
          transparent: tr,
          opacity: op,
        })
        matCache.set(k, material)
      }
      return material
    },
    dynMat(hex, opts) {
      return new THREE.MeshStandardMaterial({
        color: hex,
        roughness: opts?.roughness ?? 0.5,
        metalness: opts?.metalness ?? 0.15,
        emissive: opts?.emissive ?? 0x000000,
        emissiveIntensity: opts?.emissiveIntensity ?? 0,
        transparent: opts?.transparent ?? false,
        opacity: opts?.opacity ?? 1,
      })
    },
  }
}

// =========================================================================
// MATH & POLYLINE HELPERS (ZERO ALLOCATIONS IN UPDATE LOOP)
// =========================================================================
function smoothstep(edge0: number, edge1: number, x: number): number {
  const u = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return u * u * (3 - 2 * u)
}

function lerp(a: number, b: number, u: number): number {
  return a + (b - a) * u
}

function lerpAngle(a: number, b: number, u: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI
  if (diff < -Math.PI) diff += Math.PI * 2
  return a + diff * u
}

function buildPolyline(
  pts: ReadonlyArray<readonly [number, number]>,
  closed = false,
): PolylinePath {
  const segLens: number[] = []
  const cumLens: number[] = [0]
  let totalLen = 0
  const count = closed ? pts.length : pts.length - 1
  for (let i = 0; i < count; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % pts.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    segLens.push(len)
    totalLen += len
    cumLens.push(totalLen)
  }
  return { pts, segLens, cumLens, totalLen, closed }
}

function samplePolyline(path: PolylinePath, rawDist: number, out: PolylineSample): void {
  const total = path.totalLen
  if (total <= 1e-6) {
    out.x = path.pts[0][0]
    out.z = path.pts[0][1]
    out.rotY = 0
    return
  }
  let d = rawDist
  if (path.closed) {
    d = ((d % total) + total) % total
  } else {
    d = Math.max(0, Math.min(total, d))
  }

  let segIdx = 0
  for (let i = 0; i < path.segLens.length; i++) {
    if (d <= path.cumLens[i + 1] || i === path.segLens.length - 1) {
      segIdx = i
      break
    }
  }

  const a = path.pts[segIdx]
  const b = path.pts[(segIdx + 1) % path.pts.length]
  const segLen = Math.max(1e-5, path.segLens[segIdx])
  const localDist = d - path.cumLens[segIdx]
  const u = localDist / segLen

  out.x = a[0] + (b[0] - a[0]) * u
  out.z = a[1] + (b[1] - a[1]) * u

  const curAngle = Math.atan2(b[0] - a[0], b[1] - a[1])
  // Smooth corner yaw transition within 1.2u of segment end
  const blendZone = Math.min(1.2, segLen * 0.35)
  const hasNext = path.closed || segIdx + 1 < path.segLens.length
  if (hasNext && segLen - localDist < blendZone) {
    const nextIdx = (segIdx + 1) % path.segLens.length
    const na = path.pts[nextIdx]
    const nb = path.pts[(nextIdx + 1) % path.pts.length]
    const nextAngle = Math.atan2(nb[0] - na[0], nb[1] - na[1])
    const bu = (blendZone - (segLen - localDist)) / blendZone
    out.rotY = lerpAngle(curAngle, nextAngle, bu * 0.5)
  } else {
    out.rotY = curAngle
  }
}

// =========================================================================
// REUSABLE LIGHTWEIGHT FACTORIES (NPCs, VEHICLES, E-SCOOTERS, PROPS)
// =========================================================================
function addPart(
  parent: THREE.Object3D,
  pools: ResourcePools,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(pools.box(w, h, d), mat)
  mesh.position.set(x, y, z)
  mesh.castShadow = castShadow
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function createMiniNpc(
  pools: ResourcePools,
  shirtHex: number,
  pantsHex = 0x1e293b,
  hatType: NpcHatType = 'none',
): MiniNpc {
  const group = new THREE.Group()
  const skinMat = pools.mat(0xf1c29b, { roughness: 0.78 })
  const shirtMat = pools.mat(shirtHex, { roughness: 0.72 })
  const pantsMat = pools.mat(pantsHex, { roughness: 0.8 })
  const shoeMat = pools.mat(0x0f172a, { roughness: 0.85 })
  const eyeMat = pools.mat(0x090d16, { roughness: 0.4 })

  // Legs (pivot at hip y = 0.46)
  const leftLeg = new THREE.Group()
  leftLeg.position.set(-0.11, 0.46, 0)
  addPart(leftLeg, pools, 0.17, 0.36, 0.18, 0, -0.18, 0, pantsMat)
  addPart(leftLeg, pools, 0.18, 0.1, 0.23, 0, -0.41, 0.02, shoeMat)
  group.add(leftLeg)

  const rightLeg = new THREE.Group()
  rightLeg.position.set(0.11, 0.46, 0)
  addPart(rightLeg, pools, 0.17, 0.36, 0.18, 0, -0.18, 0, pantsMat)
  addPart(rightLeg, pools, 0.18, 0.1, 0.23, 0, -0.41, 0.02, shoeMat)
  group.add(rightLeg)

  // Torso (y = 0.46..0.94)
  addPart(group, pools, 0.42, 0.48, 0.24, 0, 0.7, 0, shirtMat)

  // Arms (pivot at shoulder y = 0.89)
  const leftArm = new THREE.Group()
  leftArm.position.set(-0.28, 0.89, 0)
  addPart(leftArm, pools, 0.13, 0.34, 0.15, 0, -0.17, 0, shirtMat)
  addPart(leftArm, pools, 0.12, 0.1, 0.13, 0, -0.37, 0, skinMat)
  group.add(leftArm)

  const rightArm = new THREE.Group()
  rightArm.position.set(0.28, 0.89, 0)
  addPart(rightArm, pools, 0.13, 0.34, 0.15, 0, -0.17, 0, shirtMat)
  addPart(rightArm, pools, 0.12, 0.1, 0.13, 0, -0.37, 0, skinMat)
  group.add(rightArm)

  // Prop slot mounted right in front of hands
  const propSlot = new THREE.Group()
  propSlot.position.set(0, 0.68, 0.32)
  group.add(propSlot)

  // Head (y = 0.96..1.32)
  const head = new THREE.Group()
  head.position.set(0, 1.13, 0)
  addPart(head, pools, 0.34, 0.34, 0.34, 0, 0, 0, skinMat)
  // Eyes facing +Z
  addPart(head, pools, 0.06, 0.06, 0.02, -0.08, 0.03, 0.175, eyeMat, false)
  addPart(head, pools, 0.06, 0.06, 0.02, 0.08, 0.03, 0.175, eyeMat, false)

  if (hatType === 'none') {
    const hairMat = pools.mat(0x1e1b18, { roughness: 0.88 })
    addPart(head, pools, 0.36, 0.1, 0.36, 0, 0.17, -0.01, hairMat)
    addPart(head, pools, 0.36, 0.16, 0.1, 0, 0.08, -0.15, hairMat)
  } else if (hatType === 'hardhat') {
    const hatMat = pools.mat(0xfacc15, { roughness: 0.35, metalness: 0.1 })
    addPart(head, pools, 0.4, 0.05, 0.44, 0, 0.15, 0.03, hatMat)
    addPart(head, pools, 0.36, 0.15, 0.36, 0, 0.24, 0, hatMat)
  } else if (hatType === 'chef') {
    const toqueMat = pools.mat(0xf8fafc, { roughness: 0.75 })
    addPart(head, pools, 0.36, 0.1, 0.36, 0, 0.19, 0, toqueMat)
    addPart(head, pools, 0.42, 0.22, 0.42, 0, 0.33, 0, toqueMat)
  } else if (hatType === 'cap') {
    const capMat = pools.mat(0x2563eb, { roughness: 0.65 })
    addPart(head, pools, 0.36, 0.11, 0.36, 0, 0.17, 0, capMat)
    addPart(head, pools, 0.34, 0.04, 0.18, 0, 0.13, 0.22, capMat)
  } else if (hatType === 'doctor') {
    const whiteMat = pools.mat(0xf8fafc, { roughness: 0.55 })
    const mirrorMat = pools.mat(0x38bdf8, {
      roughness: 0.2,
      metalness: 0.6,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.45,
    })
    addPart(head, pools, 0.36, 0.1, 0.36, 0, 0.17, 0, whiteMat)
    addPart(head, pools, 0.12, 0.12, 0.05, 0, 0.17, 0.2, mirrorMat, false)
  } else if (hatType === 'grad') {
    const mortarMat = pools.mat(0x0f172a, { roughness: 0.6 })
    const tasselMat = pools.mat(0xfacc15, {
      emissive: 0xeab308,
      emissiveIntensity: 0.35,
    })
    addPart(head, pools, 0.35, 0.1, 0.35, 0, 0.17, 0, mortarMat)
    addPart(head, pools, 0.48, 0.04, 0.48, 0, 0.24, 0, mortarMat)
    addPart(head, pools, 0.05, 0.18, 0.05, 0.22, 0.14, 0.18, tasselMat, false)
  }

  group.add(head)
  return { group, leftLeg, rightLeg, leftArm, rightArm, head, propSlot }
}

function attachNpcProp(npc: MiniNpc, prop: THREE.Object3D): void {
  npc.propSlot.add(prop)
  npc.propMesh = prop
}

function animateNpcWalk(
  npc: MiniNpc,
  x: number,
  z: number,
  rotY: number,
  walking: boolean,
  t: number,
  armMode: 'normal' | 'carry' | 'raiseRight' = 'normal',
): void {
  const groundY = getSurfaceHeight(x, z)
  const stride = walking ? Math.sin(t * 9.5) : 0
  const bounce = walking ? Math.abs(Math.cos(t * 9.5)) * 0.05 : Math.sin(t * 2.4) * 0.012
  npc.group.position.set(x, groundY + bounce, z)
  npc.group.rotation.y = rotY
  npc.group.userData._walking = walking
  npc.group.userData._armMode = armMode
  npc.leftLeg.rotation.x = stride * 0.62
  npc.rightLeg.rotation.x = -stride * 0.62

  if (armMode === 'carry') {
    npc.leftArm.rotation.x = -0.92
    npc.rightArm.rotation.x = -0.92
  } else if (armMode === 'raiseRight') {
    npc.leftArm.rotation.x = -stride * 0.35
    npc.rightArm.rotation.x = -2.1 + Math.sin(t * 7.5) * 0.12
  } else {
    npc.leftArm.rotation.x = -stride * 0.55
    npc.rightArm.rotation.x = stride * 0.55
  }
}

function createCompactCar(pools: ResourcePools, bodyHex: number): CompactCar {
  // Forward = +Z, dimensions: 1.5 wide (X) × 1.3 tall (Y) × 2.8 long (Z)
  const group = new THREE.Group()
  const bodyMat = pools.mat(bodyHex, { roughness: 0.38, metalness: 0.25 })
  const cabinMat = pools.mat(0x0f172a, { roughness: 0.22, metalness: 0.55 })
  const wheelMat = pools.mat(0x111827, { roughness: 0.88 })
  const rimMat = pools.mat(0xcbd5e1, { roughness: 0.35, metalness: 0.6 })
  const bumperMat = pools.mat(0x334155, { roughness: 0.65 })
  const tailMat = pools.mat(0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.55 })
  const headlightMat = pools.dynMat(0xfef9c3, {
    emissive: 0xfef08a,
    emissiveIntensity: 0.8,
  })
  const hazardMat = pools.dynMat(0xf59e0b, {
    emissive: 0xf59e0b,
    emissiveIntensity: 0.0,
  })

  // Main chassis
  addPart(group, pools, 1.48, 0.52, 2.74, 0, 0.46, 0, bodyMat)
  // Cabin & tinted windows
  addPart(group, pools, 1.32, 0.48, 1.34, 0, 0.94, -0.18, cabinMat)
  addPart(group, pools, 1.36, 0.09, 1.24, 0, 1.21, -0.18, bodyMat)
  // Bumpers
  addPart(group, pools, 1.52, 0.18, 0.16, 0, 0.28, 1.36, bumperMat)
  addPart(group, pools, 1.52, 0.18, 0.16, 0, 0.28, -1.36, bumperMat)

  // Hinged pop-up hood at front (+Z)
  const hood = new THREE.Group()
  hood.position.set(0, 0.72, 0.46)
  addPart(hood, pools, 1.38, 0.08, 0.86, 0, 0.02, 0.43, bodyMat)
  group.add(hood)

  // Engine block visible when hood opens
  const engineMat = pools.mat(0x475569, { roughness: 0.5, metalness: 0.5 })
  addPart(group, pools, 0.78, 0.26, 0.62, 0, 0.62, 0.86, engineMat)

  // Headlights & Taillights
  addPart(group, pools, 0.26, 0.14, 0.08, -0.48, 0.52, 1.38, headlightMat, false)
  addPart(group, pools, 0.26, 0.14, 0.08, 0.48, 0.52, 1.38, headlightMat, false)
  addPart(group, pools, 0.28, 0.14, 0.08, -0.48, 0.52, -1.38, tailMat, false)
  addPart(group, pools, 0.28, 0.14, 0.08, 0.48, 0.52, -1.38, tailMat, false)

  // Blinking amber hazard lights (front & rear corners)
  const hazardL = addPart(group, pools, 0.16, 0.12, 0.12, -0.68, 0.52, 1.36, hazardMat, false)
  const hazardR = addPart(group, pools, 0.16, 0.12, 0.12, 0.68, 0.52, 1.36, hazardMat, false)
  addPart(group, pools, 0.16, 0.12, 0.12, -0.68, 0.52, -1.36, hazardMat, false)
  addPart(group, pools, 0.16, 0.12, 0.12, 0.68, 0.52, -1.36, hazardMat, false)

  // 4 Wheels
  const wheelOffsets: ReadonlyArray<readonly [number, number]> = [
    [-0.72, 0.86],
    [0.72, 0.86],
    [-0.72, -0.86],
    [0.72, -0.86],
  ]
  for (let i = 0; i < wheelOffsets.length; i++) {
    const [wx, wz] = wheelOffsets[i]
    addPart(group, pools, 0.2, 0.42, 0.42, wx, 0.21, wz, wheelMat)
    addPart(group, pools, 0.22, 0.2, 0.2, wx, 0.21, wz, rimMat, false)
  }

  return { group, hood, hazardL, hazardR, hazardMat, headlightMat }
}

function createTowLinkTruck(pools: ResourcePools): TowLinkTruck {
  // Forward = +Z, dimensions: 1.8 wide (X) × 1.8 tall (Y) × 4.4 long (Z)
  const group = new THREE.Group()
  const yellowMat = pools.mat(0xfacc15, { roughness: 0.36, metalness: 0.2 })
  const slateMat = pools.mat(0x1e293b, { roughness: 0.62, metalness: 0.32 })
  const glassMat = pools.mat(0x0f172a, { roughness: 0.2, metalness: 0.65 })
  const wheelMat = pools.mat(0x090d16, { roughness: 0.9 })
  const rimMat = pools.mat(0x94a3b8, { roughness: 0.35, metalness: 0.6 })
  const headMat = pools.mat(0xfef08a, { emissive: 0xfef08a, emissiveIntensity: 0.9 })
  const beaconMat = pools.dynMat(0xf59e0b, {
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
  })
  const bedGlowMat = pools.dynMat(0x10b981, {
    emissive: 0x10b981,
    emissiveIntensity: 0.95,
  })

  // Heavy lower chassis frame
  addPart(group, pools, 1.72, 0.34, 4.3, 0, 0.4, 0, slateMat)

  // Front Cab (+Z: z = 0.65..2.15)
  addPart(group, pools, 1.76, 1.12, 1.48, 0, 1.08, 1.38, yellowMat)
  addPart(group, pools, 1.62, 0.48, 0.14, 0, 1.24, 2.09, glassMat, false)
  addPart(group, pools, 1.78, 0.42, 0.85, 0, 1.22, 1.42, glassMat, false)
  // Grille & Headlights
  addPart(group, pools, 1.0, 0.32, 0.08, 0, 0.72, 2.13, slateMat, false)
  addPart(group, pools, 0.28, 0.18, 0.08, -0.66, 0.72, 2.13, headMat, false)
  addPart(group, pools, 0.28, 0.18, 0.08, 0.66, 0.72, 2.13, headMat, false)

  // Roof Beacon Bar & Flashing Amber Beacons
  addPart(group, pools, 1.36, 0.1, 0.24, 0, 1.69, 1.42, slateMat)
  const beaconL = addPart(group, pools, 0.32, 0.18, 0.22, -0.46, 1.81, 1.42, beaconMat, false)
  const beaconR = addPart(group, pools, 0.32, 0.18, 0.22, 0.46, 1.81, 1.42, beaconMat, false)

  // Rear Slate Flatbed (-Z: z = -2.18..0.55) with glowing green TOWLINK rails
  addPart(group, pools, 1.78, 0.16, 2.74, 0, 0.65, -0.82, slateMat)
  addPart(group, pools, 0.12, 0.14, 2.68, -0.84, 0.78, -0.82, bedGlowMat, false)
  addPart(group, pools, 0.12, 0.14, 2.68, 0.84, 0.78, -0.82, bedGlowMat, false)
  addPart(group, pools, 1.44, 0.06, 0.24, 0, 0.76, -1.98, bedGlowMat, false)

  // Winch Boom Arm behind cab angled backward toward tow hitch
  const boom = new THREE.Group()
  boom.position.set(0, 0.76, 0.32)
  addPart(boom, pools, 1.36, 0.92, 0.2, 0, 0.46, 0, yellowMat)
  const armBeam = addPart(boom, pools, 0.24, 0.24, 1.8, 0, 0.72, -0.78, yellowMat)
  armBeam.rotation.x = 0.28
  addPart(boom, pools, 0.34, 0.26, 0.34, 0, 0.22, -0.35, slateMat)
  group.add(boom)

  // 6 Heavy Wheels (front axle + dual rear axles)
  const wheelCoords: ReadonlyArray<readonly [number, number]> = [
    [-0.86, 1.38],
    [0.86, 1.38],
    [-0.86, -0.85],
    [0.86, -0.85],
    [-0.86, -1.52],
    [0.86, -1.52],
  ]
  for (let i = 0; i < wheelCoords.length; i++) {
    const [wx, wz] = wheelCoords[i]
    addPart(group, pools, 0.24, 0.5, 0.5, wx, 0.25, wz, wheelMat)
    addPart(group, pools, 0.26, 0.24, 0.24, wx, 0.25, wz, rimMat, false)
  }

  return { group, beaconL, beaconR, beaconMat, bedGlowMat, boom }
}

function createNiroSchoolBus(pools: ResourcePools): NiroSchoolBus {
  // Forward = +Z, dimensions: 1.9 wide (X) × 2.1 tall (Y) × 5.0 long (Z)
  const group = new THREE.Group()
  const busYellow = pools.mat(0xfbbf24, { roughness: 0.4, metalness: 0.16 })
  const stripeMat = pools.mat(0x1e293b, { roughness: 0.65 })
  const windowMat = pools.mat(0x0f172a, { roughness: 0.22, metalness: 0.55 })
  const roofMat = pools.mat(0xfef3c7, { roughness: 0.6 })
  const wheelMat = pools.mat(0x090d16, { roughness: 0.9 })
  const rimMat = pools.mat(0xcbd5e1, { roughness: 0.4, metalness: 0.5 })
  const stopMat = pools.mat(0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.4 })
  const beaconMat = pools.dynMat(0xf59e0b, {
    emissive: 0xf59e0b,
    emissiveIntensity: 0.8,
  })
  const headlightMat = pools.dynMat(0xfef08a, {
    emissive: 0xfef08a,
    emissiveIntensity: 0.8,
  })

  // Main Bus Body
  addPart(group, pools, 1.88, 1.52, 4.18, 0, 1.12, -0.35, busYellow)
  addPart(group, pools, 1.92, 0.14, 4.22, 0, 0.92, -0.35, stripeMat)
  // Front Engine Nose (+Z)
  addPart(group, pools, 1.64, 0.86, 0.88, 0, 0.78, 2.08, busYellow)
  addPart(group, pools, 1.24, 0.42, 0.08, 0, 0.74, 2.52, stripeMat, false)
  // White Cool-Roof & Amber Beacon
  addPart(group, pools, 1.76, 0.12, 4.02, 0, 1.94, -0.35, roofMat)
  addPart(group, pools, 0.26, 0.16, 0.26, 0, 2.06, 1.25, beaconMat, false)

  // Wrap Windows & Windshield
  addPart(group, pools, 1.92, 0.52, 3.68, 0, 1.44, -0.45, windowMat, false)
  addPart(group, pools, 1.66, 0.54, 0.12, 0, 1.46, 1.72, windowMat, false)
  // Side Stop Sign Flap
  addPart(group, pools, 0.08, 0.34, 0.34, -0.98, 1.08, 1.15, stopMat, false)
  // Headlights
  addPart(group, pools, 0.24, 0.18, 0.08, -0.62, 0.74, 2.52, headlightMat, false)
  addPart(group, pools, 0.24, 0.18, 0.08, 0.62, 0.74, 2.52, headlightMat, false)

  // 4 Wheels
  const wheelCoords: ReadonlyArray<readonly [number, number]> = [
    [-0.9, 1.55],
    [0.9, 1.55],
    [-0.9, -1.45],
    [0.9, -1.45],
  ]
  for (let i = 0; i < wheelCoords.length; i++) {
    const [wx, wz] = wheelCoords[i]
    addPart(group, pools, 0.24, 0.56, 0.56, wx, 0.28, wz, wheelMat)
    addPart(group, pools, 0.26, 0.26, 0.26, wx, 0.28, wz, rimMat, false)
  }

  return { group, beaconMat, headlightMat }
}

function createGcmAmbulance(pools: ResourcePools): GcmAmbulance {
  // Forward = +Z, dimensions: 1.7 wide (X) × 1.8 tall (Y) × 4.0 long (Z)
  const group = new THREE.Group()
  const whiteMat = pools.mat(0xf8fafc, { roughness: 0.42, metalness: 0.14 })
  const redMat = pools.mat(0xef4444, { roughness: 0.42, metalness: 0.18 })
  const glassMat = pools.mat(0x0f172a, { roughness: 0.2, metalness: 0.6 })
  const wheelMat = pools.mat(0x090d16, { roughness: 0.9 })
  const rimMat = pools.mat(0xcbd5e1, { roughness: 0.35, metalness: 0.55 })
  const beaconRedMat = pools.dynMat(0xef4444, {
    emissive: 0xef4444,
    emissiveIntensity: 1.8,
  })
  const beaconBlueMat = pools.dynMat(0x38bdf8, {
    emissive: 0x38bdf8,
    emissiveIntensity: 1.8,
  })
  const headlightMat = pools.dynMat(0xfef9c3, {
    emissive: 0xfef08a,
    emissiveIntensity: 0.85,
  })

  // Medical Box Rear
  addPart(group, pools, 1.7, 1.38, 2.72, 0, 1.02, -0.62, whiteMat)
  // Red Waist Stripe
  addPart(group, pools, 1.74, 0.22, 2.76, 0, 0.72, -0.62, redMat)
  // Side Medical Red Crosses
  addPart(group, pools, 1.76, 0.44, 0.14, 0, 1.22, -0.62, redMat, false)
  addPart(group, pools, 1.76, 0.14, 0.44, 0, 1.22, -0.62, redMat, false)
  // Roof Red Cross
  addPart(group, pools, 0.72, 0.05, 0.22, 0, 1.73, -0.62, redMat, false)
  addPart(group, pools, 0.22, 0.05, 0.72, 0, 1.73, -0.62, redMat, false)

  // Front Cab (+Z)
  addPart(group, pools, 1.56, 1.04, 1.24, 0, 0.86, 1.32, whiteMat)
  addPart(group, pools, 1.44, 0.46, 0.12, 0, 1.12, 1.9, glassMat, false)
  addPart(group, pools, 1.58, 0.42, 0.72, 0, 1.1, 1.28, glassMat, false)
  addPart(group, pools, 0.26, 0.16, 0.08, -0.54, 0.62, 1.96, headlightMat, false)
  addPart(group, pools, 0.26, 0.16, 0.08, 0.54, 0.62, 1.96, headlightMat, false)

  // Flashing Red/Blue Roof Beacons
  addPart(group, pools, 0.46, 0.16, 0.22, -0.34, 1.8, 0.42, beaconRedMat, false)
  addPart(group, pools, 0.46, 0.16, 0.22, 0.34, 1.8, 0.42, beaconBlueMat, false)

  // 4 Wheels
  const wheelCoords: ReadonlyArray<readonly [number, number]> = [
    [-0.82, 1.24],
    [0.82, 1.24],
    [-0.82, -1.24],
    [0.82, -1.24],
  ]
  for (let i = 0; i < wheelCoords.length; i++) {
    const [wx, wz] = wheelCoords[i]
    addPart(group, pools, 0.22, 0.48, 0.48, wx, 0.24, wz, wheelMat)
    addPart(group, pools, 0.24, 0.22, 0.22, wx, 0.24, wz, rimMat, false)
  }

  return { group, beaconRedMat, beaconBlueMat, headlightMat }
}

function createEScooter(pools: ResourcePools, colorHex: number): EScooter {
  // Forward = +Z, agile voxel e-scooter
  const group = new THREE.Group()
  const deckMat = pools.mat(0x1e293b, { roughness: 0.5, metalness: 0.35 })
  const accentMat = pools.mat(colorHex, { roughness: 0.35, metalness: 0.3 })
  const wheelMat = pools.mat(0x090d16, { roughness: 0.9 })
  const glowMat = pools.dynMat(0x38bdf8, {
    emissive: 0x38bdf8,
    emissiveIntensity: 1.2,
  })
  const tailMat = pools.mat(0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.8 })

  // Deck board
  addPart(group, pools, 0.36, 0.08, 1.05, 0, 0.16, 0, deckMat)
  addPart(group, pools, 0.4, 0.05, 0.84, 0, 0.18, 0, accentMat, false)
  // Wheels
  addPart(group, pools, 0.12, 0.24, 0.24, 0, 0.12, 0.54, wheelMat)
  addPart(group, pools, 0.12, 0.24, 0.24, 0, 0.12, -0.52, wheelMat)
  // Angled Stem
  const stem = addPart(group, pools, 0.08, 0.96, 0.08, 0, 0.62, 0.42, accentMat)
  stem.rotation.x = -0.18
  // Glowing Handlebars & Headlight
  addPart(group, pools, 0.62, 0.08, 0.08, 0, 1.08, 0.34, glowMat, false)
  addPart(group, pools, 0.14, 0.12, 0.1, 0, 1.02, 0.44, glowMat, false)
  addPart(group, pools, 0.14, 0.08, 0.06, 0, 0.22, -0.54, tailMat, false)

  const riderMount = new THREE.Group()
  riderMount.position.set(0, 0.2, -0.05)
  group.add(riderMount)

  return { group, riderMount, glowMat }
}

function createPulseRing(
  colorHex: number,
  innerRadius = 0.7,
  outerRadius = 0.95,
): { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial } {
  const geo = new THREE.RingGeometry(innerRadius, outerRadius, 24)
  geo.rotateX(-Math.PI / 2)
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const mesh = new THREE.Mesh(geo, mat)
  return { mesh, mat }
}

// =========================================================================
// MAIN BUILDER: ALL 15 LIVING PER-PROJECT SCENARIO LOOPS
// =========================================================================
export function buildProjectNpcScenarios(): NpcScenariosHandle {
  const root = new THREE.Group()
  root.name = 'soualaisland-npc-scenarios'

  const pools = createResourcePools()
  const callouts: ScenarioCallout[] = []
  const updaters: ScenarioUpdater[] = []
  const soundEmitters: OwnedSoundEmitter[] = []

  interface BoundScenarioAudio {
    scenarioIdx: number
    obj: THREE.Object3D
    emitter: OwnedSoundEmitter
    yOffset: number
    stateFn?: (t: number) => {
      kind?: WorldSoundKind
      active?: boolean
      walking?: boolean
      talking?: boolean
      sirenActive?: boolean
      intensity?: number
    }
  }
  const boundAudios: BoundScenarioAudio[] = []

  const bindActorAudio = (
    scenarioIdx: number,
    obj: THREE.Object3D,
    id: string,
    kind: WorldSoundKind,
    label: string,
    opts?: {
      yOffset?: number
      stateFn?: BoundScenarioAudio['stateFn']
    },
  ) => {
    const emitter = createOwnedSoundEmitter({ id, kind, label })
    soundEmitters.push(emitter)
    boundAudios.push({
      scenarioIdx,
      obj,
      emitter,
      yOffset: opts?.yOffset ?? (kind === 'npc-talk' ? 1.25 : 0.8),
      stateFn: opts?.stateFn,
    })
  }

  // Shared scratch structs for zero-allocation updates
  const sampleA: PolylineSample = { x: 0, z: 0, rotY: 0 }
  const sampleB: PolylineSample = { x: 0, z: 0, rotY: 0 }

  // =======================================================================
  // SCENARIO 1: AUTOHUB (5-Step Flagship Breakdown -> TowLink -> Mechanic -> OEM)
  // Cycle = 24s around (-82, 0, 2) & road apron z = -12.5
  // =======================================================================
  {
    const g = new THREE.Group()
    root.add(g)

    const callout: ScenarioCallout = {
      id: 'scenario-autohub',
      projectSlug: 'autohub',
      label: 'AutoHub · ⚠️ Car Broken Down · Calling TowLink',
      accent: '#F97316',
      worldPos: new THREE.Vector3(-88, 3.2, -12.5),
    }
    callouts.push(callout)

    const sedan = createCompactCar(pools, 0x2563eb)
    g.add(sedan.group)
    bindActorAudio(0, sedan.group, 'npc-autohub-sedan', 'broken-car', 'AutoHub Broken Sedan', {
      stateFn: (t) => {
        const ct = t % 24.0
        return {
          kind: ct < 16.0 ? 'broken-car' : 'car',
          active: true,
          intensity: ct < 10.0 ? 1.15 : ct >= 21.0 ? 0.9 : 0.45,
        }
      },
    })

    const towTruck = createTowLinkTruck(pools)
    g.add(towTruck.group)
    bindActorAudio(0, towTruck.group, 'npc-autohub-towlink', 'truck', 'TowLink Rescue Truck')

    // Car Owner NPC with glowing smartphone held in right hand (lifts when calling!)
    const owner = createMiniNpc(pools, 0x38bdf8, 0x1e293b, 'none')
    bindActorAudio(0, owner.group, 'npc-autohub-owner', 'npc-talk', 'AutoHub Car Owner')
    const phoneMat = pools.dynMat(0x67e8f9, {
      emissive: 0x38bdf8,
      emissiveIntensity: 1.4,
    })
    const phoneMesh = new THREE.Mesh(pools.box(0.09, 0.17, 0.04), phoneMat)
    phoneMesh.position.set(0, -0.42, 0.07)
    owner.rightArm.add(phoneMesh)
    g.add(owner.group)

    // Mechanic NPC inside MechanicHub bay apron
    const mechanic = createMiniNpc(pools, 0xf97316, 0x1e293b, 'hardhat')
    g.add(mechanic.group)
    bindActorAudio(0, mechanic.group, 'npc-autohub-mechanic', 'npc-talk', 'MechanicHub Technician')

    // AutoSpares Runner NPC carrying glowing orange OEM spare-part crate
    const sparesRunner = createMiniNpc(pools, 0xfb923c, 0x334155, 'cap')
    bindActorAudio(0, sparesRunner.group, 'npc-autohub-runner', 'npc-talk', 'AutoSpares Runner')
    const oemCrateMat = pools.dynMat(0xf97316, {
      emissive: 0xf97316,
      emissiveIntensity: 0.9,
    })
    const oemCrate = new THREE.Mesh(pools.box(0.44, 0.34, 0.36), oemCrateMat)
    attachNpcProp(sparesRunner, oemCrate)
    g.add(sparesRunner.group)

    // 6 animated rising grey engine smoke puffs
    const smokePuffs: Array<{ mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial }> = []
    for (let i = 0; i < 6; i++) {
      const sMat = pools.dynMat(0x94a3b8, {
        roughness: 0.95,
        transparent: true,
        opacity: 0.65,
      })
      const sMesh = new THREE.Mesh(pools.box(0.36, 0.36, 0.36), sMat)
      sMesh.visible = false
      g.add(sMesh)
      smokePuffs.push({ mesh: sMesh, mat: sMat })
    }

    // Glowing cyan WebSocket signal orb (Owner -> Showroom -> TowLink)
    const wsOrbMat = pools.dynMat(0x22d3ee, {
      emissive: 0x22d3ee,
      emissiveIntensity: 1.9,
    })
    const wsOrb = new THREE.Mesh(pools.box(0.42, 0.42, 0.42), wsOrbMat)
    wsOrb.visible = false
    g.add(wsOrb)

    // Golden tow-bar / winch beam linking Tow Truck & broken Sedan
    const towBarMat = pools.dynMat(0xfacc15, {
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
    })
    const towBar = new THREE.Mesh(pools.box(0.18, 0.14, 1.0), towBarMat)
    towBar.visible = false
    g.add(towBar)

    // Sweeping cyan FastAPI CNN laser bar over MechanicHub bay
    const cnnLaserMat = pools.dynMat(0x22d3ee, {
      emissive: 0x06b6d4,
      emissiveIntensity: 1.8,
      transparent: true,
      opacity: 0.85,
    })
    const cnnLaser = new THREE.Mesh(pools.box(1.9, 0.08, 0.18), cnnLaserMat)
    cnnLaser.visible = false
    g.add(cnnLaser)

    // Green repair burst ring + floating 3D emerald ✓ checkmark
    const repairRing = createPulseRing(0x22c55e, 1.1, 1.55)
    repairRing.mesh.visible = false
    g.add(repairRing.mesh)

    const checkMat = pools.dynMat(0x22c55e, {
      emissive: 0x22c55e,
      emissiveIntensity: 1.8,
    })
    const checkGroup = new THREE.Group()
    const checkShort = new THREE.Mesh(pools.box(0.14, 0.42, 0.14), checkMat)
    checkShort.position.set(-0.18, -0.08, 0)
    checkShort.rotation.z = 0.65
    const checkLong = new THREE.Mesh(pools.box(0.14, 0.85, 0.14), checkMat)
    checkLong.position.set(0.16, 0.08, 0)
    checkLong.rotation.z = -0.58
    checkGroup.add(checkShort, checkLong)
    checkGroup.visible = false
    g.add(checkGroup)

    // Obstacle-free polylines staying strictly outside Showroom, MechanicHub, AutoSpares colliders!
    // Dispatch path: Courtyard (-82, 11.2) -> South (-82, 16.5) -> East (-68.2, 16.5) -> North (-68.2, -12.5) -> West (-83.6, -12.5)
    const dispatchPath = buildPolyline([
      [-82.0, 11.2],
      [-82.0, 16.5],
      [-68.2, 16.5],
      [-68.2, -15.2],
      [-83.6, -15.2],
      [-83.6, -12.5],
    ])

    // Tandem towing path: Breakdown (-88, -12.5) -> Front (-83.6, -12.5) -> East (-68.2, -12.5) -> South (-68.2, 16.5) -> West (-81.6, 16.5) -> MechanicHub Bay (-81.6, 5.4)
    const towPath = buildPolyline([
      [-88.0, -12.5],
      [-83.6, -12.5],
      [-68.2, -12.5],
      [-68.2, 16.5],
      [-81.6, 16.5],
      [-81.6, 5.4],
    ])

    // Post-repair drive-off path: Bay (-81.6, 10.0) -> South (-81.6, 16.5) -> West (-96.5, 16.5) -> North (-96.5, -12.5)
    const driveOffPath = buildPolyline([
      [-81.6, 10.0],
      [-81.6, 16.5],
      [-96.5, 16.5],
      [-96.5, -12.5],
    ])

    const CYCLE = 24.0

    updaters.push((t, _dt, nightFactor) => {
      const ct = t % CYCLE
      const glowMul = 1 + nightFactor * 0.85

      sedan.headlightMat.emissiveIntensity = 0.7 * glowMul
      towTruck.bedGlowMat.emissiveIntensity = 0.9 * glowMul

      // Default visibility resets
      wsOrb.visible = false
      towBar.visible = false
      cnnLaser.visible = false
      repairRing.mesh.visible = false
      checkGroup.visible = false
      for (let i = 0; i < smokePuffs.length; i++) smokePuffs[i].mesh.visible = false

      const beaconBlink = Math.sin(t * 16) > 0
      const hazardBlink = Math.sin(t * 14) > 0

      if (ct < 5.0) {
        // PHASE 1 (0–5s): Breakdown & Client Call
        const driveU = smoothstep(0.0, 2.2, ct)
        const sx = lerp(-96.5, -88.0, driveU)
        const sz = -12.5
        const sputter = ct >= 1.7 && ct < 2.4 ? Math.sin(ct * 48) * 0.06 : 0
        sedan.group.position.set(sx, getSurfaceHeight(sx, sz) + Math.abs(sputter), sz)
        sedan.group.rotation.y = Math.PI / 2

        const stopped = ct >= 2.2
        sedan.hood.rotation.x = stopped ? -0.45 * smoothstep(2.2, 2.9, ct) : 0
        sedan.hazardMat.emissiveIntensity = stopped && hazardBlink ? 2.1 * glowMul : 0.05

        // 6 animated rising grey engine smoke puffs
        if (ct >= 1.9) {
          for (let i = 0; i < smokePuffs.length; i++) {
            const p = smokePuffs[i]
            const age = ((ct - 1.9) * 0.85 + i / smokePuffs.length) % 1
            p.mesh.visible = true
            p.mesh.position.set(
              sx + 0.95 + Math.sin(t * 3 + i * 1.4) * 0.25,
              0.95 + age * 2.4,
              sz + Math.cos(t * 2.6 + i * 1.9) * 0.22,
            )
            const sc = 0.55 + age * 1.35
            p.mesh.scale.set(sc, sc, sc)
            p.mat.opacity = (1 - age) * 0.65
          }
        }

        // Owner steps out beside driver door & raises glowing phone
        owner.group.visible = stopped
        if (stopped) {
          const stepU = smoothstep(2.3, 3.1, ct)
          animateNpcWalk(
            owner,
            sx - 0.1,
            sz - 0.8 - stepU * 0.65,
            0,
            stepU < 0.95,
            t,
            stepU >= 0.9 ? 'raiseRight' : 'normal',
          )
          phoneMesh.visible = stepU >= 0.85
          phoneMat.emissiveIntensity = (1.2 + Math.sin(t * 10) * 0.5) * glowMul
        }

        // Tow Truck waits in dispatch apron
        towTruck.group.position.set(-82.0, getSurfaceHeight(-82.0, 11.2), 11.2)
        towTruck.group.rotation.y = 0
        towTruck.beaconMat.emissiveIntensity = 0.25 * glowMul

        // Mechanic & Spares Runner standby
        animateNpcWalk(mechanic, -79.6, 9.6, -Math.PI / 2, false, t)
        oemCrate.visible = false
        animateNpcWalk(sparesRunner, -84.6, 10.4, Math.PI / 2, false, t)

        callout.label = 'AutoHub · ⚠️ Car Broken Down · Calling TowLink'
        callout.worldPos.set(sx, 3.4, sz)
      } else if (ct < 10.0) {
        // PHASE 2 (5–10s): TowLink Dispatch
        const pU = (ct - 5.0) / 5.0
        sedan.group.position.set(-88.0, getSurfaceHeight(-88.0, -12.5), -12.5)
        sedan.group.rotation.y = Math.PI / 2
        sedan.hood.rotation.x = -0.45
        sedan.hazardMat.emissiveIntensity = hazardBlink ? 2.1 * glowMul : 0.05

        // Smoke still rising while waiting for tow
        for (let i = 0; i < smokePuffs.length; i++) {
          const p = smokePuffs[i]
          const age = ((ct - 1.9) * 0.85 + i / smokePuffs.length) % 1
          p.mesh.visible = true
          p.mesh.position.set(
            -87.05 + Math.sin(t * 3 + i * 1.4) * 0.24,
            0.95 + age * 2.2,
            -12.5 + Math.cos(t * 2.6 + i * 1.9) * 0.2,
          )
          const sc = 0.55 + age * 1.25
          p.mesh.scale.set(sc, sc, sc)
          p.mat.opacity = (1 - age) * 0.58
        }

        owner.group.visible = true
        phoneMesh.visible = true
        animateNpcWalk(owner, -88.1, -13.95, 0, false, t, 'raiseRight')

        // Glowing cyan WebSocket signal orb arcs Owner -> Showroom -> TowLink (5.0..6.8s)
        if (ct < 6.9) {
          const orbU = (ct - 5.0) / 1.9
          wsOrb.visible = true
          wsOrbMat.emissiveIntensity = 1.9 * glowMul
          if (orbU < 0.5) {
            const k = orbU * 2
            wsOrb.position.set(
              lerp(-88.1, -83.0, k),
              1.6 + Math.sin(k * Math.PI) * 5.2,
              lerp(-13.9, -1.0, k),
            )
          } else {
            const k = (orbU - 0.5) * 2
            wsOrb.position.set(
              lerp(-83.0, -82.0, k),
              1.8 + Math.sin(k * Math.PI) * 5.2,
              lerp(-1.0, 11.2, k),
            )
          }
          wsOrb.rotation.y = t * 5
        }

        // TowLink Truck drives out of apron and pulls in front of sedan
        const driveU = smoothstep(0.14, 0.98, pU)
        samplePolyline(dispatchPath, driveU * dispatchPath.totalLen, sampleA)
        towTruck.group.position.set(sampleA.x, getSurfaceHeight(sampleA.x, sampleA.z), sampleA.z)
        towTruck.group.rotation.y = driveU > 0.92 ? lerpAngle(sampleA.rotY, Math.PI / 2, (driveU - 0.92) / 0.08) : sampleA.rotY
        towTruck.beaconMat.emissiveIntensity = (beaconBlink ? 2.4 : 0.3) * glowMul

        animateNpcWalk(mechanic, -79.6, 9.6, -Math.PI / 2, false, t)
        oemCrate.visible = false
        animateNpcWalk(sparesRunner, -84.6, 10.4, Math.PI / 2, false, t)

        callout.label = 'AutoHub · 🚚 TowLink Dispatched (75ms)'
        callout.worldPos.set(sampleA.x, 3.6, sampleA.z)
      } else if (ct < 16.0) {
        // PHASE 3 (10–16s): Hooking & Physical Tandem Towing to MechanicHub Bay
        const pU = (ct - 10.0) / 6.0
        const towU = smoothstep(0.08, 0.98, pU)

        // Tow Truck starts at dist = 4.4 (at -83.6, -12.5), Sedan follows 4.4u behind!
        const startLead = 4.4
        const truckDist = lerp(startLead, towPath.totalLen, towU)
        const carDist = Math.max(0, truckDist - 4.4)

        samplePolyline(towPath, truckDist, sampleA)
        samplePolyline(towPath, carDist, sampleB)

        towTruck.group.position.set(sampleA.x, getSurfaceHeight(sampleA.x, sampleA.z), sampleA.z)
        towTruck.group.rotation.y = sampleA.rotY
        towTruck.beaconMat.emissiveIntensity = (beaconBlink ? 2.4 : 0.35) * glowMul

        sedan.group.position.set(sampleB.x, getSurfaceHeight(sampleB.x, sampleB.z), sampleB.z)
        sedan.group.rotation.y = sampleB.rotY
        sedan.hood.rotation.x = 0
        sedan.hazardMat.emissiveIntensity = hazardBlink ? 1.7 * glowMul : 0.05

        // Owner hops into cab
        owner.group.visible = false

        // Golden tow-bar beam connecting Tow Truck rear hitch to Sedan front bumper
        const rearX = sampleA.x - Math.sin(sampleA.rotY) * 2.1
        const rearZ = sampleA.z - Math.cos(sampleA.rotY) * 2.1
        const frontX = sampleB.x + Math.sin(sampleB.rotY) * 1.35
        const frontZ = sampleB.z + Math.cos(sampleB.rotY) * 1.35
        const dx = frontX - rearX
        const dz = frontZ - rearZ
        const barLen = Math.max(0.5, Math.hypot(dx, dz))
        towBar.visible = true
        towBar.position.set((rearX + frontX) * 0.5, 0.52, (rearZ + frontZ) * 0.5)
        towBar.scale.set(1, 1, barLen)
        towBar.rotation.y = Math.atan2(dx, dz)
        towBarMat.emissiveIntensity = 1.45 * glowMul

        animateNpcWalk(mechanic, -79.6, 9.6, -Math.PI / 2, false, t)
        oemCrate.visible = false
        animateNpcWalk(sparesRunner, -84.6, 10.4, Math.PI / 2, false, t)

        callout.label = 'AutoHub · 🪝 Towing Broken Car to MechanicHub'
        callout.worldPos.set((sampleA.x + sampleB.x) * 0.5, 3.6, (sampleA.z + sampleB.z) * 0.5)
      } else if (ct < 21.0) {
        // PHASE 4 (16–21s): FastAPI CNN Scan & AutoSpares OEM Delivery
        const pU = (ct - 16.0) / 5.0

        // Sedan parked in MechanicHub Service Bay (-81.6, 9.8) facing north
        sedan.group.position.set(-81.6, getSurfaceHeight(-81.6, 9.8), 9.8)
        sedan.group.rotation.y = Math.PI
        sedan.hood.rotation.x = -0.52
        sedan.hazardMat.emissiveIntensity = 0.05

        // TowLink unhooked just ahead in courtyard
        towTruck.group.position.set(-81.6, getSurfaceHeight(-81.6, 5.4), 5.4)
        towTruck.group.rotation.y = Math.PI
        towTruck.beaconMat.emissiveIntensity = 0.4 * glowMul

        // Owner watches safely near storefront
        owner.group.visible = true
        phoneMesh.visible = false
        animateNpcWalk(owner, -83.8, 7.6, Math.PI / 3, false, t)

        // Mechanic NPC runs sweeping cyan CNN laser bar across the engine bay
        animateNpcWalk(mechanic, -79.8, 9.1, -Math.PI / 2, false, t, 'carry')
        cnnLaser.visible = true
        cnnLaser.position.set(-81.6, 1.05 + Math.sin(t * 7.5) * 0.14, 8.95 + Math.sin(t * 5.2) * 0.42)
        cnnLaserMat.emissiveIntensity = 1.9 * glowMul

        // AutoSpares Runner walks from AutoSpares Storefront (-84.8, 10.4) to Mechanic (-80.5, 9.8) carrying glowing orange OEM crate
        if (pU < 0.6) {
          const walkU = smoothstep(0.05, 0.55, pU)
          const rx = lerp(-84.8, -80.4, walkU)
          const rz = lerp(10.4, 9.8, walkU)
          oemCrate.visible = true
          oemCrateMat.emissiveIntensity = 1.05 * glowMul
          animateNpcWalk(sparesRunner, rx, rz, Math.PI / 2, walkU < 0.96, t, 'carry')
        } else {
          const backU = smoothstep(0.65, 0.98, pU)
          const rx = lerp(-80.4, -84.8, backU)
          const rz = lerp(9.8, 10.4, backU)
          oemCrate.visible = false
          animateNpcWalk(sparesRunner, rx, rz, -Math.PI / 2, backU < 0.96, t)
        }

        callout.label = 'AutoHub · 📷 CNN Match & OEM Part Delivered'
        callout.worldPos.set(-81.6, 3.6, 9.6)
      } else {
        // PHASE 5 (21–24s): Repaired & Drives Off!
        const pU = (ct - 21.0) / 3.0

        // Expanding green repair burst ring + floating 3D ✓ (21.0..22.4s)
        if (pU < 0.52) {
          const rU = pU / 0.52
          repairRing.mesh.visible = true
          repairRing.mesh.position.set(-81.6, 0.28 + rU * 1.1, 9.8)
          const sc = 0.6 + rU * 1.9
          repairRing.mesh.scale.set(sc, sc, sc)
          repairRing.mat.opacity = (1 - rU) * 0.95

          checkGroup.visible = true
          checkGroup.position.set(-81.6, 1.8 + rU * 1.35, 9.8)
          checkGroup.rotation.y = t * 3.0
          checkMat.emissiveIntensity = 1.9 * glowMul
        }

        // Fixed sedan drives smoothly back to z = -12.5
        const outU = smoothstep(0.18, 0.98, pU)
        samplePolyline(driveOffPath, outU * driveOffPath.totalLen, sampleA)
        sedan.group.position.set(sampleA.x, getSurfaceHeight(sampleA.x, sampleA.z), sampleA.z)
        sedan.group.rotation.y = sampleA.rotY
        sedan.hood.rotation.x = 0
        sedan.hazardMat.emissiveIntensity = 0

        // Tow Truck neatly reverses back into standby bay (-82, 11.2)
        const revU = smoothstep(0.3, 0.98, pU)
        const tz = lerp(5.4, 11.2, revU)
        towTruck.group.position.set(-82.0, getSurfaceHeight(-82.0, tz), tz)
        towTruck.group.rotation.y = lerpAngle(Math.PI, 0, revU)
        towTruck.beaconMat.emissiveIntensity = 0.3 * glowMul

        owner.group.visible = false
        oemCrate.visible = false
        animateNpcWalk(mechanic, -79.6, 9.6, -Math.PI / 2, false, t, 'raiseRight')
        animateNpcWalk(sparesRunner, -84.8, 10.4, Math.PI / 2, false, t)

        callout.label = 'AutoHub · ✅ Repaired & Back on Road!'
        callout.worldPos.set(sampleA.x, 3.4, sampleA.z)
      }
    })
  }

  // =======================================================================
  // SCENARIO 2: SERVOS (4-Step QR Patio -> Oven Chef -> Waiter Service)
  // Cycle = 14s around (-118, 0, -2), open patio z = 3.0..4.8
  // =======================================================================
  {
    const g = new THREE.Group()
    root.add(g)

    const callout: ScenarioCallout = {
      id: 'scenario-servos',
      projectSlug: 'servos',
      label: 'Servos · 📱 Table QR Order → KDS (76ms)',
      accent: '#EF4444',
      worldPos: new THREE.Vector3(-118, 3.1, 4.0),
    }
    callouts.push(callout)

    // Patio Table + Glowing Cyan QR Stand
    const woodMat = pools.mat(0x92400e, { roughness: 0.78 })
    const qrMat = pools.dynMat(0x22d3ee, { emissive: 0x06b6d4, emissiveIntensity: 1.2 })
    addPart(g, pools, 1.35, 0.1, 0.95, -118.0, 0.72, 4.1, woodMat)
    addPart(g, pools, 0.14, 0.72, 0.14, -118.0, 0.36, 4.1, woodMat)
    addPart(g, pools, 0.18, 0.24, 0.08, -118.0, 0.89, 4.1, qrMat, false)

    // Served Pizza on table (toggles visible when served)
    const pizzaMat = pools.mat(0xf59e0b, { emissive: 0xd97706, emissiveIntensity: 0.35 })
    const crustMat = pools.mat(0xef4444, { emissive: 0xdc2626, emissiveIntensity: 0.25 })
    const tablePizza = new THREE.Group()
    tablePizza.position.set(-118.0, 0.8, 4.1)
    addPart(tablePizza, pools, 0.44, 0.06, 0.44, 0, 0, 0, pizzaMat, false)
    addPart(tablePizza, pools, 0.32, 0.04, 0.32, 0, 0.04, 0, crustMat, false)
    tablePizza.visible = false
    g.add(tablePizza)

    // POS Podium
    const posMat = pools.mat(0x1e293b, { roughness: 0.5 })
    addPart(g, pools, 0.62, 0.95, 0.48, -122.0, 0.48, 3.3, posMat)

    // 2 Patio Diner NPCs
    const diner1 = createMiniNpc(pools, 0xf43f5e, 0x1e293b, 'none')
    const diner2 = createMiniNpc(pools, 0x38bdf8, 0x334155, 'cap')
    g.add(diner1.group, diner2.group)
    bindActorAudio(1, diner1.group, 'npc-servos-diner1', 'npc-talk', 'Servos Patio Diner A')
    bindActorAudio(1, diner2.group, 'npc-servos-diner2', 'npc-talk', 'Servos Patio Diner B')

    // Chef NPC (white toque) carrying hot pizza tray
    const chef = createMiniNpc(pools, 0xf8fafc, 0x1e293b, 'chef')
    const chefTray = new THREE.Group()
    addPart(chefTray, pools, 0.5, 0.05, 0.5, 0, 0, 0, pools.mat(0x94a3b8), false)
    addPart(chefTray, pools, 0.4, 0.06, 0.4, 0, 0.05, 0, pizzaMat, false)
    attachNpcProp(chef, chefTray)
    g.add(chef.group)
    bindActorAudio(1, chef.group, 'npc-servos-chef', 'npc-talk', 'Servos Brick-Oven Chef')

    // Waiter NPC with carryable pizza tray
    const waiter = createMiniNpc(pools, 0x0f172a, 0x0f172a, 'none')
    const waiterTray = new THREE.Group()
    addPart(waiterTray, pools, 0.5, 0.05, 0.5, 0, 0, 0, pools.mat(0xcbd5e1), false)
    addPart(waiterTray, pools, 0.4, 0.06, 0.4, 0, 0.05, 0, pizzaMat, false)
    attachNpcProp(waiter, waiterTray)
    g.add(waiter.group)
    bindActorAudio(1, waiter.group, 'npc-servos-waiter', 'npc-talk', 'Servos Bistro Waiter')

    // WebSocket Spark + Margin Pulse Ring
    const kdsSparkMat = pools.dynMat(0x22d3ee, { emissive: 0x22d3ee, emissiveIntensity: 1.8 })
    const kdsSpark = new THREE.Mesh(pools.box(0.28, 0.28, 0.28), kdsSparkMat)
    kdsSpark.visible = false
    g.add(kdsSpark)

    const marginRing = createPulseRing(0x22c55e, 0.55, 0.85)
    marginRing.mesh.visible = false
    g.add(marginRing.mesh)

    const CYCLE = 14.0

    updaters.push((t, _dt, nightFactor) => {
      const ct = t % CYCLE
      const glowMul = 1 + nightFactor * 0.85
      qrMat.emissiveIntensity = (1.1 + Math.sin(t * 6) * 0.35) * glowMul
      kdsSpark.visible = false
      marginRing.mesh.visible = false
      tablePizza.visible = false
      chefTray.visible = false
      waiterTray.visible = false

      const scanning = ct < 3.5
      animateNpcWalk(diner1, -119.2, 4.1, Math.PI / 2, false, t, scanning ? 'raiseRight' : 'normal')
      animateNpcWalk(diner2, -116.8, 4.1, -Math.PI / 2, false, t, scanning ? 'raiseRight' : 'normal')

      if (ct < 3.5) {
        // Step 1: Diners scan QR -> WebSocket spark fires into kitchen
        const sparkU = smoothstep(0.4, 0.95, ct / 3.5)
        if (sparkU > 0 && sparkU < 1) {
          kdsSpark.visible = true
          kdsSparkMat.emissiveIntensity = 1.8 * glowMul
          kdsSpark.position.set(
            lerp(-118.0, -113.5, sparkU),
            1.1 + Math.sin(sparkU * Math.PI) * 1.9,
            lerp(4.1, 3.0, sparkU),
          )
          kdsSpark.rotation.y = t * 6
        }
        animateNpcWalk(chef, -113.2, 3.0, -Math.PI / 2, false, t)
        animateNpcWalk(waiter, -122.0, 3.85, Math.PI / 2, false, t)
        callout.label = 'Servos · 📱 Table QR Order → KDS (76ms)'
        callout.worldPos.set(-118.0, 3.2, 4.1)
      } else if (ct < 7.5) {
        // Step 2: Chef carries hot pizza from brick oven to pass
        const u = smoothstep(0.05, 0.9, (ct - 3.5) / 4.0)
        const cx = lerp(-113.2, -116.0, u)
        chefTray.visible = true
        animateNpcWalk(chef, cx, 3.0, -Math.PI / 2, u < 0.95, t, 'carry')

        // Waiter walks toward pass
        const wu = smoothstep(0.25, 0.95, (ct - 3.5) / 4.0)
        animateNpcWalk(waiter, lerp(-122.0, -116.6, wu), lerp(3.85, 3.3, wu), Math.PI / 2, wu < 0.95, t)

        callout.label = 'Servos · 🍕 Chef Firing Order on KDS'
        callout.worldPos.set(cx, 3.2, 3.0)
      } else if (ct < 11.5) {
        // Step 3: Waiter carries pizza to patio table & serves
        const u = smoothstep(0.05, 0.78, (ct - 7.5) / 4.0)
        const wx = lerp(-116.6, -118.0, u)
        const wz = lerp(3.3, 4.75, u)
        waiterTray.visible = u < 0.85
        tablePizza.visible = u >= 0.85
        animateNpcWalk(waiter, wx, wz, Math.atan2(-118.0 - -116.6, 4.75 - 3.3), u < 0.85, t, u < 0.85 ? 'carry' : 'normal')

        // Chef returns to oven
        const cu = smoothstep(0.1, 0.8, (ct - 7.5) / 4.0)
        animateNpcWalk(chef, lerp(-116.0, -113.2, cu), 3.0, Math.PI / 2, cu < 0.95, t)

        callout.label = 'Servos · 🍽️ Served & Margin Logged'
        callout.worldPos.set(-118.0, 3.2, 4.1)
      } else {
        // Step 4: Margin logged pulse + Waiter returns to POS
        const u = (ct - 11.5) / 2.5
        tablePizza.visible = true
        marginRing.mesh.visible = true
        marginRing.mesh.position.set(-122.0, 0.3 + u * 0.9, 3.3)
        const sc = 0.7 + u * 1.4
        marginRing.mesh.scale.set(sc, sc, sc)
        marginRing.mat.opacity = (1 - u) * 0.9

        const wu = smoothstep(0.05, 0.95, u)
        animateNpcWalk(waiter, lerp(-118.0, -122.0, wu), lerp(4.75, 3.85, wu), -Math.PI / 2, wu < 0.95, t)
        animateNpcWalk(chef, -113.2, 3.0, -Math.PI / 2, false, t)

        callout.label = 'Servos · 🍽️ Served & Margin Logged'
        callout.worldPos.set(-120.0, 3.2, 3.8)
      }
    })
  }

  // =======================================================================
  // SCENARIO 3: OPENDESK (3-Step Row-Locked Booking & Workshop Flow)
  // Cycle = 12s around (-118, 0, -36), front plaza z = -25.6..-22.5
  // =======================================================================
  {
    const g = new THREE.Group()
    root.add(g)

    const callout: ScenarioCallout = {
      id: 'scenario-opendesk',
      projectSlug: 'opendesk',
      label: 'OpenDeskDZ · 🔒 Desk Row-Locked · 0 Double-Book',
      accent: '#38BDF8',
      worldPos: new THREE.Vector3(-118, 3.2, -24.5),
    }
    callouts.push(callout)

    // Reception Kiosk Desk & Glowing Lock Terminal
    const kioskMat = pools.mat(0x0f172a, { roughness: 0.45 })
    const screenMat = pools.dynMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 1.2 })
    addPart(g, pools, 1.8, 0.95, 0.65, -118.0, 0.48, -25.1, kioskMat)
    addPart(g, pools, 0.56, 0.36, 0.08, -118.0, 1.15, -24.95, screenMat, false)

    // Freelancer NPC (carrying sleek silver laptop)
    const freelancer = createMiniNpc(pools, 0x38bdf8, 0x1e293b, 'none')
    const laptop = new THREE.Mesh(pools.box(0.42, 0.06, 0.3), pools.mat(0xe2e8f0, { metalness: 0.6 }))
    attachNpcProp(freelancer, laptop)
    g.add(freelancer.group)

    const host = createMiniNpc(pools, 0x0ea5e9, 0x0f172a, 'none')
    const workshopHost = createMiniNpc(pools, 0x6366f1, 0x1e293b, 'none')
    const att1 = createMiniNpc(pools, 0x14b8a6, 0x334155, 'cap')
    const att2 = createMiniNpc(pools, 0xf59e0b, 0x1e293b, 'none')
    g.add(host.group, workshopHost.group, att1.group, att2.group)
    bindActorAudio(2, freelancer.group, 'npc-opendesk-freelancer', 'npc-talk', 'OpenDesk Freelancer')
    bindActorAudio(2, host.group, 'npc-opendesk-host', 'npc-talk', 'OpenDesk Reception Host')
    bindActorAudio(2, workshopHost.group, 'npc-opendesk-workshop', 'npc-talk', 'OpenDesk Workshop Speaker')

    const lockRing = createPulseRing(0x38bdf8, 0.65, 0.95)
    g.add(lockRing.mesh)

    const CYCLE = 12.0

    updaters.push((t, _dt, nightFactor) => {
      const ct = t % CYCLE
      const glowMul = 1 + nightFactor * 0.85
      screenMat.emissiveIntensity = (1.1 + Math.sin(t * 5) * 0.3) * glowMul

      // Reception Host behind kiosk
      const hostTap = ct >= 2.5 && ct < 5.5
      animateNpcWalk(host, -118.0, -25.75, 0, false, t, hostTap ? 'raiseRight' : 'normal')

      // Workshop Host & 2 Attendees on west terrace
      const workshopActive = ct >= 6.0
      animateNpcWalk(workshopHost, -124.2, -24.8, 0, false, t, workshopActive ? 'raiseRight' : 'normal')
      animateNpcWalk(att1, -125.4, -23.1, Math.PI * 0.85, false, t)
      animateNpcWalk(att2, -123.0, -23.1, -Math.PI * 0.85, false, t)

      if (ct < 6.0) {
        // Walk up to Reception Kiosk & row-lock check-in
        const walkU = smoothstep(0.0, 0.45, ct / 6.0)
        const fx = lerp(-121.0, -118.0, walkU)
        const fz = lerp(-22.2, -24.15, walkU)
        animateNpcWalk(freelancer, fx, fz, Math.atan2(3.0, -1.95), walkU < 0.95, t, 'carry')

        const ringU = smoothstep(0.45, 0.95, ct / 6.0)
        lockRing.mesh.visible = ringU > 0 && ringU < 1
        lockRing.mesh.position.set(-118.0, 0.25 + ringU * 1.1, -24.8)
        const sc = 0.65 + ringU * 1.6
        lockRing.mesh.scale.set(sc, sc, sc)
        lockRing.mat.opacity = (1 - ringU) * 0.9

        callout.label = 'OpenDeskDZ · 🔒 Desk Row-Locked · 0 Double-Book'
        callout.worldPos.set(-118.0, 3.2, -24.5)
      } else {
        // Freelancer walks east to coworking terrace while Live Reverb Floor Sync pulses
        const u = (ct - 6.0) / 6.0
        const walkU = smoothstep(0.05, 0.65, u)
        const fx = lerp(-118.0, -111.5, walkU)
        animateNpcWalk(freelancer, fx, -24.15, Math.PI / 2, walkU < 0.95, t, 'carry')

        const pulseU = (u * 2) % 1
        lockRing.mesh.visible = true
        lockRing.mesh.position.set(-124.2, 0.25 + pulseU * 1.0, -24.2)
        const sc = 0.8 + pulseU * 2.1
        lockRing.mesh.scale.set(sc, sc, sc)
        lockRing.mat.opacity = (1 - pulseU) * 0.85

        callout.label = 'OpenDeskDZ · 🏢 Live Reverb Floor Sync'
        callout.worldPos.set(-121.0, 3.2, -24.2)
      }
    })
  }

  // =======================================================================
  // SCENARIO 4: NIRO VILLAGE (3 Concurrent Flows: Bus, Event QR, Library ISBN)
  // Cycle = 18s across x ∈ [-130, -64], z ∈ [63, 101]
  // =======================================================================
  {
    const g = new THREE.Group()
    root.add(g)

    const callout: ScenarioCallout = {
      id: 'scenario-niro',
      projectSlug: 'niro',
      label: 'Niro Village · 🚌 School Drop-Off (k12.niro)',
      accent: '#3B82F6',
      worldPos: new THREE.Vector3(-111, 3.6, 76),
    }
    callouts.push(callout)

    // (A) Yellow Niro School Bus + 2 Students + Teacher
    const bus = createNiroSchoolBus(pools)
    g.add(bus.group)
    bindActorAudio(3, bus.group, 'npc-niro-bus', 'bus', 'Niro Village School Bus')

    const student1 = createMiniNpc(pools, 0x3b82f6, 0x1e293b, 'cap')
    const student2 = createMiniNpc(pools, 0xec4899, 0x334155, 'none')
    const teacher = createMiniNpc(pools, 0x10b981, 0x0f172a, 'grad')
    g.add(student1.group, student2.group, teacher.group)
    bindActorAudio(3, student1.group, 'npc-niro-student1', 'npc-talk', 'Niro Student A')
    bindActorAudio(3, teacher.group, 'npc-niro-teacher', 'npc-talk', 'Niro School Teacher')

    // Clean village avenue loop avoiding all 5 Niro building colliders
    const busLoop = buildPolyline(
      [
        [-109.8, 76.0],
        [-109.8, 84.5],
        [-82.2, 84.5],
        [-82.2, 63.5],
        [-109.8, 63.5],
      ],
      true,
    )

    // (B) Event Hall QR Check-In Podium (-94, 79.0) + 2 Attendee NPCs
    const qrPodiumMat = pools.mat(0x1e293b, { roughness: 0.55 })
    const qrBadgeMat = pools.dynMat(0x22c55e, { emissive: 0x22c55e, emissiveIntensity: 1.2 })
    addPart(g, pools, 0.72, 1.0, 0.55, -94.0, 0.5, 79.0, qrPodiumMat)
    addPart(g, pools, 0.42, 0.28, 0.1, -94.0, 1.12, 79.15, qrBadgeMat, false)
    const evRing = createPulseRing(0x22c55e, 0.5, 0.8)
    g.add(evRing.mesh)

    const evAtt1 = createMiniNpc(pools, 0x8b5cf6, 0x1e293b, 'none')
    const evAtt2 = createMiniNpc(pools, 0x06b6d4, 0x1e293b, 'cap')
    g.add(evAtt1.group, evAtt2.group)
    bindActorAudio(3, evAtt1.group, 'npc-niro-event-att1', 'npc-talk', 'Niro Event Attendee')

    // (C) Village Library ISBN Kiosk (-71, 98.2) + Reader NPC + Book + Bench (-66.8, 99.4)
    const libKioskMat = pools.dynMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 1.2 })
    addPart(g, pools, 0.68, 1.02, 0.5, -71.0, 0.51, 98.0, qrPodiumMat)
    addPart(g, pools, 0.44, 0.3, 0.1, -71.0, 1.15, 98.18, libKioskMat, false)
    addPart(g, pools, 1.5, 0.42, 0.55, -66.8, 0.21, 99.6, pools.mat(0x92400e))

    const reader = createMiniNpc(pools, 0xf59e0b, 0x1e293b, 'none')
    const bookProp = new THREE.Mesh(
      pools.box(0.32, 0.09, 0.24),
      pools.mat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.7 }),
    )
    attachNpcProp(reader, bookProp)
    g.add(reader.group)
    bindActorAudio(3, reader.group, 'npc-niro-reader', 'npc-talk', 'Niro Library Reader')

    const CYCLE = 18.0

    updaters.push((t, _dt, nightFactor) => {
      const ct = t % CYCLE
      const glowMul = 1 + nightFactor * 0.85
      bus.headlightMat.emissiveIntensity = 0.75 * glowMul

      // --- (A) School Bus Stop (0..6.5s) then Village Loop (6.5..18s) ---
      if (ct < 6.5) {
        bus.group.position.set(-109.8, getSurfaceHeight(-109.8, 76.0), 76.0)
        bus.group.rotation.y = 0
        bus.beaconMat.emissiveIntensity = (Math.sin(t * 14) > 0 ? 2.2 : 0.2) * glowMul

        const runU = smoothstep(0.6, 4.6, ct)
        student1.group.visible = ct >= 0.5 && ct < 5.6
        student2.group.visible = ct >= 1.1 && ct < 5.9
        animateNpcWalk(student1, lerp(-111.0, -113.5, runU), lerp(75.5, 75.2, runU), -Math.PI / 2, runU < 0.95, t)
        const runU2 = smoothstep(1.1, 5.1, ct)
        animateNpcWalk(student2, lerp(-111.0, -113.5, runU2), lerp(76.6, 76.2, runU2), -Math.PI / 2, runU2 < 0.95, t)
        animateNpcWalk(teacher, -113.6, 77.2, Math.PI / 2, false, t, 'raiseRight')
      } else {
        const driveU = (ct - 6.5) / 11.5
        samplePolyline(busLoop, driveU * busLoop.totalLen, sampleA)
        bus.group.position.set(sampleA.x, getSurfaceHeight(sampleA.x, sampleA.z), sampleA.z)
        bus.group.rotation.y = sampleA.rotY
        bus.beaconMat.emissiveIntensity = 0.35 * glowMul

        student1.group.visible = false
        student2.group.visible = false
        animateNpcWalk(teacher, -113.6, 77.2, Math.PI / 2, false, t)
      }

      // --- (B) Event Hall QR Check-In (continuous 9s sub-cycle) ---
      const evT = t % 9.0
      if (evT < 3.5) {
        const u = smoothstep(0.0, 0.8, evT / 3.5)
        animateNpcWalk(evAtt1, lerp(-96.5, -94.3, u), lerp(81.5, 79.8, u), Math.PI, u < 0.9, t)
        animateNpcWalk(evAtt2, lerp(-91.5, -93.6, u), lerp(81.5, 80.1, u), Math.PI, u < 0.9, t)
        evRing.mesh.visible = false
        qrBadgeMat.emissiveIntensity = 0.8 * glowMul
      } else if (evT < 6.0) {
        const u = (evT - 3.5) / 2.5
        animateNpcWalk(evAtt1, -94.3, 79.8, Math.PI, false, t, 'raiseRight')
        animateNpcWalk(evAtt2, -93.6, 80.1, Math.PI, false, t, 'raiseRight')
        evRing.mesh.visible = true
        evRing.mesh.position.set(-94.0, 0.28 + u * 0.9, 79.0)
        const sc = 0.7 + u * 1.4
        evRing.mesh.scale.set(sc, sc, sc)
        evRing.mat.opacity = (1 - u) * 0.9
        qrBadgeMat.emissiveIntensity = 2.0 * glowMul
      } else {
        const u = smoothstep(0.0, 0.85, (evT - 6.0) / 3.0)
        animateNpcWalk(evAtt1, lerp(-94.3, -96.5, u), lerp(79.8, 80.6, u), -Math.PI / 2, u < 0.92, t)
        animateNpcWalk(evAtt2, lerp(-93.6, -91.5, u), lerp(80.1, 80.6, u), Math.PI / 2, u < 0.92, t)
        evRing.mesh.visible = false
        qrBadgeMat.emissiveIntensity = 0.9 * glowMul
      }

      // --- (C) Library ISBN Reader (continuous 9s sub-cycle) ---
      const libT = (t + 3.0) % 9.0
      libKioskMat.emissiveIntensity = (1.0 + Math.sin(t * 5) * 0.35) * glowMul
      if (libT < 3.0) {
        const u = smoothstep(0.0, 0.85, libT / 3.0)
        bookProp.visible = false
        animateNpcWalk(reader, lerp(-74.2, -71.0, u), lerp(99.5, 98.7, u), Math.PI / 2, u < 0.92, t)
      } else if (libT < 5.2) {
        bookProp.visible = true
        animateNpcWalk(reader, -71.0, 98.7, Math.PI, false, t, 'carry')
      } else {
        const u = smoothstep(0.0, 0.75, (libT - 5.2) / 3.8)
        bookProp.visible = true
        animateNpcWalk(reader, lerp(-71.0, -66.8, u), lerp(98.7, 99.1, u), Math.PI / 2, u < 0.92, t, 'carry')
      }

      // Rotate callout focus cleanly across the 3 Niro Village services
      if (ct < 6.0) {
        callout.label = 'Niro Village · 🚌 School Drop-Off (k12.niro)'
        callout.worldPos.set(-110.5, 3.6, 76.0)
      } else if (ct < 12.0) {
        callout.label = 'Niro Village · 🎫 Event QR Check-In (events.niro)'
        callout.worldPos.set(-94.0, 3.2, 79.2)
      } else {
        callout.label = 'Niro Village · 📚 ISBN Checked Out (library.niro)'
        callout.worldPos.set(-70.0, 3.2, 98.4)
      }
    })
  }

  // =======================================================================
  // SCENARIO 5: GEMGYM (3-Step Biometric Face-ID Turnstile)
  // Cycle = 10s around (-118, 0, 12), front glass turnstile (-118, 18.9)
  // =======================================================================
  {
    const g = new THREE.Group()
    root.add(g)

    const callout: ScenarioCallout = {
      id: 'scenario-gemgym',
      projectSlug: 'gemgym',
      label: 'GemGym · 👤 Tauri Face-ID Match (0ms Offline)',
      accent: '#10B981',
      worldPos: new THREE.Vector3(-118, 3.2, 19.0),
    }
    callouts.push(callout)

    // Glass Biometric Turnstile Archway
    const frameMat = pools.mat(0x1e293b, { roughness: 0.4, metalness: 0.5 })
    const glassMat = pools.mat(0x38bdf8, { transparent: true, opacity: 0.35, roughness: 0.15 })
    addPart(g, pools, 0.24, 1.85, 0.35, -118.95, 0.92, 18.9, frameMat)
    addPart(g, pools, 0.24, 1.85, 0.35, -117.05, 0.92, 18.9, frameMat)
    addPart(g, pools, 2.15, 0.18, 0.38, -118.0, 1.88, 18.9, frameMat)
    const gateFlap = addPart(g, pools, 1.55, 0.92, 0.08, -118.0, 0.65, 18.9, glassMat, false)

    // Sweeping Green Face-ID Laser Bar
    const faceLaserMat = pools.dynMat(0x10b981, {
      emissive: 0x10b981,
      emissiveIntensity: 2.0,
    })
    const faceLaser = new THREE.Mesh(pools.box(1.55, 0.07, 0.12), faceLaserMat)
    faceLaser.visible = false
    g.add(faceLaser)

    // Rising SQLite -> PG16 Sync Orb
    const syncOrbMat = pools.dynMat(0x38bdf8, {
      emissive: 0x06b6d4,
      emissiveIntensity: 1.7,
    })
    const syncOrb = new THREE.Mesh(pools.box(0.32, 0.32, 0.32), syncOrbMat)
    syncOrb.visible = false
    g.add(syncOrb)

    const athlete = createMiniNpc(pools, 0x10b981, 0x0f172a, 'cap')
    const coach = createMiniNpc(pools, 0xf59e0b, 0x1e293b, 'none')
    g.add(athlete.group, coach.group)
    bindActorAudio(4, athlete.group, 'npc-gemgym-athlete', 'npc-talk', 'GemGym Athlete')
    bindActorAudio(4, coach.group, 'npc-gemgym-coach', 'npc-talk', 'GemGym Coach')

    const CYCLE = 10.0

    updaters.push((t, _dt, nightFactor) => {
      const ct = t % CYCLE
      const glowMul = 1 + nightFactor * 0.85
      faceLaser.visible = false
      syncOrb.visible = false

      if (ct < 5.0) {
        const u = ct / 5.0
        const approachU = smoothstep(0.0, 0.42, u)
        animateNpcWalk(athlete, lerp(-121.6, -118.0, approachU), lerp(20.4, 19.6, approachU), Math.PI, approachU < 0.95, t)
        gateFlap.scale.x = 1.0

        if (u >= 0.42) {
          const scanU = (u - 0.42) / 0.58
          faceLaser.visible = true
          faceLaser.position.set(-118.0, 0.85 + Math.sin(scanU * Math.PI * 2) * 0.52, 19.05)
          faceLaserMat.emissiveIntensity = 2.0 * glowMul
        }
        animateNpcWalk(coach, -114.2, 19.3, -Math.PI / 2, false, t)
        callout.label = 'GemGym · 👤 Tauri Face-ID Match (0ms Offline)'
        callout.worldPos.set(-118.0, 3.2, 19.1)
      } else {
        const u = (ct - 5.0) / 5.0
        gateFlap.scale.x = u < 0.6 ? 0.12 : lerp(0.12, 1.0, (u - 0.6) / 0.4)
        const jogU = smoothstep(0.05, 0.68, u)
        const ax = lerp(-118.0, -115.1, jogU)
        const az = lerp(19.6, 19.3, jogU)
        animateNpcWalk(athlete, ax, az, Math.PI / 2, jogU < 0.95, t * 1.35)
        animateNpcWalk(coach, -114.2, 19.3, -Math.PI / 2, false, t, jogU > 0.7 ? 'raiseRight' : 'normal')

        // Offline SQLite -> PG16 Cloud Sync orb rising
        syncOrb.visible = true
        syncOrb.position.set(-118.0, 2.0 + u * 2.8, 18.9)
        syncOrb.rotation.y = t * 5
        syncOrbMat.emissiveIntensity = 1.8 * glowMul

        callout.label = 'GemGym · 🔄 Offline SQLite → PG16 Sync'
        callout.worldPos.set(-116.2, 3.2, 19.1)
      }
    })
  }

  // =======================================================================
  // SCENARIO 6: FLASHMIND (3-Step SHA-256 Vault & ML-KEM P2P Sync)
  // Cycle = 12s around (-20, 0, -4), Open Tome Atrium (-20, 3.2)
  // =======================================================================
  {
    const g = new THREE.Group()
    root.add(g)

    const callout: ScenarioCallout = {
      id: 'scenario-flashmind',
      projectSlug: 'flashmind',
      label: 'FlashMind · 📄 PDF SHA-256 Vault Indexed',
      accent: '#EAB308',
      worldPos: new THREE.Vector3(-20, 3.2, 3.4),
    }
    callouts.push(callout)

    // Open Tome Atrium Vault Pedestal
    const pedMat = pools.mat(0x1e293b, { roughness: 0.45 })
    const tomeMat = pools.dynMat(0xeab308, { emissive: 0xeab308, emissiveIntensity: 1.0 })
    addPart(g, pools, 1.2, 0.95, 0.85, -20.0, 0.48, 3.0, pedMat)
    addPart(g, pools, 0.86, 0.12, 0.56, -20.0, 1.02, 3.0, tomeMat, false)

    const vaultRing = createPulseRing(0xeab308, 0.7, 1.0)
    g.add(vaultRing.mesh)

    // Professor NPC carrying glowing golden PDF
    const prof = createMiniNpc(pools, 0xeab308, 0x1e293b, 'grad')
    const pdfDoc = new THREE.Mesh(
      pools.box(0.38, 0.48, 0.08),
      pools.mat(0xfef08a, { emissive: 0xeab308, emissiveIntensity: 1.1 }),
    )
    attachNpcProp(prof, pdfDoc)
    g.add(prof.group)

    // 2 Student Cohort NPCs at (-25, 3.5) and (-15, 3.5)
    const cohortL = createMiniNpc(pools, 0x38bdf8, 0x1e293b, 'none')
    const cohortR = createMiniNpc(pools, 0xa855f7, 0x1e293b, 'cap')
    g.add(cohortL.group, cohortR.group)
    bindActorAudio(5, prof.group, 'npc-flashmind-prof', 'npc-talk', 'FlashMind Professor')
    bindActorAudio(5, cohortL.group, 'npc-flashmind-student', 'npc-talk', 'FlashMind Student')

    // 5 oscillating cyan/violet ML-KEM P2P particle orbs
    const p2pOrbs: THREE.Mesh[] = []
    const cyanOrbMat = pools.dynMat(0x22d3ee, { emissive: 0x22d3ee, emissiveIntensity: 1.7 })
    const violetOrbMat = pools.dynMat(0xa855f7, { emissive: 0xa855f7, emissiveIntensity: 1.7 })
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(pools.box(0.24, 0.24, 0.24), i % 2 === 0 ? cyanOrbMat : violetOrbMat)
      m.visible = false
      g.add(m)
      p2pOrbs.push(m)
    }

    const CYCLE = 12.0

    updaters.push((t, _dt, nightFactor) => {
      const ct = t % CYCLE
      const glowMul = 1 + nightFactor * 0.85
      tomeMat.emissiveIntensity = (0.9 + Math.sin(t * 4) * 0.3) * glowMul
      cyanOrbMat.emissiveIntensity = 1.7 * glowMul
      violetOrbMat.emissiveIntensity = 1.7 * glowMul

      animateNpcWalk(cohortL, -25.0, 3.6, Math.PI / 2, false, t, ct >= 5.5 ? 'raiseRight' : 'normal')
      animateNpcWalk(cohortR, -15.0, 3.6, -Math.PI / 2, false, t, ct >= 5.5 ? 'raiseRight' : 'normal')

      if (ct < 5.5) {
        const u = ct / 5.5
        const walkU = smoothstep(0.0, 0.55, u)
        animateNpcWalk(prof, lerp(-22.8, -20.0, walkU), lerp(5.4, 3.85, walkU), Math.PI, walkU < 0.94, t, 'carry')
        pdfDoc.visible = u < 0.72

        const ringU = smoothstep(0.55, 0.98, u)
        vaultRing.mesh.visible = ringU > 0 && ringU < 1
        vaultRing.mesh.position.set(-20.0, 0.3 + ringU * 1.2, 3.0)
        const sc = 0.7 + ringU * 1.8
        vaultRing.mesh.scale.set(sc, sc, sc)
        vaultRing.mat.opacity = (1 - ringU) * 0.92

        for (let i = 0; i < p2pOrbs.length; i++) p2pOrbs[i].visible = false
        callout.label = 'FlashMind · 📄 PDF SHA-256 Vault Indexed'
        callout.worldPos.set(-20.0, 3.3, 3.2)
      } else {
        const u = (ct - 5.5) / 6.5
        pdfDoc.visible = false
        animateNpcWalk(prof, -20.0, 3.85, 0, false, t)
        vaultRing.mesh.visible = false

        for (let i = 0; i < p2pOrbs.length; i++) {
          const orb = p2pOrbs[i]
          orb.visible = true
          const dir = i % 2 === 0 ? 1 : -1
          const phase = ((u * 2.2 + i * 0.2) % 1)
          const k = dir > 0 ? phase : 1 - phase
          orb.position.set(
            lerp(-24.8, -15.2, k),
            1.35 + Math.sin(k * Math.PI) * 1.45 + Math.sin(t * 7 + i) * 0.14,
            3.6 + Math.cos(t * 5 + i) * 0.28,
          )
          orb.rotation.set(t * 4, t * 5, 0)
        }

        callout.label = 'FlashMind · 🔐 ML-KEM P2P Deck Synced (129ms)'
        callout.worldPos.set(-20.0, 3.5, 3.6)
      }
    })
  }

  // =======================================================================
  // SCENARIO 7: SGE ERP (3-Step Sealed-Bid Public Tender)
  // Cycle = 12s around (-120, 0, 52), marble portico south apron z = 56.2..60.5
  // =======================================================================
  {
    const g = new THREE.Group()
    root.add(g)

    const callout: ScenarioCallout = {
      id: 'scenario-sge',
      projectSlug: 'sge',
      label: 'SGE ERP · 📨 Sealed Bid Submitted (FR/AR)',
      accent: '#EA580C',
      worldPos: new THREE.Vector3(-120, 3.3, 57.0),
    }
    callouts.push(callout)

    // Marble Seal Desk at portico
    addPart(g, pools, 1.6, 0.92, 0.65, -120.0, 0.46, 56.6, pools.mat(0xe2e8f0, { roughness: 0.55 }))

    // Vendor NPC carrying amber sealed dossier
    const vendor = createMiniNpc(pools, 0xea580c, 0x1e293b, 'none')
    const dossierMat = pools.dynMat(0xf59e0b, { emissive: 0xea580c, emissiveIntensity: 1.0 })
    const dossier = new THREE.Mesh(pools.box(0.42, 0.12, 0.34), dossierMat)
    attachNpcProp(vendor, dossier)
    g.add(vendor.group)

    const auditor = createMiniNpc(pools, 0x334155, 0x0f172a, 'none')
    const treasury = createMiniNpc(pools, 0x059669, 0x0f172a, 'none')
    g.add(auditor.group, treasury.group)
    bindActorAudio(6, vendor.group, 'npc-sge-vendor', 'npc-talk', 'SGE Bidding Vendor')
    bindActorAudio(6, auditor.group, 'npc-sge-auditor', 'npc-talk', 'SGE Audit Board Officer')

    const auditRing = createPulseRing(0xf59e0b, 0.65, 0.95)
    const awardBeaconMat = pools.dynMat(0x10b981, {
      emissive: 0x10b981,
      emissiveIntensity: 1.8,
      transparent: true,
      opacity: 0.78,
    })
    const awardBeacon = new THREE.Mesh(pools.box(0.42, 3.2, 0.42), awardBeaconMat)
    awardBeacon.position.set(-116.8, 1.8, 56.8)
    awardBeacon.visible = false
    g.add(auditRing.mesh, awardBeacon)

    const CYCLE = 12.0

    updaters.push((t, _dt, nightFactor) => {
      const ct = t % CYCLE
      const glowMul = 1 + nightFactor * 0.85
      dossierMat.emissiveIntensity = 1.0 * glowMul
      auditRing.mesh.visible = false
      awardBeacon.visible = false

      if (ct < 4.5) {
        const u = smoothstep(0.0, 0.82, ct / 4.5)
        dossier.visible = true
        animateNpcWalk(vendor, lerp(-124.2, -120.0, u), lerp(60.2, 57.5, u), Math.atan2(4.2, -2.7), u < 0.95, t, 'carry')
        animateNpcWalk(auditor, -120.0, 56.0, 0, false, t)
        animateNpcWalk(treasury, -116.8, 56.8, -Math.PI / 2, false, t)
        callout.label = 'SGE ERP · 📨 Sealed Bid Submitted (FR/AR)'
        callout.worldPos.set(-120.5, 3.3, 57.5)
      } else if (ct < 8.5) {
        const u = (ct - 4.5) / 4.0
        dossier.visible = false
        animateNpcWalk(vendor, -120.0, 57.5, Math.PI, false, t)
        animateNpcWalk(auditor, -120.0, 56.0, 0, false, t, 'raiseRight')
        animateNpcWalk(treasury, -116.8, 56.8, -Math.PI / 2, false, t)

        auditRing.mesh.visible = true
        auditRing.mesh.position.set(-120.0, 0.35 + u * 1.1, 56.6)
        const sc = 0.7 + u * 1.5
        auditRing.mesh.scale.set(sc, sc, sc)
        auditRing.mat.opacity = (1 - u) * 0.92

        callout.label = 'SGE ERP · ⚖️ Audit Board Verified'
        callout.worldPos.set(-120.0, 3.3, 56.8)
      } else {
        const u = (ct - 8.5) / 3.5
        dossier.visible = false
        const backU = smoothstep(0.3, 0.95, u)
        animateNpcWalk(vendor, lerp(-120.0, -124.2, backU), lerp(57.5, 60.2, backU), Math.atan2(-4.2, 2.7), backU < 0.95, t)
        animateNpcWalk(auditor, -120.0, 56.0, 0, false, t)
        animateNpcWalk(treasury, -116.8, 56.8, 0, false, t, 'raiseRight')

        awardBeacon.visible = true
        awardBeacon.scale.set(1 + Math.sin(u * Math.PI) * 0.4, 0.6 + Math.sin(u * Math.PI) * 0.7, 1 + Math.sin(u * Math.PI) * 0.4)
        awardBeaconMat.emissiveIntensity = 2.0 * glowMul
        awardBeaconMat.opacity = 0.35 + Math.sin(u * Math.PI) * 0.5

        callout.label = 'SGE ERP · ⚖️ Audit Board Verified'
        callout.worldPos.set(-117.5, 3.5, 56.8)
      }
    })
  }

  // =======================================================================
  // SCENARIO 8: FENTEC MOBILITY IOT (FenPay Top-Up, Riding E-Scooter & Battery Swap)
  // Cycle = 16s around (-22, 0, 77), perimeter x ∈ [-35.5, -8.5], z ∈ [66, 89]
  // =======================================================================
  {
    const g = new THREE.Group()
    root.add(g)

    const callout: ScenarioCallout = {
      id: 'scenario-fentec',
      projectSlug: 'fentec-mobility-iot',
      label: 'FenTec IoT · 💳 FenPay Top-Up → MQTT Unlock',
      accent: '#0EA5E9',
      worldPos: new THREE.Vector3(-13, 3.2, 67),
    }
    callouts.push(callout)

    // Neon FenPay Seller Kiosk at (-12.5, 67.4)
    const kioskBodyMat = pools.mat(0x0f172a, { roughness: 0.45 })
    const fenPayScreenMat = pools.dynMat(0x0ea5e9, { emissive: 0x0ea5e9, emissiveIntensity: 1.4 })
    addPart(g, pools, 0.9, 1.65, 0.6, -12.5, 0.82, 67.5, kioskBodyMat)
    addPart(g, pools, 0.64, 0.54, 0.08, -12.5, 1.18, 67.18, fenPayScreenMat, false)

    // 12-Slot Charging Cabinet at (-10.2, 74.5) & Battery-Swap Service Van at (-8.5, 82.0)
    const cabMat = pools.mat(0x1e293b, { roughness: 0.5 })
    const battGlowMat = pools.dynMat(0x22c55e, { emissive: 0x22c55e, emissiveIntensity: 1.25 })
    addPart(g, pools, 0.8, 1.85, 1.9, -10.2, 0.92, 74.5, cabMat)
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 2; c++) {
        addPart(g, pools, 0.1, 0.24, 0.45, -9.78, 0.45 + r * 0.48, 74.1 + c * 0.8, battGlowMat, false)
      }
    }

    // Parked Field-Ops Service Van
    const vanGroup = new THREE.Group()
    vanGroup.position.set(-8.4, getSurfaceHeight(-8.4, 82.0), 82.0)
    addPart(vanGroup, pools, 1.55, 1.25, 3.1, 0, 0.84, 0, pools.mat(0xf8fafc))
    addPart(vanGroup, pools, 1.59, 0.22, 3.12, 0, 0.62, 0, pools.mat(0x0ea5e9))
    addPart(vanGroup, pools, 0.2, 0.44, 0.44, -0.76, 0.22, 0.95, pools.mat(0x090d16))
    addPart(vanGroup, pools, 0.2, 0.44, 0.44, 0.76, 0.22, 0.95, pools.mat(0x090d16))
    addPart(vanGroup, pools, 0.2, 0.44, 0.44, -0.76, 0.22, -0.95, pools.mat(0x090d16))
    addPart(vanGroup, pools, 0.2, 0.44, 0.44, 0.76, 0.22, -0.95, pools.mat(0x090d16))
    g.add(vanGroup)

    // Cyan 3D E-Scooter + Rider NPC (standing rider for kiosk, mounted rider for ride!)
    const scooter = createEScooter(pools, 0x0ea5e9)
    g.add(scooter.group)
    bindActorAudio(7, scooter.group, 'npc-fentec-scooter', 'scooter', 'FenTec Live E-Scooter')

    const mountedRider = createMiniNpc(pools, 0x0ea5e9, 0x0f172a, 'cap')
    mountedRider.leftArm.rotation.x = -1.05
    mountedRider.rightArm.rotation.x = -1.05
    scooter.riderMount.add(mountedRider.group)

    const walkingRider = createMiniNpc(pools, 0x0ea5e9, 0x0f172a, 'cap')
    g.add(walkingRider.group)

    // Pulsing green GPS beacon ring above E-Scooter
    const gpsRing = createPulseRing(0x22c55e, 0.45, 0.72)
    g.add(gpsRing.mesh)

    // Field-Ops Tech NPC carrying glowing green battery pack
    const tech = createMiniNpc(pools, 0x10b981, 0x1e293b, 'hardhat')
    const batteryPack = new THREE.Mesh(pools.box(0.32, 0.44, 0.26), battGlowMat)
    attachNpcProp(tech, batteryPack)
    g.add(tech.group)
    bindActorAudio(7, walkingRider.group, 'npc-fentec-rider', 'npc-talk', 'FenTec Scooter Rider')
    bindActorAudio(7, tech.group, 'npc-fentec-tech', 'npc-talk', 'FenTec Battery-Swap Tech')

    // Full Perimeter E-Scooter Loop cleanly wrapping col-fentec (-33..-11, 68.5..86.5)
    const scooterLoop = buildPolyline(
      [
        [-13.5, 66.0],
        [-35.2, 66.0],
        [-35.2, 88.8],
        [-8.6, 88.8],
        [-8.6, 66.0],
      ],
      true,
    )

    const CYCLE = 16.0

    updaters.push((t, _dt, nightFactor) => {
      const ct = t % CYCLE
      const glowMul = 1 + nightFactor * 0.85
      fenPayScreenMat.emissiveIntensity = (1.2 + Math.sin(t * 6) * 0.3) * glowMul
      battGlowMat.emissiveIntensity = 1.25 * glowMul
      scooter.glowMat.emissiveIntensity = 1.3 * glowMul

      // Field-Ops Tech continuously shuttles between Service Van (-8.8, 80.2) and Charging Cabinet (-9.6, 75.0)
      const techPhase = (t % 8.0) / 8.0
      if (techPhase < 0.45) {
        const u = smoothstep(0.05, 0.95, techPhase / 0.45)
        batteryPack.visible = true
        animateNpcWalk(tech, lerp(-8.9, -9.5, u), lerp(80.2, 75.2, u), Math.PI, u < 0.94, t, 'carry')
      } else if (techPhase < 0.55) {
        batteryPack.visible = true
        animateNpcWalk(tech, -9.5, 75.2, -Math.PI / 2, false, t, 'carry')
      } else {
        const u = smoothstep(0.05, 0.95, (techPhase - 0.55) / 0.45)
        batteryPack.visible = false
        animateNpcWalk(tech, lerp(-9.5, -8.9, u), lerp(75.2, 80.2, u), 0, u < 0.94, t)
      }

      if (ct < 3.5) {
        // Phase 1: Rider taps FenPay Seller kiosk -> MQTT Unlock
        const u = ct / 3.5
        scooter.group.position.set(-13.5, getSurfaceHeight(-13.5, 66.0), 66.0)
        scooter.group.rotation.y = -Math.PI / 2
        mountedRider.group.visible = false
        walkingRider.group.visible = true
        const tapU = smoothstep(0.0, 0.45, u)
        animateNpcWalk(
          walkingRider,
          lerp(-13.5, -12.5, tapU),
          lerp(66.0, 66.7, tapU),
          0,
          tapU < 0.9,
          t,
          tapU >= 0.85 ? 'raiseRight' : 'normal',
        )

        const ringU = smoothstep(0.45, 0.95, u)
        gpsRing.mesh.visible = ringU > 0 && ringU < 1
        gpsRing.mesh.position.set(-13.5, 0.35 + ringU * 1.1, 66.0)
        const sc = 0.7 + ringU * 1.5
        gpsRing.mesh.scale.set(sc, sc, sc)
        gpsRing.mat.opacity = (1 - ringU) * 0.9

        callout.label = 'FenTec IoT · 💳 FenPay Top-Up → MQTT Unlock'
        callout.worldPos.set(-13.0, 3.2, 66.8)
      } else {
        // Phase 2–4: Rider rides E-Scooter around entire FenTec perimeter loop with GPS beacon
        const rideU = (ct - 3.5) / 12.5
        samplePolyline(scooterLoop, rideU * scooterLoop.totalLen, sampleA)
        scooter.group.position.set(sampleA.x, getSurfaceHeight(sampleA.x, sampleA.z), sampleA.z)
        scooter.group.rotation.y = sampleA.rotY
        mountedRider.group.visible = true
        walkingRider.group.visible = false

        // Pulsing green GPS beacon ring right above scooter
        const pulseU = (t * 1.4) % 1
        gpsRing.mesh.visible = true
        gpsRing.mesh.position.set(sampleA.x, 1.85 + pulseU * 0.55, sampleA.z)
        const sc = 0.65 + pulseU * 1.15
        gpsRing.mesh.scale.set(sc, sc, sc)
        gpsRing.mat.opacity = (1 - pulseU) * 0.88

        if (ct >= 10.5 && ct < 14.0) {
          callout.label = 'FenTec IoT · 🔋 Field-Ops Battery Swapped'
          callout.worldPos.set(-9.5, 3.3, 77.5)
        } else {
          callout.label = 'FenTec IoT · 🛴 H02 GPS + MQTT Live'
          callout.worldPos.set(sampleA.x, 3.3, sampleA.z)
        }
      }
    })
  }

  // =======================================================================
  // SCENARIO 9: GCM CLINIC & RADASSIST MEDGEMMA-27B DICOM MRI
  // Cycle = 16s around (10..19, 0, 65..68) ER portico & RadAssist cutaway MRI wing
  // =======================================================================
  {
    const g = new THREE.Group()
    root.add(g)

    const callout: ScenarioCallout = {
      id: 'scenario-medical',
      projectSlug: 'gcm-clinic',
      label: 'GCM Clinic · 🚑 ER Ambulance Intake (174ms)',
      accent: '#14B8A6',
      worldPos: new THREE.Vector3(10, 3.4, 67),
    }
    callouts.push(callout)

    // GCM Ambulance
    const ambulance = createGcmAmbulance(pools)
    g.add(ambulance.group)
    bindActorAudio(8, ambulance.group, 'npc-gcm-ambulance', 'ambulance', 'GCM ER Ambulance', {
      stateFn: (t) => ({ sirenActive: t % 16.0 < 5.5 }),
    })

    const paramedic = createMiniNpc(pools, 0xef4444, 0x1e293b, 'cap')
    const physician = createMiniNpc(pools, 0xf8fafc, 0x0f766e, 'doctor')
    g.add(paramedic.group, physician.group)
    bindActorAudio(8, paramedic.group, 'npc-gcm-paramedic', 'npc-talk', 'GCM ER Paramedic')
    bindActorAudio(8, physician.group, 'npc-gcm-physician', 'npc-talk', 'GCM Clinic Physician')

    // Cutaway RadAssist MRI Scanner Assembly at (19.0, 0, 66.8) (open-air visible bay right in front of RadAssist Wing)
    const mriGroup = new THREE.Group()
    mriGroup.position.set(19.0, getSurfaceHeight(19.0, 66.8), 66.8)
    const mriWhite = pools.mat(0xf8fafc, { roughness: 0.35, metalness: 0.15 })
    const mriTrim = pools.mat(0x06b6d4, { emissive: 0x06b6d4, emissiveIntensity: 0.85 })
    // Cylindrical-style voxel MRI gantry ring (hollow center for sliding bed)
    addPart(mriGroup, pools, 2.3, 0.36, 1.5, 0, 2.02, 0.55, mriWhite)
    addPart(mriGroup, pools, 0.42, 1.85, 1.5, -0.94, 0.92, 0.55, mriWhite)
    addPart(mriGroup, pools, 0.42, 1.85, 1.5, 0.94, 0.92, 0.55, mriWhite)
    addPart(mriGroup, pools, 1.55, 0.14, 0.14, 0, 1.82, -0.22, mriTrim, false)
    // Pedestal under sliding bed
    addPart(mriGroup, pools, 0.72, 0.65, 1.55, 0, 0.32, -1.15, pools.mat(0x334155))

    // Animated Sliding MRI Patient Bed
    const mriBed = new THREE.Group()
    addPart(mriBed, pools, 0.82, 0.14, 2.05, 0, 0.72, -1.0, pools.mat(0xe2e8f0))
    // Patient silhouette resting on MRI bed
    addPart(mriBed, pools, 0.42, 0.22, 1.25, 0, 0.9, -0.92, pools.mat(0x38bdf8))
    addPart(mriBed, pools, 0.28, 0.26, 0.28, 0, 0.94, -0.1, pools.mat(0xf1c29b))
    mriGroup.add(mriBed)

    // Sweeping Cyan DICOM Scan Laser Ring
    const mriScanMat = pools.dynMat(0x22d3ee, {
      emissive: 0x06b6d4,
      emissiveIntensity: 2.0,
      transparent: true,
      opacity: 0.85,
    })
    const mriScanBar = new THREE.Mesh(pools.box(1.42, 0.1, 0.14), mriScanMat)
    mriGroup.add(mriScanBar)

    // MedGemma-27B Glowing Brain/Report Terminal next to MRI
    addPart(mriGroup, pools, 0.85, 1.05, 0.5, 2.25, 0.52, -0.45, pools.mat(0x0f172a))
    const medGemmaMat = pools.dynMat(0x06b6d4, { emissive: 0x06b6d4, emissiveIntensity: 1.5 })
    const medGemmaHolo = new THREE.Mesh(pools.box(0.42, 0.42, 0.42), medGemmaMat)
    medGemmaHolo.position.set(2.25, 1.48, -0.45)
    mriGroup.add(medGemmaHolo)
    g.add(mriGroup)

    const radiologist = createMiniNpc(pools, 0xf8fafc, 0x0e7490, 'doctor')
    g.add(radiologist.group)
    bindActorAudio(8, radiologist.group, 'npc-radassist-radiologist', 'npc-talk', 'RadAssist Radiologist')
    bindActorAudio(8, mriGroup, 'npc-radassist-mri', 'mri', 'RadAssist DICOM MRI Bore', {
      yOffset: 1.2,
      stateFn: (t) => ({ active: 0.55 + Math.sin(t * 0.9) * 0.55 > 0.45 }),
    })

    // Ambulance ER Loop along z = 63.8..66.5
    const ambPath = buildPolyline([
      [-1.0, 64.2],
      [9.5, 64.2],
      [9.5, 66.4],
    ])

    const CYCLE = 16.0

    updaters.push((t, _dt, nightFactor) => {
      const ct = t % CYCLE
      const glowMul = 1 + nightFactor * 0.85
      ambulance.headlightMat.emissiveIntensity = 0.8 * glowMul

      // Flashing alternating red & blue roof beacons
      const flash = Math.sin(t * 18) > 0
      ambulance.beaconRedMat.emissiveIntensity = (flash ? 2.6 : 0.15) * glowMul
      ambulance.beaconBlueMat.emissiveIntensity = (!flash ? 2.6 : 0.15) * glowMul

      // MedGemma-27B Hologram spins continuously
      medGemmaHolo.rotation.set(t * 1.4, t * 2.1, 0)
      medGemmaHolo.position.y = 1.48 + Math.sin(t * 3.5) * 0.1
      medGemmaMat.emissiveIntensity = (1.3 + Math.sin(t * 5) * 0.35) * glowMul

      // MRI Bed smoothly slides in and out of the cylindrical magnet bore
      const bedSlide = 0.55 + Math.sin(t * 0.9) * 0.55 // 0.0 (out) .. 1.1 (inside bore)
      mriBed.position.z = bedSlide
      const scanning = bedSlide > 0.45
      mriScanBar.visible = scanning
      mriScanBar.position.set(0, 1.28 + Math.sin(t * 8) * 0.16, 0.25 + Math.cos(t * 6) * 0.35)
      mriScanMat.emissiveIntensity = 2.0 * glowMul

      animateNpcWalk(radiologist, 21.3, 65.4, 0, false, t, ct >= 11.0 ? 'raiseRight' : 'normal')

      if (ct < 5.5) {
        // Phase 1: Ambulance arrives at ER portico & triage begins
        const u = smoothstep(0.0, 0.55, ct / 5.5)
        samplePolyline(ambPath, u * ambPath.totalLen, sampleA)
        ambulance.group.position.set(sampleA.x, getSurfaceHeight(sampleA.x, sampleA.z), sampleA.z)
        ambulance.group.rotation.y = sampleA.rotY

        const arrived = u >= 0.92
        paramedic.group.visible = arrived
        if (arrived) {
          animateNpcWalk(paramedic, 10.9, 66.8, -Math.PI / 2, false, t, 'raiseRight')
        }
        animateNpcWalk(physician, 11.8, 67.3, -Math.PI / 2, false, t)

        callout.projectSlug = 'gcm-clinic'
        callout.accent = '#14B8A6'
        callout.label = 'GCM Clinic · 🚑 ER Ambulance Intake (174ms)'
        callout.worldPos.set(sampleA.x, 3.4, sampleA.z)
      } else if (ct < 11.0) {
        // Phase 2: Ambulance parked / departs gently while RadAssist DICOMweb MRI scan runs
        const depU = smoothstep(0.55, 1.0, (ct - 5.5) / 5.5)
        const ax = lerp(9.5, -1.0, depU)
        const az = lerp(66.4, 64.2, smoothstep(0.45, 0.72, (ct - 5.5) / 5.5))
        ambulance.group.position.set(ax, getSurfaceHeight(ax, az), az)
        ambulance.group.rotation.y = depU > 0.05 ? -Math.PI / 2 : 0
        paramedic.group.visible = depU < 0.35
        if (paramedic.group.visible) {
          animateNpcWalk(paramedic, 10.9, 66.8, 0, false, t)
        }
        animateNpcWalk(physician, 11.8, 67.3, 0, false, t)

        callout.projectSlug = 'radassist-medgemma-dicom'
        callout.accent = '#06B6D4'
        callout.label = 'RadAssist · 🧲 DICOMweb MRI Scan Active'
        callout.worldPos.set(19.0, 3.4, 66.8)
      } else {
        // Phase 3: MedGemma-27B Triage Ready
        ambulance.group.position.set(-1.0, getSurfaceHeight(-1.0, 64.2), 64.2)
        ambulance.group.rotation.y = Math.PI / 2
        paramedic.group.visible = false
        animateNpcWalk(physician, 11.8, 67.3, 0, false, t)

        callout.projectSlug = 'radassist-medgemma-dicom'
        callout.accent = '#06B6D4'
        callout.label = 'RadAssist · 🧠 MedGemma-27B Triage Ready'
        callout.worldPos.set(21.2, 3.4, 66.2)
      }
    })
  }

  // =======================================================================
  // SCENARIO 10: KODOTIQ (-88, -27) — Hologram Cube & Rocket Deploy Packet
  // Cycle = 10s
  // =======================================================================
  {
    const g = new THREE.Group()
    root.add(g)

    const callout: ScenarioCallout = {
      id: 'scenario-kodotiq',
      projectSlug: 'kodotiq',
      label: 'Kodotiq · 🚀 Zero-Downtime Dokploy Deploy (162ms)',
      accent: '#6366F1',
      worldPos: new THREE.Vector3(-88, 3.4, -27),
    }
    callouts.push(callout)

    const clientNpc = createMiniNpc(pools, 0x38bdf8, 0x0f172a, 'none')
    const archNpc = createMiniNpc(pools, 0x6366f1, 0x1e293b, 'none')
    g.add(clientNpc.group, archNpc.group)
    bindActorAudio(9, clientNpc.group, 'npc-kodotiq-client', 'npc-talk', 'Kodotiq Client')
    bindActorAudio(9, archNpc.group, 'npc-kodotiq-arch', 'npc-talk', 'Kodotiq Solutions Architect')

    const holoMat = pools.dynMat(0x6366f1, {
      emissive: 0x38bdf8,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0.82,
    })
    const holoCube = new THREE.Mesh(pools.box(0.75, 0.75, 0.75), holoMat)
    g.add(holoCube)

    const rocketMat = pools.dynMat(0x22d3ee, { emissive: 0x38bdf8, emissiveIntensity: 2.0 })
    const rocket = new THREE.Mesh(pools.box(0.28, 0.62, 0.28), rocketMat)
    g.add(rocket)

    const CYCLE = 10.0

    updaters.push((t, _dt, nightFactor) => {
      const u = (t % CYCLE) / CYCLE
      const glowMul = 1 + nightFactor * 0.85

      animateNpcWalk(clientNpc, -89.5, -27.0, Math.PI / 2, false, t, u < 0.45 ? 'raiseRight' : 'normal')
      animateNpcWalk(archNpc, -86.5, -27.0, -Math.PI / 2, false, t, u >= 0.45 ? 'raiseRight' : 'normal')

      holoCube.position.set(-88.0, 1.65 + Math.sin(t * 3.2) * 0.16, -27.0)
      holoCube.rotation.set(t * 1.1, t * 1.8, 0)
      holoMat.emissiveIntensity = (1.2 + Math.sin(t * 4) * 0.3) * glowMul

      // Rocket deploy packet launches north & upward toward Kodotiq Tower
      const launchU = smoothstep(0.35, 0.92, u)
      rocket.visible = launchU > 0 && launchU < 1
      rocket.position.set(-88.0, 1.8 + launchU * 9.5, lerp(-27.0, -32.0, launchU))
      rocket.rotation.x = -0.35
      rocketMat.emissiveIntensity = 2.0 * glowMul
    })
  }

  // =======================================================================
  // SCENARIO 11: MAGIC TECH (-74, -25.2) — ⌘K Terminal & Verified Spec Hologram
  // Cycle = 10s
  // =======================================================================
  {
    const g = new THREE.Group()
    root.add(g)

    const callout: ScenarioCallout = {
      id: 'scenario-magic',
      projectSlug: 'magic',
      label: 'Magic Tech · ⌘K Verified Spec Matched',
      accent: '#EC4899',
      worldPos: new THREE.Vector3(-74, 3.2, -25.2),
    }
    callouts.push(callout)

    // ⌘K Glass Terminal
    addPart(g, pools, 1.1, 1.15, 0.55, -74.0, 0.58, -25.4, pools.mat(0x0f172a))
    const termMat = pools.dynMat(0xec4899, { emissive: 0xec4899, emissiveIntensity: 1.3 })
    addPart(g, pools, 0.84, 0.46, 0.08, -74.0, 1.25, -25.15, termMat, false)

    const specHoloMat = pools.dynMat(0x22d3ee, {
      emissive: 0xec4899,
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0.85,
    })
    const specHolo = new THREE.Mesh(pools.box(0.62, 0.62, 0.62), specHoloMat)
    g.add(specHolo)

    const specRing = createPulseRing(0xec4899, 0.55, 0.82)
    g.add(specRing.mesh)

    const buyer = createMiniNpc(pools, 0x38bdf8, 0x1e293b, 'none')
    const salesEng = createMiniNpc(pools, 0xec4899, 0x0f172a, 'none')
    g.add(buyer.group, salesEng.group)
    bindActorAudio(10, buyer.group, 'npc-magic-buyer', 'npc-talk', 'Magic Tech Industrial Buyer')
    bindActorAudio(10, salesEng.group, 'npc-magic-sales', 'npc-talk', 'Magic Tech Sales Engineer')

    const CYCLE = 10.0

    updaters.push((t, _dt, nightFactor) => {
      const u = (t % CYCLE) / CYCLE
      const glowMul = 1 + nightFactor * 0.85
      termMat.emissiveIntensity = (1.1 + Math.sin(t * 5) * 0.3) * glowMul

      const walkU = smoothstep(0.0, 0.35, u)
      const backU = smoothstep(0.8, 1.0, u)
      const bx = u < 0.8 ? lerp(-77.2, -74.3, walkU) : lerp(-74.3, -77.2, backU)
      const walking = (u < 0.35 && walkU < 0.95) || (u >= 0.8 && backU < 0.95)
      animateNpcWalk(buyer, bx, -24.5, u < 0.8 ? Math.PI / 2 : -Math.PI / 2, walking, t)
      animateNpcWalk(salesEng, -72.4, -25.2, -Math.PI / 2, false, t, u >= 0.35 && u < 0.8 ? 'raiseRight' : 'normal')

      const active = u >= 0.32 && u < 0.82
      specHolo.visible = active
      specRing.mesh.visible = active
      if (active) {
        const aU = (u - 0.32) / 0.5
        specHolo.position.set(-74.0, 2.05 + Math.sin(t * 4) * 0.14, -25.2)
        specHolo.rotation.set(t * 1.5, t * 2.4, Math.PI / 4)
        specHoloMat.emissiveIntensity = 1.6 * glowMul

        const rU = (aU * 2) % 1
        specRing.mesh.position.set(-74.0, 1.65 + rU * 0.7, -25.2)
        const sc = 0.65 + rU * 1.25
        specRing.mesh.scale.set(sc, sc, sc)
        specRing.mat.opacity = (1 - rU) * 0.85
      }
    })
  }

  // =======================================================================
  // SCENARIO 12: EISENHOWER MATRIX (-74, -51.0) — 4-Quadrant Kinetic Triage
  // Cycle = 10s
  // =======================================================================
  {
    const g = new THREE.Group()
    root.add(g)

    const callout: ScenarioCallout = {
      id: 'scenario-matrix',
      projectSlug: 'eisenhower-matrix',
      label: 'Matrix · ⏱️ Q1 Deep-Work Triage Synced (172ms)',
      accent: '#22C55E',
      worldPos: new THREE.Vector3(-74, 3.2, -51.0),
    }
    callouts.push(callout)

    // 4-Quadrant Glowing Plaza Pad centered at (-74.0, 0.08, -51.2)
    // Q1 Emerald (-74.9, -50.3), Q2 Amber (-73.1, -50.3), Q3 Sky (-74.9, -52.1), Q4 Rose (-73.1, -52.1)
    addPart(g, pools, 1.6, 0.1, 1.6, -74.9, 0.08, -50.3, pools.mat(0x22c55e, { emissive: 0x16a34a, emissiveIntensity: 0.45 }), false)
    addPart(g, pools, 1.6, 0.1, 1.6, -73.1, 0.08, -50.3, pools.mat(0xf59e0b, { emissive: 0xd97706, emissiveIntensity: 0.35 }), false)
    addPart(g, pools, 1.6, 0.1, 1.6, -74.9, 0.08, -52.1, pools.mat(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.35 }), false)
    addPart(g, pools, 1.6, 0.1, 1.6, -73.1, 0.08, -52.1, pools.mat(0xf43f5e, { emissive: 0xe11d48, emissiveIntensity: 0.35 }), false)

    // 3 Glowing Task Cubes gliding from Rose/Amber into Emerald Q1
    const cubeDefs = [
      { startX: -73.1, startZ: -52.1, endX: -75.2, endZ: -50.1, color: 0xf43f5e, offset: 0.0 },
      { startX: -73.1, startZ: -50.3, endX: -74.6, endZ: -50.5, color: 0xf59e0b, offset: 0.33 },
      { startX: -74.9, startZ: -52.1, endX: -74.9, endZ: -49.9, color: 0x38bdf8, offset: 0.66 },
    ]
    const taskCubes = cubeDefs.map((cd) => {
      const mat = pools.dynMat(cd.color, { emissive: cd.color, emissiveIntensity: 1.25 })
      const mesh = new THREE.Mesh(pools.box(0.42, 0.42, 0.42), mat)
      g.add(mesh)
      return { ...cd, mesh, mat }
    })

    const maker = createMiniNpc(pools, 0x22c55e, 0x1e293b, 'none')
    const lead = createMiniNpc(pools, 0xf59e0b, 0x0f172a, 'cap')
    g.add(maker.group, lead.group)
    bindActorAudio(11, maker.group, 'npc-matrix-maker', 'npc-talk', 'Matrix Deep-Work Maker')
    bindActorAudio(11, lead.group, 'npc-matrix-lead', 'npc-talk', 'Matrix Team Lead')

    const CYCLE = 10.0

    updaters.push((t, _dt, nightFactor) => {
      const glowMul = 1 + nightFactor * 0.85
      animateNpcWalk(maker, -76.6, -51.1, Math.PI / 2, false, t, Math.sin(t * 2) > 0 ? 'raiseRight' : 'normal')
      animateNpcWalk(lead, -71.4, -51.1, -Math.PI / 2, false, t, Math.sin(t * 2) <= 0 ? 'raiseRight' : 'normal')

      for (let i = 0; i < taskCubes.length; i++) {
        const c = taskCubes[i]
        const u = ((t / CYCLE) + c.offset) % 1
        const moveU = smoothstep(0.1, 0.65, u)
        c.mesh.position.set(
          lerp(c.startX, c.endX, moveU),
          0.36 + Math.sin(moveU * Math.PI) * 1.15,
          lerp(c.startZ, c.endZ, moveU),
        )
        c.mesh.rotation.y = t * 2.2 + i
        // Turn emerald green once landed in Q1!
        const landed = moveU > 0.92
        c.mat.color.setHex(landed ? 0x22c55e : c.color)
        c.mat.emissive.setHex(landed ? 0x22c55e : c.color)
        c.mat.emissiveIntensity = (landed ? 1.65 : 1.15) * glowMul
      }
    })
  }

  // =======================================================================
  // SCENARIO 13: QFF-26 / QTC (25, -24.5) — Quantum Challengers & Qubit Packets
  // Cycle = 10s
  // =======================================================================
  {
    const g = new THREE.Group()
    root.add(g)

    const callout: ScenarioCallout = {
      id: 'scenario-qff',
      projectSlug: 'qff-26-qtc',
      label: 'QFF-26 · ⚛️ Qiskit Circuit Graded (108ms)',
      accent: '#38BDF8',
      worldPos: new THREE.Vector3(25, 3.4, -24.5),
    }
    callouts.push(callout)

    // Bloch Circuit Console
    addPart(g, pools, 1.35, 0.95, 0.72, 25.0, 0.48, -24.4, pools.mat(0x0f172a))
    const consoleMat = pools.dynMat(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 1.3 })
    addPart(g, pools, 0.96, 0.12, 0.48, 25.0, 1.0, -24.4, consoleMat, false)

    const challenger1 = createMiniNpc(pools, 0x38bdf8, 0x1e293b, 'none')
    const challenger2 = createMiniNpc(pools, 0xa855f7, 0x1e293b, 'cap')
    const mentor = createMiniNpc(pools, 0xf59e0b, 0x0f172a, 'grad')
    g.add(challenger1.group, challenger2.group, mentor.group)
    bindActorAudio(12, challenger1.group, 'npc-qff-challenger', 'npc-talk', 'QFF-26 Quantum Challenger')
    bindActorAudio(12, mentor.group, 'npc-qff-mentor', 'npc-talk', 'QFF-26 Qiskit Mentor')

    // 4 Glowing Purple/Cyan Qubit Packets launching upward into the Dilution Chandelier
    const qubits: Array<{ mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; offset: number }> = []
    for (let i = 0; i < 4; i++) {
      const hex = i % 2 === 0 ? 0xa855f7 : 0x22d3ee
      const mat = pools.dynMat(hex, { emissive: hex, emissiveIntensity: 1.8 })
      const mesh = new THREE.Mesh(pools.box(0.32, 0.32, 0.32), mat)
      g.add(mesh)
      qubits.push({ mesh, mat, offset: i * 0.25 })
    }

    updaters.push((t, _dt, nightFactor) => {
      const glowMul = 1 + nightFactor * 0.85
      consoleMat.emissiveIntensity = (1.1 + Math.sin(t * 5) * 0.35) * glowMul

      animateNpcWalk(challenger1, 23.2, -24.2, Math.PI / 2, false, t, Math.sin(t * 2.5) > 0 ? 'raiseRight' : 'normal')
      animateNpcWalk(challenger2, 26.8, -24.2, -Math.PI / 2, false, t, Math.sin(t * 2.5) <= 0 ? 'raiseRight' : 'normal')
      animateNpcWalk(mentor, 25.0, -25.4, 0, false, t)

      for (let i = 0; i < qubits.length; i++) {
        const q = qubits[i]
        const u = ((t * 0.35) + q.offset) % 1
        const angle = u * Math.PI * 4 + i * 1.5
        const rad = (1 - u) * 1.1 + 0.18
        q.mesh.position.set(
          25.0 + Math.cos(angle) * rad,
          1.25 + u * 8.8,
          lerp(-24.4, -33.0, u) + Math.sin(angle) * rad * 0.4,
        )
        q.mesh.rotation.set(t * 4, t * 5, 0)
        q.mat.emissiveIntensity = 1.9 * glowMul
      }
    })
  }

  // =======================================================================
  // SCENARIO 14: OSS FOUNDRY (66, -39.5 on Sub-Island 1B) — PR Merge & Green CI
  // Cycle = 10s
  // =======================================================================
  {
    const g = new THREE.Group()
    root.add(g)

    const callout: ScenarioCallout = {
      id: 'scenario-oss',
      projectSlug: 'district-oss',
      label: 'OSS Foundry · 🔀 Upstream PR Merged (CI Green)',
      accent: '#F43F5E',
      worldPos: new THREE.Vector3(66, 3.2, -39.5),
    }
    callouts.push(callout)

    // Glowing Git Merge Rail
    addPart(g, pools, 6.2, 0.1, 0.32, 66.0, 0.14, -39.8, pools.mat(0x334155))

    const contributor = createMiniNpc(pools, 0xf43f5e, 0x1e293b, 'cap')
    const maintainer = createMiniNpc(pools, 0x22c55e, 0x0f172a, 'none')
    g.add(contributor.group, maintainer.group)
    bindActorAudio(13, contributor.group, 'npc-oss-contributor', 'npc-talk', 'OSS Contributor')
    bindActorAudio(13, maintainer.group, 'npc-oss-maintainer', 'npc-talk', 'OSS Maintainer')

    // PR Commit Packet + 4 Green CI Merge Sparks
    const prMat = pools.dynMat(0xf43f5e, { emissive: 0xf43f5e, emissiveIntensity: 1.6 })
    const prPacket = new THREE.Mesh(pools.box(0.42, 0.42, 0.42), prMat)
    g.add(prPacket)

    const ciMat = pools.dynMat(0x22c55e, { emissive: 0x22c55e, emissiveIntensity: 1.9 })
    const ciSparks: THREE.Mesh[] = []
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(pools.box(0.26, 0.26, 0.26), ciMat)
      g.add(m)
      ciSparks.push(m)
    }

    const CYCLE = 10.0

    updaters.push((t, _dt, nightFactor) => {
      const u = (t % CYCLE) / CYCLE
      const glowMul = 1 + nightFactor * 0.85

      animateNpcWalk(contributor, 62.6, -39.5, Math.PI / 2, false, t, u < 0.45 ? 'raiseRight' : 'normal')
      animateNpcWalk(maintainer, 69.4, -39.5, -Math.PI / 2, false, t, u >= 0.45 ? 'raiseRight' : 'normal')

      const prU = smoothstep(0.05, 0.52, u)
      const merged = u >= 0.52
      prPacket.position.set(lerp(63.0, 69.0, prU), 1.05 + Math.sin(prU * Math.PI) * 0.6, -39.8)
      prPacket.rotation.y = t * 4
      prMat.color.setHex(merged ? 0x22c55e : 0xf43f5e)
      prMat.emissive.setHex(merged ? 0x22c55e : 0xf43f5e)
      prMat.emissiveIntensity = 1.7 * glowMul

      ciMat.emissiveIntensity = 2.0 * glowMul
      for (let i = 0; i < ciSparks.length; i++) {
        const sp = ciSparks[i]
        sp.visible = merged
        if (merged) {
          const su = ((u - 0.52) / 0.48 + i * 0.18) % 1
          sp.position.set(
            66.0 + (i - 1.5) * 1.8,
            0.9 + su * 6.5,
            lerp(-39.8, -41.5, su),
          )
          sp.rotation.set(t * 5, t * 4, 0)
        }
      }
    })
  }

  // =======================================================================
  // SCENARIO 15: DOKPLOY HYPERSCALE DATA CENTER (-6, -40)
  // 2 SRE Engineers + Automated Server-Blade Swap Cart along (-18.5..2.5, -22.2)
  // Cycle = 14s
  // =======================================================================
  {
    const g = new THREE.Group()
    root.add(g)

    const callout: ScenarioCallout = {
      id: 'scenario-datacenter',
      projectSlug: 'district-benchmarks',
      label: 'Hyperscale DC · ⚡ 51 Containers · 75ms · 408 req/s',
      accent: '#10B981',
      worldPos: new THREE.Vector3(-8, 3.4, -22.8),
    }
    callouts.push(callout)

    // 2 SRE Engineer NPCs patrolling NOC atrium & chiller gallery
    const sre1 = createMiniNpc(pools, 0x10b981, 0x0f172a, 'hardhat')
    const sre2 = createMiniNpc(pools, 0x0ea5e9, 0x1e293b, 'cap')
    const tablet = new THREE.Mesh(
      pools.box(0.32, 0.24, 0.05),
      pools.mat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 1.0 }),
    )
    attachNpcProp(sre1, tablet)
    g.add(sre1.group, sre2.group)
    bindActorAudio(14, sre1.group, 'npc-dc-sre1', 'npc-talk', 'Hyperscale DC SRE A')
    bindActorAudio(14, sre2.group, 'npc-dc-sre2', 'npc-talk', 'Hyperscale DC SRE B')

    // Automated Server-Blade Swap Cart
    const cart = new THREE.Group()
    const steelMat = pools.mat(0x94a3b8, { roughness: 0.35, metalness: 0.65 })
    const rackMat = pools.mat(0x0f172a, { roughness: 0.5 })
    const bladeLedMat = pools.dynMat(0x10b981, { emissive: 0x10b981, emissiveIntensity: 1.6 })
    const cartBeaconMat = pools.dynMat(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 1.8 })
    addPart(cart, pools, 1.15, 0.16, 1.85, 0, 0.24, 0, steelMat)
    addPart(cart, pools, 0.96, 1.15, 1.38, 0, 0.88, 0, rackMat)
    // Glowing server blade strips
    for (let r = 0; r < 4; r++) {
      addPart(cart, pools, 1.0, 0.1, 1.16, 0, 0.46 + r * 0.24, 0, bladeLedMat, false)
    }
    addPart(cart, pools, 0.22, 0.18, 0.22, 0, 1.56, 0, cartBeaconMat, false)
    // 4 caster wheels
    addPart(cart, pools, 0.14, 0.22, 0.22, -0.5, 0.11, 0.72, pools.mat(0x090d16))
    addPart(cart, pools, 0.14, 0.22, 0.22, 0.5, 0.11, 0.72, pools.mat(0x090d16))
    addPart(cart, pools, 0.14, 0.22, 0.22, -0.5, 0.11, -0.72, pools.mat(0x090d16))
    addPart(cart, pools, 0.14, 0.22, 0.22, 0.5, 0.11, -0.72, pools.mat(0x090d16))
    g.add(cart)
    bindActorAudio(14, cart, 'npc-dc-server-cart', 'server-cart', 'Automated Server-Blade Swap Cart')

    const CYCLE = 14.0

    updaters.push((t, _dt, nightFactor) => {
      const u = (t % CYCLE) / CYCLE
      const glowMul = 1 + nightFactor * 0.85

      // Ping-pong Server-Blade Swap Cart smoothly between West Chiller Wing (-18.5) and Main Super-Tower (+2.5)
      const goingEast = u < 0.5
      const cartU = smoothstep(0.06, 0.94, goingEast ? u * 2 : (1 - u) * 2)
      const cx = lerp(-18.5, 2.5, cartU)
      cart.position.set(cx, getSurfaceHeight(cx, -22.2), -22.2)
      cart.rotation.y = goingEast ? Math.PI / 2 : -Math.PI / 2
      bladeLedMat.emissiveIntensity = (1.3 + Math.sin(t * 10) * 0.45) * glowMul
      cartBeaconMat.emissiveIntensity = (Math.sin(t * 14) > 0 ? 2.2 : 0.4) * glowMul

      // 2 SRE Engineers patrolling front NOC atrium (-14..-2, -23.5)
      const s1Phase = (t * 0.12) % 1
      const s1East = s1Phase < 0.5
      const s1X = lerp(-14.2, -8.5, smoothstep(0.05, 0.95, s1East ? s1Phase * 2 : (1 - s1Phase) * 2))
      animateNpcWalk(sre1, s1X, -23.5, s1East ? Math.PI / 2 : -Math.PI / 2, true, t, 'carry')

      const s2Phase = (t * 0.11 + 0.35) % 1
      const s2East = s2Phase < 0.5
      const s2X = lerp(-7.2, -1.8, smoothstep(0.05, 0.95, s2East ? s2Phase * 2 : (1 - s2Phase) * 2))
      animateNpcWalk(sre2, s2X, -23.5, s2East ? Math.PI / 2 : -Math.PI / 2, true, t)

      callout.worldPos.set(cx * 0.45 + -8.0 * 0.55, 3.5, -22.8)
    })
  }

  // Rigidly translate each of the 15 scenario groups & callouts to match the expanded cluster layout
  // and build per-scenario world-space bounding spheres for per-frame frustum & distance culling.
  interface ScenarioEntry {
    group: THREE.Object3D | undefined
    callout: ScenarioCallout | undefined
    shift: [number, number]
    updater: ScenarioUpdater
    boundsSphere: THREE.Sphere
    initialized: boolean
  }

  const scenarios: ScenarioEntry[] = []
  const probeBox = new THREE.Box3()
  const sampleBox = new THREE.Box3()
  const probeTimes: ReadonlyArray<number> = [6, 12, 0]

  for (let i = 0; i < updaters.length; i++) {
    const c = callouts[i]
    const shift: [number, number] = c ? getOrigClusterShift(c.worldPos.x, c.worldPos.z) : [0, 0]
    const sg = root.children[i]
    if (sg) {
      sg.position.set(shift[0], 0, shift[1])
    }
    if (c) {
      c.worldPos.x += shift[0]
      c.worldPos.z += shift[1]
    }

    const boundsSphere = new THREE.Sphere(
      c ? c.worldPos.clone() : new THREE.Vector3(shift[0], 2, shift[1]),
      28,
    )

    if (sg) {
      probeBox.makeEmpty()
      for (let p = 0; p < probeTimes.length; p++) {
        if (c) {
          c.worldPos.x -= shift[0]
          c.worldPos.z -= shift[1]
        }
        updaters[i](probeTimes[p], 0, 0)
        if (c) {
          c.worldPos.x += shift[0]
          c.worldPos.z += shift[1]
        }
        sg.updateMatrixWorld(true)
        sampleBox.setFromObject(sg)
        if (!sampleBox.isEmpty()) {
          probeBox.union(sampleBox)
        }
      }
      if (!probeBox.isEmpty()) {
        probeBox.getBoundingSphere(boundsSphere)
        boundsSphere.radius = Math.max(28, boundsSphere.radius + 4)
      }
    }

    scenarios.push({
      group: sg,
      callout: c,
      shift,
      updater: updaters[i],
      boundsSphere,
      initialized: false,
    })
  }

  // Group bound audio actors by scenario index for O(1) per-scenario updates
  const audiosByScenario: BoundScenarioAudio[][] = Array.from(
    { length: updaters.length },
    () => [],
  )
  for (let i = 0; i < boundAudios.length; i++) {
    const ba = boundAudios[i]
    if (audiosByScenario[ba.scenarioIdx]) {
      audiosByScenario[ba.scenarioIdx].push(ba)
    }
  }

  // Initialize every scenario's owned emitters at t = 0 so their exact world coordinates are live immediately
  for (let i = 0; i < scenarios.length; i++) {
    const [sx, sz] = scenarios[i].shift
    const list = audiosByScenario[i]
    for (let j = 0; j < list.length; j++) {
      const ba = list[j]
      updateEmitterTransform(
        ba.emitter,
        ba.obj.position.x + sx,
        ba.obj.position.y + ba.yOffset,
        ba.obj.position.z + sz,
        0.016,
        {
          active: ba.obj.visible,
          walking: Boolean(ba.obj.userData._walking),
          talking: ba.emitter.kind === 'npc-talk' && ba.obj.visible,
        },
      )
    }
  }

  return {
    group: root,
    callouts,
    soundEmitters,
    update(
      t: number,
      dt: number,
      nightFactor: number,
      viewFrustum?: THREE.Frustum,
      camPos?: THREE.Vector3,
    ) {
      for (let i = 0; i < scenarios.length; i++) {
        const sc = scenarios[i]
        const distToCam = camPos ? camPos.distanceTo(sc.boundsSphere.center) : 0
        const inRange = !camPos || distToCam <= 220
        const inFrustum = !viewFrustum || viewFrustum.intersectsSphere(sc.boundsSphere)
        const visible = inRange && inFrustum
        // Keep updating nearby scenarios (<= 95m) even behind the camera so NPC & vehicle 3D voices stay live 360°!
        const inAudibleRange = !camPos || distToCam <= 95

        if (!visible && !inAudibleRange && sc.initialized) {
          if (sc.group) sc.group.visible = false
          continue
        }

        const [sx, sz] = sc.shift
        if (sc.callout) {
          sc.callout.worldPos.x -= sx
          sc.callout.worldPos.z -= sz
        }
        sc.updater(t, dt, nightFactor)
        if (sc.callout) {
          sc.callout.worldPos.x += sx
          sc.callout.worldPos.z += sz
        }
        sc.initialized = true
        if (sc.group) {
          sc.group.visible = visible
        }

        const list = audiosByScenario[i]
        for (let j = 0; j < list.length; j++) {
          const ba = list[j]
          const extra = ba.stateFn ? ba.stateFn(t) : undefined
          updateEmitterTransform(
            ba.emitter,
            ba.obj.position.x + sx,
            ba.obj.position.y + ba.yOffset,
            ba.obj.position.z + sz,
            dt,
            {
              active: extra?.active ?? ba.obj.visible,
              walking: extra?.walking ?? Boolean(ba.obj.userData._walking),
              talking: extra?.talking ?? (ba.emitter.kind === 'npc-talk' && ba.obj.visible),
              kind: extra?.kind,
              sirenActive: extra?.sirenActive,
              intensity: extra?.intensity,
            },
          )
        }
      }
    },
  }
}
