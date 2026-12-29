import * as THREE from 'three'
import {
  BRIDGE_TRAVEL_PORTALS,
  type BridgeTravelPortal,
  type MicroVoxelBuilder,
  type SolidCollider,
  createLedSignTexture,
  getSurfaceHeight,
} from './soualaisland-archipelago-layout'
import { batchStaticMeshesInGroup } from './soualaisland-static-batcher'
import {
  createOwnedSoundEmitter,
  updateEmitterTransform,
  type OwnedSoundEmitter,
} from './soualaisland-spatial-audio'

export interface MacroCityZonesResult {
  group: THREE.Group
  colliders: SolidCollider[]
  walkableMeshes: THREE.Object3D[]
  portalHitMeshes: THREE.Object3D[]
  disposableTextures: THREE.Texture[]
  soundEmitters: OwnedSoundEmitter[]
  update: (
    t: number,
    dt: number,
    nightFactor: number,
    viewFrustum?: THREE.Frustum,
    camPos?: THREE.Vector3,
  ) => void
}

interface RegionalSector {
  id: string
  group: THREE.Group
  boundsSphere: THREE.Sphere
  animate?: (t: number, dt: number, nightFactor: number) => void
}

interface InstanceEntry {
  x: number
  y: number
  z: number
  sx: number
  sy: number
  sz: number
  rx: number
  ry: number
  rz: number
  colorHex?: number
}

const TEMP_DUMMY = new THREE.Object3D()
const TEMP_COLOR = new THREE.Color()

class InstancedBatchBuilder {
  private entries: InstanceEntry[] = []

  add(
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    opts?: { rx?: number; ry?: number; rz?: number; colorHex?: number },
  ) {
    this.entries.push({
      x,
      y,
      z,
      sx,
      sy,
      sz,
      rx: opts?.rx ?? 0,
      ry: opts?.ry ?? 0,
      rz: opts?.rz ?? 0,
      colorHex: opts?.colorHex,
    })
  }

  build(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    parent: THREE.Group,
    opts?: { castShadow?: boolean; receiveShadow?: boolean; useVertexInstanceColor?: boolean },
  ): THREE.InstancedMesh | null {
    if (this.entries.length === 0) return null
    const mesh = new THREE.InstancedMesh(geometry, material, this.entries.length)
    mesh.castShadow = opts?.castShadow ?? false
    mesh.receiveShadow = opts?.receiveShadow ?? true
    mesh.frustumCulled = true

    let minX = Infinity
    let maxX = -Infinity
    let minY = Infinity
    let maxY = -Infinity
    let minZ = Infinity
    let maxZ = -Infinity
    const useColors = opts?.useVertexInstanceColor ?? this.entries.some((e) => e.colorHex !== undefined)

    for (let i = 0; i < this.entries.length; i++) {
      const e = this.entries[i]
      TEMP_DUMMY.position.set(e.x, e.y, e.z)
      TEMP_DUMMY.rotation.set(e.rx, e.ry, e.rz)
      TEMP_DUMMY.scale.set(e.sx, e.sy, e.sz)
      TEMP_DUMMY.updateMatrix()
      mesh.setMatrixAt(i, TEMP_DUMMY.matrix)

      if (useColors) {
        TEMP_COLOR.setHex(e.colorHex ?? 0xffffff)
        mesh.setColorAt(i, TEMP_COLOR)
      }

      const rx = Math.max(Math.abs(e.sx), Math.abs(e.sz)) * 0.75
      const ry = Math.abs(e.sy) * 0.75
      if (e.x - rx < minX) minX = e.x - rx
      if (e.x + rx > maxX) maxX = e.x + rx
      if (e.y - ry < minY) minY = e.y - ry
      if (e.y + ry > maxY) maxY = e.y + ry
      if (e.z - rx < minZ) minZ = e.z - rx
      if (e.z + rx > maxZ) maxZ = e.z + rx
    }

    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true

    const cx = (minX + maxX) * 0.5
    const cy = (minY + maxY) * 0.5
    const cz = (minZ + maxZ) * 0.5
    const radius =
      Math.hypot((maxX - minX) * 0.5, (maxY - minY) * 0.5, (maxZ - minZ) * 0.5) + 1.5
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), radius)

    parent.add(mesh)
    return mesh
  }
}

function createPrimitiveGeometries() {
  return {
    box: new THREE.BoxGeometry(1, 1, 1),
    cyl12: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
    cyl8: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
    cone8: new THREE.ConeGeometry(0.5, 1, 8),
    plane: new THREE.PlaneGeometry(1, 1),
    sphere8: new THREE.SphereGeometry(0.5, 8, 6),
    torusRing: new THREE.TorusGeometry(0.5, 0.08, 6, 16),
  }
}

function createSharedMaterials() {
  return {
    // Ground, roads & natural surfaces
    asphalt: new THREE.MeshStandardMaterial({ color: 0x243041, roughness: 0.9, metalness: 0.05 }),
    sidewalk: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85, metalness: 0.05 }),
    roadWhite: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65, metalness: 0.05 }),
    roadYellow: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6, metalness: 0.05 }),
    lawn: new THREE.MeshStandardMaterial({ color: 0x2f8f4e, roughness: 0.92, metalness: 0.02 }),
    lawnLush: new THREE.MeshStandardMaterial({ color: 0x257a43, roughness: 0.92, metalness: 0.02 }),
    gravel: new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.94, metalness: 0.02 }),
    sand: new THREE.MeshStandardMaterial({ color: 0xd8c39e, roughness: 0.94, metalness: 0.02 }),
    rock: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9, metalness: 0.08 }),
    mossRock: new THREE.MeshStandardMaterial({ color: 0x4b6352, roughness: 0.92, metalness: 0.04 }),
    waterPond: new THREE.MeshStandardMaterial({
      color: 0x10a3b5,
      roughness: 0.14,
      metalness: 0.25,
      transparent: true,
      opacity: 0.86,
    }),
    waterLake: new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      roughness: 0.16,
      metalness: 0.22,
      transparent: true,
      opacity: 0.88,
    }),
    waterFoam: new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.25,
      roughness: 0.3,
      transparent: true,
      opacity: 0.82,
    }),

    // Architectural & industrial palettes
    concrete: new THREE.MeshStandardMaterial({ color: 0xdbe3ec, roughness: 0.82, metalness: 0.06 }),
    whiteClad: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55, metalness: 0.15 }),
    slateClad: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.35 }),
    darkSteel: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.55 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.42, metalness: 0.58 }),
    silverMetal: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.72 }),
    timber: new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.82, metalness: 0.05 }),
    timberLight: new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8, metalness: 0.05 }),
    marble: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.36, metalness: 0.08 }),
    terracotta: new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.82, metalness: 0.04 }),
    medStucco: new THREE.MeshStandardMaterial({ color: 0xf4e4cf, roughness: 0.86, metalness: 0.03 }),
    medOchre: new THREE.MeshStandardMaterial({ color: 0xe7b97c, roughness: 0.85, metalness: 0.03 }),
    oliveTransf: new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.52, metalness: 0.48 }),
    safetyYellow: new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.48, metalness: 0.25 }),
    solarCell: new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.25, metalness: 0.55 }),

    // Curtain-wall glass tower facades
    glassSteelBlue: new THREE.MeshStandardMaterial({ color: 0x254e7a, roughness: 0.18, metalness: 0.65 }),
    glassEmerald: new THREE.MeshStandardMaterial({ color: 0x115e59, roughness: 0.18, metalness: 0.62 }),
    glassChampagne: new THREE.MeshStandardMaterial({ color: 0x9c8262, roughness: 0.22, metalness: 0.55 }),
    glassObsidian: new THREE.MeshStandardMaterial({ color: 0x182334, roughness: 0.16, metalness: 0.72 }),
    glassBiotech: new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.16, metalness: 0.55 }),
    cleanroomCyan: new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.28, metalness: 0.35 }),

    // Google-style primary cooling pipe manifolds
    pipeBlue: new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35, metalness: 0.4 }),
    pipeGreen: new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.35, metalness: 0.4 }),
    pipeYellow: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.4 }),
    pipeRed: new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.4 }),

    // Instanced vertex-colored generic materials
    instancedOpaque: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.15 }),
    instancedFoliage: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.03 }),
    instancedMetal: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.55 }),

    // Night-emissive shared materials (architectural daylight reflective glass -> warm/cool glow at night!)
    officeWindowWarm: new THREE.MeshStandardMaterial({
      color: 0x8cc8f5,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.04,
      roughness: 0.16,
      metalness: 0.36,
    }),
    officeWindowCool: new THREE.MeshStandardMaterial({
      color: 0xb8e0fb,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.04,
      roughness: 0.16,
      metalness: 0.36,
    }),
    shopWindow: new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.22,
      roughness: 0.22,
      metalness: 0.2,
    }),
    lampGlobe: new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfde047,
      emissiveIntensity: 0.18,
      roughness: 0.2,
      metalness: 0.1,
    }),
    skylight: new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.12,
      roughness: 0.18,
      metalness: 0.25,
    }),
    biotechLabWindow: new THREE.MeshStandardMaterial({
      color: 0xccfbf1,
      emissive: 0x2dd4bf,
      emissiveIntensity: 0.15,
      roughness: 0.2,
      metalness: 0.25,
    }),
    beaconRed: new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xff2222,
      emissiveIntensity: 0.8,
      roughness: 0.2,
      metalness: 0.1,
    }),
    chevronGlow: new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.15,
    }),
    steamRing: new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 1,
      metalness: 0,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),

    // Wildlife materials
    birdWhite: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7, metalness: 0.05 }),
    swanBeak: new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6, metalness: 0.05 }),
    deerCoat: new THREE.MeshStandardMaterial({ color: 0xa16236, roughness: 0.88, metalness: 0.02 }),
    deerBelly: new THREE.MeshStandardMaterial({ color: 0xe7d3b6, roughness: 0.9, metalness: 0.02 }),
    deerAntler: new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.85, metalness: 0.04 }),

    // Invisible click-hit material
    invisibleHit: new THREE.MeshBasicMaterial({
      color: 0x00ffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  }
}

type SharedMaterials = ReturnType<typeof createSharedMaterials>
type SharedPool = {
  geo: ReturnType<typeof createPrimitiveGeometries>
  mat: SharedMaterials
}

function createSectorPool(mat: SharedMaterials): SharedPool {
  return { geo: createPrimitiveGeometries(), mat }
}

function addBoxMesh(
  parent: THREE.Object3D,
  pool: SharedPool,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  opts?: { rotY?: number; rotX?: number; rotZ?: number; castShadow?: boolean; receiveShadow?: boolean },
): THREE.Mesh {
  const m = new THREE.Mesh(pool.geo.box, mat)
  m.position.set(x, y, z)
  m.scale.set(sx, sy, sz)
  if (opts?.rotX) m.rotation.x = opts.rotX
  if (opts?.rotY) m.rotation.y = opts.rotY
  if (opts?.rotZ) m.rotation.z = opts.rotZ
  m.castShadow = opts?.castShadow ?? false
  m.receiveShadow = opts?.receiveShadow ?? true
  parent.add(m)
  return m
}

function addCylMesh(
  parent: THREE.Object3D,
  pool: SharedPool,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  diameter: number,
  height: number,
  opts?: { rotX?: number; rotZ?: number; castShadow?: boolean; receiveShadow?: boolean; lowPoly?: boolean },
): THREE.Mesh {
  const m = new THREE.Mesh(opts?.lowPoly ? pool.geo.cyl8 : pool.geo.cyl12, mat)
  m.position.set(x, y, z)
  m.scale.set(diameter, height, diameter)
  if (opts?.rotX) m.rotation.x = opts.rotX
  if (opts?.rotZ) m.rotation.z = opts.rotZ
  m.castShadow = opts?.castShadow ?? false
  m.receiveShadow = opts?.receiveShadow ?? true
  parent.add(m)
  return m
}

function pushCollider(
  colliders: SolidCollider[],
  id: string,
  cx: number,
  cz: number,
  w: number,
  d: number,
  maxY: number,
) {
  colliders.push({
    id,
    minX: Number((cx - w * 0.5).toFixed(3)),
    maxX: Number((cx + w * 0.5).toFixed(3)),
    minZ: Number((cz - d * 0.5).toFixed(3)),
    maxZ: Number((cz + d * 0.5).toFixed(3)),
    maxY,
  })
}

function addRoadStrip(
  parent: THREE.Group,
  pool: SharedPool,
  walkableMeshes: THREE.Object3D[],
  dashes: InstancedBatchBuilder,
  cx: number,
  cz: number,
  len: number,
  width: number,
  axis: 'x' | 'z',
  opts?: { crosswalkStart?: boolean; crosswalkEnd?: boolean; y?: number },
) {
  const y = opts?.y ?? 0.045
  const sx = axis === 'x' ? len : width
  const sz = axis === 'x' ? width : len
  const road = addBoxMesh(parent, pool, pool.mat.asphalt, cx, y - 0.02, cz, sx, 0.04, sz, {
    receiveShadow: true,
  })
  walkableMeshes.push(road)

  // Dashed centerlines
  const dashStep = 5.0
  const halfLen = len * 0.5 - 2.6
  for (let d = -halfLen; d <= halfLen; d += dashStep) {
    if (axis === 'x') {
      dashes.add(cx + d, y + 0.008, cz, 2.2, 0.012, 0.16, { colorHex: 0xf8fafc })
    } else {
      dashes.add(cx, y + 0.008, cz + d, 0.16, 0.012, 2.2, { colorHex: 0xf8fafc })
    }
  }

  // Crisp white zebra crosswalk stripes at specified ends
  const addCrosswalk = (offset: number) => {
    const stripes = 5
    for (let i = 0; i < stripes; i++) {
      const lateral = -width * 0.36 + (i / (stripes - 1)) * (width * 0.72)
      if (axis === 'x') {
        dashes.add(cx + offset, y + 0.01, cz + lateral, 1.5, 0.014, 0.42, { colorHex: 0xf8fafc })
      } else {
        dashes.add(cx + lateral, y + 0.01, cz + offset, 0.42, 0.014, 1.5, { colorHex: 0xf8fafc })
      }
    }
  }
  if (opts?.crosswalkStart) addCrosswalk(-len * 0.5 + 1.4)
  if (opts?.crosswalkEnd) addCrosswalk(len * 0.5 - 1.4)
}

function addLedSign(
  parent: THREE.Object3D,
  pool: SharedPool,
  disposableTextures: THREE.Texture[],
  emissiveSignMats: THREE.MeshStandardMaterial[],
  title: string,
  subtitle: string,
  accentHex: string,
  bgHex: string,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  rotY: number,
  doubleSided = false,
): THREE.Mesh {
  const tex = createLedSignTexture(title, subtitle, accentHex, bgHex)
  disposableTextures.push(tex)
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.55,
    roughness: 0.35,
    metalness: 0.1,
    side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
  })
  emissiveSignMats.push(mat)
  const sign = new THREE.Mesh(pool.geo.plane, mat)
  sign.position.set(x, y, z)
  sign.scale.set(w, h, 1)
  sign.rotation.y = rotY
  parent.add(sign)
  return sign
}

function addLampPost(
  poles: InstancedBatchBuilder,
  globes: InstancedBatchBuilder,
  x: number,
  z: number,
  height = 3.6,
  baseY = 0,
) {
  poles.add(x, baseY + height * 0.5, z, 0.16, height, 0.16, { colorHex: 0x334155 })
  poles.add(x, baseY + height + 0.08, z, 0.42, 0.1, 0.42, { colorHex: 0x1e293b })
  globes.add(x, baseY + height + 0.32, z, 0.36, 0.38, 0.36)
}

function addBench(
  props: InstancedBatchBuilder,
  x: number,
  z: number,
  rotY = 0,
  baseY = 0,
) {
  const cos = Math.cos(rotY)
  const sin = Math.sin(rotY)
  props.add(x, baseY + 0.44, z, 1.85, 0.1, 0.52, { ry: rotY, colorHex: 0x92400e })
  props.add(x - sin * 0.22, baseY + 0.78, z - cos * 0.22, 1.85, 0.36, 0.08, {
    ry: rotY,
    colorHex: 0x78350f,
  })
  props.add(x - cos * 0.72, baseY + 0.22, z + sin * 0.72, 0.1, 0.44, 0.46, {
    ry: rotY,
    colorHex: 0x334155,
  })
  props.add(x + cos * 0.72, baseY + 0.22, z - sin * 0.72, 0.1, 0.44, 0.46, {
    ry: rotY,
    colorHex: 0x334155,
  })
}

function addStylizedTree(
  trunks: InstancedBatchBuilder,
  canopies: InstancedBatchBuilder,
  x: number,
  z: number,
  style: 'park' | 'pine' | 'cypress' | 'broadleaf',
  scale = 1,
  baseY = 0,
) {
  if (style === 'cypress') {
    trunks.add(x, baseY + 1.1 * scale, z, 0.32 * scale, 2.2 * scale, 0.32 * scale, { colorHex: 0x6b4423 })
    canopies.add(x, baseY + 3.2 * scale, z, 1.25 * scale, 3.0 * scale, 1.25 * scale, { colorHex: 0x1e5631 })
    canopies.add(x, baseY + 5.1 * scale, z, 0.85 * scale, 2.2 * scale, 0.85 * scale, { colorHex: 0x2d6a4f })
    return
  }
  if (style === 'pine') {
    trunks.add(x, baseY + 1.25 * scale, z, 0.4 * scale, 2.5 * scale, 0.4 * scale, { colorHex: 0x6b4226 })
    canopies.add(x, baseY + 2.9 * scale, z, 2.6 * scale, 1.6 * scale, 2.6 * scale, { colorHex: 0x1b5e3a })
    canopies.add(x, baseY + 4.2 * scale, z, 2.0 * scale, 1.5 * scale, 2.0 * scale, { colorHex: 0x257449 })
    canopies.add(x, baseY + 5.3 * scale, z, 1.3 * scale, 1.3 * scale, 1.3 * scale, { colorHex: 0x348c5a })
    return
  }
  trunks.add(x, baseY + 1.25 * scale, z, 0.42 * scale, 2.5 * scale, 0.42 * scale, { colorHex: 0x7c4d2b })
  const c1 = style === 'park' ? 0x2d8a4e : 0x368f4c
  const c2 = style === 'park' ? 0x45a862 : 0x52ad5f
  canopies.add(x, baseY + 3.0 * scale, z, 2.7 * scale, 1.7 * scale, 2.7 * scale, { colorHex: c1 })
  canopies.add(x + 0.3 * scale, baseY + 4.1 * scale, z - 0.2 * scale, 1.9 * scale, 1.3 * scale, 1.9 * scale, {
    colorHex: c2,
  })
}

function addCafePatioVoxels(
  builder: MicroVoxelBuilder,
  cx: number,
  cz: number,
  umbrellaColor: number,
  count = 3,
  spacingX = 2.6,
) {
  const startX = cx - ((count - 1) * spacingX) * 0.5
  for (let i = 0; i < count; i++) {
    const tx = startX + i * spacingX
    // Table stem & tabletop (detail: true micro-voxels at final world coords)
    builder.addWorldBox(tx, cz, 0, 0, 0, 1, 3, 1, 0x334155, { detail: true })
    builder.addWorldBox(tx, cz, -1, 3, -1, 3, 1, 3, 0xf8fafc, { detail: true })
    // Umbrella pole & vibrant canopy
    builder.addWorldBox(tx, cz, 0, 4, 0, 1, 6, 1, 0x94a3b8, { detail: true })
    builder.addWorldBox(tx, cz, -2, 10, -2, 5, 1, 5, umbrellaColor, { detail: true })
    builder.addWorldBox(tx, cz, -1, 11, -1, 3, 1, 3, 0xffffff, { detail: true })
    // Two café chairs flanking table
    builder.addWorldBox(tx, cz, -3, 0, 0, 1, 2, 1, 0x78350f, { detail: true })
    builder.addWorldBox(tx, cz, 3, 0, 0, 1, 2, 1, 0x78350f, { detail: true })
  }
}

function computeSectorBounds(
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
): THREE.Sphere {
  const center = new THREE.Vector3((minX + maxX) * 0.5, (minY + maxY) * 0.5, (minZ + maxZ) * 0.5)
  const radius = Math.hypot((maxX - minX) * 0.5, (maxY - minY) * 0.5, (maxZ - minZ) * 0.5) + 4
  return new THREE.Sphere(center, radius)
}

// =========================================================================
// SECTOR 1 — WEST METROPOLIS DOWNTOWN CBD, SKYSCRAPERS, SHOPS & CENTRAL PARK
// =========================================================================
function buildSector1WestCBD(
  pool: SharedPool,
  builder: MicroVoxelBuilder,
  colliders: SolidCollider[],
  walkableMeshes: THREE.Object3D[],
  disposableTextures: THREE.Texture[],
  emissiveSignMats: THREE.MeshStandardMaterial[],
): RegionalSector {
  const group = new THREE.Group()
  group.name = 'sector-1-west-cbd'

  const dashes = new InstancedBatchBuilder()
  const mullions = new InstancedBatchBuilder()
  const warmWin = new InstancedBatchBuilder()
  const coolWin = new InstancedBatchBuilder()
  const shopWin = new InstancedBatchBuilder()
  const lampPoles = new InstancedBatchBuilder()
  const lampGlobes = new InstancedBatchBuilder()
  const props = new InstancedBatchBuilder()
  const treeTrunks = new InstancedBatchBuilder()
  const treeCanopies = new InstancedBatchBuilder()
  const beacons = new InstancedBatchBuilder()

  // Orthogonal Asphalt Boulevard Grid (y = 0.045, walkable)
  addRoadStrip(group, pool, walkableMeshes, dashes, -240.5, -18, 83, 6.4, 'x', {
    crosswalkStart: true,
    crosswalkEnd: true,
  })
  addRoadStrip(group, pool, walkableMeshes, dashes, -240.5, -56, 83, 6.4, 'x', {
    crosswalkStart: true,
    crosswalkEnd: true,
  })
  addRoadStrip(group, pool, walkableMeshes, dashes, -204, -92, 148, 6.4, 'x', {
    crosswalkStart: true,
    crosswalkEnd: true,
  })
  addRoadStrip(group, pool, walkableMeshes, dashes, -239.5, 16, 81, 6.4, 'x', {
    crosswalkStart: true,
    crosswalkEnd: true,
  })
  // N-S Avenues (x = -242 terminates cleanly north of Emerald Commons Central Park!)
  addRoadStrip(group, pool, walkableMeshes, dashes, -205, -49, 134, 6.4, 'z', {
    crosswalkStart: true,
    crosswalkEnd: true,
  })
  addRoadStrip(group, pool, walkableMeshes, dashes, -242, -65.5, 101, 6.4, 'z', {
    crosswalkStart: true,
    crosswalkEnd: true,
  })
  addRoadStrip(group, pool, walkableMeshes, dashes, -278, -38, 112, 6.4, 'z', {
    crosswalkStart: true,
    crosswalkEnd: true,
  })
  // Uptown N-S cross-streets
  addRoadStrip(group, pool, walkableMeshes, dashes, -168, -91, 50, 5.4, 'z')
  addRoadStrip(group, pool, walkableMeshes, dashes, -132, -91, 50, 5.4, 'z')

  // 10 Sleek Architectural Glass & Steel Office Skyscrapers (18m to 38m tall)
  type TowerStyle = 'steel-blue' | 'emerald' | 'champagne' | 'obsidian'
  interface SkyscraperSpec {
    id: string
    cx: number
    cz: number
    w: number
    d: number
    h: number
    style: TowerStyle
    hasHelipad?: boolean
    label: string
  }

  const towers: SkyscraperSpec[] = [
    { id: 'cbd-tower-1', cx: -262, cz: -39, w: 12, d: 11, h: 38, style: 'steel-blue', hasHelipad: true, label: 'METROPOLIS ONE' },
    { id: 'cbd-tower-2', cx: -224, cz: -38, w: 12, d: 11, h: 32, style: 'emerald', label: 'EMERALD PLAZA' },
    { id: 'cbd-tower-3', cx: -262, cz: -75, w: 12, d: 11, h: 29, style: 'champagne', label: 'MERIDIAN TOWER' },
    { id: 'cbd-tower-4', cx: -224, cz: -75, w: 12, d: 11, h: 35, style: 'obsidian', label: 'APEX FINANCIAL' },
    { id: 'cbd-tower-5', cx: -231, cz: -106, w: 10, d: 10, h: 26, style: 'steel-blue', label: 'NORTHGATE HQ' },
    { id: 'cbd-tower-6', cx: -187, cz: -106, w: 12, d: 10, h: 31, style: 'emerald', label: 'HORIZON CENTER' },
    { id: 'cbd-tower-7', cx: -150, cz: -106, w: 11, d: 10, h: 24, style: 'champagne', label: 'SOLARIS COURT' },
    { id: 'cbd-tower-8', cx: -187, cz: -78, w: 12, d: 10, h: 28, style: 'obsidian', label: 'VECTOR TOWER' },
    { id: 'cbd-tower-9', cx: -150, cz: -78, w: 11, d: 10, h: 21, style: 'steel-blue', label: 'SKYLINE EXCHANGE' },
    { id: 'cbd-tower-10', cx: -216, cz: -106, w: 10, d: 10, h: 18, style: 'emerald', label: 'VERDANT OFFICES' },
  ]

  const facadeMatMap: Record<TowerStyle, THREE.MeshStandardMaterial> = {
    'steel-blue': pool.mat.glassSteelBlue,
    emerald: pool.mat.glassEmerald,
    champagne: pool.mat.glassChampagne,
    obsidian: pool.mat.glassObsidian,
  }
  const mullionHexMap: Record<TowerStyle, number> = {
    'steel-blue': 0x94a3b8,
    emerald: 0x64748b,
    champagne: 0xd6c4a8,
    obsidian: 0x475569,
  }

  for (let ti = 0; ti < towers.length; ti++) {
    const t = towers[ti]
    const fMat = facadeMatMap[t.style]
    const mHex = mullionHexMap[t.style]
    const tier1H = t.h * 0.64
    const tier2H = t.h * 0.24
    const tier3H = t.h * 0.12

    // Lobby granite podium
    addBoxMesh(group, pool, pool.mat.darkSteel, t.cx, 1.6, t.cz, t.w + 0.5, 3.2, t.d + 0.5, {
      castShadow: true,
    })
    shopWin.add(t.cx, 1.5, t.cz + t.d * 0.5 + 0.28, t.w * 0.65, 2.2, 0.08)
    shopWin.add(t.cx, 1.5, t.cz - t.d * 0.5 - 0.28, t.w * 0.65, 2.2, 0.08)

    // Tier 1 main glass shaft
    addBoxMesh(group, pool, fMat, t.cx, tier1H * 0.5, t.cz, t.w, tier1H, t.d, { castShadow: true })
    // Tier 2 setback glass shaft
    const w2 = t.w * 0.82
    const d2 = t.d * 0.82
    addBoxMesh(group, pool, fMat, t.cx, tier1H + tier2H * 0.5, t.cz, w2, tier2H, d2, {
      castShadow: true,
    })
    // Tier 3 crown setback
    const w3 = t.w * 0.64
    const d3 = t.d * 0.64
    addBoxMesh(group, pool, fMat, t.cx, tier1H + tier2H + tier3H * 0.5, t.cz, w3, tier3H, d3, {
      castShadow: true,
    })

    // Vertical architectural mullion fins on Tier 1
    for (let mx = -t.w * 0.45; mx <= t.w * 0.46; mx += 2.2) {
      mullions.add(t.cx + mx, tier1H * 0.5, t.cz + t.d * 0.5 + 0.06, 0.16, tier1H, 0.18, { colorHex: mHex })
      mullions.add(t.cx + mx, tier1H * 0.5, t.cz - t.d * 0.5 - 0.06, 0.16, tier1H, 0.18, { colorHex: mHex })
    }
    for (let mz = -t.d * 0.44; mz <= t.d * 0.45; mz += 2.2) {
      mullions.add(t.cx + t.w * 0.5 + 0.06, tier1H * 0.5, t.cz + mz, 0.18, tier1H, 0.16, { colorHex: mHex })
      mullions.add(t.cx - t.w * 0.5 - 0.06, tier1H * 0.5, t.cz + mz, 0.18, tier1H, 0.16, { colorHex: mHex })
    }

    // Glowing staggered horizontal office window bands across all tiers
    const storyStep = 2.6
    for (let fy = 4.2; fy < t.h - 1.2; fy += storyStep) {
      const bw = fy < tier1H ? t.w : fy < tier1H + tier2H ? w2 : w3
      const bd = fy < tier1H ? t.d : fy < tier1H + tier2H ? d2 : d3
      const seed = (ti * 17 + Math.floor(fy) * 11) % 5
      if (seed === 0) continue
      const targetWin = (ti + Math.floor(fy)) % 3 === 0 ? coolWin : warmWin
      const segW = bw * (seed === 1 ? 0.55 : 0.86)
      const segOff = seed === 1 ? bw * 0.14 : 0
      targetWin.add(t.cx + segOff, fy, t.cz + bd * 0.5 + 0.05, segW, 0.92, 0.08)
      targetWin.add(t.cx - segOff, fy, t.cz - bd * 0.5 - 0.05, segW, 0.92, 0.08)
      targetWin.add(t.cx + bw * 0.5 + 0.05, fy, t.cz, 0.08, 0.92, bd * 0.78)
      targetWin.add(t.cx - bw * 0.5 - 0.05, fy, t.cz, 0.08, 0.92, bd * 0.78)
    }

    // Rooftop mechanical penthouse + red aviation beacons
    const roofY = t.h
    if (t.hasHelipad) {
      // Flagship 38m rooftop helipad with H marking & perimeter beacons
      addCylMesh(group, pool, pool.mat.darkSteel, t.cx, roofY + 0.25, t.cz, w3 * 0.86, 0.5, {
        castShadow: true,
      })
      const ring = new THREE.Mesh(pool.geo.torusRing, pool.mat.roadYellow)
      ring.position.set(t.cx, roofY + 0.54, t.cz)
      ring.rotation.x = Math.PI * 0.5
      ring.scale.set(w3 * 0.66, w3 * 0.66, 0.7)
      group.add(ring)
      dashes.add(t.cx - 0.9, roofY + 0.54, t.cz, 0.35, 0.05, 2.4, { colorHex: 0xf8fafc })
      dashes.add(t.cx + 0.9, roofY + 0.54, t.cz, 0.35, 0.05, 2.4, { colorHex: 0xf8fafc })
      dashes.add(t.cx, roofY + 0.54, t.cz, 1.8, 0.05, 0.35, { colorHex: 0xf8fafc })
      beacons.add(t.cx - w3 * 0.44, roofY + 0.7, t.cz - d3 * 0.44, 0.32, 0.32, 0.32)
      beacons.add(t.cx + w3 * 0.44, roofY + 0.7, t.cz + d3 * 0.44, 0.32, 0.32, 0.32)
    } else {
      addBoxMesh(group, pool, pool.mat.slateClad, t.cx, roofY + 1.1, t.cz, w3 * 0.55, 2.2, d3 * 0.55)
      if (t.h >= 26) {
        addCylMesh(group, pool, pool.mat.silverMetal, t.cx, roofY + 4.4, t.cz, 0.24, 4.8, { lowPoly: true })
        beacons.add(t.cx, roofY + 6.9, t.cz, 0.32, 0.32, 0.32)
      } else {
        beacons.add(t.cx + w3 * 0.4, roofY + 0.4, t.cz + d3 * 0.4, 0.26, 0.26, 0.26)
      }
    }

    pushCollider(colliders, t.id, t.cx, t.cz, t.w + 0.4, t.d + 0.4, t.h)
  }

  // 14 Active Ground-Floor & Mid-Rise Commercial Shops / Retail Blocks
  interface ShopSpec {
    id: string
    name: string
    sub: string
    cx: number
    cz: number
    w: number
    d: number
    h: number
    face: 'S' | 'N' | 'E'
    wallHex: number
    awningHex: number
    accentHex: string
    hasPatio?: boolean
  }

  const shops: ShopSpec[] = [
    { id: 'shop-espresso', name: 'ESPRESSO CAFE', sub: 'ARTISAN COFFEE · PATIO', cx: -268, cz: -25.5, w: 8.4, d: 5.4, h: 5.8, face: 'S', wallHex: 0xf5ebe0, awningHex: 0xc2410c, accentHex: '#F97316', hasPatio: true },
    { id: 'shop-boulangerie', name: 'BOULANGERIE', sub: 'FRESH CROISSANTS & BREAD', cx: -255, cz: -25.5, w: 8.4, d: 5.4, h: 6.4, face: 'S', wallHex: 0xfef3c7, awningHex: 0xb91c1c, accentHex: '#F59E0B' },
    { id: 'shop-konbini', name: '24H KONBINI MART', sub: 'EXPRESS GROCERIES · OPEN 24/7', cx: -232, cz: -25.5, w: 8.8, d: 5.4, h: 5.6, face: 'S', wallHex: 0xf1f5f9, awningHex: 0x06b6d4, accentHex: '#22D3EE' },
    { id: 'shop-tech', name: 'TECH & AI GADGETS', sub: 'WORKSTATIONS · EDGE HARDWARE', cx: -217, cz: -25.5, w: 8.8, d: 5.4, h: 7.2, face: 'S', wallHex: 0x1e293b, awningHex: 0x2563eb, accentHex: '#38BDF8' },
    { id: 'shop-ramen', name: 'RAMEN HOUSE', sub: 'TONKOTSU & NOODLE BAR', cx: -266, cz: -49.2, w: 8.4, d: 5.2, h: 5.6, face: 'N', wallHex: 0x334155, awningHex: 0xdc2626, accentHex: '#FB7185' },
    { id: 'shop-bookshop', name: 'BOOKSHOP & DESIGN', sub: 'ARCHITECTURE · ART · PRINT', cx: -254, cz: -49.2, w: 8.4, d: 5.2, h: 6.8, face: 'N', wallHex: 0xe2e8f0, awningHex: 0x0f766e, accentHex: '#2DD4BF' },
    { id: 'shop-pharmacy', name: 'CITY PHARMACY', sub: 'WELLNESS & HEALTH 24H', cx: -231, cz: -49.2, w: 8.4, d: 5.2, h: 6.0, face: 'N', wallHex: 0xf8fafc, awningHex: 0x10b981, accentHex: '#34D399' },
    { id: 'shop-fashion', name: 'FASHION ATELIER', sub: 'TAILORING & STUDIO WEAR', cx: -217, cz: -49.2, w: 8.4, d: 5.2, h: 7.4, face: 'N', wallHex: 0xe7e5e4, awningHex: 0x18181b, accentHex: '#E879F9' },
    { id: 'shop-roastery', name: 'ROASTERY', sub: 'SINGLE ORIGIN BEANS', cx: -266, cz: -63.0, w: 8.4, d: 5.2, h: 6.0, face: 'S', wallHex: 0xd6c7b2, awningHex: 0x92400e, accentHex: '#F59E0B', hasPatio: true },
    { id: 'shop-optics', name: 'OPTICS STUDIO', sub: 'EYEWEAR & PRECISION LENS', cx: -254, cz: -63.0, w: 8.4, d: 5.2, h: 6.6, face: 'S', wallHex: 0xf1f5f9, awningHex: 0x0284c7, accentHex: '#38BDF8' },
    { id: 'shop-gelato', name: 'ARTISAN GELATO', sub: 'PISTACHIO · CITRUS SORBET', cx: -231, cz: -63.0, w: 8.4, d: 5.2, h: 5.8, face: 'S', wallHex: 0xfce7f3, awningHex: 0xec4899, accentHex: '#F472B6' },
    { id: 'shop-vinyl', name: 'VINYL & HI-FI', sub: 'ANALOG AUDIO · RECORDS', cx: -217, cz: -63.0, w: 8.4, d: 5.2, h: 6.4, face: 'S', wallHex: 0x27272a, awningHex: 0x7c3aed, accentHex: '#A78BFA' },
    { id: 'shop-bistro', name: 'METRO BISTRO', sub: 'SEASONAL KITCHEN & GRILL', cx: -212.5, cz: -38.0, w: 5.4, d: 8.6, h: 6.2, face: 'E', wallHex: 0xf3e8d8, awningHex: 0x9f1239, accentHex: '#FB7185' },
    { id: 'shop-cycle', name: 'CYCLE & MOBILITY', sub: 'E-BIKES · URBAN COMMUTE', cx: -249.5, cz: -38.0, w: 5.4, d: 8.6, h: 5.8, face: 'E', wallHex: 0xe2e8f0, awningHex: 0x059669, accentHex: '#10B981' },
  ]

  for (let i = 0; i < shops.length; i++) {
    const s = shops[i]
    // Main mid-rise shop block
    props.add(s.cx, s.h * 0.5, s.cz, s.w, s.h, s.d, { colorHex: s.wallHex })
    // Roof cornice parapet
    props.add(s.cx, s.h + 0.18, s.cz, s.w + 0.3, 0.36, s.d + 0.3, { colorHex: 0x334155 })

    const isKonbini = s.id === 'shop-konbini'
    if (s.face === 'S' || s.face === 'N') {
      const dir = s.face === 'S' ? 1 : -1
      const fz = s.cz + dir * (s.d * 0.5 + 0.06)
      const rotY = s.face === 'S' ? 0 : Math.PI

      // Glowing ground-floor storefront display window
      shopWin.add(s.cx, 1.55, fz, s.w * 0.78, 2.3, 0.1)
      // Upper-story apartment/studio windows
      warmWin.add(s.cx - s.w * 0.24, 4.4, fz, 1.7, 1.25, 0.1)
      warmWin.add(s.cx + s.w * 0.24, 4.4, fz, 1.7, 1.25, 0.1)

      // Striped awning
      const stripes = 5
      const sw = (s.w * 0.84) / stripes
      for (let st = 0; st < stripes; st++) {
        const ax = s.cx - s.w * 0.42 + (st + 0.5) * sw
        const col = isKonbini
          ? st === 0 || st === 4
            ? 0x06b6d4
            : st === 2
              ? 0x10b981
              : 0xf97316
          : st % 2 === 0
            ? s.awningHex
            : 0xf8fafc
        props.add(ax, 3.05, s.cz + dir * (s.d * 0.5 + 0.65), sw, 0.16, 1.35, {
          rx: dir * 0.28,
          colorHex: col,
        })
      }

      // Crisp illuminated storefront marquee
      addLedSign(
        group,
        pool,
        disposableTextures,
        emissiveSignMats,
        s.name,
        s.sub,
        s.accentHex,
        '#071320',
        s.w * 0.78,
        0.92,
        s.cx,
        3.62,
        s.cz + dir * (s.d * 0.5 + 0.14),
        rotY,
      )

      // Vertical neon commercial blade sign projecting over sidewalk
      addLedSign(
        group,
        pool,
        disposableTextures,
        emissiveSignMats,
        s.name.split(' ')[0],
        'OPEN',
        s.accentHex,
        '#08101c',
        1.1,
        1.7,
        s.cx + s.w * 0.42,
        4.4,
        s.cz + dir * (s.d * 0.5 + 0.85),
        Math.PI * 0.5,
        true,
      )

      // Sidewalk bench + warm streetlamp
      addBench(props, s.cx - s.w * 0.32, s.cz + dir * (s.d * 0.5 + 1.85), rotY)
      if (i % 2 === 0) {
        addLampPost(lampPoles, lampGlobes, s.cx + s.w * 0.48, s.cz + dir * (s.d * 0.5 + 1.95), 3.7)
      }

      if (s.hasPatio) {
        addCafePatioVoxels(builder, s.cx, s.cz + dir * (s.d * 0.5 + 2.3), s.awningHex, 3, 2.5)
      }
    } else {
      // East-facing avenue storefront
      const fx = s.cx + s.w * 0.5 + 0.06
      shopWin.add(fx, 1.55, s.cz, 0.1, 2.3, s.d * 0.78)
      warmWin.add(fx, 4.4, s.cz - s.d * 0.24, 0.1, 1.25, 1.7)
      warmWin.add(fx, 4.4, s.cz + s.d * 0.24, 0.1, 1.25, 1.7)

      const stripes = 5
      const sd = (s.d * 0.84) / stripes
      for (let st = 0; st < stripes; st++) {
        const az = s.cz - s.d * 0.42 + (st + 0.5) * sd
        props.add(s.cx + s.w * 0.5 + 0.65, 3.05, az, 1.35, 0.16, sd, {
          rz: -0.28,
          colorHex: st % 2 === 0 ? s.awningHex : 0xf8fafc,
        })
      }

      addLedSign(
        group,
        pool,
        disposableTextures,
        emissiveSignMats,
        s.name,
        s.sub,
        s.accentHex,
        '#071320',
        s.d * 0.78,
        0.92,
        s.cx + s.w * 0.5 + 0.14,
        3.62,
        s.cz,
        Math.PI * 0.5,
      )
      addLampPost(lampPoles, lampGlobes, s.cx + s.w * 0.5 + 1.85, s.cz + s.d * 0.44, 3.7)
    }

    pushCollider(colliders, s.id, s.cx, s.cz, s.w, s.d, s.h)
  }

  // Metropolis Central Park ("Emerald Commons") — x ∈ [-272, -210], z ∈ [-12, +13]
  const parkLawn = addBoxMesh(group, pool, pool.mat.lawn, -241, 0.02, 0.5, 62, 0.04, 25, {
    receiveShadow: true,
  })
  walkableMeshes.push(parkLawn)

  // Crisscrossed gravel park walkways
  const pathEW = addBoxMesh(group, pool, pool.mat.gravel, -241, 0.045, 1, 61, 0.03, 2.6)
  const pathNS1 = addBoxMesh(group, pool, pool.mat.gravel, -222, 0.045, 0.5, 2.6, 0.03, 24.5)
  const pathNS2 = addBoxMesh(group, pool, pool.mat.gravel, -260, 0.045, 0.5, 2.4, 0.03, 24.5)
  walkableMeshes.push(pathEW, pathNS1, pathNS2)

  // Reflective Park Pond (x = -242, z = 1, 16m × 10m) with stone coping rim
  addBoxMesh(group, pool, pool.mat.marble, -242, 0.1, 1, 16.8, 0.2, 10.8)
  addBoxMesh(group, pool, pool.mat.waterPond, -242, 0.16, 1, 15.8, 0.12, 9.8)

  // Arched Timber Footbridge spanning N-S across the Reflective Pond (walkable)
  for (let seg = -5; seg <= 5; seg++) {
    const tNorm = seg / 5
    const archY = 0.24 + (1 - tNorm * tNorm) * 0.72
    const plank = addBoxMesh(group, pool, pool.mat.timber, -242, archY, 1 + seg * 1.05, 2.6, 0.14, 1.12, {
      castShadow: true,
    })
    walkableMeshes.push(plank)
    props.add(-243.25, archY + 0.52, 1 + seg * 1.05, 0.12, 0.9, 0.12, { colorHex: 0x78350f })
    props.add(-240.75, archY + 0.52, 1 + seg * 1.05, 0.12, 0.9, 0.12, { colorHex: 0x78350f })
  }

  // Central Tiered Marble Fountain (x = -222, z = 1) with animated water mist droplets
  addCylMesh(group, pool, pool.mat.marble, -222, 0.28, 1, 6.2, 0.56, { castShadow: true })
  addCylMesh(group, pool, pool.mat.waterPond, -222, 0.44, 1, 5.4, 0.28)
  addCylMesh(group, pool, pool.mat.marble, -222, 1.05, 1, 2.6, 0.32, { castShadow: true })
  addCylMesh(group, pool, pool.mat.marble, -222, 1.8, 1, 1.3, 0.26, { castShadow: true })
  addCylMesh(group, pool, pool.mat.marble, -222, 1.15, 1, 0.55, 2.1, { castShadow: true })
  pushCollider(colliders, 'park-fountain', -222, 1, 6.0, 6.0, 2.4)

  const fountainMist: Array<{ mesh: THREE.Mesh; angle: number; phase: number; radius: number }> = []
  for (let m = 0; m < 12; m++) {
    const drop = new THREE.Mesh(pool.geo.sphere8, pool.mat.waterFoam)
    drop.scale.set(0.24, 0.24, 0.24)
    drop.userData.dynamic = true
    group.add(drop)
    fountainMist.push({
      mesh: drop,
      angle: (m / 12) * Math.PI * 2,
      phase: (m % 4) * 0.25,
      radius: 0.5 + (m % 3) * 0.55,
    })
  }

  // Park entrance sign
  addLedSign(
    group,
    pool,
    disposableTextures,
    emissiveSignMats,
    'EMERALD COMMONS',
    'METROPOLIS CENTRAL PARK · POND & FOUNTAIN',
    '#34D399',
    '#06221a',
    5.4,
    1.15,
    -241,
    2.4,
    -11.4,
    Math.PI,
    true,
  )
  props.add(-243.6, 1.2, -11.4, 0.22, 2.4, 0.22, { colorHex: 0x334155 })
  props.add(-238.4, 1.2, -11.4, 0.22, 2.4, 0.22, { colorHex: 0x334155 })

  // Park benches, Victorian lamps, and manicured trees
  const parkBenchCoords: Array<[number, number, number]> = [
    [-254, -2.2, 0],
    [-254, 4.2, Math.PI],
    [-230, -2.2, 0],
    [-230, 4.2, Math.PI],
    [-215, -3.5, 0],
    [-215, 5.5, Math.PI],
  ]
  for (const [bx, bz, ry] of parkBenchCoords) {
    addBench(props, bx, bz, ry)
  }

  const parkLampCoords: Array<[number, number]> = [
    [-268, -9],
    [-252, -9],
    [-232, -9],
    [-214, -9],
    [-268, 10],
    [-252, 10],
    [-232, 10],
    [-214, 10],
    [-226, 1],
    [-218, 1],
  ]
  for (const [lx, lz] of parkLampCoords) {
    addLampPost(lampPoles, lampGlobes, lx, lz, 3.4)
  }

  const parkTrees: Array<[number, number, 'park' | 'cypress' | 'pine']> = [
    [-268, -7, 'park'],
    [-266, 8, 'park'],
    [-255, -8, 'cypress'],
    [-255, 9, 'park'],
    [-246, -8.5, 'park'],
    [-236, -8.5, 'cypress'],
    [-228, -8.5, 'park'],
    [-214, -7.5, 'park'],
    [-214, 8.5, 'cypress'],
    [-228, 9.5, 'park'],
    [-247, 9.5, 'pine'],
    [-264, 1, 'park'],
  ]
  for (const [tx, tz, st] of parkTrees) {
    addStylizedTree(treeTrunks, treeCanopies, tx, tz, st, 1.05)
  }

  // Finalize instanced batches for Sector 1
  dashes.build(pool.geo.box, pool.mat.instancedOpaque, group)
  mullions.build(pool.geo.box, pool.mat.instancedMetal, group)
  warmWin.build(pool.geo.box, pool.mat.officeWindowWarm, group)
  coolWin.build(pool.geo.box, pool.mat.officeWindowCool, group)
  shopWin.build(pool.geo.box, pool.mat.shopWindow, group)
  lampPoles.build(pool.geo.box, pool.mat.instancedMetal, group)
  lampGlobes.build(pool.geo.sphere8, pool.mat.lampGlobe, group)
  props.build(pool.geo.box, pool.mat.instancedOpaque, group, { castShadow: true })
  treeTrunks.build(pool.geo.cyl8, pool.mat.instancedOpaque, group, { castShadow: true })
  treeCanopies.build(pool.geo.sphere8, pool.mat.instancedFoliage, group, { castShadow: true })
  beacons.build(pool.geo.sphere8, pool.mat.beaconRed, group)

  return {
    id: 'sector-1-west-cbd',
    group,
    boundsSphere: computeSectorBounds(-286, -126, 0, 44, -122, 22),
    animate: (t: number) => {
      for (let i = 0; i < fountainMist.length; i++) {
        const f = fountainMist[i]
        const cyc = (t * 0.9 + f.phase) % 1
        const r = f.radius * (0.25 + cyc * 1.1)
        const y = 2.0 + Math.sin(cyc * Math.PI) * 1.65 - cyc * 1.45
        f.mesh.position.set(-222 + Math.cos(f.angle) * r, Math.max(0.55, y), 1 + Math.sin(f.angle) * r)
        const sc = 0.16 + Math.sin(cyc * Math.PI) * 0.14
        f.mesh.scale.set(sc, sc, sc)
      }
    },
  }
}

// =========================================================================
// SECTOR 2 — NORTH GIANT ISLAND: GOOGLE-STYLE HYPERSCALE AI DATACENTER CAMPUS
// =========================================================================
function buildSector2GoogleAICampus(
  pool: SharedPool,
  colliders: SolidCollider[],
  walkableMeshes: THREE.Object3D[],
  disposableTextures: THREE.Texture[],
  emissiveSignMats: THREE.MeshStandardMaterial[],
): RegionalSector {
  const group = new THREE.Group()
  group.name = 'sector-2-google-ai-campus'

  const dashes = new InstancedBatchBuilder()
  const metalInst = new InstancedBatchBuilder()
  const opaqueInst = new InstancedBatchBuilder()
  const lampPoles = new InstancedBatchBuilder()
  const lampGlobes = new InstancedBatchBuilder()
  const coolingWins = new InstancedBatchBuilder()

  // Perimeter Campus Ring Road (walkable, connecting south cleanly toward Hyperscale DC)
  addRoadStrip(group, pool, walkableMeshes, dashes, -10, -80, 98, 5.2, 'x', {
    crosswalkStart: true,
    crosswalkEnd: true,
  })
  addRoadStrip(group, pool, walkableMeshes, dashes, -10, -113, 98, 5.2, 'x')
  addRoadStrip(group, pool, walkableMeshes, dashes, -10, -148, 98, 5.2, 'x')
  addRoadStrip(group, pool, walkableMeshes, dashes, -58, -114, 72, 5.2, 'z')
  addRoadStrip(group, pool, walkableMeshes, dashes, -7.5, -112, 76, 5.0, 'z')
  addRoadStrip(group, pool, walkableMeshes, dashes, 25.5, -114, 72, 4.4, 'z')

  // 4 Massive Google-Style Hyperscale AI Compute Server Halls (AI TPU POD 01–04)
  const halls = [
    { id: 'ai-tpu-pod-01', name: 'AI TPU POD 01 · 1.2 GW', sub: 'GOOGLE-SCALE TPU v6 SUPERCLUSTER', cx: -26, cz: -96 },
    { id: 'ai-tpu-pod-02', name: 'AI TPU POD 02 · 1.2 GW', sub: 'LIQUID-COOLED OPTICAL FABRIC', cx: 11, cz: -96 },
    { id: 'ai-tpu-pod-03', name: 'AI TPU POD 03 · 1.2 GW', sub: 'HYPERSCALE TRAINING POD', cx: -26, cz: -130 },
    { id: 'ai-tpu-pod-04', name: 'AI TPU POD 04 · 1.2 GW', sub: 'ZERO-CARBON COMPUTE CAMPUS', cx: 11, cz: -130 },
  ]
  const pipeMats = [pool.mat.pipeBlue, pool.mat.pipeGreen, pool.mat.pipeYellow, pool.mat.pipeRed]

  for (let i = 0; i < halls.length; i++) {
    const h = halls[i]
    const w = 24
    const d = 12
    const ht = 7.2

    // Clean architectural matte-white & cool-slate ribbed warehouse hall
    addBoxMesh(group, pool, pool.mat.whiteClad, h.cx, ht * 0.5, h.cz, w, ht, d, { castShadow: true })
    addBoxMesh(group, pool, pool.mat.slateClad, h.cx, 0.7, h.cz, w + 0.3, 1.4, d + 0.3)
    addBoxMesh(group, pool, pool.mat.slateClad, h.cx, ht + 0.22, h.cz, w + 0.4, 0.44, d + 0.4)

    // Ribbed structural pilasters along front/back walls
    for (let rx = -w * 0.44; rx <= w * 0.45; rx += 3.0) {
      metalInst.add(h.cx + rx, ht * 0.5, h.cz + d * 0.5 + 0.08, 0.28, ht - 0.6, 0.22, { colorHex: 0x94a3b8 })
      metalInst.add(h.cx + rx, ht * 0.5, h.cz - d * 0.5 - 0.08, 0.28, ht - 0.6, 0.22, { colorHex: 0x94a3b8 })
    }

    // Glowing clerestory compute status strip
    coolingWins.add(h.cx, ht - 1.15, h.cz + d * 0.5 + 0.06, w * 0.88, 0.55, 0.08)
    coolingWins.add(h.cx, ht - 1.15, h.cz - d * 0.5 - 0.06, w * 0.88, 0.55, 0.08)

    // Signature Google-Style Primary-Colored Chilled-Water Pipe Manifolds (Blue, Green, Yellow, Red)
    for (let p = 0; p < 4; p++) {
      const py = 2.0 + p * 0.78
      const pMat = pipeMats[p]
      // Horizontal facade manifold headers on South & North faces
      addCylMesh(group, pool, pMat, h.cx, py, h.cz + d * 0.5 + 0.45, 0.36, w - 1.6, {
        rotZ: Math.PI * 0.5,
        lowPoly: true,
      })
      addCylMesh(group, pool, pMat, h.cx, py, h.cz - d * 0.5 - 0.45, 0.36, w - 1.6, {
        rotZ: Math.PI * 0.5,
        lowPoly: true,
      })
      // Vertical riser pipes at west end connecting up to rooftop dry-coolers
      const rx = h.cx - w * 0.5 - 0.42
      const rz = h.cz - 3.6 + p * 2.4
      addCylMesh(group, pool, pMat, rx, ht * 0.52, rz, 0.38, ht + 0.4, { lowPoly: true })
    }

    // Rooftop adiabatic HVAC dry-cooler banks (2 rows × 5 units)
    for (let ax = -8.4; ax <= 8.5; ax += 4.2) {
      metalInst.add(h.cx + ax, ht + 1.05, h.cz - 2.6, 3.1, 1.3, 2.2, { colorHex: 0x64748b })
      metalInst.add(h.cx + ax, ht + 1.05, h.cz + 2.6, 3.1, 1.3, 2.2, { colorHex: 0x64748b })
    }

    // Crisp LED fascia sign on the road-facing facade
    addLedSign(
      group,
      pool,
      disposableTextures,
      emissiveSignMats,
      h.name,
      h.sub,
      i % 2 === 0 ? '#38BDF8' : '#10B981',
      '#061222',
      9.6,
      1.65,
      h.cx,
      4.55,
      h.cz + d * 0.5 + 0.68,
      0,
    )

    pushCollider(colliders, h.id, h.cx, h.cz, w + 0.9, d + 1.1, ht + 1.8)
  }

  // Overhead chilled-water pipe bridges linking Cooling Plant (-42) to West AI Halls (-38)
  for (let p = 0; p < 4; p++) {
    addCylMesh(group, pool, pipeMats[p], -40, 5.2, -96 - 1.8 + p * 1.2, 0.34, 5.6, {
      rotZ: Math.PI * 0.5,
      lowPoly: true,
    })
    addCylMesh(group, pool, pipeMats[p], -40, 5.2, -130 - 1.8 + p * 1.2, 0.34, 5.6, {
      rotZ: Math.PI * 0.5,
      lowPoly: true,
    })
  }

  // 16-Cell Evaporative Cooling Tower Plant (x ∈ [-52, -42], z ∈ [-142, -88])
  addBoxMesh(group, pool, pool.mat.concrete, -47, 0.4, -115, 10.6, 0.8, 54)
  const fanRotors: THREE.Object3D[] = []
  const steamRings: Array<{ mesh: THREE.Mesh; baseX: number; baseZ: number; phase: number }> = []

  const colXs = [-49.6, -44.4]
  for (let row = 0; row < 8; row++) {
    const tz = -137.5 + row * 6.4
    for (let col = 0; col < 2; col++) {
      const tx = colXs[col]
      addBoxMesh(group, pool, pool.mat.slateClad, tx, 2.2, tz, 4.3, 3.6, 4.8, { castShadow: true })
      addCylMesh(group, pool, pool.mat.whiteClad, tx, 4.85, tz, 3.3, 1.8, { castShadow: true })

      // Animated rotating exhaust fan hub & blades
      const rotor = new THREE.Group()
      rotor.position.set(tx, 5.55, tz)
      rotor.userData.dynamic = true
      addBoxMesh(rotor, pool, pool.mat.darkSteel, 0, 0, 0, 2.6, 0.08, 0.36)
      addBoxMesh(rotor, pool, pool.mat.darkSteel, 0, 0, 0, 0.36, 0.08, 2.6)
      group.add(rotor)
      fanRotors.push(rotor)

      // Subtle rising steam ring on every second tower
      if ((row + col) % 2 === 0) {
        const ring = new THREE.Mesh(pool.geo.torusRing, pool.mat.steamRing)
        ring.rotation.x = Math.PI * 0.5
        ring.position.set(tx, 6.2, tz)
        ring.userData.dynamic = true
        group.add(ring)
        steamRings.push({ mesh: ring, baseX: tx, baseZ: tz, phase: (row * 0.17 + col * 0.43) % 1 })
      }
    }
  }
  pushCollider(colliders, 'ai-cooling-tower-plant', -47, -115, 10.6, 54, 6.2)

  // 400kV High-Voltage Electrical Substation & Switchyard (x ∈ [28, 39.5], z ∈ [-142, -88])
  addBoxMesh(group, pool, pool.mat.gravel, 33.8, 0.06, -115, 11.4, 0.12, 54)
  // Perimeter fence posts & rails (instanced)
  for (let fz = -142; fz <= -88; fz += 4.5) {
    metalInst.add(28.2, 1.15, fz, 0.14, 2.3, 0.14, { colorHex: 0x64748b })
    metalInst.add(39.4, 1.15, fz, 0.14, 2.3, 0.14, { colorHex: 0x64748b })
  }
  metalInst.add(28.2, 2.1, -115, 0.08, 0.1, 54, { colorHex: 0x94a3b8 })
  metalInst.add(39.4, 2.1, -115, 0.08, 0.1, 54, { colorHex: 0x94a3b8 })
  metalInst.add(33.8, 2.1, -142, 11.2, 0.1, 0.08, { colorHex: 0x94a3b8 })
  metalInst.add(33.8, 2.1, -88, 11.2, 0.1, 0.08, { colorHex: 0x94a3b8 })

  // 4 Tall Steel H-Frame Transmission Gantries + overhead aluminum busbars & ceramic insulators
  const gantryZs = [-136, -122, -108, -94]
  for (const gz of gantryZs) {
    metalInst.add(29.8, 5.2, gz, 0.42, 10.4, 0.42, { colorHex: 0x94a3b8 })
    metalInst.add(37.8, 5.2, gz, 0.42, 10.4, 0.42, { colorHex: 0x94a3b8 })
    metalInst.add(33.8, 9.4, gz, 8.6, 0.46, 0.46, { colorHex: 0xcbd5e1 })
    for (let ix = 31.2; ix <= 36.6; ix += 2.6) {
      opaqueInst.add(ix, 8.5, gz, 0.34, 1.4, 0.34, { colorHex: 0x7c2d12 })
    }
  }
  // Overhead aluminum busbar conductors connecting gantries
  for (let bx = 31.2; bx <= 36.6; bx += 2.6) {
    metalInst.add(bx, 7.85, -115, 0.12, 0.12, 43, { colorHex: 0xe2e8f0 })
  }

  // 6 Heavy Olive-Slate Step-Down Power Transformers with cooling radiator fins
  const transfZs = [-139, -129, -119, -109, -99, -91]
  for (const tz of transfZs) {
    addBoxMesh(group, pool, pool.mat.oliveTransf, 32.0, 1.75, tz, 3.2, 3.5, 2.6, { castShadow: true })
    for (let fin = -1.1; fin <= 1.2; fin += 0.55) {
      metalInst.add(30.2, 1.65, tz + fin, 0.5, 2.5, 0.16, { colorHex: 0x334155 })
    }
    opaqueInst.add(32.0, 3.9, tz - 0.6, 0.28, 1.1, 0.28, { colorHex: 0x9a3412 })
    opaqueInst.add(32.0, 3.9, tz + 0.6, 0.28, 1.1, 0.28, { colorHex: 0x9a3412 })
  }

  // 4 Backup Diesel Generator Enclosures along east edge of switchyard
  for (let g = 0; g < 4; g++) {
    const gz = -134 + g * 12.5
    opaqueInst.add(36.8, 1.45, gz, 2.8, 2.9, 5.2, { colorHex: 0xeab308 })
    metalInst.add(36.8, 3.8, gz - 1.6, 0.32, 2.1, 0.32, { colorHex: 0x475569 })
  }
  addLedSign(
    group,
    pool,
    disposableTextures,
    emissiveSignMats,
    '400kV AI SUBSTATION',
    'HIGH VOLTAGE SWITCHYARD · 1.2 GW FEED',
    '#F59E0B',
    '#1c1205',
    6.4,
    1.25,
    33.8,
    3.6,
    -87.7,
    0,
  )
  pushCollider(colliders, 'ai-400kv-substation', 33.8, -115, 11.4, 54, 10.4)

  // Campus perimeter streetlamps
  for (let lz = -144; lz <= -84; lz += 15) {
    addLampPost(lampPoles, lampGlobes, -54.5, lz, 4.0)
    addLampPost(lampPoles, lampGlobes, -7.5, lz, 4.0)
    addLampPost(lampPoles, lampGlobes, 23.0, lz, 4.0)
  }

  dashes.build(pool.geo.box, pool.mat.instancedOpaque, group)
  metalInst.build(pool.geo.box, pool.mat.instancedMetal, group, { castShadow: true })
  opaqueInst.build(pool.geo.box, pool.mat.instancedOpaque, group, { castShadow: true })
  lampPoles.build(pool.geo.box, pool.mat.instancedMetal, group)
  lampGlobes.build(pool.geo.sphere8, pool.mat.lampGlobe, group)
  coolingWins.build(pool.geo.box, pool.mat.officeWindowCool, group)

  return {
    id: 'sector-2-google-ai-campus',
    group,
    boundsSphere: computeSectorBounds(-64, 42, 0, 14, -154, -76),
    animate: (t: number, dt: number) => {
      for (let i = 0; i < fanRotors.length; i++) {
        fanRotors[i].rotation.y += dt * (4.2 + (i % 3) * 0.5)
      }
      for (let i = 0; i < steamRings.length; i++) {
        const s = steamRings[i]
        const cyc = (t * 0.32 + s.phase) % 1
        s.mesh.position.set(
          s.baseX + Math.sin(t * 0.9 + i) * 0.35 * cyc,
          5.8 + cyc * 4.2,
          s.baseZ + Math.cos(t * 0.8 + i) * 0.25 * cyc,
        )
        const sc = 1.4 + cyc * 2.2
        s.mesh.scale.set(sc, sc, 0.5)
      }
    },
  }
}

// =========================================================================
// SECTOR 3 — NORTH-EAST GIANT ISLAND: SMART MANUFACTURING & INDUSTRIAL ZONE
// =========================================================================
function buildSector3IndustrialZone(
  pool: SharedPool,
  colliders: SolidCollider[],
  walkableMeshes: THREE.Object3D[],
  disposableTextures: THREE.Texture[],
  emissiveSignMats: THREE.MeshStandardMaterial[],
): RegionalSector {
  const group = new THREE.Group()
  group.name = 'sector-3-industrial-zone'

  const dashes = new InstancedBatchBuilder()
  const opaqueInst = new InstancedBatchBuilder()
  const metalInst = new InstancedBatchBuilder()
  const solarInst = new InstancedBatchBuilder()
  const skylightInst = new InstancedBatchBuilder()
  const lampPoles = new InstancedBatchBuilder()
  const lampGlobes = new InstancedBatchBuilder()

  // Industrial Freight Road Network (100% clear of OSS core x∈[72,98], z∈[-64,-36]!)
  addRoadStrip(group, pool, walkableMeshes, dashes, 101.5, -48, 8, 5.2, 'x') // connects east edge of OSS core to x=104 spine
  addRoadStrip(group, pool, walkableMeshes, dashes, 104, -94, 96, 5.2, 'z', {
    crosswalkStart: true,
    crosswalkEnd: true,
  })
  addRoadStrip(group, pool, walkableMeshes, dashes, 136, -94, 96, 5.2, 'z')
  addRoadStrip(group, pool, walkableMeshes, dashes, 76, -106, 72, 4.6, 'z') // strictly north of z=-64 OSS core!
  addRoadStrip(group, pool, walkableMeshes, dashes, 112, -72, 74, 5.2, 'x')
  addRoadStrip(group, pool, walkableMeshes, dashes, 112, -108, 74, 5.2, 'x')
  addRoadStrip(group, pool, walkableMeshes, dashes, 112, -140, 74, 5.2, 'x')

  // 3 Large Sawtooth-Roof Automated Smart Manufacturing & Robotics Factory Plants
  const factories = [
    { id: 'ne-factory-1', name: 'ROBOTICS ASSEMBLY PLANT 01', sub: 'AUTOMATED SMART MANUFACTURING', cx: 120, cz: -54, w: 22, d: 18 },
    { id: 'ne-factory-2', name: 'PRECISION CNC & MECHATRONICS', sub: 'LIGHTS-OUT FACTORY FLOOR', cx: 89, cz: -90, w: 18, d: 18 },
    { id: 'ne-factory-3', name: 'POWER ELECTRONICS FAB 03', sub: 'SOLAR & EV INVERTER LINES', cx: 120, cz: -90, w: 22, d: 18 },
  ]

  for (const f of factories) {
    const h = 6.4
    // Main concrete & steel factory hall
    addBoxMesh(group, pool, pool.mat.concrete, f.cx, h * 0.5, f.cz, f.w, h, f.d, { castShadow: true })
    // Yellow industrial safety stripe band wrapping lower facade
    opaqueInst.add(f.cx, 1.35, f.cz + f.d * 0.5 + 0.05, f.w + 0.1, 0.45, 0.08, { colorHex: 0xeab308 })
    opaqueInst.add(f.cx, 1.35, f.cz - f.d * 0.5 - 0.05, f.w + 0.1, 0.45, 0.08, { colorHex: 0xeab308 })
    opaqueInst.add(f.cx + f.w * 0.5 + 0.05, 1.35, f.cz, 0.08, 0.45, f.d + 0.1, { colorHex: 0xeab308 })
    opaqueInst.add(f.cx - f.w * 0.5 - 0.05, 1.35, f.cz, 0.08, 0.45, f.d + 0.1, { colorHex: 0xeab308 })

    // 4 Angled North-Light Sawtooth Roof Bays with glowing glazed clerestory skylights & solar panels
    const bays = 4
    const bayD = f.d / bays
    for (let b = 0; b < bays; b++) {
      const bz = f.cz - f.d * 0.5 + (b + 0.5) * bayD
      // Angled sawtooth sloped roof deck
      opaqueInst.add(f.cx, h + 1.05, bz + 0.3, f.w - 0.4, 0.28, bayD * 0.96, {
        rx: 0.44,
        colorHex: 0x475569,
      })
      // Glowing vertical north-facing clerestory skylight
      skylightInst.add(f.cx, h + 1.1, bz - bayD * 0.42, f.w - 0.8, 1.85, 0.14)
      // Rooftop photovoltaic solar array panels along sloped roof
      for (let sx = -f.w * 0.36; sx <= f.w * 0.37; sx += 3.8) {
        solarInst.add(f.cx + sx, h + 1.28, bz + 0.35, 3.1, 0.12, bayD * 0.7, { rx: 0.44 })
      }
    }

    // 3 Roll-up truck loading dock doors on the east/south freight sides
    for (let ld = -1; ld <= 1; ld++) {
      metalInst.add(f.cx + ld * 5.2, 1.9, f.cz + f.d * 0.5 + 0.06, 3.2, 3.6, 0.12, { colorHex: 0x334155 })
      opaqueInst.add(f.cx + ld * 5.2, 3.85, f.cz + f.d * 0.5 + 0.25, 3.5, 0.22, 0.4, { colorHex: 0xeab308 })
    }

    // Twin clean stainless-steel exhaust stacks
    addCylMesh(group, pool, pool.mat.silverMetal, f.cx - f.w * 0.38, h + 3.2, f.cz - f.d * 0.36, 0.72, 6.4, {
      castShadow: true,
      lowPoly: true,
    })
    addCylMesh(group, pool, pool.mat.silverMetal, f.cx - f.w * 0.26, h + 2.6, f.cz - f.d * 0.36, 0.62, 5.2, {
      castShadow: true,
      lowPoly: true,
    })

    // LED industrial fascia sign
    addLedSign(
      group,
      pool,
      disposableTextures,
      emissiveSignMats,
      f.name,
      f.sub,
      '#F59E0B',
      '#0f172a',
      8.8,
      1.45,
      f.cx,
      4.9,
      f.cz + f.d * 0.5 + 0.16,
      0,
    )

    pushCollider(colliders, f.id, f.cx, f.cz, f.w, f.d, h + 2.2)
  }

  // Semiconductor & AI Hardware Cleanroom Fab (89, -124)
  addBoxMesh(group, pool, pool.mat.whiteClad, 89, 4.2, -124, 18.5, 8.4, 18, { castShadow: true })
  addBoxMesh(group, pool, pool.mat.cleanroomCyan, 89, 6.8, -124, 18.8, 0.75, 18.3)
  skylightInst.add(89, 5.1, -114.9, 15.5, 1.35, 0.12)
  // External stainless cryo-gas ductwork & spherical storage tanks
  for (let dx = -5; dx <= 5; dx += 3.3) {
    addCylMesh(group, pool, pool.mat.silverMetal, 89 + dx, 9.2, -124, 0.9, 15.5, {
      rotX: Math.PI * 0.5,
      lowPoly: true,
    })
  }
  for (let t = 0; t < 2; t++) {
    const tank = new THREE.Mesh(pool.geo.sphere8, pool.mat.whiteClad)
    tank.position.set(82 + t * 4.4, 2.2, -135.2)
    tank.scale.set(3.0, 3.0, 3.0)
    tank.castShadow = true
    group.add(tank)
  }
  addLedSign(
    group,
    pool,
    disposableTextures,
    emissiveSignMats,
    'AI SILICON CLEANROOM FAB',
    'ISO-CLASS 1 LITHOGRAPHY & HARDWARE PACKAGING',
    '#38BDF8',
    '#061526',
    8.6,
    1.45,
    89,
    3.1,
    -114.8,
    0,
  )
  pushCollider(colliders, 'ne-cleanroom-fab', 89, -124, 19.0, 21.5, 9.5)

  // Twin Tall Industrial Raw-Material Silos (118, -124) & (127, -124), 16m tall + elevated steel pipe rack bridge
  const siloXs = [118, 127]
  for (let si = 0; si < siloXs.length; si++) {
    const sx = siloXs[si]
    addCylMesh(group, pool, pool.mat.silverMetal, sx, 8.0, -124, 6.6, 16.0, { castShadow: true })
    const roofCone = new THREE.Mesh(pool.geo.cone8, pool.mat.steel)
    roofCone.position.set(sx, 16.9, -124)
    roofCone.scale.set(6.8, 1.9, 6.8)
    group.add(roofCone)
    opaqueInst.add(sx, 14.5, -124, 6.8, 0.35, 6.8, { colorHex: 0xeab308 })
    pushCollider(colliders, `ne-silo-${si + 1}`, sx, -124, 6.8, 6.8, 17.5)
  }
  // Elevated steel pipe-rack bridge connecting Silos (-124) south across z=-108 road to Factory 3 (-99)
  metalInst.add(122.5, 6.8, -111.5, 3.4, 0.7, 25.0, { colorHex: 0x64748b })
  addCylMesh(group, pool, pool.mat.silverMetal, 121.6, 7.5, -111.5, 0.55, 25.0, {
    rotX: Math.PI * 0.5,
    lowPoly: true,
  })
  addCylMesh(group, pool, pool.mat.pipeYellow, 123.4, 7.5, -111.5, 0.55, 25.0, {
    rotX: Math.PI * 0.5,
    lowPoly: true,
  })
  // Support bents flanking z=-108 road (zero road blockage!)
  metalInst.add(120.8, 3.4, -103.5, 0.38, 6.8, 0.38, { colorHex: 0x475569 })
  metalInst.add(124.2, 3.4, -103.5, 0.38, 6.8, 0.38, { colorHex: 0x475569 })
  metalInst.add(120.8, 3.4, -112.5, 0.38, 6.8, 0.38, { colorHex: 0x475569 })
  metalInst.add(124.2, 3.4, -112.5, 0.38, 6.8, 0.38, { colorHex: 0x475569 })

  // Container & Semi-Truck Freight Logistics Yard (x ∈ [140, 154], z ∈ [-134, -76])
  addBoxMesh(group, pool, pool.mat.concrete, 147, 0.04, -105, 14.5, 0.08, 60)
  const containerColors = [0xdc2626, 0x2563eb, 0x0d9488, 0xd97706, 0x475569, 0x059669]
  const containerStacks: Array<[number, number, number]> = [
    [144, -126, 2],
    [150, -126, 3],
    [144, -115, 2],
    [150, -115, 2],
    [144, -101, 3],
    [150, -101, 2],
    [144, -89, 2],
    [150, -89, 2],
  ]
  for (let i = 0; i < containerStacks.length; i++) {
    const [cx, cz, tiers] = containerStacks[i]
    for (let tier = 0; tier < tiers; tier++) {
      opaqueInst.add(cx, 1.3 + tier * 2.6, cz, 2.5, 2.52, 6.2, {
        colorHex: containerColors[(i * 3 + tier) % containerColors.length],
      })
    }
    pushCollider(colliders, `ne-container-stack-${i + 1}`, cx, cz, 2.7, 6.4, tiers * 2.6)
  }

  // 3 Parked Articulated Semi-Trailers at Logistics Yard
  const truckZs = [-79, -95, -132]
  for (let ti = 0; ti < truckZs.length; ti++) {
    const tz = truckZs[ti]
    // Trailer box
    opaqueInst.add(146.5, 1.9, tz, 6.8, 2.7, 2.4, { colorHex: ti === 1 ? 0xe0f2fe : 0xf8fafc })
    // Tractor cab facing west toward x=136 freight road
    opaqueInst.add(141.9, 1.55, tz, 2.1, 2.3, 2.3, { colorHex: ti === 0 ? 0xef4444 : 0x2563eb })
    metalInst.add(141.3, 2.0, tz, 0.9, 0.85, 2.34, { colorHex: 0x0f172a })
    // Wheels
    for (const wx of [141.7, 144.2, 148.8]) {
      metalInst.add(wx, 0.52, tz - 1.15, 0.95, 0.95, 0.3, { colorHex: 0x0f172a })
      metalInst.add(wx, 0.52, tz + 1.15, 0.95, 0.95, 0.3, { colorHex: 0x0f172a })
    }
    pushCollider(colliders, `ne-semi-truck-${ti + 1}`, 145.5, tz, 9.2, 2.6, 3.4)
  }

  // Twin steel crane rails along logistics yard
  metalInst.add(141.2, 0.14, -106, 0.25, 0.22, 54, { colorHex: 0x334155 })
  metalInst.add(152.8, 0.14, -106, 0.25, 0.22, 54, { colorHex: 0x334155 })

  // Animated Yellow Rail-Mounted Container Gantry Crane
  const gantryCrane = new THREE.Group()
  gantryCrane.position.set(147, 0, -106)
  gantryCrane.userData.dynamic = true
  gantryCrane.userData.audioEmitter = createOwnedSoundEmitter({
    id: 'macro-ne-gantry-crane',
    kind: 'crane',
    label: 'NE Freight Container Gantry Crane',
    x: 147,
    y: 10.5,
    z: -106,
  })
  // 4 portal legs straddling container rows
  for (const lx of [-5.8, 5.8]) {
    for (const lz of [-2.0, 2.0]) {
      addBoxMesh(gantryCrane, pool, pool.mat.safetyYellow, lx, 6.2, lz, 0.65, 12.4, 0.65, {
        castShadow: true,
      })
    }
    addBoxMesh(gantryCrane, pool, pool.mat.darkSteel, lx, 0.5, 0, 0.95, 0.9, 5.4)
  }
  // Overhead twin yellow bridge girders
  addBoxMesh(gantryCrane, pool, pool.mat.safetyYellow, 0, 12.4, -1.6, 13.6, 1.1, 0.65, {
    castShadow: true,
  })
  addBoxMesh(gantryCrane, pool, pool.mat.safetyYellow, 0, 12.4, 1.6, 13.6, 1.1, 0.65, {
    castShadow: true,
  })
  // Moving trolley + hoisted teal container
  const craneTrolley = new THREE.Group()
  craneTrolley.position.set(0, 11.4, 0)
  craneTrolley.userData.dynamic = true
  addBoxMesh(craneTrolley, pool, pool.mat.darkSteel, 0, 0.4, 0, 2.8, 0.85, 3.6)
  addBoxMesh(craneTrolley, pool, pool.mat.steel, -0.9, -1.5, 0, 0.12, 3.2, 0.12)
  addBoxMesh(craneTrolley, pool, pool.mat.steel, 0.9, -1.5, 0, 0.12, 3.2, 0.12)
  addBoxMesh(craneTrolley, pool, pool.mat.safetyYellow, 0, -3.1, 0, 2.6, 0.35, 5.8)
  gantryCrane.add(craneTrolley)
  group.add(gantryCrane)

  // Industrial road streetlamps
  for (let lz = -138; lz <= -54; lz += 18) {
    addLampPost(lampPoles, lampGlobes, 107.2, lz, 4.4)
    addLampPost(lampPoles, lampGlobes, 132.8, lz, 4.4)
  }

  dashes.build(pool.geo.box, pool.mat.instancedOpaque, group)
  opaqueInst.build(pool.geo.box, pool.mat.instancedOpaque, group, { castShadow: true })
  metalInst.build(pool.geo.box, pool.mat.instancedMetal, group, { castShadow: true })
  solarInst.build(pool.geo.box, pool.mat.solarCell, group)
  skylightInst.build(pool.geo.box, pool.mat.skylight, group)
  lampPoles.build(pool.geo.box, pool.mat.instancedMetal, group)
  lampGlobes.build(pool.geo.sphere8, pool.mat.lampGlobe, group)

  return {
    id: 'sector-3-industrial-zone',
    group,
    boundsSphere: computeSectorBounds(72, 156, 0, 19, -148, -36),
    animate: (t: number, dt: number) => {
      // Smooth gantry patrol along container stacks
      gantryCrane.position.z = -106 + Math.sin(t * 0.22) * 18
      craneTrolley.position.x = Math.sin(t * 0.55) * 3.1
      updateEmitterTransform(
        gantryCrane.userData.audioEmitter as OwnedSoundEmitter,
        147 + craneTrolley.position.x,
        10.5,
        gantryCrane.position.z,
        dt,
      )
    },
  }
}

// =========================================================================
// SECTOR 4 — EAST GIANT ISLAND: NATIONAL NATURE HABITAT RESERVE & WILDLIFE LAKE
// =========================================================================
function buildSector4NatureReserve(
  pool: SharedPool,
  colliders: SolidCollider[],
  walkableMeshes: THREE.Object3D[],
  disposableTextures: THREE.Texture[],
  emissiveSignMats: THREE.MeshStandardMaterial[],
): RegionalSector {
  const group = new THREE.Group()
  group.name = 'sector-4-nature-reserve'

  const opaqueInst = new InstancedBatchBuilder()
  const foliageInst = new InstancedBatchBuilder()
  const trunksInst = new InstancedBatchBuilder()
  const flowersInst = new InstancedBatchBuilder()
  const reedsInst = new InstancedBatchBuilder()
  const lilyInst = new InstancedBatchBuilder()
  const lampPoles = new InstancedBatchBuilder()
  const lampGlobes = new InstancedBatchBuilder()

  const lakeCX = 216
  const lakeCZ = 8
  const lakeRX = 18
  const lakeRZ = 13

  // Emerald Wildlife Lake — sandy pebble shore + clear turquoise-emerald water discs
  const shoreDisc = new THREE.Mesh(pool.geo.cyl12, pool.mat.sand)
  shoreDisc.position.set(lakeCX, 0.02, lakeCZ)
  shoreDisc.scale.set(lakeRX * 2 + 4.4, 0.04, lakeRZ * 2 + 4.4)
  group.add(shoreDisc)

  const lakeSurface = new THREE.Mesh(pool.geo.cyl12, pool.mat.waterLake)
  lakeSurface.position.set(lakeCX, 0.065, lakeCZ)
  lakeSurface.scale.set(lakeRX * 2, 0.08, lakeRZ * 2)
  group.add(lakeSurface)

  // Elevated Timber Nature Boardwalk & Scenic Lakefront Observation Pier (x = 188.2..203.8, z = 4..12)
  const pierWalk = addBoxMesh(group, pool, pool.mat.timberLight, 196.0, 0.28, 8, 15.6, 0.14, 7.6, {
    castShadow: true,
  })
  walkableMeshes.push(pierWalk)
  // Entry ramp from west meadow trail onto boardwalk (x = 186.2..188.6, strictly outside Garden)
  const pierRamp = addBoxMesh(group, pool, pool.mat.timber, 187.4, 0.16, 8, 2.4, 0.12, 6.2, {
    rotZ: 0.09,
  })
  walkableMeshes.push(pierRamp)

  // Timber pilings, side railings & warm lantern bollards along boardwalk
  for (let pi = 0; pi <= 5; pi++) {
    const px = 189.0 + pi * 2.85
    opaqueInst.add(px, 0.48, 4.35, 0.18, 1.35, 0.18, { colorHex: 0x78350f })
    opaqueInst.add(px, 0.48, 11.65, 0.18, 1.35, 0.18, { colorHex: 0x78350f })
    if (pi % 2 === 0 || pi === 5) {
      addLampPost(lampPoles, lampGlobes, px, 4.35, 1.55, 0.34)
      addLampPost(lampPoles, lampGlobes, px, 11.65, 1.55, 0.34)
    }
  }
  opaqueInst.add(196.0, 1.05, 4.35, 15.2, 0.1, 0.12, { colorHex: 0x92400e })
  opaqueInst.add(196.0, 1.05, 11.65, 15.2, 0.1, 0.12, { colorHex: 0x92400e })
  addBench(opaqueInst, 198.5, 5.4, 0, 0.35)
  addBench(opaqueInst, 198.5, 10.6, Math.PI, 0.35)

  // Nature Habitat Reserve Trail Sign at pier entrance
  addLedSign(
    group,
    pool,
    disposableTextures,
    emissiveSignMats,
    'EMERALD WILDLIFE RESERVE',
    'PROTECTED LAKE HABITAT · BOARDWALK & WATERFALL',
    '#34D399',
    '#052319',
    5.6,
    1.2,
    188.0,
    2.45,
    3.6,
    -Math.PI * 0.5,
    true,
  )
  opaqueInst.add(188.0, 1.25, 0.9, 0.22, 2.5, 0.22, { colorHex: 0x78350f })
  opaqueInst.add(188.0, 1.25, 6.3, 0.22, 2.5, 0.22, { colorHex: 0x78350f })

  // Organic Sculpted Granite Boulder Outcrop & Lakeside Cascade Waterfall (x ≈ 238..248, z = 4..14)
  const cascadeBoulderSpecs: Array<[number, number, number, number, number, number, boolean]> = [
    [245.5, 3.2, 9.0, 6.2, 4.6, 6.8, false],
    [243.0, 2.2, 5.2, 4.5, 3.4, 4.2, true],
    [243.2, 2.4, 13.0, 4.4, 3.6, 4.4, true],
    [240.5, 1.8, 6.4, 3.2, 2.6, 3.0, false],
    [240.6, 1.7, 11.8, 3.0, 2.4, 3.2, false],
    [238.4, 0.9, 5.8, 2.2, 1.6, 2.2, true],
    [238.2, 1.0, 12.2, 2.4, 1.5, 2.4, true],
  ]
  const boulderGeo = new THREE.DodecahedronGeometry(0.65, 0)
  for (let bi = 0; bi < cascadeBoulderSpecs.length; bi++) {
    const [bx, by, bz, sx, sy, sz, mossy] = cascadeBoulderSpecs[bi]
    const bMesh = new THREE.Mesh(boulderGeo, mossy ? pool.mat.mossRock : pool.mat.rock)
    bMesh.position.set(bx, by, bz)
    bMesh.scale.set(sx, sy, sz)
    bMesh.rotation.set(bi * 0.4, bi * 1.1, bi * 0.3)
    bMesh.castShadow = true
    bMesh.receiveShadow = true
    group.add(bMesh)
  }
  // 3 stepped waterfall chutes
  addBoxMesh(group, pool, pool.mat.waterPond, 241.2, 5.2, 9, 3.8, 0.32, 3.8)
  addBoxMesh(group, pool, pool.mat.waterPond, 239.4, 3.5, 9, 0.55, 3.5, 3.6)
  addBoxMesh(group, pool, pool.mat.waterPond, 238.0, 1.8, 9, 2.6, 0.35, 4.2)
  addBoxMesh(group, pool, pool.mat.waterPond, 236.8, 0.95, 9, 0.55, 1.9, 4.0)
  // Foam splash basin
  addCylMesh(group, pool, pool.mat.waterFoam, 235.8, 0.15, 9, 5.2, 0.16)
  pushCollider(colliders, 'east-waterfall-ridge', 244.5, 9, 13.5, 13.5, 8.0)

  const waterfallMist: Array<{ mesh: THREE.Mesh; phase: number; zOff: number }> = []
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(pool.geo.sphere8, pool.mat.waterFoam)
    m.userData.dynamic = true
    group.add(m)
    waterfallMist.push({ mesh: m, phase: i * 0.1, zOff: -1.8 + (i % 5) * 0.9 })
  }

  // Wetland Reed Beds & Floating Lily Pads around lake perimeter
  for (let a = 0; a < 42; a++) {
    const theta = (a / 42) * Math.PI * 2
    // Skip boardwalk entrance west side & waterfall entry east side
    const px = lakeCX + Math.cos(theta) * (lakeRX - 1.1)
    const pz = lakeCZ + Math.sin(theta) * (lakeRZ - 0.9)
    if (px < 204.8 && pz > 3.5 && pz < 12.5) continue
    if (px > 231.5 && pz > 4 && pz < 14) continue

    // Reed cluster
    for (let r = 0; r < 3; r++) {
      const rx = px + (r - 1) * 0.38
      const rz = pz + ((a + r) % 2 === 0 ? 0.25 : -0.25)
      reedsInst.add(rx, 0.65, rz, 0.08, 1.35 + (r % 2) * 0.35, 0.08, { colorHex: 0x3f7d3a })
      if (r === 1) {
        reedsInst.add(rx, 1.25, rz, 0.14, 0.32, 0.14, { colorHex: 0x713f12 })
      }
    }
    // Floating lily pads just inside shoreline
    const lx = lakeCX + Math.cos(theta) * (lakeRX - 3.4)
    const lz = lakeCZ + Math.sin(theta) * (lakeRZ - 2.6)
    lilyInst.add(lx, 0.12, lz, 0.95, 0.05, 0.95, { colorHex: 0x22c55e })
    if (a % 3 === 0) {
      flowersInst.add(lx, 0.19, lz, 0.28, 0.16, 0.28, { colorHex: a % 6 === 0 ? 0xf472b6 : 0xf8fafc })
    }
  }

  // Woodland Walking Trails (strictly within x ∈ [184, 254], z ∈ [-64, 64] & clear of Garden core!)
  const trails: Array<[number, number, number, number]> = [
    [185.6, 0, 3.2, 116], // West valley N-S scenic trail alongside Hangout Garden
    [218, -50, 68, 3.2], // North valley rim trail
    [218, 54, 68, 3.2], // South valley rim trail
    [216, -24, 60, 2.8], // North lakeside overlook trail
    [216, 36, 60, 2.8], // South lakeside overlook trail
  ]
  for (const [tx, tz, sx, sz] of trails) {
    const tr = addBoxMesh(group, pool, pool.mat.gravel, tx, 0.035, tz, sx, 0.04, sz)
    walkableMeshes.push(tr)
  }

  // Wildflower Meadow Patches (golden, lavender, crimson, white instanced tufts)
  const meadowCenters: Array<[number, number, number]> = [
    [196, -37, 8.5],
    [196, 44, 8.5],
    [242, -37, 8.5],
    [242, 44, 8.5],
    [158, 53, 8.5],
    [158, -52, 8.5],
  ]
  const flowerPalette = [0xfacc15, 0xa78bfa, 0xf43f5e, 0xf8fafc, 0xfb923c]
  for (let mc = 0; mc < meadowCenters.length; mc++) {
    const [mx, mz, rad] = meadowCenters[mc]
    for (let f = 0; f < 34; f++) {
      const ang = f * 2.39996 + mc
      const dist = Math.sqrt((f + 1) / 34) * rad
      const fx = mx + Math.cos(ang) * dist
      const fz = mz + Math.sin(ang) * dist
      flowersInst.add(fx, 0.16, fz, 0.36, 0.24, 0.36, {
        colorHex: flowerPalette[(f + mc) % flowerPalette.length],
      })
    }
  }

  // Lush National Park Woodland Groves (strictly clear of lake, boardwalk, meadows & Garden core)
  const isInsideLakeOrPath = (x: number, z: number): boolean => {
    const nx = (x - lakeCX) / (lakeRX + 5)
    const nz = (z - lakeCZ) / (lakeRZ + 5)
    if (nx * nx + nz * nz < 1.0) return true
    if (x >= 184 && x <= 206 && z >= 0 && z <= 16) return true
    if (x >= 233 && x <= 255 && z >= -1 && z <= 19) return true
    if (Math.abs(x - 185.6) < 4.2) return true
    if (Math.abs(z + 50) < 4.0 || Math.abs(z - 54) < 4.0) return true
    if (Math.abs(z + 24) < 3.6 || Math.abs(z - 36) < 3.6) return true
    return false
  }

  // Deterministic woodland placement across East Valley, North Woods, and South Park
  for (let idx = 0; idx < 96; idx++) {
    const hash1 = Math.sin(idx * 12.9898 + 1.23) * 43758.5453
    const hash2 = Math.sin(idx * 78.233 + 4.56) * 43758.5453
    const u = hash1 - Math.floor(hash1)
    const v = hash2 - Math.floor(hash2)
    let tx: number
    let tz: number
    if (idx < 64) {
      tx = 186 + u * 66
      tz = -60 + v * 120
    } else if (idx < 80) {
      tx = 138 + u * 41
      tz = -64 + v * 24 // North woods (z ∈ [-64, -40])
    } else {
      tx = 138 + u * 41
      tz = 42 + v * 22 // South park (z ∈ [42, 64])
    }
    if (isInsideLakeOrPath(tx, tz)) continue
    // Keep deer meadow cores open
    let nearMeadow = false
    for (const [mx, mz] of meadowCenters) {
      if (Math.hypot(tx - mx, tz - mz) < 8.5) {
        nearMeadow = true
        break
      }
    }
    if (nearMeadow) continue
    const style = idx % 3 === 0 ? 'pine' : idx % 3 === 1 ? 'broadleaf' : 'cypress'
    addStylizedTree(trunksInst, foliageInst, tx, tz, style, 0.95 + (idx % 4) * 0.18)
  }

  // Trailhead benches & warm lanterns
  for (const [lx, lz] of [
    [188.0, -48],
    [188.0, -12],
    [188.0, 28],
    [188.0, 52],
    [216, -48],
    [216, 52],
  ]) {
    addLampPost(lampPoles, lampGlobes, lx, lz, 2.8)
  }

  // ANIMATED LIVING WILDLIFE:
  // 1) Circling flock of 10 white seabirds/egrets with flapping V-wings at y = 14..24m
  interface BirdActor {
    root: THREE.Group
    leftWing: THREE.Mesh
    rightWing: THREE.Mesh
    centerX: number
    centerZ: number
    rx: number
    rz: number
    baseY: number
    speed: number
    phase: number
  }
  const birds: BirdActor[] = []
  for (let b = 0; b < 10; b++) {
    const root = new THREE.Group()
    root.userData.dynamic = true
    addBoxMesh(root, pool, pool.mat.birdWhite, 0, 0, 0, 0.34, 0.22, 1.05)
    const leftWing = new THREE.Mesh(pool.geo.box, pool.mat.birdWhite)
    leftWing.scale.set(1.15, 0.08, 0.42)
    leftWing.position.set(-0.62, 0.06, 0)
    const rightWing = new THREE.Mesh(pool.geo.box, pool.mat.birdWhite)
    rightWing.scale.set(1.15, 0.08, 0.42)
    rightWing.position.set(0.62, 0.06, 0)
    root.add(leftWing, rightWing)
    group.add(root)
    birds.push({
      root,
      leftWing,
      rightWing,
      centerX: lakeCX + (b % 3 - 1) * 11,
      centerZ: lakeCZ + (b % 2 === 0 ? -8 : 10),
      rx: 16 + (b % 4) * 6,
      rz: 13 + (b % 3) * 5,
      baseY: 14.5 + (b % 5) * 2.2,
      speed: 0.28 + (b % 4) * 0.05,
      phase: (b / 10) * Math.PI * 2,
    })
  }

  // 2) 6 Swimming Swans / Ducks gliding gracefully across the Emerald Wildlife Lake
  interface SwanActor {
    root: THREE.Group
    rx: number
    rz: number
    speed: number
    phase: number
  }
  const swans: SwanActor[] = []
  for (let s = 0; s < 6; s++) {
    const root = new THREE.Group()
    root.userData.dynamic = true
    addBoxMesh(root, pool, pool.mat.birdWhite, 0, 0.24, 0, 0.56, 0.34, 0.92)
    addBoxMesh(root, pool, pool.mat.birdWhite, 0, 0.62, 0.34, 0.18, 0.56, 0.18)
    addBoxMesh(root, pool, pool.mat.birdWhite, 0, 0.88, 0.44, 0.24, 0.22, 0.3)
    addBoxMesh(root, pool, pool.mat.swanBeak, 0, 0.84, 0.64, 0.12, 0.1, 0.2)
    group.add(root)
    swans.push({
      root,
      rx: 5.5 + (s % 3) * 3.0,
      rz: 4.0 + (s % 2) * 3.0,
      speed: (s % 2 === 0 ? 1 : -1) * (0.14 + s * 0.015),
      phase: (s / 6) * Math.PI * 2,
    })
  }

  // 3) 8 Woodland Deer grazing peacefully in 4 wildflower clearings with head-nodding animation
  interface DeerActor {
    neckPivot: THREE.Group
    phase: number
  }
  const deerActors: DeerActor[] = []
  const deerSpawns: Array<[number, number, number, boolean]> = [
    [194, -35, 0.4, true],
    [198, -39, 2.2, false],
    [194, 42, -0.7, true],
    [199, 46, 1.6, false],
    [240, -35, 2.8, true],
    [245, -39, 0.6, false],
    [154, 52, -1.1, true],
    [159, 55, 1.3, false],
  ]
  for (let d = 0; d < deerSpawns.length; d++) {
    const [dx, dz, rotY, hasAntlers] = deerSpawns[d]
    const deer = new THREE.Group()
    deer.position.set(dx, 0, dz)
    deer.rotation.y = rotY
    deer.userData.dynamic = true
    // Body & slender legs
    addBoxMesh(deer, pool, pool.mat.deerCoat, 0, 1.02, 0, 0.52, 0.54, 1.25, { castShadow: true })
    addBoxMesh(deer, pool, pool.mat.deerBelly, 0, 0.84, 0, 0.44, 0.16, 1.02)
    for (const lx of [-0.18, 0.18]) {
      for (const lz of [-0.46, 0.46]) {
        addBoxMesh(deer, pool, pool.mat.deerCoat, lx, 0.42, lz, 0.12, 0.84, 0.12)
      }
    }
    // Articulated grazing neck & head pivot
    const neckPivot = new THREE.Group()
    neckPivot.position.set(0, 1.18, 0.56)
    neckPivot.userData.dynamic = true
    addBoxMesh(neckPivot, pool, pool.mat.deerCoat, 0, 0.34, 0.12, 0.22, 0.68, 0.24, { rotX: 0.25 })
    addBoxMesh(neckPivot, pool, pool.mat.deerCoat, 0, 0.66, 0.34, 0.24, 0.24, 0.46)
    if (hasAntlers) {
      addBoxMesh(neckPivot, pool, pool.mat.deerAntler, -0.14, 0.94, 0.24, 0.06, 0.42, 0.06, { rotZ: 0.35 })
      addBoxMesh(neckPivot, pool, pool.mat.deerAntler, 0.14, 0.94, 0.24, 0.06, 0.42, 0.06, { rotZ: -0.35 })
    }
    deer.add(neckPivot)
    group.add(deer)
    deerActors.push({ neckPivot, phase: d * 0.9 })
  }

  opaqueInst.build(pool.geo.box, pool.mat.instancedOpaque, group, { castShadow: true })
  trunksInst.build(pool.geo.cyl8, pool.mat.instancedOpaque, group, { castShadow: true })
  foliageInst.build(pool.geo.sphere8, pool.mat.instancedFoliage, group, { castShadow: true })
  flowersInst.build(pool.geo.sphere8, pool.mat.instancedFoliage, group)
  reedsInst.build(pool.geo.cyl8, pool.mat.instancedFoliage, group)
  lilyInst.build(pool.geo.cyl8, pool.mat.instancedFoliage, group)
  lampPoles.build(pool.geo.box, pool.mat.instancedMetal, group)
  lampGlobes.build(pool.geo.sphere8, pool.mat.lampGlobe, group)

  const seabirdEmitterA = createOwnedSoundEmitter({
    id: 'macro-east-seabirds-a',
    kind: 'seabirds',
    label: 'East Reserve Soaring Egrets A',
    x: lakeCX,
    y: 16,
    z: lakeCZ,
  })
  const seabirdEmitterB = createOwnedSoundEmitter({
    id: 'macro-east-seabirds-b',
    kind: 'seabirds',
    label: 'East Reserve Soaring Egrets B',
    x: lakeCX + 11,
    y: 18,
    z: lakeCZ + 8,
  })
  const swanEmitter = createOwnedSoundEmitter({
    id: 'macro-east-swans',
    kind: 'swans',
    label: 'Emerald Lake Swimming Swans',
    x: lakeCX,
    y: 0.4,
    z: lakeCZ,
  })
  const lakeWaterfallEmitter = createOwnedSoundEmitter({
    id: 'macro-east-lake-waterfall',
    kind: 'waterfall',
    label: 'Emerald Lake Granite Waterfall',
    x: 238,
    y: 2.2,
    z: 9,
  })
  group.userData.sectorEmitters = [
    seabirdEmitterA,
    seabirdEmitterB,
    swanEmitter,
    lakeWaterfallEmitter,
  ]

  return {
    id: 'sector-4-nature-reserve',
    group,
    boundsSphere: computeSectorBounds(132, 258, 0, 28, -68, 68),
    animate: (t: number, dt: number) => {
      // Soaring seabirds / egrets with flapping wings
      for (let i = 0; i < birds.length; i++) {
        const b = birds[i]
        const ang = t * b.speed + b.phase
        const x = b.centerX + Math.cos(ang) * b.rx
        const z = b.centerZ + Math.sin(ang) * b.rz
        const dx = -Math.sin(ang) * b.rx
        const dz = Math.cos(ang) * b.rz
        b.root.position.set(x, b.baseY + Math.sin(t * 1.4 + b.phase) * 1.1, z)
        b.root.rotation.y = Math.atan2(dx, dz)
        const flap = Math.sin(t * 6.8 + b.phase * 2.3) * 0.48
        b.leftWing.rotation.z = flap
        b.rightWing.rotation.z = -flap
      }
      if (birds[0]) {
        updateEmitterTransform(
          seabirdEmitterA,
          birds[0].root.position.x,
          birds[0].root.position.y,
          birds[0].root.position.z,
          dt,
        )
      }
      if (birds[5]) {
        updateEmitterTransform(
          seabirdEmitterB,
          birds[5].root.position.x,
          birds[5].root.position.y,
          birds[5].root.position.z,
          dt,
        )
      }

      // Swimming swans gliding on the Emerald Lake
      for (let i = 0; i < swans.length; i++) {
        const s = swans[i]
        const ang = t * s.speed + s.phase
        const x = lakeCX + Math.cos(ang) * s.rx
        const z = lakeCZ + Math.sin(ang) * s.rz
        const dx = -Math.sin(ang) * s.rx * Math.sign(s.speed)
        const dz = Math.cos(ang) * s.rz * Math.sign(s.speed)
        s.root.position.set(x, 0.06 + Math.sin(t * 2.2 + i) * 0.03, z)
        s.root.rotation.y = Math.atan2(dx, dz)
      }
      if (swans[0]) {
        updateEmitterTransform(
          swanEmitter,
          swans[0].root.position.x,
          0.35,
          swans[0].root.position.z,
          dt,
        )
      }

      // Grazing deer gentle head nodding
      for (let i = 0; i < deerActors.length; i++) {
        const d = deerActors[i]
        const wave = Math.sin(t * 0.75 + d.phase)
        d.neckPivot.rotation.x = wave > 0.15 ? 0.95 + Math.sin(t * 3.8 + d.phase) * 0.1 : 0.15
      }

      // Waterfall mist droplets
      for (let i = 0; i < waterfallMist.length; i++) {
        const m = waterfallMist[i]
        const cyc = (t * 0.7 + m.phase) % 1
        m.mesh.position.set(
          236.0 - cyc * 1.4,
          0.35 + Math.sin(cyc * Math.PI) * 1.35,
          9 + m.zOff,
        )
        const sc = 0.25 + cyc * 0.45
        m.mesh.scale.set(sc, sc, sc)
      }
    },
  }
}

// =========================================================================
// SECTOR 5 — SOUTH-WEST GIANT ISLAND: UNIVERSITY TOWN SHOPS & COASTAL PARK
// =========================================================================
function buildSector5SWUniversityTown(
  pool: SharedPool,
  builder: MicroVoxelBuilder,
  colliders: SolidCollider[],
  walkableMeshes: THREE.Object3D[],
  disposableTextures: THREE.Texture[],
  emissiveSignMats: THREE.MeshStandardMaterial[],
): RegionalSector {
  const group = new THREE.Group()
  group.name = 'sector-5-sw-university-town'

  const dashes = new InstancedBatchBuilder()
  const opaqueInst = new InstancedBatchBuilder()
  const shopWin = new InstancedBatchBuilder()
  const warmWin = new InstancedBatchBuilder()
  const trunksInst = new InstancedBatchBuilder()
  const foliageInst = new InstancedBatchBuilder()
  const flowersInst = new InstancedBatchBuilder()
  const lampPoles = new InstancedBatchBuilder()
  const lampGlobes = new InstancedBatchBuilder()

  // Town Avenue Grid connecting straight from Niro Village (x <= -190, 100% clear of Niro core!)
  addRoadStrip(group, pool, walkableMeshes, dashes, -224, 111.6, 68, 5.2, 'x', {
    crosswalkStart: true,
    crosswalkEnd: true,
  })
  addRoadStrip(group, pool, walkableMeshes, dashes, -224, 146, 68, 5.2, 'x')
  addRoadStrip(group, pool, walkableMeshes, dashes, -212, 147, 78, 5.2, 'z')
  addRoadStrip(group, pool, walkableMeshes, dashes, -244, 129, 42, 4.8, 'z')

  // 6 Warm Mediterranean Brick/Terracotta University Town Residential & Shop Blocks
  const townBlocks = [
    { id: 'sw-bookshop', name: 'CAMPUS BOOKSHOP', sub: 'TEXTBOOKS · STATIONERY', cx: -228, cz: 122.5, w: 14, d: 8.4, h: 9.2, wallHex: 0xf4e4cf, awningHex: 0x059669, accent: '#34D399', face: 'N' as const },
    { id: 'sw-espresso', name: 'ESPRESSO CORNER', sub: 'STUDY CAFE & TERRACE', cx: -228, cz: 136.5, w: 14, d: 8.4, h: 8.6, wallHex: 0xe7b97c, awningHex: 0xc2410c, accent: '#F97316', face: 'S' as const, patio: true },
    { id: 'sw-print', name: 'COPY & PRINT LAB', sub: 'THESIS BINDING · 3D PRINT', cx: -253, cz: 122.5, w: 10, d: 8.4, h: 8.2, wallHex: 0xede0d4, awningHex: 0x2563eb, accent: '#38BDF8', face: 'N' as const },
    { id: 'sw-bakery', name: 'ARTISAN BAKERY', sub: 'WARM PASTRIES & SOURDOUGH', cx: -253, cz: 136.5, w: 10, d: 8.4, h: 9.0, wallHex: 0xf2d0b6, awningHex: 0x9f1239, accent: '#FB7185', face: 'S' as const },
    { id: 'sw-res-a', name: 'STUDENT RESIDENCE A', sub: 'MEDITERRANEAN HALLS', cx: -200, cz: 129, w: 11, d: 18, h: 11.4, wallHex: 0xe6ccb2, awningHex: 0xb45309, accent: '#F59E0B', face: 'W' as const },
    { id: 'sw-res-b', name: 'STUDENT RESIDENCE B', sub: 'COASTAL COURTYARD DORMS', cx: -200, cz: 166, w: 11, d: 18, h: 10.8, wallHex: 0xf4e4cf, awningHex: 0x0f766e, accent: '#2DD4BF', face: 'W' as const },
  ]

  for (const b of townBlocks) {
    opaqueInst.add(b.cx, b.h * 0.5, b.cz, b.w, b.h, b.d, { colorHex: b.wallHex })
    // Terracotta pitched roof cap
    opaqueInst.add(b.cx, b.h + 0.5, b.cz, b.w + 0.7, 1.0, b.d + 0.7, { colorHex: 0xc2410c })
    opaqueInst.add(b.cx, b.h + 1.25, b.cz, b.w * 0.72, 0.75, b.d * 0.72, { colorHex: 0x9a3412 })

    if (b.face === 'N' || b.face === 'S') {
      const dir = b.face === 'S' ? 1 : -1
      const fz = b.cz + dir * (b.d * 0.5 + 0.06)
      const rotY = b.face === 'S' ? 0 : Math.PI
      shopWin.add(b.cx, 1.5, fz, b.w * 0.72, 2.2, 0.1)
      for (let fy = 4.5; fy < b.h - 1.0; fy += 2.6) {
        for (let wx = -b.w * 0.3; wx <= b.w * 0.31; wx += 3.2) {
          warmWin.add(b.cx + wx, fy, fz, 1.5, 1.3, 0.1)
          warmWin.add(b.cx + wx, fy, b.cz - dir * (b.d * 0.5 + 0.06), 1.5, 1.3, 0.1)
        }
      }
      opaqueInst.add(b.cx, 2.95, b.cz + dir * (b.d * 0.5 + 0.6), b.w * 0.78, 0.16, 1.25, {
        rx: dir * 0.25,
        colorHex: b.awningHex,
      })
      addLedSign(
        group,
        pool,
        disposableTextures,
        emissiveSignMats,
        b.name,
        b.sub,
        b.accent,
        '#140d07',
        b.w * 0.68,
        0.92,
        b.cx,
        3.55,
        b.cz + dir * (b.d * 0.5 + 0.14),
        rotY,
      )
      if (b.patio) {
        addCafePatioVoxels(builder, b.cx, b.cz + b.d * 0.5 + 2.2, b.awningHex, 3, 2.8)
      }
    } else {
      // West-facing residences overlooking x=-212 avenue & coastal park
      const fx = b.cx - b.w * 0.5 - 0.06
      shopWin.add(fx, 1.5, b.cz, 0.1, 2.2, b.d * 0.65)
      for (let fy = 4.6; fy < b.h - 1.0; fy += 2.6) {
        for (let wz = -b.d * 0.34; wz <= b.d * 0.35; wz += 3.6) {
          warmWin.add(fx, fy, b.cz + wz, 0.1, 1.35, 1.6)
          warmWin.add(b.cx + b.w * 0.5 + 0.06, fy, b.cz + wz, 0.1, 1.35, 1.6)
          // Terracotta balcony ledge
          opaqueInst.add(fx - 0.32, fy - 0.85, b.cz + wz, 0.65, 0.16, 2.2, { colorHex: 0x9a3412 })
        }
      }
      addLedSign(
        group,
        pool,
        disposableTextures,
        emissiveSignMats,
        b.name,
        b.sub,
        b.accent,
        '#140d07',
        7.8,
        1.05,
        b.cx - b.w * 0.5 - 0.14,
        3.55,
        b.cz,
        -Math.PI * 0.5,
      )
    }

    pushCollider(colliders, b.id, b.cx, b.cz, b.w, b.d, b.h + 1.2)
  }

  // Mediterranean Coastal Botanical Park (x ∈ [-256, -218], z ∈ [151, 188])
  const coastalLawn = addBoxMesh(group, pool, pool.mat.lawn, -237, 0.02, 169.5, 38, 0.04, 37)
  walkableMeshes.push(coastalLawn)
  const pathA = addBoxMesh(group, pool, pool.mat.gravel, -237, 0.045, 169.5, 37, 0.03, 2.6)
  const pathB = addBoxMesh(group, pool, pool.mat.gravel, -237, 0.045, 169.5, 2.6, 0.03, 36)
  walkableMeshes.push(pathA, pathB)

  // Circular Stone Gazebo at (-237, 169.5) — walkable open stone terrace
  const gazeboBase = addCylMesh(group, pool, pool.mat.marble, -237, 0.16, 169.5, 8.6, 0.32)
  walkableMeshes.push(gazeboBase)
  for (let c = 0; c < 8; c++) {
    const ang = (c / 8) * Math.PI * 2
    addCylMesh(
      group,
      pool,
      pool.mat.marble,
      -237 + Math.cos(ang) * 3.6,
      1.9,
      169.5 + Math.sin(ang) * 3.6,
      0.34,
      3.4,
      { lowPoly: true, castShadow: true },
    )
  }
  const gazeboDome = new THREE.Mesh(pool.geo.cone8, pool.mat.terracotta)
  gazeboDome.position.set(-237, 4.45, 169.5)
  gazeboDome.scale.set(8.8, 1.9, 8.8)
  gazeboDome.castShadow = true
  group.add(gazeboDome)

  // Cypress-lined avenues, flowering lavender beds, benches & warm park lamps
  for (let i = 0; i < 6; i++) {
    const off = -14 + i * 5.6
    if (Math.abs(off) > 4.5) {
      addStylizedTree(trunksInst, foliageInst, -237 + off, 166.2, 'cypress', 1.0)
      addStylizedTree(trunksInst, foliageInst, -237 + off, 172.8, 'cypress', 1.0)
      addStylizedTree(trunksInst, foliageInst, -240.2, 169.5 + off, 'cypress', 0.95)
      addStylizedTree(trunksInst, foliageInst, -233.8, 169.5 + off, 'cypress', 0.95)
    }
  }
  // Flowering lavender beds in the 4 park quadrants
  for (const [qx, qz] of [
    [-248, 159],
    [-226, 159],
    [-248, 180],
    [-226, 180],
  ]) {
    for (let f = 0; f < 16; f++) {
      const fx = qx + ((f % 4) - 1.5) * 1.4
      const fz = qz + (Math.floor(f / 4) - 1.5) * 1.4
      flowersInst.add(fx, 0.24, fz, 0.72, 0.38, 0.72, {
        colorHex: f % 2 === 0 ? 0xa78bfa : 0xc084fc,
      })
    }
    addBench(opaqueInst, qx, qz + 4.2, 0)
    addLampPost(lampPoles, lampGlobes, qx + 4.0, qz, 3.3)
  }

  for (let lz = 115; lz <= 180; lz += 16) {
    addLampPost(lampPoles, lampGlobes, -208.8, lz, 3.6)
  }

  dashes.build(pool.geo.box, pool.mat.instancedOpaque, group)
  opaqueInst.build(pool.geo.box, pool.mat.instancedOpaque, group, { castShadow: true })
  shopWin.build(pool.geo.box, pool.mat.shopWindow, group)
  warmWin.build(pool.geo.box, pool.mat.officeWindowWarm, group)
  trunksInst.build(pool.geo.cyl8, pool.mat.instancedOpaque, group, { castShadow: true })
  foliageInst.build(pool.geo.sphere8, pool.mat.instancedFoliage, group, { castShadow: true })
  flowersInst.build(pool.geo.sphere8, pool.mat.instancedFoliage, group)
  lampPoles.build(pool.geo.box, pool.mat.instancedMetal, group)
  lampGlobes.build(pool.geo.sphere8, pool.mat.lampGlobe, group)

  return {
    id: 'sector-5-sw-university-town',
    group,
    boundsSphere: computeSectorBounds(-262, -189, 0, 15, 104, 192),
  }
}

// =========================================================================
// SECTOR 6 — SOUTH-EAST GIANT ISLAND: BIOTECH TOWERS, HARBOR & HEALING PARK
// =========================================================================
function buildSector6SEBiotechPark(
  pool: SharedPool,
  colliders: SolidCollider[],
  walkableMeshes: THREE.Object3D[],
  disposableTextures: THREE.Texture[],
  emissiveSignMats: THREE.MeshStandardMaterial[],
): RegionalSector {
  const group = new THREE.Group()
  group.name = 'sector-6-se-biotech-park'

  const dashes = new InstancedBatchBuilder()
  const opaqueInst = new InstancedBatchBuilder()
  const metalInst = new InstancedBatchBuilder()
  const labWin = new InstancedBatchBuilder()
  const solarInst = new InstancedBatchBuilder()
  const trunksInst = new InstancedBatchBuilder()
  const foliageInst = new InstancedBatchBuilder()
  const flowersInst = new InstancedBatchBuilder()
  const lampPoles = new InstancedBatchBuilder()
  const lampGlobes = new InstancedBatchBuilder()
  const beacons = new InstancedBatchBuilder()

  // Biotech Connecting Roads & Waterfront Promenade (100% clear of Medical/FenTec core x∈[-42,36], z∈[100.8,154.8])
  addRoadStrip(group, pool, walkableMeshes, dashes, 60, 111.6, 48, 5.2, 'x', {
    crosswalkStart: true,
    crosswalkEnd: true,
  })
  addRoadStrip(group, pool, walkableMeshes, dashes, 42, 134, 48, 4.8, 'z')
  addRoadStrip(group, pool, walkableMeshes, dashes, 64, 134, 48, 4.8, 'z')
  addRoadStrip(group, pool, walkableMeshes, dashes, 24, 157, 114, 4.6, 'x')

  // 3 Sleek Biotech & Life-Sciences Glass Office Towers (15m–24m tall)
  const bioTowers = [
    { id: 'se-biotech-1', name: 'GENOMICS & LIFE SCIENCES', sub: 'BIOTECH RESEARCH TOWER', cx: 53, cz: 124, w: 11, d: 10, h: 24 },
    { id: 'se-biotech-2', name: 'BIOTECH R&D LABS', sub: 'CLINICAL DIAGNOSTICS HQ', cx: 75, cz: 124, w: 11, d: 10, h: 19 },
    { id: 'se-biotech-3', name: 'MEDTECH INNOVATION', sub: 'AI HEALTHCARE INCUBATOR', cx: 53, cz: 144, w: 11, d: 10, h: 15 },
  ]

  for (const bt of bioTowers) {
    // Sleek white-framed teal glass tower
    addBoxMesh(group, pool, pool.mat.glassBiotech, bt.cx, bt.h * 0.5, bt.cz, bt.w, bt.h, bt.d, {
      castShadow: true,
    })
    // Crisp white horizontal architectural floor slabs & sunshades
    for (let fy = 3.2; fy < bt.h; fy += 3.0) {
      opaqueInst.add(bt.cx, fy, bt.cz, bt.w + 0.55, 0.34, bt.d + 0.55, { colorHex: 0xf1f5f9 })
      // Glowing cyan-white research lab ribbons
      labWin.add(bt.cx, fy - 1.35, bt.cz + bt.d * 0.5 + 0.06, bt.w * 0.84, 1.05, 0.08)
      labWin.add(bt.cx, fy - 1.35, bt.cz - bt.d * 0.5 - 0.06, bt.w * 0.84, 1.05, 0.08)
      labWin.add(bt.cx + bt.w * 0.5 + 0.06, fy - 1.35, bt.cz, 0.08, 1.05, bt.d * 0.82)
      labWin.add(bt.cx - bt.w * 0.5 - 0.06, fy - 1.35, bt.cz, 0.08, 1.05, bt.d * 0.82)
    }
    // Rooftop mechanical crown & aviation beacon
    addBoxMesh(group, pool, pool.mat.whiteClad, bt.cx, bt.h + 1.0, bt.cz, bt.w * 0.52, 2.0, bt.d * 0.52)
    beacons.add(bt.cx + bt.w * 0.28, bt.h + 2.25, bt.cz + bt.d * 0.28, 0.28, 0.28, 0.28)

    addLedSign(
      group,
      pool,
      disposableTextures,
      emissiveSignMats,
      bt.name,
      bt.sub,
      '#2DD4BF',
      '#042022',
      7.4,
      1.25,
      bt.cx,
      3.8,
      bt.cz + bt.d * 0.5 + 0.34,
      0,
    )
    pushCollider(colliders, bt.id, bt.cx, bt.cz, bt.w + 0.5, bt.d + 0.5, bt.h + 2.0)
  }

  // Clean-Tech Harbor Warehouse (75, 144)
  addBoxMesh(group, pool, pool.mat.whiteClad, 75, 3.6, 144, 12.5, 7.2, 10.5, { castShadow: true })
  addBoxMesh(group, pool, pool.mat.slateClad, 75, 7.35, 144, 12.9, 0.35, 10.9)
  for (let sx = -4; sx <= 4; sx += 4) {
    solarInst.add(75 + sx, 7.65, 144, 3.2, 0.14, 7.2, { rx: 0.15 })
  }
  for (let ld = -1; ld <= 1; ld += 2) {
    metalInst.add(68.7, 1.85, 144 + ld * 2.4, 0.14, 3.4, 2.8, { colorHex: 0x334155 })
  }
  addLedSign(
    group,
    pool,
    disposableTextures,
    emissiveSignMats,
    'CLEAN-TECH HARBOR',
    'COLD-CHAIN MEDICAL LOGISTICS',
    '#06B6D4',
    '#071a26',
    7.6,
    1.25,
    75,
    5.4,
    149.4,
    0,
  )
  pushCollider(colliders, 'se-harbor-warehouse', 75, 144, 12.5, 10.5, 7.6)

  // Waterfront Healing Park (x ∈ [-32, 68], z ∈ [160, 200])
  const healingLawn = addBoxMesh(group, pool, pool.mat.lawn, 18, 0.02, 180, 100, 0.04, 40)
  walkableMeshes.push(healingLawn)

  // Sweeping curved promenade walkways arching across the Waterfront Healing Park
  const curveSteps = 22
  for (let s = 0; s < curveSteps; s++) {
    const u = s / (curveSteps - 1)
    const px = -29 + u * 94
    const pzNorth = 171 - Math.sin(u * Math.PI) * 6.5
    const pzSouth = 189 + Math.sin(u * Math.PI) * 6.5
    const segN = addBoxMesh(group, pool, pool.mat.gravel, px, 0.048, pzNorth, 5.2, 0.03, 2.6)
    const segS = addBoxMesh(group, pool, pool.mat.gravel, px, 0.048, pzSouth, 5.2, 0.03, 2.6)
    walkableMeshes.push(segN, segS)
  }
  // Cross paths linking north & south curves
  walkableMeshes.push(
    addBoxMesh(group, pool, pool.mat.gravel, -14, 0.048, 180, 2.6, 0.03, 34),
    addBoxMesh(group, pool, pool.mat.gravel, 50, 0.048, 180, 2.6, 0.03, 34),
  )

  // Tranquil Reflection Pool (cx = 18, cz = 180, 28m × 10m) with stone coping & stepping stones
  addBoxMesh(group, pool, pool.mat.marble, 18, 0.09, 180, 28.8, 0.18, 10.8)
  addBoxMesh(group, pool, pool.mat.waterPond, 18, 0.15, 180, 27.6, 0.12, 9.6)
  for (let st = -10; st <= 10; st += 4) {
    opaqueInst.add(18 + st, 0.22, 180, 1.3, 0.08, 1.3, { colorHex: 0xe2e8f0 })
  }

  // 3 Timber Shade Pergolas
  const pergolas: Array<[number, number]> = [
    [-14, 174],
    [18, 167],
    [50, 176],
  ]
  for (const [px, pz] of pergolas) {
    for (const dx of [-3.4, 3.4]) {
      for (const dz of [-2.0, 2.0]) {
        opaqueInst.add(px + dx, 1.65, pz + dz, 0.24, 3.3, 0.24, { colorHex: 0x78350f })
      }
    }
    for (let beam = -3.4; beam <= 3.5; beam += 0.95) {
      opaqueInst.add(px + beam, 3.35, pz, 0.18, 0.16, 4.6, { colorHex: 0x92400e })
    }
    addBench(opaqueInst, px - 1.4, pz, 0)
    addBench(opaqueInst, px + 1.4, pz, 0)
  }

  // Healing herb & flowerbeds, coastal trees & warm bollard lights
  const healColors = [0x34d399, 0x38bdf8, 0xf472b6, 0xfde047, 0xa78bfa]
  for (let b = 0; b < 6; b++) {
    const bx = -22 + b * 16
    for (let f = 0; f < 10; f++) {
      flowersInst.add(bx + ((f % 5) - 2) * 1.1, 0.2, 194 + (f >= 5 ? 1.4 : -1.4), 0.55, 0.3, 0.55, {
        colorHex: healColors[(b + f) % healColors.length],
      })
    }
    addLampPost(lampPoles, lampGlobes, bx, 164, 1.6)
    addLampPost(lampPoles, lampGlobes, bx, 196, 1.6)
  }

  for (const [tx, tz] of [
    [-28, 166],
    [-26, 192],
    [-4, 164],
    [-4, 195],
    [38, 164],
    [38, 195],
    [62, 166],
    [62, 193],
  ]) {
    addStylizedTree(trunksInst, foliageInst, tx, tz, 'park', 1.1)
  }

  addLedSign(
    group,
    pool,
    disposableTextures,
    emissiveSignMats,
    'WATERFRONT HEALING PARK',
    'REFLECTION POOL · SHADE PERGOLAS & PROMENADE',
    '#14B8A6',
    '#052024',
    6.0,
    1.15,
    18,
    2.35,
    160.8,
    Math.PI,
    true,
  )
  opaqueInst.add(15.1, 1.2, 160.8, 0.2, 2.4, 0.2, { colorHex: 0x334155 })
  opaqueInst.add(20.9, 1.2, 160.8, 0.2, 2.4, 0.2, { colorHex: 0x334155 })

  dashes.build(pool.geo.box, pool.mat.instancedOpaque, group)
  opaqueInst.build(pool.geo.box, pool.mat.instancedOpaque, group, { castShadow: true })
  metalInst.build(pool.geo.box, pool.mat.instancedMetal, group)
  labWin.build(pool.geo.box, pool.mat.biotechLabWindow, group)
  solarInst.build(pool.geo.box, pool.mat.solarCell, group)
  trunksInst.build(pool.geo.cyl8, pool.mat.instancedOpaque, group, { castShadow: true })
  foliageInst.build(pool.geo.sphere8, pool.mat.instancedFoliage, group, { castShadow: true })
  flowersInst.build(pool.geo.sphere8, pool.mat.instancedFoliage, group)
  lampPoles.build(pool.geo.box, pool.mat.instancedMetal, group)
  lampGlobes.build(pool.geo.sphere8, pool.mat.lampGlobe, group)
  beacons.build(pool.geo.sphere8, pool.mat.beaconRed, group)

  return {
    id: 'sector-6-se-biotech-park',
    group,
    boundsSphere: computeSectorBounds(-38, 86, 0, 28, 104, 206),
  }
}

// =========================================================================
// SECTOR 7 — 12 INTERACTIVE 3D OVERHEAD HIGHWAY BRIDGE TRAVEL PORTALS
// =========================================================================
function buildSector7BridgePortals(
  pool: SharedPool,
  portalHitMeshes: THREE.Object3D[],
  disposableTextures: THREE.Texture[],
  emissiveSignMats: THREE.MeshStandardMaterial[],
): RegionalSector {
  const group = new THREE.Group()
  group.name = 'sector-7-bridge-portals'

  const accentBarMats: THREE.MeshStandardMaterial[] = []
  const chevronMeshes: Array<{ mesh: THREE.Mesh; stepIndex: number }> = []

  const buildOnePortal = (portal: BridgeTravelPortal) => {
    const [gx, gz] = portal.gantryPos
    const gy = getSurfaceHeight(gx, gz)
    const isXTravel = portal.axis === 'x'
    const rotY = isXTravel ? Math.PI * 0.5 : 0

    // Local gantry assembly oriented so +Z is road axis when rotY=0 (and +X when rotY=PI/2)
    const gantry = new THREE.Group()
    gantry.position.set(gx, gy, gz)
    gantry.rotation.y = rotY

    const spanHalf = 4.8 // Total width = 9.6m (zero road blockage!)
    const pillarH = 5.45
    const clearanceY = 4.95 // Bottom of crossbar at 4.65m (> 4.6m clearance)

    // Twin dark-slate steel pillars + concrete base pedestals straddling the roadway
    for (const side of [-1, 1]) {
      addBoxMesh(gantry, pool, pool.mat.concrete, side * spanHalf, 0.28, 0, 1.05, 0.56, 1.05)
      addBoxMesh(gantry, pool, pool.mat.darkSteel, side * spanHalf, pillarH * 0.5, 0, 0.56, pillarH, 0.56, {
        castShadow: true,
      })
      // Subtle structural diagonal knee brace
      addBoxMesh(gantry, pool, pool.mat.steel, side * (spanHalf - 0.65), clearanceY - 0.55, 0, 1.25, 0.18, 0.22, {
        rotZ: side * 0.68,
      })
    }

    // Overhead twin steel truss crossbars
    addBoxMesh(gantry, pool, pool.mat.darkSteel, 0, clearanceY, 0, spanHalf * 2 + 0.8, 0.44, 0.54, {
      castShadow: true,
    })
    addBoxMesh(gantry, pool, pool.mat.steel, 0, clearanceY + 1.9, 0, 7.8, 0.22, 0.36)

    // Dark metallic backing housing for double-sided LED signboard
    addBoxMesh(gantry, pool, pool.mat.darkSteel, 0, clearanceY + 0.96, 0, 7.65, 1.88, 0.24, {
      castShadow: true,
    })

    // Crisp glowing double-sided LED signboard
    const tex = createLedSignTexture(portal.destTitle, portal.destSubtitle, portal.accentHex, '#061322')
    disposableTextures.push(tex)
    const signMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.65,
      roughness: 0.3,
      metalness: 0.12,
    })
    emissiveSignMats.push(signMat)

    const signFront = new THREE.Mesh(pool.geo.plane, signMat)
    signFront.position.set(0, clearanceY + 0.96, 0.15)
    signFront.scale.set(7.4, 1.72, 1)
    signFront.userData.bridgePortalId = portal.id
    gantry.add(signFront)

    const signBack = new THREE.Mesh(pool.geo.plane, signMat)
    signBack.position.set(0, clearanceY + 0.96, -0.15)
    signBack.rotation.y = Math.PI
    signBack.scale.set(7.4, 1.72, 1)
    signBack.userData.bridgePortalId = portal.id
    gantry.add(signBack)

    // Glowing top accent beacon bar
    const accentColor = new THREE.Color(portal.accentHex)
    const accentMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.15,
    })
    accentBarMats.push(accentMat)
    addBoxMesh(gantry, pool, accentMat, 0, clearanceY + 2.08, 0, 7.6, 0.24, 0.38)

    // Invisible generous click-hit box around the overhead signboard
    const hitBox = new THREE.Mesh(pool.geo.box, pool.mat.invisibleHit)
    hitBox.position.set(0, clearanceY + 0.96, 0)
    hitBox.scale.set(8.8, 2.8, 2.2)
    hitBox.userData.bridgePortalId = portal.id
    gantry.add(hitBox)

    portalHitMeshes.push(signFront, signBack, hitBox)
    group.add(gantry)

    // 3 Glowing Emerald/Cyan Express Transit Chevron Strips along the road deck leading onto the bridge
    const dirX = Math.sign(portal.toPos[0] - portal.fromPos[0])
    const dirZ = Math.sign(portal.toPos[1] - portal.fromPos[1])
    for (let step = 0; step < 3; step++) {
      const dist = -3.4 + step * 2.6
      const cx = isXTravel ? gx + dirX * dist : gx
      const cz = isXTravel ? gz : gz + dirZ * dist
      const cy = getSurfaceHeight(cx, cz) + 0.065

      const chev = new THREE.Group()
      chev.position.set(cx, cy, cz)
      // Orient chevron arrow pointing toward destination
      const yaw = isXTravel ? (dirX >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5) : dirZ >= 0 ? 0 : Math.PI
      chev.rotation.y = yaw
      chev.userData.dynamic = true

      const leftArm = new THREE.Mesh(pool.geo.box, pool.mat.chevronGlow)
      leftArm.position.set(-0.85, 0, -0.35)
      leftArm.rotation.y = -0.52
      leftArm.scale.set(2.05, 0.03, 0.34)
      leftArm.userData.dynamic = true
      const rightArm = new THREE.Mesh(pool.geo.box, pool.mat.chevronGlow)
      rightArm.position.set(0.85, 0, -0.35)
      rightArm.rotation.y = 0.52
      rightArm.scale.set(2.05, 0.03, 0.34)
      rightArm.userData.dynamic = true
      chev.add(leftArm, rightArm)
      group.add(chev)
      chevronMeshes.push({ mesh: leftArm, stepIndex: step }, { mesh: rightArm, stepIndex: step })
    }
  }

  for (let i = 0; i < BRIDGE_TRAVEL_PORTALS.length; i++) {
    buildOnePortal(BRIDGE_TRAVEL_PORTALS[i])
  }

  return {
    id: 'sector-7-bridge-portals',
    group,
    boundsSphere: computeSectorBounds(-170, 140, 0, 12, -60, 125),
    animate: (t: number, _dt: number, nightFactor: number) => {
      const pulse = 0.84 + 0.16 * Math.sin(t * 2.8)
      const intensity = (0.65 + nightFactor * 1.55) * pulse
      for (let i = 0; i < accentBarMats.length; i++) {
        accentBarMats[i].emissiveIntensity = intensity
      }
      // Subtle animated wave scale along the 3 road approach chevrons
      for (let i = 0; i < chevronMeshes.length; i++) {
        const c = chevronMeshes[i]
        const wave = 0.88 + 0.16 * Math.sin(t * 4.2 - c.stepIndex * 1.25)
        c.mesh.scale.set(2.05 * wave, 0.03, 0.34)
      }
    },
  }
}

// =========================================================================
// MAIN EXPORT — BUILD ALL 6 MACRO-CITY & NATURE DISTRICTS + 12 BRIDGE PORTALS
// =========================================================================
export function buildMacroCityAndNatureZones(builder: MicroVoxelBuilder): MacroCityZonesResult {
  const rootGroup = new THREE.Group()
  rootGroup.name = 'soualaisland-macro-city-zones'

  const colliders: SolidCollider[] = []
  const walkableMeshes: THREE.Object3D[] = []
  const portalHitMeshes: THREE.Object3D[] = []
  const disposableTextures: THREE.Texture[] = []
  const emissiveSignMats: THREE.MeshStandardMaterial[] = []

  const sharedMats = createSharedMaterials()

  const sectors: RegionalSector[] = [
    buildSector1WestCBD(
      createSectorPool(sharedMats),
      builder,
      colliders,
      walkableMeshes,
      disposableTextures,
      emissiveSignMats,
    ),
    buildSector2GoogleAICampus(
      createSectorPool(sharedMats),
      colliders,
      walkableMeshes,
      disposableTextures,
      emissiveSignMats,
    ),
    buildSector3IndustrialZone(
      createSectorPool(sharedMats),
      colliders,
      walkableMeshes,
      disposableTextures,
      emissiveSignMats,
    ),
    buildSector4NatureReserve(
      createSectorPool(sharedMats),
      colliders,
      walkableMeshes,
      disposableTextures,
      emissiveSignMats,
    ),
    buildSector5SWUniversityTown(
      createSectorPool(sharedMats),
      builder,
      colliders,
      walkableMeshes,
      disposableTextures,
      emissiveSignMats,
    ),
    buildSector6SEBiotechPark(
      createSectorPool(sharedMats),
      colliders,
      walkableMeshes,
      disposableTextures,
      emissiveSignMats,
    ),
    buildSector7BridgePortals(
      createSectorPool(sharedMats),
      portalHitMeshes,
      disposableTextures,
      emissiveSignMats,
    ),
  ]

  const walkableSet = new Set<THREE.Object3D>(walkableMeshes)
  const batchedWalkables = new Set<THREE.Object3D>()

  for (let i = 0; i < sectors.length; i++) {
    rootGroup.add(sectors[i].group)
    const { mergedWalkables } = batchStaticMeshesInGroup(sectors[i].group, {
      sectorSize: 80,
      walkableSet,
    })
    for (let w = 0; w < mergedWalkables.length; w++) {
      batchedWalkables.add(mergedWalkables[w])
    }
  }
  for (const remaining of walkableSet) {
    batchedWalkables.add(remaining)
  }
  const finalWalkableMeshes = Array.from(batchedWalkables)

  const soundEmitters: OwnedSoundEmitter[] = [
    createOwnedSoundEmitter({
      id: 'macro-north-ai-cooling-plant',
      kind: 'datacenter',
      label: 'Google AI 16-Cell Cooling Plant',
      x: -47,
      y: 4.5,
      z: -115,
    }),
    createOwnedSoundEmitter({
      id: 'macro-north-ai-substation',
      kind: 'quantum',
      label: '400kV High-Voltage Substation',
      x: 33.8,
      y: 3.5,
      z: -115,
    }),
  ]
  for (let i = 0; i < sectors.length; i++) {
    const secEmitters = sectors[i].group.userData.sectorEmitters as
      | OwnedSoundEmitter[]
      | undefined
    if (secEmitters) soundEmitters.push(...secEmitters)
    sectors[i].group.traverse((obj) => {
      if (obj.userData.audioEmitter) {
        soundEmitters.push(obj.userData.audioEmitter as OwnedSoundEmitter)
      }
    })
  }

  const update = (
    t: number,
    dt: number,
    nightFactor: number,
    viewFrustum?: THREE.Frustum,
    camPos?: THREE.Vector3,
  ) => {
    const nf = Math.max(0, Math.min(1, nightFactor))

    // Smoothly ramp all shared night-emissive material pools
    sharedMats.officeWindowWarm.emissiveIntensity = 0.06 + nf * 1.48
    sharedMats.officeWindowCool.emissiveIntensity = 0.05 + nf * 1.28
    sharedMats.shopWindow.emissiveIntensity = 0.18 + nf * 1.62
    sharedMats.lampGlobe.emissiveIntensity = 0.14 + nf * 2.25
    sharedMats.skylight.emissiveIntensity = 0.08 + nf * 1.38
    sharedMats.biotechLabWindow.emissiveIntensity = 0.12 + nf * 1.42
    sharedMats.chevronGlow.emissiveIntensity = 0.58 + nf * 1.32

    const beaconBlink = 0.35 + 0.65 * Math.max(0, Math.sin(t * 3.8))
    sharedMats.beaconRed.emissiveIntensity = (0.35 + nf * 1.85) * beaconBlink

    const signEmissive = 0.45 + nf * 1.35
    for (let i = 0; i < emissiveSignMats.length; i++) {
      emissiveSignMats[i].emissiveIntensity = signEmissive
    }

    // Per-sector frustum & distance culling (> 620m) + animated updates only for visible sectors (or nearby <= 95m for live crane/wildlife 3D audio!)
    for (let i = 0; i < sectors.length; i++) {
      const sector = sectors[i]
      const distEdge = camPos
        ? camPos.distanceTo(sector.boundsSphere.center) - sector.boundsSphere.radius
        : 0
      const frustumCulled = viewFrustum ? !viewFrustum.intersectsSphere(sector.boundsSphere) : false
      const distCulled = distEdge > 620

      if (frustumCulled || distCulled) {
        sector.group.visible = false
        if (sector.animate && distEdge <= 95) {
          sector.animate(t, dt, nf)
        }
        continue
      }

      sector.group.visible = true
      if (sector.animate) {
        sector.animate(t, dt, nf)
      }
    }
  }

  return {
    group: rootGroup,
    colliders,
    walkableMeshes: finalWalkableMeshes,
    portalHitMeshes,
    disposableTextures,
    soundEmitters,
    update,
  }
}
