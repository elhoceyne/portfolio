'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import * as THREE from 'three'
import {
  ArrowUpRight,
  Blocks,
  Coffee,
  Compass,
  ExternalLink,
  Flame,
  Flower2,
  Footprints,
  Gamepad2,
  Hand,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Moon,
  Network,
  Orbit,
  Plus,
  Radio,
  RotateCcw,
  Send,
  Sparkles,
  Sun,
  Trash2,
  Trees,
  Unlock,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react'
import type { ProjectData, PublicationData } from '@/lib/api'
import { formatCompactCount, resolveAppScalingMetrics } from '@/lib/portfolio-data'
import {
  getOssEcosystemLabel,
  splitPortfolioTaxonomy,
  type PortfolioDesignViewProps,
} from '@/components/portfolio/shared/types'
import { useEditionHref } from '@/components/portfolio/shared/edition-context'
import { BmcFooterSupport } from '@/components/portfolio/shared/bmc-footer-support'
import { E2EVideoStage } from '@/components/portfolio/shared/e2e-video-stage'
import { cn } from '@/lib/utils'
import {
  AVATAR_RADIUS,
  BRIDGE_PORTAL_BY_ID,
  BUILD_BLOCK_UNIT,
  BUILD_PAD_CENTER,
  BUILD_PAD_TOP_Y,
  CONDUIT_TARGETS,
  DISTRICT_CAMERAS,
  ENTERABLE_BUILDINGS,
  ENTERABLE_BY_LANDMARK,
  GARDEN_EXTRA_X,
  GARDEN_SEATS,
  GARDEN_SECTION_META,
  GARDEN_SHIFT_X,
  LANDMARKS,
  MicroVoxelBuilder,
  OVERVIEW_CAMERA,
  PINNED_LANDMARKS,
  PROJECT_TO_LANDMARK_MAP,
  SEAT_BY_ID,
  SPAWN_POINT,
  VALID_DISTRICTS,
  WALKABLE_BRIDGES,
  WALKABLE_ISLAND_DECKS,
  clamp,
  createLedSignTexture,
  getInteriorBuildingAt,
  getSurfaceHeight,
  hitsSolidCollider,
  isInsideGarden,
  isOnAnyBridge,
  isOnWalkableSurface,
  registerNaturalTerrainSampler,
  remapOrigXZ,
  resolveAvatarMove,
  type BridgeTravelPortal,
  type CameraMode,
  type CameraPreset,
  type CommunityBlock,
  type DistrictId,
  type EnterableBuilding,
  type GardenSeat,
  type GardenSectionId,
  type HatId,
  type LandmarkMeta,
  type SolidCollider,
} from './soualaisland-archipelago-layout'
import {
  buildNorthWestAnimatedAssemblies,
  sculptNorthWestDioramas,
} from './soualaisland-dioramas-north-west'
import {
  buildSouthEastAnimatedAssemblies,
  sculptSouthEastDioramas,
} from './soualaisland-dioramas-south-east'
import { buildCityHighwaysAndTraffic } from './soualaisland-highways'
import { buildMacroCityAndNatureZones } from './soualaisland-macro-city-zones'
import {
  buildNaturalArchipelagoTerrain,
  isNaturalTerrainTeleportSafe,
} from './soualaisland-natural-terrain'
import { buildProjectNpcScenarios } from './soualaisland-npc-scenarios'
import { batchStaticMeshesInGroup } from './soualaisland-static-batcher'
import {
  SpatialWorldAudioEngine,
  createOwnedSoundEmitter,
  type SpatialAudioDiagnostics,
} from './soualaisland-spatial-audio'

interface RemotePlayerState {
  id: string
  name: string
  jacketColor: string
  hat: HatId
  x: number
  y: number
  z: number
  rotY: number
  walking: boolean
  jumping: boolean
  seatId: string | null
  inGarden: boolean
  micActive: boolean
  speaking: boolean
  lastVoiceTs?: number
  emote: string
  emoteTs: number
  chat: string
  chatTs: number
}

const EMOTE_OPTIONS = ['👋', '⚡', '🔥', '⚛️', '🚀'] as const

const HAT_OPTIONS: ReadonlyArray<{ id: HatId; label: string }> = [
  { id: 'visor', label: 'Visor' },
  { id: 'hardhat', label: 'Hardhat' },
  { id: 'gradcap', label: 'Grad Cap' },
  { id: 'halo', label: 'Halo' },
  { id: 'crown', label: 'Crown' },
]

const JACKET_SWATCHES = [
  '#2563EB',
  '#10B981',
  '#F97316',
  '#8B5CF6',
  '#EC4899',
  '#06B6D4',
  '#EAB308',
  '#EF4444',
] as const

const BUILD_SWATCHES = [
  '#38BDF8',
  '#10B981',
  '#F97316',
  '#EAB308',
  '#EF4444',
  '#8B5CF6',
  '#F8FAFC',
  '#334155',
] as const

const DEFAULT_LATENCY_BY_SLUG: Record<string, number> = {
  autohub: 75,
  servos: 76,
  niro: 96,
  'qff-26-qtc': 108,
  flashmind: 129,
  gemgym: 140,
  kodotiq: 162,
  'eisenhower-matrix': 172,
  'gcm-clinic': 174,
  opendesk: 252,
}

const DEFAULT_LIVE_APPS: Array<{
  slug: string
  name: string
  ms: number
  url: string
  containers: number
}> = [
  { slug: 'autohub', name: 'AutoHub', ms: 75, url: 'https://autohub.kodotiq.com', containers: 8 },
  { slug: 'servos', name: 'Servos', ms: 76, url: 'https://servos.kodotiq.com', containers: 6 },
  { slug: 'niro', name: 'Niro', ms: 96, url: 'https://niro.kodotiq.com', containers: 5 },
  { slug: 'qff-26', name: 'QFF 2026', ms: 108, url: 'https://qff-26.kodotiq.com', containers: 2 },
  { slug: 'flashmind', name: 'FlashMind', ms: 129, url: 'https://flashmind.kodotiq.com', containers: 3 },
  { slug: 'gemgym', name: 'GemGym', ms: 140, url: 'https://gemgym.kodotiq.com', containers: 3 },
  { slug: 'kodotiq', name: 'Kodotiq', ms: 162, url: 'https://kodotiq.com', containers: 2 },
  { slug: 'eisenhower-matrix', name: 'Matrix', ms: 172, url: 'https://matrix.kodotiq.com', containers: 1 },
  { slug: 'gcm-clinic', name: 'GCM Clinic', ms: 174, url: 'https://gcm.kodotiq.com', containers: 3 },
  { slug: 'opendesk', name: 'OpenDeskDZ', ms: 252, url: 'https://opendeskdz.com', containers: 10 },
]

function getDistrictFromHash(): DistrictId | null {
  if (typeof window === 'undefined') return null
  const raw = window.location.hash.replace(/^#/, '').trim().toLowerCase()
  if ((VALID_DISTRICTS as readonly string[]).includes(raw)) {
    return raw as DistrictId
  }
  return null
}

function getProjectLatencyMs(
  project: ProjectData,
  latencyMap: Record<string, number>,
): number | null {
  const slug = project.slug ?? ''
  if (slug && typeof latencyMap[slug] === 'number' && latencyMap[slug] > 0) {
    return Math.round(latencyMap[slug])
  }
  const warmMetric = project.metrics?.find((m) => /warm|latency|response/i.test(m.label))
  if (warmMetric) {
    const parsed = Number.parseInt(warmMetric.value, 10)
    if (Number.isFinite(parsed) && parsed > 0) return parsed
  }
  return null
}

function makeShortId(): string {
  return Math.random().toString(16).slice(2, 10)
}

function encodeInt16Base64(int16: Int16Array): string {
  const bytes = new Uint8Array(int16.buffer, int16.byteOffset, int16.byteLength)
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return btoa(binary)
}

function decodeBase64ToFloat32(base64: string): Float32Array {
  const binary = atob(base64)
  const byteLen = binary.length - (binary.length % 2)
  const bytes = new Uint8Array(byteLen)
  for (let i = 0; i < byteLen; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  const int16 = new Int16Array(bytes.buffer)
  const out = new Float32Array(int16.length)
  for (let i = 0; i < int16.length; i++) {
    out[i] = int16[i] / 32768
  }
  return out
}

interface MicroVoxelCell {
  ix: number
  iy: number
  iz: number
  color: number
  nightColor?: number
  landmarkId?: string
}

function createOceanShimmerTexture(isNight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = isNight ? '#071B30' : '#1E9CD7'
    ctx.fillRect(0, 0, 512, 512)
    ctx.strokeStyle = isNight ? 'rgba(56, 189, 248, 0.14)' : 'rgba(224, 247, 255, 0.28)'
    ctx.lineWidth = 3
    for (let i = 0; i < 48; i++) {
      const x = (i * 97) % 512
      const y = (i * 53) % 512
      const len = 26 + (i % 4) * 14
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x + len * 0.5, y - 5, x + len, y)
      ctx.stroke()
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(36, 36)
  tex.needsUpdate = true
  return tex
}

function smoothstep01(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

function easeInOutCubic(t: number): number {
  const c = clamp(t, 0, 1)
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2
}

function createCelestialGlowTexture(
  innerColor: string,
  midColor: string,
  outerColor: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 128)
    grad.addColorStop(0, innerColor)
    grad.addColorStop(0.28, midColor)
    grad.addColorStop(0.65, outerColor)
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 256, 256)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function createPhotorealisticLunarTexture(width = 1024): THREE.DataTexture {
  // Pre-baked once at startup in true 3D spherical coordinates (zero polar distortion, zero UV seams,
  // zero circular polka-dot basins, zero per-frame GPU Voronoi loops!)
  const W = width
  const H = Math.max(128, Math.floor(width / 2))
  const data = new Uint8Array(W * H * 4)

  const hash3i = (ix: number, iy: number, iz: number): number => {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(iz, 2147483647)
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295
  }

  const noise3 = (x: number, y: number, z: number): number => {
    const ix = Math.floor(x)
    const iy = Math.floor(y)
    const iz = Math.floor(z)
    const fx = x - ix
    const fy = y - iy
    const fz = z - iz
    const ux = fx * fx * (3 - 2 * fx)
    const uy = fy * fy * (3 - 2 * fy)
    const uz = fz * fz * (3 - 2 * fz)

    const n000 = hash3i(ix, iy, iz)
    const n100 = hash3i(ix + 1, iy, iz)
    const n010 = hash3i(ix, iy + 1, iz)
    const n110 = hash3i(ix + 1, iy + 1, iz)
    const n001 = hash3i(ix, iy, iz + 1)
    const n101 = hash3i(ix + 1, iy, iz + 1)
    const n011 = hash3i(ix, iy + 1, iz + 1)
    const n111 = hash3i(ix + 1, iy + 1, iz + 1)

    const nx00 = n000 + (n100 - n000) * ux
    const nx10 = n010 + (n110 - n010) * ux
    const nx01 = n001 + (n101 - n001) * ux
    const nx11 = n011 + (n111 - n011) * ux

    const nxy0 = nx00 + (nx10 - nx00) * uy
    const nxy1 = nx01 + (nx11 - nx01) * uy
    return nxy0 + (nxy1 - nxy0) * uz
  }

  const fbm3 = (x: number, y: number, z: number, octaves: number): number => {
    let val = 0
    let amp = 0.5
    let freq = 1
    for (let o = 0; o < octaves; o++) {
      val += amp * noise3(x * freq + o * 13.7, y * freq + o * 29.3, z * freq + o * 7.9)
      freq *= 2.04
      amp *= 0.5
    }
    return val
  }

  for (let py = 0; py < H; py++) {
    // Match Three.js SphereGeometry UV mapping (v=0 south pole, v=1 north pole; u=0.25 faces +Z)
    const v = (py + 0.5) / H
    const theta = (1 - v) * Math.PI
    const sinT = Math.sin(theta)
    const ny = Math.cos(theta)

    for (let px = 0; px < W; px++) {
      const u = (px + 0.5) / W
      const phi = u * Math.PI * 2
      const nx = -Math.cos(phi) * sinT
      const nz = Math.sin(phi) * sinT

      // Domain-warped 5-octave 3D FBM volcanic lunar maria (organic lava seas, zero circular blobs!)
      const wx = fbm3(nx * 2.1 + 3.1, ny * 2.1 - 1.7, nz * 2.1 + 2.4, 3) - 0.5
      const wy = fbm3(nx * 2.1 - 4.2, ny * 2.1 + 5.3, nz * 2.1 - 1.9, 3) - 0.5
      const wz = fbm3(nx * 2.1 + 1.8, ny * 2.1 + 2.7, nz * 2.1 - 4.6, 3) - 0.5

      const mariaFbm = fbm3(
        nx * 2.35 + wx * 1.15,
        ny * 2.35 + wy * 1.15,
        nz * 2.35 + wz * 1.15,
        5,
      )

      // Natural near-side geography bias: northern/western maria seas + brighter southern highlands
      const northHemisphereBias = clamp(0.11 * ny - 0.06 * nx + 0.05 * nz, -0.14, 0.14)
      const mariaMask = smoothstep01(0.47, 0.69, mariaFbm + northHemisphereBias)

      // Multi-scale regolith micro-mottling & subtle weathered impact detail
      const medTex = fbm3(nx * 7.5 + wx * 0.4, ny * 7.5 + wy * 0.4, nz * 7.5 + wz * 0.4, 4)
      const fineTex = noise3(nx * 24.0, ny * 24.0, nz * 24.0)
      const microRelief = medTex * 0.65 + fineTex * 0.35

      // Soft natural southern-highland Tycho-region ray whispers (no hard rings!)
      const dTycho = Math.hypot(nx + 0.14, ny + 0.58, nz - 0.80)
      const rayNoise = noise3(nx * 14.0 + 2.1, ny * 14.0 - 1.3, nz * 14.0 + 4.7)
      const tychoWhisper =
        Math.exp(-dTycho * dTycho * 12.0) * (0.28 + 0.72 * smoothstep01(0.42, 0.78, rayNoise)) * 0.14

      // Authentic DSLR astrophotography palette: slate-silver Maria (#868E9B..#A4ACB8) vs warm silver-ivory highlands (#CFD4DC..#ECEFF3)
      const mareR = 0.525 + medTex * 0.125
      const mareG = 0.555 + medTex * 0.125
      const mareB = 0.605 + medTex * 0.12

      const highR = 0.805 + medTex * 0.125 + fineTex * 0.03
      const highG = 0.822 + medTex * 0.12 + fineTex * 0.028
      const highB = 0.848 + medTex * 0.11 + fineTex * 0.025

      let r = mareR * mariaMask + highR * (1 - mariaMask) + tychoWhisper
      let g = mareG * mariaMask + highG * (1 - mariaMask) + tychoWhisper
      let b = mareB * mariaMask + highB * (1 - mariaMask) + tychoWhisper

      // Gentle micro-relief tonal modulation (smoother inside basalt maria, slightly richer in highlands)
      const reliefMod = 1 + (microRelief - 0.5) * (0.14 - mariaMask * 0.06)
      r = clamp(r * reliefMod, 0, 1)
      g = clamp(g * reliefMod, 0, 1)
      b = clamp(b * reliefMod, 0, 1)

      const idx = (py * W + px) * 4
      data[idx] = Math.round(r * 255)
      data[idx + 1] = Math.round(g * 255)
      data[idx + 2] = Math.round(b * 255)
      // Store weathered relief height in alpha channel for subtle zero-loop terminator micro-shading
      data[idx + 3] = Math.round(clamp(microRelief * (1 - mariaMask * 0.45), 0, 1) * 255)
    }
  }

  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

interface VoxelAvatarHandle {
  root: THREE.Group
  bodyGroup: THREE.Group
  torso: THREE.Mesh
  leftArm: THREE.Mesh
  rightArm: THREE.Mesh
  leftLeg: THREE.Mesh
  rightLeg: THREE.Mesh
  hatAnchor: THREE.Group
  cupMesh: THREE.Group
  voiceHaloRing: THREE.Group
  currentHat: HatId
  currentJacket: string
}

function buildHatGroup(hat: HatId): THREE.Group {
  const g = new THREE.Group()
  const addPart = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    color: number,
    emissive = 0x000000,
    emissiveIntensity = 0,
  ) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.45,
        metalness: 0.25,
        emissive,
        emissiveIntensity,
      }),
    )
    m.position.set(x, y, z)
    m.castShadow = true
    g.add(m)
  }

  if (hat === 'visor') {
    addPart(0.54, 0.14, 0.54, 0, 0.12, 0, 0x0f172a)
    addPart(0.52, 0.12, 0.14, 0, 0.04, 0.27, 0x38bdf8, 0x38bdf8, 0.7)
  } else if (hat === 'hardhat') {
    addPart(0.62, 0.1, 0.68, 0, 0.12, 0.04, 0xf59e0b)
    addPart(0.52, 0.22, 0.52, 0, 0.26, 0, 0xfbbf24)
    addPart(0.12, 0.08, 0.54, 0, 0.37, 0, 0xfef08a)
  } else if (hat === 'gradcap') {
    addPart(0.52, 0.14, 0.52, 0, 0.14, 0, 0x0f172a)
    addPart(0.84, 0.06, 0.84, 0, 0.24, 0, 0x111827)
    addPart(0.1, 0.08, 0.1, 0, 0.29, 0, 0xf59e0b, 0xf59e0b, 0.3)
    addPart(0.06, 0.28, 0.06, 0.38, 0.1, 0.22, 0xfbbf24, 0xf59e0b, 0.35)
  } else if (hat === 'halo') {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.055, 8, 24),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      }),
    )
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.34
    g.add(ring)
  } else if (hat === 'crown') {
    addPart(0.54, 0.12, 0.54, 0, 0.16, 0, 0xf59e0b, 0xd97706, 0.25)
    addPart(0.12, 0.16, 0.12, -0.2, 0.28, 0.2, 0xfbbf24, 0xf59e0b, 0.35)
    addPart(0.12, 0.2, 0.12, 0, 0.3, 0.2, 0xfef08a, 0xf59e0b, 0.45)
    addPart(0.12, 0.16, 0.12, 0.2, 0.28, 0.2, 0xfbbf24, 0xf59e0b, 0.35)
    addPart(0.12, 0.16, 0.12, -0.2, 0.28, -0.2, 0xfbbf24)
    addPart(0.12, 0.16, 0.12, 0.2, 0.28, -0.2, 0xfbbf24)
  }
  return g
}

function disposeGroupChildren(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children[0]
    group.remove(child)
    child.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose()
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose())
        } else {
          obj.material.dispose()
        }
      }
    })
  }
}

function createPlayerAvatar(jacketHex: string, hat: HatId, isSelf = false): VoxelAvatarHandle {
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  const jacketColor = new THREE.Color(jacketHex)
  const makeBox = (w: number, h: number, d: number, color: THREE.ColorRepresentation) => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.68, metalness: 0.1 }),
    )
    mesh.castShadow = true
    mesh.receiveShadow = true
    return mesh
  }

  // Ground indicator ring
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.56, 24),
    new THREE.MeshBasicMaterial({
      color: isSelf ? 0x10b981 : 0x38bdf8,
      transparent: true,
      opacity: isSelf ? 0.65 : 0.4,
      side: THREE.DoubleSide,
    }),
  )
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.04
  root.add(ring)

  // Pulsing Voice Sanctuary Speaking Double-Ring Halo
  const voiceHaloRing = new THREE.Group()
  const innerHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.78, 32),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    }),
  )
  innerHalo.rotation.x = -Math.PI / 2
  const outerHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.88, 1.02, 32),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    }),
  )
  outerHalo.rotation.x = -Math.PI / 2
  voiceHaloRing.add(innerHalo, outerHalo)
  voiceHaloRing.position.y = 0.065
  voiceHaloRing.visible = false
  root.add(voiceHaloRing)

  // Legs
  const leftLeg = makeBox(0.2, 0.54, 0.22, 0x1e293b)
  leftLeg.position.set(-0.12, 0.27, 0)
  const rightLeg = makeBox(0.2, 0.54, 0.22, 0x1e293b)
  rightLeg.position.set(0.12, 0.27, 0)
  bodyGroup.add(leftLeg, rightLeg)

  // Torso jacket
  const torso = makeBox(0.52, 0.62, 0.3, jacketColor)
  torso.position.set(0, 0.85, 0)
  bodyGroup.add(torso)

  // Shirt stripe accent
  const shirt = makeBox(0.16, 0.52, 0.315, 0xf8fafc)
  shirt.position.set(0, 0.86, 0)
  bodyGroup.add(shirt)

  // Arms
  const leftArm = makeBox(0.18, 0.54, 0.2, jacketColor)
  leftArm.position.set(-0.36, 0.84, 0)
  const rightArm = makeBox(0.18, 0.54, 0.2, jacketColor)
  rightArm.position.set(0.36, 0.84, 0)
  bodyGroup.add(leftArm, rightArm)

  // Voxel Espresso Cup attached to rightArm (visible when seated with holdsCup!)
  const cupMesh = new THREE.Group()
  const cupBody = makeBox(0.15, 0.17, 0.15, 0xf8fafc)
  const cupSleeve = makeBox(0.16, 0.07, 0.16, 0xd97706)
  const cupCoffee = makeBox(0.12, 0.03, 0.12, 0x451a03)
  cupCoffee.position.y = 0.08
  cupMesh.add(cupBody, cupSleeve, cupCoffee)
  cupMesh.position.set(0, -0.28, 0.13)
  cupMesh.visible = false
  rightArm.add(cupMesh)

  // Head
  const head = makeBox(0.48, 0.48, 0.48, 0xf3cba5)
  head.position.set(0, 1.4, 0)
  bodyGroup.add(head)

  // Eyes
  const eyeL = makeBox(0.07, 0.08, 0.04, 0x0f172a)
  eyeL.position.set(-0.1, 1.42, 0.24)
  const eyeR = makeBox(0.07, 0.08, 0.04, 0x0f172a)
  eyeR.position.set(0.1, 1.42, 0.24)
  bodyGroup.add(eyeL, eyeR)

  // Modular Hat Anchor
  const hatAnchor = new THREE.Group()
  hatAnchor.position.set(0, 1.56, 0)
  hatAnchor.add(buildHatGroup(hat))
  bodyGroup.add(hatAnchor)

  return {
    root,
    bodyGroup,
    torso,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    hatAnchor,
    cupMesh,
    voiceHaloRing,
    currentHat: hat,
    currentJacket: jacketHex,
  }
}

function updateAvatarAppearance(avatar: VoxelAvatarHandle, jacketHex: string, hat: HatId) {
  if (avatar.currentJacket !== jacketHex) {
    avatar.currentJacket = jacketHex
    const col = new THREE.Color(jacketHex)
    ;(avatar.torso.material as THREE.MeshStandardMaterial).color.copy(col)
    ;(avatar.leftArm.material as THREE.MeshStandardMaterial).color.copy(col)
    ;(avatar.rightArm.material as THREE.MeshStandardMaterial).color.copy(col)
  }
  if (avatar.currentHat !== hat) {
    avatar.currentHat = hat
    disposeGroupChildren(avatar.hatAnchor)
    avatar.hatAnchor.add(buildHatGroup(hat))
  }
}

function applyAvatarPose(
  avatar: VoxelAvatarHandle,
  opts: {
    walking: boolean
    seatId: string | null
    y: number
    inGarden: boolean
    speaking: boolean
    t: number
  },
) {
  const seat = opts.seatId ? SEAT_BY_ID.get(opts.seatId) ?? null : null
  if (seat) {
    avatar.bodyGroup.position.y = seat.seatY - 0.16
    avatar.leftLeg.rotation.x = -Math.PI / 2
    avatar.rightLeg.rotation.x = -Math.PI / 2
    avatar.leftLeg.position.set(-0.12, 0.44, 0.24)
    avatar.rightLeg.position.set(0.12, 0.44, 0.24)
    avatar.leftArm.rotation.x = -0.35
    avatar.leftArm.position.set(-0.36, 0.84, 0.04)
    if (seat.holdsCup) {
      avatar.rightArm.rotation.x = -1.12 + Math.sin(opts.t * 2.1) * 0.07
      avatar.rightArm.position.set(0.36, 0.88, 0.11)
      avatar.cupMesh.visible = true
    } else {
      avatar.rightArm.rotation.x = -0.35
      avatar.rightArm.position.set(0.36, 0.84, 0.04)
      avatar.cupMesh.visible = false
    }
  } else {
    avatar.bodyGroup.position.y = opts.y
    avatar.leftLeg.position.set(-0.12, 0.27, 0)
    avatar.rightLeg.position.set(0.12, 0.27, 0)
    avatar.leftArm.position.set(-0.36, 0.84, 0)
    avatar.rightArm.position.set(0.36, 0.84, 0)
    avatar.cupMesh.visible = false
    if (opts.walking) {
      const swing = Math.sin(opts.t * 11) * 0.58
      avatar.leftLeg.rotation.x = swing
      avatar.rightLeg.rotation.x = -swing
      avatar.leftArm.rotation.x = -swing * 0.75
      avatar.rightArm.rotation.x = swing * 0.75
    } else {
      avatar.leftLeg.rotation.x *= 0.82
      avatar.rightLeg.rotation.x *= 0.82
      avatar.leftArm.rotation.x *= 0.82
      avatar.rightArm.rotation.x *= 0.82
    }
  }

  const showHalo = Boolean(opts.inGarden && opts.speaking)
  avatar.voiceHaloRing.visible = showHalo
  if (showHalo) {
    const pulse = 1 + Math.sin(opts.t * 10) * 0.15
    avatar.voiceHaloRing.scale.set(pulse, 1, pulse)
    avatar.voiceHaloRing.rotation.y = opts.t * 2.4
  }
}

function getBuildPadWorldPos(gx: number, gy: number, gz: number): [number, number, number] {
  return [
    BUILD_PAD_CENTER[0] + gx * BUILD_BLOCK_UNIT,
    BUILD_PAD_TOP_Y + BUILD_BLOCK_UNIT * 0.5 + gy * BUILD_BLOCK_UNIT,
    BUILD_PAD_CENTER[1] + gz * BUILD_BLOCK_UNIT,
  ]
}

export function Edition07GeminislandVoxel({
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

  const taxonomy = useMemo(() => splitPortfolioTaxonomy(publications), [publications])
  const { openSource, openSourceWeb, openSourceQuantum, researchPapers, researchCredentials } =
    taxonomy

  const [activeDistrict, setActiveDistrict] = useState<DistrictId>(
    () => getDistrictFromHash() ?? 'work',
  )
  const [activeProjectSlug, setActiveProjectSlug] = useState<string>(
    () => projects[0]?.slug ?? String(projects[0]?.id ?? 'servos'),
  )
  const [cameraMode, setCameraMode] = useState<CameraMode>('orbit')
  const [isNight, setIsNight] = useState(false)
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(() => Boolean(getDistrictFromHash()))
  const [inspectorExpanded, setInspectorExpanded] = useState(false)
  const [chatPopoverOpen, setChatPopoverOpen] = useState(false)
  const [webglFailed, setWebglFailed] = useState(false)
  const [hoveredLandmark, setHoveredLandmark] = useState<{
    landmark: LandmarkMeta
    x: number
    y: number
  } | null>(null)
  const [hoveredSeat, setHoveredSeat] = useState<{
    seat: GardenSeat
    occupied: boolean
    x: number
    y: number
  } | null>(null)
  const [hoveredPortal, setHoveredPortal] = useState<{
    portal: BridgeTravelPortal
    x: number
    y: number
  } | null>(null)
  const [nearbyLandmark, setNearbyLandmark] = useState<LandmarkMeta | null>(null)
  const [pointerLocked, setPointerLocked] = useState(false)
  const [lockToastVisible, setLockToastVisible] = useState(false)
  const [isTouchDevice, setIsTouchDevice] = useState(false)
  const [touchSprintActive, setTouchSprintActive] = useState(false)
  const [joystickKnob, setJoystickKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [algiersTime, setAlgiersTime] = useState<string>('12:00')
  const [raceRunId, setRaceRunId] = useState(0)
  const [raceAnimating, setRaceAnimating] = useState(true)

  // Real-Time Multiplayer State (ZERO fake NPCs!)
  const [wsConnected, setWsConnected] = useState(false)
  const [selfId, setSelfId] = useState<string>(() => `local-${makeShortId()}`)
  const [selfName, setSelfName] = useState<string>('Visitor')
  const [selfJacket, setSelfJacket] = useState<string>('#2563EB')
  const [selfHat, setSelfHat] = useState<HatId>('visor')
  const [selfChat, setSelfChat] = useState<string>('')
  const [selfEmote, setSelfEmote] = useState<string>('')
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayerState[]>([])
  const [customBlocks, setCustomBlocks] = useState<CommunityBlock[]>([])
  const [playersPopoverOpen, setPlayersPopoverOpen] = useState(false)
  const [buildMode, setBuildMode] = useState(false)
  const [selectedBuildColor, setSelectedBuildColor] = useState<string>(BUILD_SWATCHES[0])
  const [chatDraft, setChatDraft] = useState('')
  const [nameDraft, setNameDraft] = useState('Visitor')

  // Hangout Garden, Sitting & Strict Garden-Only Live Voice State
  const [inGarden, setInGarden] = useState(false)
  const [seatedSeatId, setSeatedSeatId] = useState<string | null>(null)
  const [micActive, setMicActive] = useState(false)
  const [selfSpeaking, setSelfSpeaking] = useState(false)
  const [micLevel, setMicLevel] = useState(0)
  const [micError, setMicError] = useState<string | null>(null)
  const [hearingPeerCount, setHearingPeerCount] = useState(0)
  const [insideBuilding, setInsideBuilding] = useState<EnterableBuilding | null>(null)
  const [worldSoundEnabled, setWorldSoundEnabled] = useState(true)

  const onlineCount = remotePlayers.length + 1

  // Refs bridging React & 60 FPS Three.js loop
  const rootElRef = useRef<HTMLDivElement | null>(null)
  const mountRef = useRef<HTMLDivElement | null>(null)
  const pinOverlayRef = useRef<HTMLDivElement | null>(null)
  const pinElementsRef = useRef<Record<string, HTMLButtonElement | null>>({})
  const scenarioSlotRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null])
  const remoteLabelRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const selfBubbleRef = useRef<HTMLDivElement | null>(null)

  const cameraModeRef = useRef<CameraMode>(cameraMode)
  const isNightRef = useRef<boolean>(isNight)
  const inspectorOpenRef = useRef<boolean>(inspectorOpen)
  const latencyMapRef = useRef<Record<string, number>>(latencyMap)
  const buildModeRef = useRef<boolean>(buildMode)
  const selectedBuildColorRef = useRef<string>(selectedBuildColor)
  const activeDistrictRef = useRef<DistrictId>(activeDistrict)
  const activeProjectSlugRef = useRef<string>(activeProjectSlug)
  const nearbyLandmarkRef = useRef<LandmarkMeta | null>(null)
  const pointerLockedRef = useRef(false)
  const triggerDayNightTransitionRef = useRef<((nextNight: boolean) => void) | null>(null)
  const togglePointerLockRef = useRef<((forceState?: boolean) => void) | null>(null)
  const toggleGameModeRef = useRef<((wantLock?: boolean) => void) | null>(null)
  const recentreRef = useRef<(() => void) | null>(null)
  const dispatchEchoRef = useRef<
    ((x?: number, y?: number, z?: number, colorHex?: string, isSelf?: boolean) => void) | null
  >(null)
  const selfEchoFlashUntilRef = useRef<number>(0)
  const worldSoundEnabledRef = useRef<boolean>(true)
  const spatialAudioRef = useRef<SpatialWorldAudioEngine | null>(null)
  const touchJoystickRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })
  const touchSprintRef = useRef(false)
  const touchJumpQueuedRef = useRef(false)

  const selfIdRef = useRef(selfId)
  const selfProfileRef = useRef({ name: selfName, jacketColor: selfJacket, hat: selfHat })
  const selfPoseRef = useRef({
    x: SPAWN_POINT[0],
    y: SPAWN_POINT[1],
    z: SPAWN_POINT[2],
    rotY: 0,
    walking: false,
    jumping: false,
  })
  const walkTargetRef = useRef<{ x: number; z: number } | null>(null)
  const remotePlayersRef = useRef<Map<string, RemotePlayerState>>(new Map())
  const customBlocksRef = useRef<Map<string, CommunityBlock>>(new Map())
  const syncBlocksToThreeRef = useRef<((blocks: CommunityBlock[]) => void) | null>(null)

  const inGardenRef = useRef(false)
  const insideBuildingRef = useRef<EnterableBuilding | null>(null)
  const handleEnterBuildingRef = useRef<((eb: EnterableBuilding) => void) | null>(null)
  const handleExitBuildingRef = useRef<(() => void) | null>(null)
  const seatedSeatIdRef = useRef<string | null>(null)
  const micActiveRef = useRef(false)
  const selfSpeakingRef = useRef(false)

  // WebAudio & WebRTC Voice Engine Refs
  const audioCtxRef = useRef<AudioContext | null>(null)
  const localStreamRef = useRef<MediaStream | null>(null)
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null)
  const scriptNodeRef = useRef<ScriptProcessorNode | null>(null)
  const muteGainRef = useRef<GainNode | null>(null)
  const rtcPeersRef = useRef<Map<string, RTCPeerConnection>>(new Map())
  const remoteAudioElsRef = useRef<Map<string, HTMLAudioElement>>(new Map())
  const peerNextPlayTimeRef = useRef<Map<string, number>>(new Map())
  const hearingPeersRef = useRef<Map<string, number>>(new Map())

  const wsRef = useRef<WebSocket | null>(null)
  const wsConnectedRef = useRef(false)
  const bcRef = useRef<BroadcastChannel | null>(null)
  const sendMoveRef = useRef<((force?: boolean) => void) | null>(null)
  const placeBlockAtRef = useRef<((gx: number, gy: number, gz: number, color: string) => void) | null>(
    null,
  )
  const removeBlockAtRef = useRef<((gx: number, gy: number, gz: number) => void) | null>(null)
  const sitAtSeatRef = useRef<((seat: GardenSeat) => boolean) | null>(null)
  const standUpRef = useRef<((broadcastSeat?: boolean) => void) | null>(null)
  const toggleNearestSitRef = useRef<(() => void) | null>(null)
  const handleZoneChangeRef = useRef<((nextInGarden: boolean) => void) | null>(null)
  const handleIncomingVoiceAudioRef = useRef<
    ((fromId: string, pcmBase64: string, sampleRate: number, x: number, z: number) => void) | null
  >(null)
  const handleRtcSignalRef = useRef<
    ((type: string, fromId: string, msg: Record<string, unknown>) => void) | null
  >(null)

  const camDesiredRef = useRef<{
    target: THREE.Vector3
    yaw: number
    pitch: number
    distance: number
  }>({
    target: new THREE.Vector3(...OVERVIEW_CAMERA.target),
    yaw: OVERVIEW_CAMERA.yaw,
    pitch: OVERVIEW_CAMERA.pitch,
    distance: OVERVIEW_CAMERA.distance,
  })

  useEffect(() => {
    cameraModeRef.current = cameraMode
  }, [cameraMode])
  useEffect(() => {
    isNightRef.current = isNight
  }, [isNight])
  useEffect(() => {
    inspectorOpenRef.current = inspectorOpen
  }, [inspectorOpen])
  useEffect(() => {
    latencyMapRef.current = latencyMap
  }, [latencyMap])
  useEffect(() => {
    buildModeRef.current = buildMode
  }, [buildMode])
  useEffect(() => {
    selectedBuildColorRef.current = selectedBuildColor
  }, [selectedBuildColor])
  useEffect(() => {
    activeDistrictRef.current = activeDistrict
  }, [activeDistrict])
  useEffect(() => {
    activeProjectSlugRef.current = activeProjectSlug
  }, [activeProjectSlug])
  useEffect(() => {
    selfIdRef.current = selfId
  }, [selfId])
  useEffect(() => {
    selfProfileRef.current = { name: selfName, jacketColor: selfJacket, hat: selfHat }
  }, [selfName, selfJacket, selfHat])

  const activeProject = useMemo(
    () =>
      projects.find((p) => (p.slug ?? String(p.id)) === activeProjectSlug) ?? projects[0] ?? null,
    [projects, activeProjectSlug],
  )

  const liveBenchmarkApps = useMemo(() => {
    if (liveApps && liveApps.length > 0) {
      return liveApps.slice(0, 12).map((app) => {
        const scaling = resolveAppScalingMetrics(app)
        return {
          slug: app.slug,
          name: app.name,
          ms: Math.round(app.warmMedianMs),
          url: app.url,
          containers: app.containers ?? 2,
          activeUsers: scaling.activeUsersCapacity,
          totalUsers: scaling.totalUsersCapacity,
          dailyRequests: scaling.dailyRequestsCapacity,
        }
      })
    }
    return DEFAULT_LIVE_APPS.map((app) => {
      const ms = Math.round(latencyMap[app.slug] ?? app.ms)
      const scaling = resolveAppScalingMetrics({
        slug: app.slug,
        name: app.name,
        url: app.url,
        cluster: 'Kodotiq VPS',
        containers: app.containers,
        note: '',
        status: 200,
        ok: true,
        coldMs: ms * 2,
        warmTtfbMedianMs: ms,
        warmMedianMs: ms,
        warmP95Ms: Math.round(ms * 1.3),
        payloadBytes: 4096,
        tlsProtocol: 'TLSv1.3',
        encoding: 'gzip',
        checkedAt: '',
      })
      return {
        ...app,
        ms,
        activeUsers: scaling.activeUsersCapacity,
        totalUsers: scaling.totalUsersCapacity,
        dailyRequests: scaling.dailyRequestsCapacity,
      }
    })
  }, [liveApps, latencyMap])

  const fastestMs = useMemo(() => {
    const vals = liveBenchmarkApps.map((a) => a.ms).filter((n) => n > 0)
    return vals.length > 0 ? Math.min(...vals) : 75
  }, [liveBenchmarkApps])

  const reqPerSec = stressReport?.requestsPerSecond
    ? Math.round(stressReport.requestsPerSecond)
    : 408

  // Algiers Live Time clock
  useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Africa/Algiers',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(new Date())
        setAlgiersTime(formatted)
      } catch {
        setAlgiersTime('12:00')
      }
    }
    updateClock()
    const timer = window.setInterval(updateClock, 30000)
    return () => window.clearInterval(timer)
  }, [])

  // Replay Speed Race bar animation
  useEffect(() => {
    if (activeDistrict !== 'benchmarks') return
    setRaceAnimating(false)
    const raf = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setRaceAnimating(true))
    })
    return () => window.cancelAnimationFrame(raf)
  }, [activeDistrict, raceRunId])

  // Auto-clear self overhead chat & emote
  useEffect(() => {
    if (!selfChat) return
    const t = window.setTimeout(() => setSelfChat(''), 12000)
    return () => window.clearTimeout(t)
  }, [selfChat])

  useEffect(() => {
    if (!selfEmote) return
    const t = window.setTimeout(() => setSelfEmote(''), 5500)
    return () => window.clearTimeout(t)
  }, [selfEmote])

  const flyCameraTo = useCallback((preset: CameraPreset) => {
    camDesiredRef.current.target.set(preset.target[0], preset.target[1], preset.target[2])
    camDesiredRef.current.yaw = preset.yaw
    camDesiredRef.current.pitch = preset.pitch
    camDesiredRef.current.distance = preset.distance
  }, [])

  const focusDistrict = useCallback(
    (district: DistrictId, updateHash = true, openPanel = true) => {
      setActiveDistrict(district)
      if (openPanel) setInspectorOpen(true)
      flyCameraTo(DISTRICT_CAMERAS[district])
      if (updateHash && typeof window !== 'undefined') {
        const targetHash = `#${district}`
        if (window.location.hash !== targetHash) {
          window.history.replaceState(
            null,
            '',
            `${window.location.pathname}${window.location.search}${targetHash}`,
          )
        }
      }
    },
    [flyCameraTo],
  )

  const selectProjectBuilding = useCallback(
    (project: ProjectData) => {
      const slug = project.slug ?? String(project.id)
      setActiveDistrict('work')
      setActiveProjectSlug(slug)
      setInspectorOpen(true)
      const lmId = PROJECT_TO_LANDMARK_MAP[slug]
      const lm = LANDMARKS.find((l) => l.id === lmId)
      if (lm) {
        flyCameraTo(lm.camera)
      }
      if (typeof window !== 'undefined' && window.location.hash !== '#work') {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}#work`,
        )
      }
    },
    [flyCameraTo],
  )

  const handleSelectLandmark = useCallback(
    (landmark: LandmarkMeta) => {
      setInspectorOpen(true)
      if (landmark.projectSlug) {
        const matched = projects.find((p) => p.slug === landmark.projectSlug)
        if (matched) {
          selectProjectBuilding(matched)
          return
        }
      }
      focusDistrict(landmark.district, true, true)
      flyCameraTo(landmark.camera)
    },
    [projects, selectProjectBuilding, focusDistrict, flyCameraTo],
  )

  const handleSelectLandmarkRef = useRef(handleSelectLandmark)
  useEffect(() => {
    handleSelectLandmarkRef.current = handleSelectLandmark
  }, [handleSelectLandmark])

  const handleToggleDayNight = useCallback(() => {
    setIsNight((prev) => {
      const next = !prev
      triggerDayNightTransitionRef.current?.(next)
      return next
    })
  }, [])

  const handleToggleDayNightRef = useRef(handleToggleDayNight)
  useEffect(() => {
    handleToggleDayNightRef.current = handleToggleDayNight
  }, [handleToggleDayNight])

  const handleToggleWorldSound = useCallback(() => {
    setWorldSoundEnabled((prev) => {
      const next = !prev
      worldSoundEnabledRef.current = next
      spatialAudioRef.current?.setEnabled(next)
      if (next) {
        spatialAudioRef.current?.unlockFromGesture()
      }
      return next
    })
  }, [])

  const handleToggleWorldSoundRef = useRef(handleToggleWorldSound)
  useEffect(() => {
    handleToggleWorldSoundRef.current = handleToggleWorldSound
  }, [handleToggleWorldSound])

  const handleRecentre = useCallback(() => {
    flyCameraTo(OVERVIEW_CAMERA)
    if (cameraModeRef.current === 'walk') {
      setCameraMode('orbit')
    }
  }, [flyCameraTo])

  // Hash synchronization
  useEffect(() => {
    const initial = getDistrictFromHash()
    if (initial) {
      focusDistrict(initial, false, true)
    }
    const onHashChange = () => {
      const next = getDistrictFromHash()
      if (next) focusDistrict(next, false, true)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [focusDistrict])

  const flushRemotePlayers = useCallback(() => {
    setRemotePlayers(Array.from(remotePlayersRef.current.values()))
  }, [])

  const flushBlocks = useCallback(() => {
    const arr = Array.from(customBlocksRef.current.values())
    setCustomBlocks(arr)
    syncBlocksToThreeRef.current?.(arr)
  }, [])

  const sendWsOrBc = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current
    if (ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(payload))
      } catch {
        // Ignore transient write errors
      }
      return
    }
    if (bcRef.current) {
      try {
        bcRef.current.postMessage({
          ...payload,
          _senderId: selfIdRef.current,
        })
      } catch {
        // Ignore closed channel
      }
    }
  }, [])

  // =========================================================================
  // STRICT GARDEN-ONLY REAL-TIME VOICE ENGINE (WebAudio PCM + WebRTC P2P)
  // =========================================================================
  const ensureAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      try {
        audioCtxRef.current = new AudioCtx()
      } catch {
        return null
      }
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {})
    }
    return audioCtxRef.current
  }, [])

  const stopLocalMicCapture = useCallback(
    (notifyServer = true) => {
      if (scriptNodeRef.current) {
        try {
          scriptNodeRef.current.onaudioprocess = null
          scriptNodeRef.current.disconnect()
        } catch {}
        scriptNodeRef.current = null
      }
      if (sourceNodeRef.current) {
        try {
          sourceNodeRef.current.disconnect()
        } catch {}
        sourceNodeRef.current = null
      }
      if (muteGainRef.current) {
        try {
          muteGainRef.current.disconnect()
        } catch {}
        muteGainRef.current = null
      }
      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getTracks()) {
          try {
            track.stop()
          } catch {}
        }
        localStreamRef.current = null
      }
      const wasActive = micActiveRef.current || selfSpeakingRef.current
      micActiveRef.current = false
      selfSpeakingRef.current = false
      setMicActive(false)
      setSelfSpeaking(false)
      setMicLevel(0)
      if (notifyServer && wasActive) {
        sendWsOrBc({ type: 'voice_state', micActive: false, speaking: false })
      }
    },
    [sendWsOrBc],
  )

  const closeAllVoicePeers = useCallback(() => {
    for (const pc of rtcPeersRef.current.values()) {
      try {
        pc.close()
      } catch {}
    }
    rtcPeersRef.current.clear()
    for (const audioEl of remoteAudioElsRef.current.values()) {
      try {
        audioEl.pause()
        audioEl.srcObject = null
      } catch {}
    }
    remoteAudioElsRef.current.clear()
    peerNextPlayTimeRef.current.clear()
    hearingPeersRef.current.clear()
    setHearingPeerCount(0)
  }, [])

  const stopVoiceCompletely = useCallback(
    (notifyServer = true) => {
      stopLocalMicCapture(notifyServer)
      closeAllVoicePeers()
    },
    [stopLocalMicCapture, closeAllVoicePeers],
  )

  const getOrCreateRtcPeer = useCallback(
    (peerId: string): RTCPeerConnection | null => {
      if (!inGardenRef.current || typeof RTCPeerConnection === 'undefined') return null
      const existing = rtcPeersRef.current.get(peerId)
      if (existing && existing.signalingState !== 'closed') return existing

      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
      })
      rtcPeersRef.current.set(peerId, pc)

      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getTracks()) {
          try {
            pc.addTrack(track, localStreamRef.current)
          } catch {}
        }
      }

      pc.onicecandidate = (ev) => {
        if (!inGardenRef.current || !ev.candidate) return
        sendWsOrBc({
          type: 'voice_ice',
          targetId: peerId,
          candidate: ev.candidate.toJSON(),
        })
      }

      pc.ontrack = (ev) => {
        if (!inGardenRef.current) return
        const stream = ev.streams[0]
        if (!stream) return
        let audioEl = remoteAudioElsRef.current.get(peerId)
        if (!audioEl) {
          audioEl = new Audio()
          audioEl.autoplay = true
          remoteAudioElsRef.current.set(peerId, audioEl)
        }
        audioEl.srcObject = stream
        audioEl.volume = 0.0 // PCM spatial WebAudio path handles playback cleanly without double-audio echo
        audioEl.play().catch(() => {})
      }

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          rtcPeersRef.current.delete(peerId)
        }
      }

      return pc
    },
    [sendWsOrBc],
  )

  const initiateRtcOfferToPeer = useCallback(
    async (peerId: string) => {
      if (!inGardenRef.current || !micActiveRef.current) return
      const pc = getOrCreateRtcPeer(peerId)
      if (!pc) return
      try {
        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)
        sendWsOrBc({
          type: 'voice_offer',
          targetId: peerId,
          sdp: pc.localDescription,
        })
      } catch {
        // Fallback WebSocket PCM stream remains active even if WebRTC signaling fails
      }
    },
    [getOrCreateRtcPeer, sendWsOrBc],
  )

  const handleRtcSignal = useCallback(
    async (type: string, fromId: string, msg: Record<string, unknown>) => {
      // STRICT CLIENT GATE: ignore all voice signaling outside the Garden!
      if (!inGardenRef.current) return
      const pc = getOrCreateRtcPeer(fromId)
      if (!pc) return
      try {
        if (type === 'voice_offer' && msg.sdp) {
          await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp as RTCSessionDescriptionInit))
          const answer = await pc.createAnswer()
          await pc.setLocalDescription(answer)
          sendWsOrBc({
            type: 'voice_answer',
            targetId: fromId,
            sdp: pc.localDescription,
          })
        } else if (type === 'voice_answer' && msg.sdp) {
          if (pc.signalingState === 'have-local-offer') {
            await pc.setRemoteDescription(
              new RTCSessionDescription(msg.sdp as RTCSessionDescriptionInit),
            )
          }
        } else if (type === 'voice_ice' && msg.candidate) {
          await pc.addIceCandidate(new RTCIceCandidate(msg.candidate as RTCIceCandidateInit))
        }
      } catch {
        // Non-fatal ICE/SDP race
      }
    },
    [getOrCreateRtcPeer, sendWsOrBc],
  )

  const handleIncomingVoiceAudio = useCallback(
    (fromId: string, pcmBase64: string, sampleRate: number, px: number, pz: number) => {
      // STRICT CLIENT GATE: ZERO Garden audio can ever play outside the Garden!
      if (!inGardenRef.current) return

      const now = Date.now()
      const prevSize = hearingPeersRef.current.size
      hearingPeersRef.current.set(fromId, now)
      if (hearingPeersRef.current.size !== prevSize) {
        setHearingPeerCount(hearingPeersRef.current.size)
      }

      const peer = remotePlayersRef.current.get(fromId)
      if (peer) {
        peer.speaking = true
        peer.lastVoiceTs = now
      }

      const ctx = ensureAudioContext()
      if (!ctx) return

      try {
        const samples = decodeBase64ToFloat32(pcmBase64)
        if (samples.length === 0) return
        const sr = clamp(sampleRate || 12000, 8000, 24000)
        const buffer = ctx.createBuffer(1, samples.length, sr)
        buffer.copyToChannel(samples, 0)

        const src = ctx.createBufferSource()
        src.buffer = buffer

        // Spatial distance attenuation + stereo panner inside the Garden
        const dx = px - selfPoseRef.current.x
        const dz = pz - selfPoseRef.current.z
        const dist = Math.hypot(dx, dz)
        const gainVal = clamp(1 - dist / 54, 0.18, 1.0)
        const gainNode = ctx.createGain()
        gainNode.gain.value = gainVal

        src.connect(gainNode)
        if (typeof ctx.createStereoPanner === 'function') {
          const panner = ctx.createStereoPanner()
          panner.pan.value = clamp(dx / 24, -0.85, 0.85)
          gainNode.connect(panner)
          panner.connect(ctx.destination)
        } else {
          gainNode.connect(ctx.destination)
        }

        const prevEnd = peerNextPlayTimeRef.current.get(fromId) ?? 0
        const startTime = Math.max(ctx.currentTime + 0.015, prevEnd)
        src.start(startTime)
        peerNextPlayTimeRef.current.set(fromId, startTime + buffer.duration)
      } catch {
        // Ignore transient audio decode error
      }
    },
    [ensureAudioContext],
  )

  useEffect(() => {
    handleIncomingVoiceAudioRef.current = handleIncomingVoiceAudio
    handleRtcSignalRef.current = handleRtcSignal
  }, [handleIncomingVoiceAudio, handleRtcSignal])

  // Prune stale hearingPeers after 1200ms of silence
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now()
      let changed = false
      for (const [pid, ts] of hearingPeersRef.current.entries()) {
        if (now - ts > 1200) {
          hearingPeersRef.current.delete(pid)
          changed = true
        }
      }
      if (changed) {
        setHearingPeerCount(hearingPeersRef.current.size)
      }
      for (const rp of remotePlayersRef.current.values()) {
        if (rp.speaking && rp.lastVoiceTs && now - rp.lastVoiceTs > 1200) {
          rp.speaking = false
        }
      }
    }, 400)
    return () => window.clearInterval(timer)
  }, [])

  // Handle transitions into & out of the Hangout Garden Voice Sanctuary
  const handleZoneChange = useCallback(
    (nextInGarden: boolean) => {
      if (inGardenRef.current === nextInGarden) return
      inGardenRef.current = nextInGarden
      setInGarden(nextInGarden)
      setMicError(null)
      if (!nextInGarden) {
        // STRICT AUTO-CUTOFF ON EXITING GARDEN!
        stopVoiceCompletely(true)
      } else {
        ensureAudioContext()
      }
    },
    [stopVoiceCompletely, ensureAudioContext],
  )

  useEffect(() => {
    handleZoneChangeRef.current = handleZoneChange
  }, [handleZoneChange])

  const handleToggleMic = useCallback(async () => {
    if (!inGardenRef.current) return
    if (micActiveRef.current) {
      stopLocalMicCapture(true)
      return
    }

    setMicError(null)
    const ctx = ensureAudioContext()
    if (!ctx) {
      setMicError('Audio unavailable')
      return
    }
    try {
      await ctx.resume()
    } catch {}

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      if (typeof window !== 'undefined' && !window.isSecureContext) {
        setMicError('HTTPS_REQUIRED')
      } else {
        setMicError('Microphone API unavailable')
      }
      return
    }

    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })
    } catch {
      setMicError('Mic permission denied')
      return
    }

    // Re-check zone in case user left Garden while permission prompt was open
    if (!inGardenRef.current) {
      stream.getTracks().forEach((tr) => tr.stop())
      return
    }

    localStreamRef.current = stream
    micActiveRef.current = true
    setMicActive(true)
    sendWsOrBc({ type: 'voice_state', micActive: true, speaking: false })

    // Negotiate WebRTC with every remote player currently in the Garden
    for (const peer of remotePlayersRef.current.values()) {
      if (peer.inGarden) {
        void initiateRtcOfferToPeer(peer.id)
      }
    }

    // Downsampled 12000Hz mono Int16 PCM WebSocket stream (~100ms chunks)
    const source = ctx.createMediaStreamSource(stream)
    const processor = ctx.createScriptProcessor(4096, 1, 1)
    const muteGain = ctx.createGain()
    muteGain.gain.value = 0

    const targetRate = 12000
    const ratio = ctx.sampleRate / targetRate
    const pendingSamples: number[] = []
    const targetChunkLen = Math.round(targetRate * 0.1) // 100ms = 1200 samples
    let lastLevelUiAt = 0
    let lastSpokeAt = 0

    processor.onaudioprocess = (ev) => {
      if (!inGardenRef.current || !micActiveRef.current) return
      const input = ev.inputBuffer.getChannelData(0)
      let sumSq = 0
      for (let i = 0; i < input.length; i++) {
        sumSq += input[i] * input[i]
      }
      const rms = Math.sqrt(sumSq / Math.max(1, input.length))
      const now = performance.now()
      if (now - lastLevelUiAt > 95) {
        lastLevelUiAt = now
        setMicLevel(clamp(rms * 6.5, 0, 1))
      }

      const activeVoice = rms > 0.005
      if (activeVoice) {
        lastSpokeAt = now
        if (!selfSpeakingRef.current) {
          selfSpeakingRef.current = true
          setSelfSpeaking(true)
          sendWsOrBc({ type: 'voice_state', micActive: true, speaking: true })
        }
      } else if (selfSpeakingRef.current && now - lastSpokeAt > 420) {
        selfSpeakingRef.current = false
        setSelfSpeaking(false)
        sendWsOrBc({ type: 'voice_state', micActive: true, speaking: false })
      }

      if (activeVoice || now - lastSpokeAt < 260) {
        for (let pos = 0; pos < input.length; pos += ratio) {
          const idx = Math.floor(pos)
          const clamped = clamp(input[idx] ?? 0, -1, 1)
          pendingSamples.push(Math.round(clamped * 32767))
        }
        while (pendingSamples.length >= targetChunkLen) {
          const slice = pendingSamples.splice(0, targetChunkLen)
          const int16 = Int16Array.from(slice)
          const pcm = encodeInt16Base64(int16)
          sendWsOrBc({
            type: 'voice_audio',
            pcm,
            sampleRate: targetRate,
            rms: Number(rms.toFixed(4)),
          })
        }
      }
    }

    source.connect(processor)
    processor.connect(muteGain)
    muteGain.connect(ctx.destination)

    sourceNodeRef.current = source
    scriptNodeRef.current = processor
    muteGainRef.current = muteGain
  }, [ensureAudioContext, initiateRtcOfferToPeer, sendWsOrBc, stopLocalMicCapture])

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      stopVoiceCompletely(false)
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {})
        audioCtxRef.current = null
      }
    }
  }, [stopVoiceCompletely])

  // =========================================================================
  // INTERACTIVE SITTING & GARDEN ENTER / EXIT / SECTION TELEPORT
  // =========================================================================
  const isSeatOccupiedByOther = useCallback((seatId: string): boolean => {
    for (const rp of remotePlayersRef.current.values()) {
      if (rp.seatId === seatId) return true
    }
    return false
  }, [])

  const sitAtSeat = useCallback(
    (seat: GardenSeat): boolean => {
      if (isSeatOccupiedByOther(seat.id)) return false
      walkTargetRef.current = null
      selfPoseRef.current.x = seat.x
      selfPoseRef.current.y = seat.seatY
      selfPoseRef.current.z = seat.z
      selfPoseRef.current.rotY = seat.rotY
      selfPoseRef.current.walking = false
      selfPoseRef.current.jumping = false
      seatedSeatIdRef.current = seat.id
      setSeatedSeatId(seat.id)
      handleZoneChange(isInsideGarden(seat.x, seat.z))
      sendWsOrBc({
        type: 'seat',
        seatId: seat.id,
        x: seat.x,
        y: seat.seatY,
        z: seat.z,
        rotY: seat.rotY,
      })
      return true
    },
    [handleZoneChange, isSeatOccupiedByOther, sendWsOrBc],
  )

  const standUp = useCallback(
    (broadcastSeat = true) => {
      if (!seatedSeatIdRef.current) return
      const prevSeat = SEAT_BY_ID.get(seatedSeatIdRef.current)
      seatedSeatIdRef.current = null
      setSeatedSeatId(null)
      if (prevSeat) {
        selfPoseRef.current.x = prevSeat.standX
        selfPoseRef.current.z = prevSeat.standZ
      }
      selfPoseRef.current.y = getSurfaceHeight(selfPoseRef.current.x, selfPoseRef.current.z)
      if (broadcastSeat) {
        sendWsOrBc({
          type: 'seat',
          seatId: null,
          x: Number(selfPoseRef.current.x.toFixed(3)),
          z: Number(selfPoseRef.current.z.toFixed(3)),
        })
      }
    },
    [sendWsOrBc],
  )

  const handleToggleSitNearest = useCallback(
    (preferredSection?: GardenSectionId) => {
      if (seatedSeatIdRef.current) {
        standUp(true)
        return
      }
      const px = selfPoseRef.current.x
      const pz = selfPoseRef.current.z
      let candidates = GARDEN_SEATS.filter((s) => !isSeatOccupiedByOther(s.id))
      if (preferredSection) {
        const secSeats = candidates.filter((s) => s.section === preferredSection)
        if (secSeats.length > 0) candidates = secSeats
      } else if (!inGardenRef.current) {
        const cafeSeats = candidates.filter((s) => s.section === 'cafeteria')
        if (cafeSeats.length > 0) candidates = cafeSeats
      }
      if (candidates.length === 0) return

      let best = candidates[0]
      let bestDist = Infinity
      for (const s of candidates) {
        const d = Math.hypot(s.x - px, s.z - pz)
        if (d < bestDist) {
          bestDist = d
          best = s
        }
      }
      sitAtSeat(best)
      flyCameraTo({
        target: [best.x, 1.8, best.z],
        yaw: 0.48,
        pitch: 0.48,
        distance: 14,
      })
    },
    [flyCameraTo, isSeatOccupiedByOther, sitAtSeat, standUp],
  )

  useEffect(() => {
    sitAtSeatRef.current = sitAtSeat
    standUpRef.current = standUp
    toggleNearestSitRef.current = () => handleToggleSitNearest()
  }, [handleToggleSitNearest, sitAtSeat, standUp])

  const handleEnterGarden = useCallback(
    (section: GardenSectionId = 'cafeteria') => {
      ensureAudioContext()
      if (seatedSeatIdRef.current) standUp(true)
      walkTargetRef.current = null
      const meta = GARDEN_SECTION_META[section]
      selfPoseRef.current.x = meta.teleport[0]
      selfPoseRef.current.y = 0
      selfPoseRef.current.z = meta.teleport[1]
      selfPoseRef.current.walking = false
      selfPoseRef.current.jumping = false
      handleZoneChange(true)
      sendMoveRef.current?.(true)
      setActiveDistrict('garden')
      setInspectorOpen(true)
      flyCameraTo(meta.camera)
      if (typeof window !== 'undefined' && window.location.hash !== '#garden') {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}#garden`,
        )
      }
    },
    [ensureAudioContext, flyCameraTo, handleZoneChange, standUp],
  )

  const handleExitGarden = useCallback(() => {
    walkTargetRef.current = null
    if (seatedSeatIdRef.current) standUp(true)
    selfPoseRef.current.x = SPAWN_POINT[0]
    selfPoseRef.current.y = SPAWN_POINT[1]
    selfPoseRef.current.z = SPAWN_POINT[2]
    selfPoseRef.current.walking = false
    selfPoseRef.current.jumping = false
    handleZoneChange(false)
    sendMoveRef.current?.(true)
    flyCameraTo(OVERVIEW_CAMERA)
  }, [flyCameraTo, handleZoneChange, standUp])

  const handleEnterBuilding = useCallback(
    (eb: EnterableBuilding) => {
      walkTargetRef.current = null
      if (seatedSeatIdRef.current) standUp(true)
      setInspectorOpen(false)
      setBuildMode(false)
      setChatPopoverOpen(false)
      setPlayersPopoverOpen(false)
      selfPoseRef.current.x = eb.enterPos[0]
      selfPoseRef.current.y = 0
      selfPoseRef.current.z = eb.enterPos[1]
      selfPoseRef.current.rotY = eb.enterRotY
      selfPoseRef.current.walking = false
      selfPoseRef.current.jumping = false
      insideBuildingRef.current = eb
      setInsideBuilding(eb)
      setCameraMode('walk')
      cameraModeRef.current = 'walk'
      camDesiredRef.current.target.set(eb.enterPos[0], 1.18, eb.enterPos[1])
      camDesiredRef.current.yaw = eb.enterRotY + Math.PI
      camDesiredRef.current.pitch = 0.16
      camDesiredRef.current.distance = 3.0
      sendMoveRef.current?.(true)
    },
    [standUp],
  )

  const handleExitBuilding = useCallback(() => {
    const eb = insideBuildingRef.current
    if (!eb) return
    walkTargetRef.current = null
    selfPoseRef.current.x = eb.exitPos[0]
    selfPoseRef.current.y = 0
    selfPoseRef.current.z = eb.exitPos[1]
    selfPoseRef.current.rotY = eb.exitRotY
    selfPoseRef.current.walking = false
    selfPoseRef.current.jumping = false
    insideBuildingRef.current = null
    setInsideBuilding(null)
    camDesiredRef.current.target.set(eb.exitPos[0], 1.8, eb.exitPos[1])
    camDesiredRef.current.distance = 14
    camDesiredRef.current.pitch = 0.38
    sendMoveRef.current?.(true)
  }, [])

  useEffect(() => {
    handleEnterBuildingRef.current = handleEnterBuilding
    handleExitBuildingRef.current = handleExitBuilding
  }, [handleEnterBuilding, handleExitBuilding])

  // =========================================================================
  // COLLABORATIVE BLOCK PLACEMENT & CHAT / PROFILE ACTIONS
  // =========================================================================
  const placeBlockAt = useCallback(
    (gx: number, gy: number, gz: number, color: string) => {
      const cgx = clamp(Math.round(gx), -16, 16)
      const cgy = clamp(Math.round(gy), 0, 16)
      const cgz = clamp(Math.round(gz), -16, 16)
      const key = `${cgx},${cgy},${cgz}`
      const block: CommunityBlock = {
        key,
        gx: cgx,
        gy: cgy,
        gz: cgz,
        color,
        ownerId: selfIdRef.current,
      }
      customBlocksRef.current.set(key, block)
      flushBlocks()
      sendWsOrBc({ type: 'block_place', gx: cgx, gy: cgy, gz: cgz, color })
    },
    [flushBlocks, sendWsOrBc],
  )

  const removeBlockAt = useCallback(
    (gx: number, gy: number, gz: number) => {
      const cgx = Math.round(gx)
      const cgy = Math.round(gy)
      const cgz = Math.round(gz)
      const key = `${cgx},${cgy},${cgz}`
      if (customBlocksRef.current.delete(key)) {
        flushBlocks()
      }
      sendWsOrBc({ type: 'block_remove', gx: cgx, gy: cgy, gz: cgz })
    },
    [flushBlocks, sendWsOrBc],
  )

  useEffect(() => {
    placeBlockAtRef.current = placeBlockAt
    removeBlockAtRef.current = removeBlockAt
  }, [placeBlockAt, removeBlockAt])

  const handleQuickPlaceBlock = useCallback(() => {
    const spiral: Array<[number, number]> = [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
      [2, 0],
      [-2, 0],
      [0, 2],
      [0, -2],
    ]
    for (let gy = 0; gy <= 12; gy++) {
      for (const [gx, gz] of spiral) {
        if (!customBlocksRef.current.has(`${gx},${gy},${gz}`)) {
          placeBlockAt(gx, gy, gz, selectedBuildColor)
          return
        }
      }
    }
    placeBlockAt(0, 0, 0, selectedBuildColor)
  }, [placeBlockAt, selectedBuildColor])

  const handleClearMyBlocks = useCallback(() => {
    const mine = selfIdRef.current
    let changed = false
    for (const [k, b] of customBlocksRef.current.entries()) {
      if (b.ownerId === mine) {
        customBlocksRef.current.delete(k)
        changed = true
      }
    }
    if (changed) flushBlocks()
    sendWsOrBc({ type: 'clear_my_blocks' })
  }, [flushBlocks, sendWsOrBc])

  const handleSendEmote = useCallback(
    (emoji: (typeof EMOTE_OPTIONS)[number]) => {
      setSelfEmote(emoji)
      sendWsOrBc({ type: 'emote', emoji })
    },
    [sendWsOrBc],
  )

  const handleSendChat = useCallback(
    (e: FormEvent) => {
      e.preventDefault()
      const clean = chatDraft.trim().slice(0, 64)
      if (!clean) return
      setSelfChat(clean)
      setChatDraft('')
      sendWsOrBc({ type: 'chat', text: clean })
    },
    [chatDraft, sendWsOrBc],
  )

  const handleUpdateProfile = useCallback(
    (next: { name?: string; jacketColor?: string; hat?: HatId }) => {
      const name = (next.name ?? selfProfileRef.current.name).trim().slice(0, 18) || 'Visitor'
      const jacketColor = next.jacketColor ?? selfProfileRef.current.jacketColor
      const hat = next.hat ?? selfProfileRef.current.hat
      setSelfName(name)
      setNameDraft(name)
      setSelfJacket(jacketColor)
      setSelfHat(hat)
      sendWsOrBc({ type: 'profile', name, jacketColor, hat })
    },
    [sendWsOrBc],
  )

  // =========================================================================
  // REAL-TIME WEBSOCKET MULTIPLAYER + BROADCASTCHANNEL FALLBACK
  // =========================================================================
  useEffect(() => {
    if (typeof window === 'undefined') return

    let disposed = false
    let reconnectTimer: number | null = null
    let reconnectDelay = 1500
    let lastMoveSentAt = 0
    let lastSentSnapshot = ''

    sendMoveRef.current = (force = false) => {
      const now = performance.now()
      if (!force && now - lastMoveSentAt < 50) return
      const p = selfPoseRef.current
      const snap = `${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)},${p.rotY.toFixed(2)},${p.walking ? 1 : 0},${p.jumping ? 1 : 0},${seatedSeatIdRef.current ?? ''}`
      if (!force && snap === lastSentSnapshot) return
      lastMoveSentAt = now
      lastSentSnapshot = snap
      sendWsOrBc({
        type: 'move',
        x: Number(p.x.toFixed(3)),
        y: Number(p.y.toFixed(3)),
        z: Number(p.z.toFixed(3)),
        rotY: Number(p.rotY.toFixed(3)),
        walking: p.walking,
        jumping: p.jumping,
        seatId: seatedSeatIdRef.current,
      })
    }

    const normalizeRemotePlayer = (raw: Partial<RemotePlayerState> & { id: string }): RemotePlayerState => {
      const x = Number(raw.x) || 0
      const z = Number(raw.z) || 8
      return {
        id: raw.id,
        name: raw.name || 'Visitor',
        jacketColor: raw.jacketColor || '#2563EB',
        hat: (raw.hat as HatId) || 'visor',
        x,
        y: Number(raw.y) || 0,
        z,
        rotY: Number(raw.rotY) || 0,
        walking: Boolean(raw.walking),
        jumping: Boolean(raw.jumping),
        seatId: typeof raw.seatId === 'string' && raw.seatId ? raw.seatId : null,
        inGarden: typeof raw.inGarden === 'boolean' ? raw.inGarden : isInsideGarden(x, z),
        micActive: Boolean(raw.micActive),
        speaking: Boolean(raw.speaking),
        emote: raw.emote || '',
        emoteTs: Number(raw.emoteTs) || 0,
        chat: raw.chat || '',
        chatTs: Number(raw.chatTs) || 0,
      }
    }

    let bc: BroadcastChannel | null = null
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        bc = new BroadcastChannel('soualaisland-multiplayer-v1')
        bcRef.current = bc
        bc.onmessage = (ev: MessageEvent) => {
          if (wsConnectedRef.current) return
          const msg = ev.data as Record<string, unknown> | null
          if (!msg || typeof msg.type !== 'string') return
          const sender = typeof msg._senderId === 'string' ? msg._senderId : ''
          if (!sender || sender === selfIdRef.current) return

          if (msg.type === 'bc_hello') {
            const p = msg.player as (Partial<RemotePlayerState> & { id: string }) | undefined
            if (p && p.id) {
              remotePlayersRef.current.set(p.id, normalizeRemotePlayer(p))
              flushRemotePlayers()
            }
            bc?.postMessage({
              type: 'bc_state',
              _senderId: selfIdRef.current,
              player: {
                id: selfIdRef.current,
                name: selfProfileRef.current.name,
                jacketColor: selfProfileRef.current.jacketColor,
                hat: selfProfileRef.current.hat,
                ...selfPoseRef.current,
                seatId: seatedSeatIdRef.current,
                inGarden: inGardenRef.current,
                micActive: micActiveRef.current,
                speaking: selfSpeakingRef.current,
                emote: '',
                emoteTs: 0,
                chat: '',
                chatTs: 0,
              },
              blocks: Array.from(customBlocksRef.current.values()),
            })
            return
          }

          if (msg.type === 'bc_state') {
            const p = msg.player as (Partial<RemotePlayerState> & { id: string }) | undefined
            if (p && p.id) {
              remotePlayersRef.current.set(p.id, normalizeRemotePlayer(p))
              flushRemotePlayers()
            }
            if (Array.isArray(msg.blocks)) {
              let added = false
              for (const b of msg.blocks as CommunityBlock[]) {
                if (b?.key && !customBlocksRef.current.has(b.key)) {
                  customBlocksRef.current.set(b.key, b)
                  added = true
                }
              }
              if (added) flushBlocks()
            }
            return
          }

          if (msg.type === 'move') {
            const existing = remotePlayersRef.current.get(sender)
            if (existing) {
              existing.x = Number(msg.x) || 0
              existing.y = Number(msg.y) || 0
              existing.z = Number(msg.z) || 0
              existing.rotY = Number(msg.rotY) || 0
              existing.walking = Boolean(msg.walking)
              existing.jumping = Boolean(msg.jumping)
              if (existing.walking || msg.seatId === null) existing.seatId = null
              const prevInG = existing.inGarden
              existing.inGarden = isInsideGarden(existing.x, existing.z)
              if (!existing.inGarden) {
                existing.micActive = false
                existing.speaking = false
              }
              if (prevInG !== existing.inGarden) flushRemotePlayers()
            }
            return
          }

          if (msg.type === 'seat') {
            const existing = remotePlayersRef.current.get(sender)
            if (existing) {
              existing.seatId = typeof msg.seatId === 'string' && msg.seatId ? msg.seatId : null
              if (typeof msg.x === 'number') existing.x = msg.x
              if (typeof msg.y === 'number') existing.y = msg.y
              if (typeof msg.z === 'number') existing.z = msg.z
              if (typeof msg.rotY === 'number') existing.rotY = msg.rotY
              existing.inGarden = isInsideGarden(existing.x, existing.z)
              flushRemotePlayers()
            }
            return
          }

          if (msg.type === 'voice_state') {
            const existing = remotePlayersRef.current.get(sender)
            if (existing) {
              existing.inGarden = isInsideGarden(existing.x, existing.z)
              existing.micActive = existing.inGarden ? Boolean(msg.micActive) : false
              existing.speaking = existing.micActive ? Boolean(msg.speaking) : false
              flushRemotePlayers()
            }
            return
          }

          if (msg.type === 'voice_audio') {
            const existing = remotePlayersRef.current.get(sender)
            if (existing && existing.inGarden && typeof msg.pcm === 'string') {
              handleIncomingVoiceAudioRef.current?.(
                sender,
                msg.pcm,
                Number(msg.sampleRate) || 12000,
                existing.x,
                existing.z,
              )
            }
            return
          }

          if (msg.type === 'voice_offer' || msg.type === 'voice_answer' || msg.type === 'voice_ice') {
            if (msg.targetId === selfIdRef.current) {
              handleRtcSignalRef.current?.(msg.type, sender, msg)
            }
            return
          }

          if (msg.type === 'profile') {
            const existing = remotePlayersRef.current.get(sender)
            if (existing) {
              existing.name = String(msg.name || existing.name)
              existing.jacketColor = String(msg.jacketColor || existing.jacketColor)
              existing.hat = (msg.hat as HatId) || existing.hat
              flushRemotePlayers()
            }
            return
          }

          if (msg.type === 'emote') {
            const existing = remotePlayersRef.current.get(sender)
            if (existing) {
              existing.emote = String(msg.emoji || '👋')
              existing.emoteTs = Date.now()
              flushRemotePlayers()
            }
            return
          }

          if (msg.type === 'echo') {
            const existing = remotePlayersRef.current.get(sender)
            const ex = typeof msg.x === 'number' ? msg.x : existing?.x ?? 0
            const ey = typeof msg.y === 'number' ? msg.y : existing?.y ?? 0
            const ez = typeof msg.z === 'number' ? msg.z : existing?.z ?? 0
            const col =
              typeof msg.color === 'string' && msg.color
                ? msg.color
                : existing?.jacketColor || '#38BDF8'
            dispatchEchoRef.current?.(ex, ey, ez, col, false)
            return
          }

          if (msg.type === 'chat') {
            const existing = remotePlayersRef.current.get(sender)
            if (existing) {
              existing.chat = String(msg.text || '')
              existing.chatTs = Date.now()
              flushRemotePlayers()
            }
            return
          }

          if (msg.type === 'block_place') {
            const gx = clamp(Math.round(Number(msg.gx) || 0), -16, 16)
            const gy = clamp(Math.round(Number(msg.gy) || 0), 0, 16)
            const gz = clamp(Math.round(Number(msg.gz) || 0), -16, 16)
            const key = `${gx},${gy},${gz}`
            customBlocksRef.current.set(key, {
              key,
              gx,
              gy,
              gz,
              color: String(msg.color || '#38BDF8'),
              ownerId: sender,
            })
            flushBlocks()
            return
          }

          if (msg.type === 'block_remove') {
            const key = `${Math.round(Number(msg.gx) || 0)},${Math.round(Number(msg.gy) || 0)},${Math.round(Number(msg.gz) || 0)}`
            if (customBlocksRef.current.delete(key)) flushBlocks()
            return
          }

          if (msg.type === 'clear_my_blocks') {
            let changed = false
            for (const [k, b] of customBlocksRef.current.entries()) {
              if (b.ownerId === sender) {
                customBlocksRef.current.delete(k)
                changed = true
              }
            }
            if (changed) flushBlocks()
            return
          }

          if (msg.type === 'bc_leave') {
            if (remotePlayersRef.current.delete(sender)) {
              flushRemotePlayers()
            }
          }
        }
      } catch {
        bc = null
      }
    }

    const loc = window.location
    const envWs = process.env.NEXT_PUBLIC_MULTIPLAYER_WS_URL?.trim()
    const isLanHost = loc.hostname !== 'localhost' && loc.hostname !== '127.0.0.1'
    const wsUrl =
      loc.protocol === 'https:'
        ? envWs && envWs.startsWith('wss://')
          ? envWs
          : `wss://${loc.host}/mp-ws`
        : envWs && (!isLanHost || (!envWs.includes('localhost') && !envWs.includes('127.0.0.1')))
          ? envWs
          : `ws://${loc.hostname}:3020`

    const connectWs = () => {
      if (disposed) return
      let ws: WebSocket
      try {
        ws = new WebSocket(wsUrl)
      } catch {
        scheduleReconnect()
        return
      }
      wsRef.current = ws

      ws.onopen = () => {
        if (disposed) {
          ws.close()
          return
        }
        wsConnectedRef.current = true
        setWsConnected(true)
        reconnectDelay = 1500
      }

      ws.onmessage = (event) => {
        let msg: Record<string, unknown>
        try {
          msg = JSON.parse(String(event.data))
        } catch {
          return
        }
        if (!msg || typeof msg.type !== 'string') return

        if (msg.type === 'welcome') {
          const myId = String(msg.selfId || '')
          if (myId) {
            selfIdRef.current = myId
            setSelfId(myId)
          }
          remotePlayersRef.current.clear()
          const serverPlayers = Array.isArray(msg.players)
            ? (msg.players as Array<Partial<RemotePlayerState> & { id: string }>)
            : []
          for (const rawP of serverPlayers) {
            const p = normalizeRemotePlayer(rawP)
            if (p.id === myId) {
              setSelfName(p.name)
              setNameDraft(p.name)
              setSelfJacket(p.jacketColor)
              setSelfHat(p.hat)
              selfPoseRef.current.x = p.x
              selfPoseRef.current.y = p.y
              selfPoseRef.current.z = p.z
              selfPoseRef.current.rotY = p.rotY
              seatedSeatIdRef.current = p.seatId
              setSeatedSeatId(p.seatId)
              handleZoneChangeRef.current?.(isInsideGarden(p.x, p.z))
            } else {
              remotePlayersRef.current.set(p.id, p)
            }
          }
          flushRemotePlayers()

          customBlocksRef.current.clear()
          const serverBlocks = Array.isArray(msg.blocks) ? (msg.blocks as CommunityBlock[]) : []
          for (const b of serverBlocks) {
            if (b?.key) customBlocksRef.current.set(b.key, b)
          }
          flushBlocks()
          return
        }

        if (msg.type === 'player_joined') {
          const rawP = msg.player as (Partial<RemotePlayerState> & { id: string }) | undefined
          if (rawP && rawP.id && rawP.id !== selfIdRef.current) {
            remotePlayersRef.current.set(rawP.id, normalizeRemotePlayer(rawP))
            flushRemotePlayers()
          }
          return
        }

        if (msg.type === 'player_moved') {
          const pid = String(msg.id || '')
          if (!pid || pid === selfIdRef.current) return
          const existing = remotePlayersRef.current.get(pid)
          if (existing) {
            existing.x = Number(msg.x) || 0
            existing.y = Number(msg.y) || 0
            existing.z = Number(msg.z) || 0
            existing.rotY = Number(msg.rotY) || 0
            existing.walking = Boolean(msg.walking)
            existing.jumping = Boolean(msg.jumping)
            const prevSeat = existing.seatId
            const prevInGarden = existing.inGarden
            existing.seatId = typeof msg.seatId === 'string' && msg.seatId ? msg.seatId : null
            existing.inGarden =
              typeof msg.inGarden === 'boolean'
                ? msg.inGarden
                : isInsideGarden(existing.x, existing.z)
            if (!existing.inGarden) {
              existing.micActive = false
              existing.speaking = false
            }
            if (prevSeat !== existing.seatId || prevInGarden !== existing.inGarden) {
              flushRemotePlayers()
            }
          }
          return
        }

        if (msg.type === 'player_seated') {
          const pid = String(msg.id || '')
          const nextSeat = typeof msg.seatId === 'string' && msg.seatId ? msg.seatId : null
          if (pid === selfIdRef.current) {
            seatedSeatIdRef.current = nextSeat
            setSeatedSeatId(nextSeat)
            if (nextSeat) {
              if (typeof msg.x === 'number') selfPoseRef.current.x = msg.x
              if (typeof msg.y === 'number') selfPoseRef.current.y = msg.y
              if (typeof msg.z === 'number') selfPoseRef.current.z = msg.z
              if (typeof msg.rotY === 'number') selfPoseRef.current.rotY = msg.rotY
              handleZoneChangeRef.current?.(
                typeof msg.inGarden === 'boolean'
                  ? msg.inGarden
                  : isInsideGarden(selfPoseRef.current.x, selfPoseRef.current.z),
              )
            }
            return
          }
          const existing = remotePlayersRef.current.get(pid)
          if (existing) {
            existing.seatId = nextSeat
            if (typeof msg.x === 'number') existing.x = msg.x
            if (typeof msg.y === 'number') existing.y = msg.y
            if (typeof msg.z === 'number') existing.z = msg.z
            if (typeof msg.rotY === 'number') existing.rotY = msg.rotY
            existing.walking = false
            existing.jumping = false
            existing.inGarden =
              typeof msg.inGarden === 'boolean'
                ? msg.inGarden
                : isInsideGarden(existing.x, existing.z)
            flushRemotePlayers()
          }
          return
        }

        if (msg.type === 'seat_denied') {
          if (seatedSeatIdRef.current === msg.seatId) {
            standUpRef.current?.(false)
          }
          return
        }

        if (msg.type === 'player_voice_state') {
          const pid = String(msg.id || '')
          if (pid === selfIdRef.current) {
            if (!msg.inGarden || !msg.micActive) {
              if (micActiveRef.current) {
                micActiveRef.current = false
                selfSpeakingRef.current = false
                setMicActive(false)
                setSelfSpeaking(false)
              }
            }
            return
          }
          const existing = remotePlayersRef.current.get(pid)
          if (existing) {
            existing.inGarden = Boolean(msg.inGarden)
            existing.micActive = Boolean(msg.micActive)
            existing.speaking = Boolean(msg.speaking)
            if (!existing.inGarden) {
              hearingPeersRef.current.delete(pid)
              setHearingPeerCount(hearingPeersRef.current.size)
            }
            flushRemotePlayers()
          }
          return
        }

        if (msg.type === 'voice_offer' || msg.type === 'voice_answer' || msg.type === 'voice_ice') {
          const fromId = String(msg.fromId || '')
          if (fromId) {
            handleRtcSignalRef.current?.(msg.type, fromId, msg)
          }
          return
        }

        if (msg.type === 'voice_audio') {
          const fromId = String(msg.fromId || '')
          const pcm = typeof msg.pcm === 'string' ? msg.pcm : ''
          if (fromId && pcm) {
            handleIncomingVoiceAudioRef.current?.(
              fromId,
              pcm,
              Number(msg.sampleRate) || 12000,
              Number(msg.x) || 57,
              Number(msg.z) || 0,
            )
          }
          return
        }

        if (msg.type === 'player_profile') {
          const pid = String(msg.id || '')
          if (pid === selfIdRef.current) {
            if (typeof msg.name === 'string') {
              setSelfName(msg.name)
              setNameDraft(msg.name)
            }
            if (typeof msg.jacketColor === 'string') setSelfJacket(msg.jacketColor)
            if (typeof msg.hat === 'string') setSelfHat(msg.hat as HatId)
            return
          }
          const existing = remotePlayersRef.current.get(pid)
          if (existing) {
            existing.name = String(msg.name || existing.name)
            existing.jacketColor = String(msg.jacketColor || existing.jacketColor)
            existing.hat = (msg.hat as HatId) || existing.hat
            flushRemotePlayers()
          }
          return
        }

        if (msg.type === 'player_emote') {
          const pid = String(msg.id || '')
          const emoji = String(msg.emoji || '👋')
          if (pid === selfIdRef.current) {
            setSelfEmote(emoji)
            return
          }
          const existing = remotePlayersRef.current.get(pid)
          if (existing) {
            existing.emote = emoji
            existing.emoteTs = Number(msg.ts) || Date.now()
            flushRemotePlayers()
          }
          return
        }

        if (msg.type === 'player_echo') {
          const pid = String(msg.id || '')
          if (!pid || pid === selfIdRef.current) return
          const existing = remotePlayersRef.current.get(pid)
          const ex = typeof msg.x === 'number' ? msg.x : existing?.x ?? 0
          const ey = typeof msg.y === 'number' ? msg.y : existing?.y ?? 0
          const ez = typeof msg.z === 'number' ? msg.z : existing?.z ?? 0
          const col =
            typeof msg.color === 'string' && msg.color
              ? msg.color
              : existing?.jacketColor || '#38BDF8'
          dispatchEchoRef.current?.(ex, ey, ez, col, false)
          return
        }

        if (msg.type === 'player_chat') {
          const pid = String(msg.id || '')
          const text = String(msg.text || '')
          if (pid === selfIdRef.current) {
            setSelfChat(text)
            return
          }
          const existing = remotePlayersRef.current.get(pid)
          if (existing) {
            existing.chat = text
            existing.chatTs = Number(msg.ts) || Date.now()
            flushRemotePlayers()
          }
          return
        }

        if (msg.type === 'player_left') {
          const pid = String(msg.id || '')
          const pc = rtcPeersRef.current.get(pid)
          if (pc) {
            try {
              pc.close()
            } catch {}
            rtcPeersRef.current.delete(pid)
          }
          hearingPeersRef.current.delete(pid)
          setHearingPeerCount(hearingPeersRef.current.size)
          if (remotePlayersRef.current.delete(pid)) {
            flushRemotePlayers()
          }
          return
        }

        if (msg.type === 'block_placed') {
          const block = msg.block as CommunityBlock | undefined
          if (block?.key) {
            customBlocksRef.current.set(block.key, block)
            flushBlocks()
          }
          return
        }

        if (msg.type === 'block_removed') {
          const key = String(msg.key || '')
          if (key && customBlocksRef.current.delete(key)) {
            flushBlocks()
          }
          return
        }

        if (msg.type === 'blocks_synced') {
          customBlocksRef.current.clear()
          const list = Array.isArray(msg.blocks) ? (msg.blocks as CommunityBlock[]) : []
          for (const b of list) {
            if (b?.key) customBlocksRef.current.set(b.key, b)
          }
          flushBlocks()
        }
      }

      ws.onerror = () => {}

      ws.onclose = () => {
        wsConnectedRef.current = false
        setWsConnected(false)
        if (disposed) return
        bc?.postMessage({
          type: 'bc_hello',
          _senderId: selfIdRef.current,
          player: {
            id: selfIdRef.current,
            name: selfProfileRef.current.name,
            jacketColor: selfProfileRef.current.jacketColor,
            hat: selfProfileRef.current.hat,
            ...selfPoseRef.current,
            seatId: seatedSeatIdRef.current,
            inGarden: inGardenRef.current,
            micActive: micActiveRef.current,
            speaking: selfSpeakingRef.current,
            emote: '',
            emoteTs: 0,
            chat: '',
            chatTs: 0,
          },
        })
        scheduleReconnect()
      }
    }

    const scheduleReconnect = () => {
      if (disposed) return
      if (reconnectTimer) window.clearTimeout(reconnectTimer)
      reconnectTimer = window.setTimeout(() => {
        reconnectDelay = Math.min(8000, Math.round(reconnectDelay * 1.4))
        connectWs()
      }, reconnectDelay)
    }

    connectWs()

    return () => {
      disposed = true
      if (reconnectTimer) window.clearTimeout(reconnectTimer)
      if (wsRef.current) {
        try {
          wsRef.current.close()
        } catch {}
        wsRef.current = null
      }
      if (bc) {
        try {
          bc.postMessage({ type: 'bc_leave', _senderId: selfIdRef.current })
          bc.close()
        } catch {}
        bcRef.current = null
      }
    }
  }, [flushRemotePlayers, flushBlocks, sendWsOrBc])

  // =========================================================================
  // THREE.JS 6-ISLAND ORTHOGONAL ARCHIPELAGO + 9 BRIDGES + 2.5D PHYSICS
  // =========================================================================
  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const isSmallScreen = window.innerWidth < 900 || window.innerHeight < 620
    const isTouchPrimary =
      (typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches) ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 && window.innerWidth < 1024)
    const deviceMem =
      typeof navigator !== 'undefined' && 'deviceMemory' in navigator
        ? ((navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8)
        : 8
    const isMobileTier = isSmallScreen || isTouchPrimary || deviceMem <= 4
    setIsTouchDevice(isTouchPrimary)

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobileTier,
        alpha: false,
        powerPreference: isMobileTier ? 'default' : 'high-performance',
        ...(isMobileTier ? {} : { outputBufferType: THREE.HalfFloatType }),
      })
    } catch {
      setWebglFailed(true)
      return
    }

    const onContextLost = (ev: Event) => {
      ev.preventDefault()
    }
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false)

    const disposableTextures: THREE.Texture[] = []

    const scene = new THREE.Scene()
    const bgSkyColor = new THREE.Color(0x9ad9f9)
    scene.background = bgSkyColor
    const fog = new THREE.FogExp2(0x9ad9f9, isMobileTier ? 0.00185 : 0.00124)
    scene.fog = fog

    let viewW = container.clientWidth || window.innerWidth
    let viewH = container.clientHeight || window.innerHeight
    const maxDpr = isMobileTier ? 1.25 : 1.5
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr))
    renderer.setSize(viewW, viewH)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.06
    container.appendChild(renderer.domElement)

    const baseFov = isSmallScreen && viewW < viewH ? 52 : 42
    const camera = new THREE.PerspectiveCamera(baseFov, viewW / Math.max(1, viewH), 0.3, 2400)

    // Lighting — Camera-Tracked Dynamic Directional Shadow Frustum (mobile: 1024, desktop: 2048 ±145m)
    const hemiLight = new THREE.HemisphereLight(0xeef9ff, 0x4d8b3e, 1.05)
    scene.add(hemiLight)

    const sunLight = new THREE.DirectionalLight(0xfff7e6, 1.85)
    sunLight.position.set(80, 150, 80)
    sunLight.castShadow = true
    const shadowRes = isMobileTier ? 1024 : 2048
    const shadowSpan = isMobileTier ? 115 : 145
    sunLight.shadow.mapSize.set(shadowRes, shadowRes)
    sunLight.shadow.camera.near = 10
    sunLight.shadow.camera.far = 480
    sunLight.shadow.camera.left = -shadowSpan
    sunLight.shadow.camera.right = shadowSpan
    sunLight.shadow.camera.top = shadowSpan
    sunLight.shadow.camera.bottom = -shadowSpan
    sunLight.shadow.bias = -0.00045
    scene.add(sunLight)
    scene.add(sunLight.target)

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.52)
    rimLight.position.set(-110, 62, -90)
    scene.add(rimLight)

    // =========================================================================
    // OPTICAL LONG-DISTANCE VISION BLUR + AERIAL PERSPECTIVE POST-EFFECT (DESKTOP)
    // (Skipped on Mobile Tier to save ~150MB HalfFloat FBO VRAM — uses FogExp2!)
    // =========================================================================
    const fsBlurGeo = new THREE.BufferGeometry()
    fsBlurGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3),
    )
    fsBlurGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 2, 0, 0, 2, 0], 2))

    const distanceBlurMat = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null as THREE.Texture | null },
        tDepth: { value: null as THREE.DepthTexture | null },
        uTexelSize: { value: new THREE.Vector2(1 / Math.max(1, viewW), 1 / Math.max(1, viewH)) },
        uNear: { value: camera.near },
        uFar: { value: camera.far },
        uBlurStart: { value: 165.0 },
        uBlurEnd: { value: 420.0 },
        uHazeColor: { value: new THREE.Color(0xc2e3fa) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse;
        uniform sampler2D tDepth;
        uniform vec2 uTexelSize;
        uniform float uNear;
        uniform float uFar;
        uniform float uBlurStart;
        uniform float uBlurEnd;
        uniform vec3 uHazeColor;
        varying vec2 vUv;

        float linearizeDepth(float rawDepth) {
          float zNdc = rawDepth * 2.0 - 1.0;
          return (2.0 * uNear * uFar) / max(0.0001, (uFar + uNear - zNdc * (uFar - uNear)));
        }

        void main() {
          vec4 centerCol = texture2D(tDiffuse, vUv);
          float centerRaw = texture2D(tDepth, vUv).r;
          float centerDist = linearizeDepth(centerRaw);

          // Keep foreground/focus midground (< uBlurStart) and celestial sky/Sun/Moon/stars (> 1100m) 100% sharp!
          if (centerDist < uBlurStart || centerDist > 1100.0) {
            gl_FragColor = centerCol;
            return;
          }

          float blurK = smoothstep(uBlurStart, uBlurEnd, centerDist);
          float radiusPx = blurK * 4.8;

          // Ultra-fast 6-tap Golden-Angle Vogel Disk with bilateral depth guard (zero cable halos!)
          vec3 accum = centerCol.rgb * 1.35;
          float wSum = 1.35;
          float minAcceptDist = uBlurStart * 0.76;

          const float GOLDEN_ANGLE = 2.39996323;
          for (int i = 1; i <= 6; i++) {
            float fi = float(i);
            float r = sqrt(fi / 6.0) * radiusPx;
            float ang = fi * GOLDEN_ANGLE;
            vec2 off = vec2(cos(ang), sin(ang)) * r * uTexelSize;
            vec2 sUv = clamp(vUv + off, vec2(0.001), vec2(0.999));

            float tapDist = linearizeDepth(texture2D(tDepth, sUv).r);
            float tapWeight = step(minAcceptDist, tapDist) * step(tapDist, 1150.0);
            accum += texture2D(tDiffuse, sUv).rgb * tapWeight;
            wSum += tapWeight;
          }

          vec3 blurred = accum / max(0.001, wSum);
          vec3 finalRgb = mix(blurred, uHazeColor, blurK * 0.24);
          gl_FragColor = vec4(finalRgb, centerCol.a);
        }
      `,
      depthTest: false,
      depthWrite: false,
    })

    const fsBlurMesh = new THREE.Mesh(fsBlurGeo, distanceBlurMat)
    const fsBlurCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

    const distanceVisionBlurEffect: THREE.Effect = {
      needsDepthTexture: true,
      setSize(width: number, height: number) {
        distanceBlurMat.uniforms.uTexelSize.value.set(
          1 / Math.max(1, width),
          1 / Math.max(1, height),
        )
      },
      setDepthTexture(depthTex: THREE.DepthTexture) {
        distanceBlurMat.uniforms.tDepth.value = depthTex
      },
      render(r: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget) {
        distanceBlurMat.uniforms.tDiffuse.value = readBuffer.texture
        r.setRenderTarget(writeBuffer)
        r.render(fsBlurMesh, fsBlurCam)
      },
    }
    let effectsActive = !isMobileTier
    if (effectsActive) {
      renderer.setEffects([distanceVisionBlurEffect])
    }

    // Track true 3D scene draw calls before WebGLOutput's final blit resets renderer.info.render.calls
    let lastSceneDrawCalls = 0
    scene.onAfterRender = () => {
      lastSceneDrawCalls = renderer.info.render.calls
    }

    // =========================================================================
    // PHYSICAL ATMOSPHERIC SKYDOME + ANALYTIC SUN + PRE-BAKED ASTROPHOTOGRAPHY MOON
    // (ZERO GEOMETRIC RAYS, ZERO HARD RINGS, ZERO 3D VORONOI LOOPS, ZERO CLOUD BRICKS)
    // =========================================================================
    const lunarMapTex = createPhotorealisticLunarTexture(isMobileTier ? 512 : 1024)
    const starGlowTex = createCelestialGlowTexture(
      'rgba(255, 255, 255, 1.0)',
      'rgba(224, 242, 254, 0.65)',
      'rgba(147, 197, 253, 0.0)',
    )
    disposableTextures.push(lunarMapTex, starGlowTex)

    const skyDomeMat = new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: new THREE.Vector3(-0.19, 0.48, -0.86).normalize() },
        uMoonDir: { value: new THREE.Vector3(0.21, -0.46, -0.86).normalize() },
        uTime: { value: 0 },
        uDayFactor: { value: 1 },
        uSunsetFactor: { value: 0 },
        uNightFactor: { value: 0 },
        uHorizonColor: { value: new THREE.Color(0xc2e3fa) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uSunDir;
        uniform vec3 uMoonDir;
        uniform float uTime;
        uniform float uDayFactor;
        uniform float uSunsetFactor;
        uniform float uNightFactor;
        uniform vec3 uHorizonColor;
        varying vec3 vDir;

        float hash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.53);
          return fract(p.x * p.y);
        }

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float fbmCirrus(vec2 p) {
          float v = 0.0;
          float a = 0.52;
          mat2 rot = mat2(0.84, -0.54, 0.54, 0.84);
          for (int i = 0; i < 3; i++) {
            v += a * noise2(p);
            p = rot * p * 2.12 + vec2(7.3, 13.1);
            a *= 0.48;
          }
          return v;
        }

        void main() {
          vec3 V = normalize(vDir);
          vec3 S = normalize(uSunDir);
          vec3 M = normalize(uMoonDir);
          float elev = clamp(V.y, 0.0, 1.0);

          // 1. Physical Rayleigh vertical sky gradients (Day, Golden-Hour Sunset, Night)
          vec3 dayZenith  = vec3(0.16, 0.45, 0.84);
          vec3 dayMid     = vec3(0.42, 0.72, 0.96);
          vec3 dayHoriz   = vec3(0.76, 0.89, 0.98);
          vec3 daySky     = mix(dayHoriz, dayMid, smoothstep(0.0, 0.28, elev));
          daySky          = mix(daySky, dayZenith, smoothstep(0.18, 0.82, elev));

          vec3 setZenith  = vec3(0.09, 0.15, 0.36);
          vec3 setMid     = vec3(0.56, 0.33, 0.45);
          vec3 setHoriz   = vec3(0.97, 0.56, 0.28);
          vec3 setSky     = mix(setHoriz, setMid, smoothstep(0.0, 0.26, elev));
          setSky          = mix(setSky, setZenith, smoothstep(0.20, 0.78, elev));

          // Concentrate rich amber-coral glow toward the solar azimuth during Golden Hour
          vec2 vFlat = normalize(vec2(V.x, V.z) + vec2(1e-5, 0.0));
          vec2 sFlat = normalize(vec2(S.x, S.z) + vec2(1e-5, 0.0));
          float azAlign = max(0.0, dot(vFlat, sFlat));
          float sunsetBand = pow(azAlign, 2.4) * exp(-elev * 4.8);
          setSky += vec3(0.52, 0.22, 0.06) * sunsetBand;

          vec3 nightZenith = vec3(0.014, 0.028, 0.068);
          vec3 nightMid    = vec3(0.025, 0.050, 0.105);
          vec3 nightHoriz  = vec3(0.042, 0.078, 0.152);
          vec3 nightSky    = mix(nightHoriz, nightMid, smoothstep(0.0, 0.24, elev));
          nightSky         = mix(nightSky, nightZenith, smoothstep(0.18, 0.78, elev));

          vec3 sky = daySky * uDayFactor + setSky * uSunsetFactor + nightSky * uNightFactor;

          // 2. Soft high-altitude wispy atmospheric cirrus veil (zero floating boxes!)
          if (V.y > 0.025) {
            vec2 cUv = (V.xz / (V.y + 0.24)) * vec2(0.75, 1.35) + vec2(uTime * 0.0045, uTime * 0.0014);
            float warp = noise2(cUv * 0.65 + vec2(2.3, -1.7));
            float cirrus = fbmCirrus(cUv * 1.15 + vec2(warp * 0.55, -warp * 0.35));
            float wisp = smoothstep(0.54, 0.84, cirrus) * smoothstep(0.03, 0.26, V.y) * smoothstep(0.96, 0.58, V.y);

            float sunCloudSilver = pow(max(0.0, dot(V, S)), 5.0) * smoothstep(-0.08, 0.14, S.y);
            vec3 cDay   = mix(vec3(0.96, 0.98, 1.00), vec3(1.00, 0.99, 0.95), sunCloudSilver);
            vec3 cSet   = mix(vec3(0.86, 0.54, 0.50), vec3(1.00, 0.78, 0.44), 0.35 + 0.65 * sunCloudSilver);
            vec3 cNight = vec3(0.11, 0.17, 0.27);
            vec3 cloudCol = cDay * uDayFactor + cSet * uSunsetFactor + cNight * uNightFactor;
            float cloudAlpha = wisp * (0.32 * uDayFactor + 0.42 * uSunsetFactor + 0.10 * uNightFactor);
            sky = mix(sky, cloudCol, clamp(cloudAlpha, 0.0, 0.65));
          }

          // 3. Analytic Optical Sun Disk + Henyey-Greenstein Mie Scattering (zero orange outline, zero rays!)
          float sunAbove = smoothstep(-0.12, 0.04, S.y) * smoothstep(-0.015, 0.025, V.y);
          if (sunAbove > 0.001) {
            float cosSun = dot(V, S);
            float angSun = acos(clamp(cosSun, -1.0, 1.0));
            float horizonRedden = clamp(1.0 - smoothstep(0.02, 0.34, max(0.0, S.y)), 0.0, 1.0);

            // Smooth feathered incandescent solar disk melting seamlessly into Mie corona
            float disk = smoothstep(0.038, 0.023, angSun);
            float innerGlow = exp(-angSun * 15.5) * 0.82;
            float midMie = exp(-angSun * 4.4) * (0.28 + 0.26 * horizonRedden);
            float wideMie = pow(max(0.0, cosSun), 4.0) * (0.12 + 0.22 * horizonRedden);

            vec3 coreCol   = mix(vec3(1.00, 0.99, 0.95), vec3(1.00, 0.88, 0.66), horizonRedden);
            vec3 coronaCol = mix(vec3(1.00, 0.94, 0.80), vec3(1.00, 0.56, 0.24), horizonRedden);
            vec3 wideCol   = mix(vec3(0.95, 0.92, 0.84), vec3(0.98, 0.46, 0.20), horizonRedden);

            vec3 sunRadiant = coreCol * (disk * 1.45) + coronaCol * (innerGlow + midMie) + wideCol * wideMie;
            sky += sunRadiant * sunAbove;
          }

          // 4. Delicate Analytic Lunar Atmospheric Mie Glow (replaces sprite quad & rim shell!)
          float moonAbove = smoothstep(-0.10, 0.05, M.y) * smoothstep(-0.015, 0.03, V.y);
          if (moonAbove > 0.001) {
            float cosMoon = dot(V, M);
            float angMoon = acos(clamp(cosMoon, -1.0, 1.0));
            float moonWarm = 1.0 - smoothstep(0.03, 0.30, max(0.0, M.y));
            float lunarMie = (exp(-angMoon * 9.5) * 0.26 + exp(-angMoon * 2.9) * 0.085) * (0.35 + 0.65 * uNightFactor);
            vec3 moonGlowCol = mix(vec3(0.72, 0.84, 1.00), vec3(0.96, 0.80, 0.58), moonWarm * 0.75);
            sky += moonGlowCol * lunarMie * moonAbove;
          }

          // Gentle filmic shoulder so sunlit highlights melt smoothly into white-gold without clipped color rings
          sky = sky / (1.0 + max(sky - vec3(0.92), vec3(0.0)) * 0.85);

          // 5. Seamless horizon blend with fog.color so distant ocean & mountains vanish cleanly
          float belowBlend = 1.0 - smoothstep(-0.02, 0.055, V.y);
          sky = mix(sky, uHorizonColor, belowBlend);

          gl_FragColor = vec4(clamp(sky, 0.0, 1.0), 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: true,
      fog: false,
      toneMapped: false,
    })
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(1550, 32, 20), skyDomeMat)
    skyDome.renderOrder = -3
    scene.add(skyDome)

    // --- PRE-BAKED ASTROPHOTOGRAPHY 3D MOON (1 Texture Fetch, Zero Loops, <0.01ms GPU!) ---
    const moonMat = new THREE.ShaderMaterial({
      uniforms: {
        uLunarMap: { value: lunarMapTex },
        uLightDir: { value: new THREE.Vector3(0.46, 0.26, 0.85).normalize() },
        uHorizonWarmth: { value: 0 },
        uOpacity: { value: 1 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vObjNormal;
        varying vec3 vLocalView;
        void main() {
          vUv = uv;
          vObjNormal = normalize(position);
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vec3 worldView = normalize(cameraPosition - wp.xyz);
          vLocalView = vec3(
            dot(modelMatrix[0].xyz, worldView),
            dot(modelMatrix[1].xyz, worldView),
            dot(modelMatrix[2].xyz, worldView)
          );
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uLunarMap;
        uniform vec3 uLightDir;
        uniform float uHorizonWarmth;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vObjNormal;
        varying vec3 vLocalView;

        void main() {
          vec4 tex = texture2D(uLunarMap, vUv);
          vec3 albedo = tex.rgb;
          float relief = tex.a;

          vec3 N = normalize(vObjNormal);
          vec3 V = normalize(vLocalView);
          vec3 L = normalize(uLightDir);

          float ndotl = dot(N, L);
          float ndotv = max(0.04, dot(N, V));

          // Smooth Lommel-Seeliger lunar regolith reflectance + subtle terminator micro-relief
          float termSoft = smoothstep(-0.14, 0.22, ndotl + (relief - 0.5) * 0.14);
          float lommel = (2.0 * max(0.0, ndotl)) / (max(0.0, ndotl) + ndotv + 0.24);
          float sunlit = termSoft * mix(lommel, pow(max(0.0, ndotl), 0.65) * 1.06, 0.42);

          // Soft sapphire Earthshine on the shaded limb so the full lunar sphere silhouette stays natural
          float darkMask = 1.0 - smoothstep(-0.16, 0.14, ndotl);
          vec3 earthshine = albedo * vec3(0.075, 0.115, 0.195) * darkMask;

          // Harvest-moon atmospheric warmth when low near the horizon
          vec3 tint = mix(vec3(1.00, 0.99, 0.96), vec3(1.00, 0.78, 0.50), uHorizonWarmth);
          vec3 col = albedo * tint * sunlit + earthshine;

          // Sub-pixel feathered edge anti-aliasing
          float limbSoft = smoothstep(0.0, 0.12, ndotv);
          gl_FragColor = vec4(clamp(col, 0.0, 1.0), uOpacity * limbSoft);
        }
      `,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      fog: false,
      toneMapped: false,
    })
    const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(20.5, 48, 36), moonMat)
    moonMesh.renderOrder = -1
    scene.add(moonMesh)

    // --- CELESTIAL OCEAN HORIZON WAVE-GLITTER REFLECTION PATH ---
    const waterShimmerMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0xffe49e) },
        uIntensity: { value: 0.45 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uIntensity;
        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        void main() {
          float xc = (vUv.x - 0.5) * 2.0;
          float halfWidth = mix(0.42, 0.16, vUv.y);
          float colMask = exp(-pow(xc / halfWidth, 2.0));
          float lenMask = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.72, vUv.y);

          float waveA = sin(vUv.y * 68.0 - uTime * 2.1 + sin(vUv.x * 16.0 + uTime * 0.7) * 1.4);
          float waveB = sin(vUv.y * 124.0 - uTime * 3.2 - vUv.x * 11.0);
          float sparkle = smoothstep(0.35, 0.96, waveA * 0.62 + waveB * 0.38);
          float rowJitter = 0.72 + 0.28 * hash21(vec2(floor(vUv.x * 28.0), floor(vUv.y * 54.0 - uTime * 1.5)));
          float softBase = 0.24 + 0.76 * sparkle * rowJitter;

          float alpha = colMask * lenMask * softBase * uIntensity;
          gl_FragColor = vec4(uColor * alpha, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      toneMapped: false,
    })
    const celestialWaterShimmer = new THREE.Mesh(
      new THREE.PlaneGeometry(118, 186),
      waterShimmerMat,
    )
    celestialWaterShimmer.rotation.x = -Math.PI / 2
    celestialWaterShimmer.position.set(-24, -0.68, -225)
    scene.add(celestialWaterShimmer)

    // Crisp pinpoint astronomical starfield anchored at infinity (camera-relative, behind Moon)
    const STAR_COUNT = 620
    const starPositions = new Float32Array(STAR_COUNT * 3)
    const starColors = new Float32Array(STAR_COUNT * 3)
    const starPalette = [
      new THREE.Color(0xffffff),
      new THREE.Color(0xdbeafe),
      new THREE.Color(0xfef3c7),
      new THREE.Color(0xe0e7ff),
    ]
    for (let i = 0; i < STAR_COUNT; i++) {
      const u = (i + 0.5) / STAR_COUNT
      const phi = Math.acos(1 - u * 0.91)
      const theta = i * 2.399963229728653
      const rad = 1150 + (i % 7) * 14
      starPositions[i * 3] = rad * Math.sin(phi) * Math.cos(theta)
      starPositions[i * 3 + 1] = rad * Math.cos(phi)
      starPositions[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta)
      const c = starPalette[i % starPalette.length]
      const brightness = 0.48 + ((i * 37) % 100) * 0.0052
      starColors[i * 3] = c.r * brightness
      starColors[i * 3 + 1] = c.g * brightness
      starColors[i * 3 + 2] = c.b * brightness
    }
    const starGeo = new THREE.BufferGeometry()
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3))
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3))
    const starMat = new THREE.PointsMaterial({
      size: 2.6,
      sizeAttenuation: false,
      map: starGlowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const starPoints = new THREE.Points(starGeo, starMat)
    starPoints.renderOrder = -2
    scene.add(starPoints)

    // =========================================================================
    // OCEAN + ORGANIC 3D NATURAL MOUNTAIN ISLANDS, BEACHES, FORESTS & WATERFALL
    // (ZERO RECTANGULAR CONCRETE SLABS, ZERO BOX SEAWALLS, ZERO HOCKEY-PUCKS!)
    // =========================================================================
    const oceanDayTex = createOceanShimmerTexture(false)
    disposableTextures.push(oceanDayTex)

    const oceanMat = new THREE.MeshStandardMaterial({
      map: oceanDayTex,
      roughness: 0.26,
      metalness: 0.18,
    })
    const oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(2800, 2800), oceanMat)
    oceanMesh.rotation.x = -Math.PI / 2
    oceanMesh.position.y = -0.72
    oceanMesh.receiveShadow = true
    scene.add(oceanMesh)

    const walkableRayMeshes: THREE.Object3D[] = []
    const naturalTerrain = buildNaturalArchipelagoTerrain({ compactMobile: isMobileTier })
    scene.add(naturalTerrain.group)
    walkableRayMeshes.push(...naturalTerrain.terrainMeshes, ...naturalTerrain.walkableMeshes)
    disposableTextures.push(...naturalTerrain.disposableTextures)

    // Subtle Glowing Emerald Voice-Sanctuary Threshold Stones framing the Torii Gate entry (x = 124.8)
    const sanctuaryMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.85,
    })
    const gateEntryX = 34 + GARDEN_SHIFT_X + GARDEN_EXTRA_X
    for (const tz of [1.4, 10.6]) {
      const marker = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.24, 10), sanctuaryMat)
      marker.position.set(gateEntryX, 0.12, tz)
      scene.add(marker)
    }

    // =========================================================================
    // COMMUNITY 8×8 VOXEL BUILDER PLAZA ON ISLAND 5 (+10, 0, +14)
    // =========================================================================
    const buildPadGroup = new THREE.Group()
    buildPadGroup.position.set(BUILD_PAD_CENTER[0], 0, BUILD_PAD_CENTER[1])
    scene.add(buildPadGroup)

    const padFrame = new THREE.Mesh(
      new THREE.BoxGeometry(7.8, 0.08, 7.8),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 }),
    )
    padFrame.position.y = 0.04
    padFrame.receiveShadow = true
    buildPadGroup.add(padFrame)

    const padSurface = new THREE.Mesh(
      new THREE.BoxGeometry(7.4, 0.1, 7.4),
      new THREE.MeshStandardMaterial({ color: 0xdfd3be, roughness: 0.84 }),
    )
    padSurface.position.y = 0.05
    padSurface.receiveShadow = true
    padSurface.userData.isBuildPad = true
    buildPadGroup.add(padSurface)
    walkableRayMeshes.push(padSurface)

    const padGrid = new THREE.GridHelper(7.4, 20, 0x64748b, 0x94a3b8)
    padGrid.position.y = BUILD_PAD_TOP_Y + 0.006
    buildPadGroup.add(padGrid)

    // World-integrated 3D LED plinth sign inviting visitors to click the 8×8 pad to build
    const buildPadSignTex = createLedSignTexture(
      '8×8 COMMUNITY VOXEL PAD',
      'CLICK PAD TO BUILD BLOCKS',
      '#38BDF8',
      '#081322',
    )
    disposableTextures.push(buildPadSignTex)
    const buildPadSign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 0.9),
      new THREE.MeshStandardMaterial({
        map: buildPadSignTex,
        emissive: 0x38bdf8,
        emissiveMap: buildPadSignTex,
        emissiveIntensity: 0.52,
        side: THREE.DoubleSide,
      }),
    )
    buildPadSign.position.set(0, 0.72, -4.15)
    buildPadGroup.add(buildPadSign)
    const buildPadSignPostL = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.72, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x475569 }),
    )
    buildPadSignPostL.position.set(-1.5, 0.36, -4.15)
    const buildPadSignPostR = buildPadSignPostL.clone()
    buildPadSignPostR.position.x = 1.5
    buildPadGroup.add(buildPadSignPostL, buildPadSignPostR)

    for (const [cx, cz] of [
      [-3.7, -3.7],
      [3.7, -3.7],
      [-3.7, 3.7],
      [3.7, 3.7],
    ]) {
      const beacon = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.28, 0.28),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.7,
        }),
      )
      beacon.position.set(cx, 0.16, cz)
      buildPadGroup.add(beacon)
    }

    const communityBlocksGroup = new THREE.Group()
    scene.add(communityBlocksGroup)

    const blockGhost = new THREE.Mesh(
      new THREE.BoxGeometry(BUILD_BLOCK_UNIT, BUILD_BLOCK_UNIT, BUILD_BLOCK_UNIT),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.42,
      }),
    )
    blockGhost.visible = false
    scene.add(blockGhost)

    const communityBlockGeo = new THREE.BoxGeometry(
      BUILD_BLOCK_UNIT - 0.015,
      BUILD_BLOCK_UNIT - 0.015,
      BUILD_BLOCK_UNIT - 0.015,
    )

    const syncBlocksToThree = (blocks: CommunityBlock[]) => {
      while (communityBlocksGroup.children.length > 0) {
        const ch = communityBlocksGroup.children[0]
        communityBlocksGroup.remove(ch)
        if (ch instanceof THREE.Mesh) {
          ;(ch.material as THREE.Material).dispose()
        }
      }
      for (const b of blocks) {
        const mesh = new THREE.Mesh(
          communityBlockGeo,
          new THREE.MeshStandardMaterial({
            color: b.color,
            roughness: 0.55,
            metalness: 0.12,
          }),
        )
        const [wx, wy, wz] = getBuildPadWorldPos(b.gx, b.gy, b.gz)
        mesh.position.set(wx, wy, wz)
        mesh.castShadow = true
        mesh.receiveShadow = true
        mesh.userData.communityBlock = b
        communityBlocksGroup.add(mesh)
      }
    }
    syncBlocksToThreeRef.current = syncBlocksToThree
    syncBlocksToThree(Array.from(customBlocksRef.current.values()))

    // =========================================================================
    // 42 INTERACTIVE SIT-ABLE SEAT MARKERS & HIT CYLINDERS
    // =========================================================================
    const seatMarkersGroup = new THREE.Group()
    scene.add(seatMarkersGroup)

    const seatHitGeo = new THREE.CylinderGeometry(0.56, 0.56, 1.15, 12)
    const seatRingGeo = new THREE.RingGeometry(0.24, 0.38, 20)
    const seatHitMeshes: THREE.Mesh[] = []
    const seatRingById = new Map<string, THREE.Mesh>()

    for (const seat of GARDEN_SEATS) {
      const hit = new THREE.Mesh(
        seatHitGeo,
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
      )
      hit.position.set(seat.x, seat.seatY + 0.25, seat.z)
      hit.userData.seatId = seat.id
      seatMarkersGroup.add(hit)
      seatHitMeshes.push(hit)

      const ring = new THREE.Mesh(
        seatRingGeo,
        new THREE.MeshBasicMaterial({
          color: seat.holdsCup ? 0xfbbf24 : 0x34d399,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
        }),
      )
      ring.rotation.x = -Math.PI / 2
      ring.position.set(seat.x, seat.seatY + 0.18, seat.z)
      seatMarkersGroup.add(ring)
      seatRingById.set(seat.id, ring)
    }

    // =========================================================================
    // 100% ORTHOGONAL 90° MANHATTAN FIBER-OPTIC DATA CONDUITS (75ms RACES FASTEST!)
    // =========================================================================
    interface ManhattanConduitPulse {
      mesh: THREE.Mesh
      pts: THREE.Vector3[]
      cumLens: number[]
      totalLen: number
      speed: number
      phase: number
    }
    const conduitPulses: ManhattanConduitPulse[] = []
    const pulseGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28)
    const junctionGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22)
    const conduitsStaticGroup = new THREE.Group()
    conduitsStaticGroup.name = 'conduits-static'
    scene.add(conduitsStaticGroup)
    const conduitMatFast = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 0.88,
      roughness: 0.28,
    })
    const conduitMatStd = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.88,
      roughness: 0.28,
    })

    for (let i = 0; i < CONDUIT_TARGETS.length; i++) {
      const ct = CONDUIT_TARGETS[i]
      const ms = Math.max(40, Math.round(latencyMapRef.current[ct.slug] ?? ct.defaultMs))
      const isUltraFast = ms <= 100
      const conduitMat = isUltraFast ? conduitMatFast : conduitMatStd

      // Sample 90° orthogonal waypoints (subdivided slightly across bridges so conduits hug deckY)
      const pts: THREE.Vector3[] = []
      for (let w = 0; w < ct.waypoints.length - 1; w++) {
        const [x0, z0] = ct.waypoints[w]
        const [x1, z1] = ct.waypoints[w + 1]
        const segLen = Math.hypot(x1 - x0, z1 - z0)
        const sub = Math.max(1, Math.ceil(segLen / 4))
        for (let s = 0; s < sub; s++) {
          const f = s / sub
          const px = x0 + (x1 - x0) * f
          const pz = z0 + (z1 - z0) * f
          pts.push(new THREE.Vector3(px, getSurfaceHeight(px, pz) + 0.09, pz))
        }
      }
      const lastWp = ct.waypoints[ct.waypoints.length - 1]
      pts.push(new THREE.Vector3(lastWp[0], getSurfaceHeight(lastWp[0], lastWp[1]) + 0.09, lastWp[1]))

      const cumLens: number[] = [0]
      let totalLen = 0
      for (let p = 0; p < pts.length - 1; p++) {
        const a = pts[p]
        const b = pts[p + 1]
        const d = a.distanceTo(b)
        totalLen += d
        cumLens.push(totalLen)
        if (d > 0.01) {
          const dx = b.x - a.x
          const dz = b.z - a.z
          const bar = new THREE.Mesh(
            new THREE.BoxGeometry(Math.abs(dx) > Math.abs(dz) ? d : 0.14, 0.11, Math.abs(dz) >= Math.abs(dx) ? d : 0.14),
            conduitMat,
          )
          bar.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, (a.z + b.z) * 0.5)
          conduitsStaticGroup.add(bar)
        }
      }

      // Corner junction beacons
      for (const [jx, jz] of ct.waypoints) {
        const node = new THREE.Mesh(junctionGeo, conduitMat)
        node.position.set(jx, getSurfaceHeight(jx, jz) + 0.12, jz)
        conduitsStaticGroup.add(node)
      }

      const speed = 0.28 * (75 / ms)
      for (let p = 0; p < 2; p++) {
        const pulse = new THREE.Mesh(
          pulseGeo,
          new THREE.MeshBasicMaterial({ color: isUltraFast ? 0x6ee7b7 : 0xbae6fd }),
        )
        scene.add(pulse)
        conduitPulses.push({
          mesh: pulse,
          pts,
          cumLens,
          totalLen: Math.max(0.1, totalLen),
          speed,
          phase: (i * 0.17 + p * 0.5) % 1,
        })
      }
    }
    batchStaticMeshesInGroup(conduitsStaticGroup, { sectorSize: 96 })

    // =========================================================================
    // SPATIAL 48m×48m CHUNKED MICRO-VOXEL WORLD + REALISTIC MACRO-CITY ZONES
    // (FRUSTUM-CULLED PER SECTOR WITH MACRO & FINE-DETAIL DISTANCE LOD TIERS!)
    // =========================================================================
    const voxelBuilder = new MicroVoxelBuilder(0.24)
    sculptNorthWestDioramas(voxelBuilder)
    sculptSouthEastDioramas(voxelBuilder)
    const macroZones = buildMacroCityAndNatureZones(voxelBuilder)
    scene.add(macroZones.group)
    walkableRayMeshes.push(...macroZones.walkableMeshes)
    disposableTextures.push(...macroZones.disposableTextures)

    const builtWorld = voxelBuilder.buildChunked(isMobileTier ? 56 : 48, {
      skipDetailTier: isMobileTier,
    })
    const voxelChunkClickableMeshes: THREE.Object3D[] = []
    for (let ci = 0; ci < builtWorld.chunks.length; ci++) {
      const ch = builtWorld.chunks[ci]
      scene.add(ch.mesh)
      voxelChunkClickableMeshes.push(ch.mesh)
      if (ch.detailMesh) scene.add(ch.detailMesh)
      if (ch.glowMesh) scene.add(ch.glowMesh)
    }

    // 10 Always-Visible Unshadowed District & Bridge Nightfall PointLights
    // (Kept visible=true with intensity=0 at midday so Three.js NEVER recompiles shaders on nightfall!)
    const nightDistrictLights: Array<{ light: THREE.PointLight; maxIntensity: number }> = []
    const districtLightSpecs: Array<[number, number, number, number, number, number]> = [
      // [x, y, z, colorHex, maxIntensity, distance]
      [-2, 14, -38, 0x38bdf8, 2.6, 62], // Hyperscale DC & Quantum Core
      [-79.6, 14, -18, 0xfb7185, 2.4, 62], // 83.2m Istanbul Bosphorus Bridge midpoint
      [...(() => { const [x, z] = remapOrigXZ(-96, -36); return [x, 12, z] as const })(), 0xfde68a, 2.6, 62], // West Metropolis North
      [...(() => { const [x, z] = remapOrigXZ(-96, 2); return [x, 10, z] as const })(), 0xfbbf24, 2.6, 62], // AutoHub / Servos / GemGym
      [-157.2, 14, 61.4, 0xfb923c, 2.4, 62], // 78.8m US Golden Gate Bridge midpoint
      [...(() => { const [x, z] = remapOrigXZ(-96, 84); return [x, 11, z] as const })(), 0xfde047, 2.8, 66], // Niro Village Square
      [0, 14, 57.4, 0xbae6fd, 2.4, 64], // 86.8m Central Twin-Pylon Cable-Stayed Bridge midpoint
      [...(() => { const [x, z] = remapOrigXZ(-4, 76); return [x, 11, z] as const })(), 0x5eead4, 2.5, 62], // FenTec & GCM / RadAssist
      [84.4, 13, 6, 0xf59e0b, 2.6, 62], // 80.8m 5-Arch China Dragon Bridge midpoint
      [...(() => { const [x, z] = remapOrigXZ(94, -8); return [x, 9, z] as const })(), 0xfbbf24, 2.6, 62], // Hangout Garden Sanctuary
    ]
    for (const [lx, ly, lz, colorHex, maxIntensity, dist] of districtLightSpecs) {
      const pl = new THREE.PointLight(colorHex, 0, dist, 1.6)
      pl.position.set(lx, ly, lz)
      pl.castShadow = false
      scene.add(pl)
      nightDistrictLights.push({ light: pl, maxIntensity })
    }

    // 1 Reusable Warm Indoor Ceiling Light (moves to whichever building interior the player enters)
    const interiorRoomLight = new THREE.PointLight(0xfff7ed, 0, 15, 1.35)
    interiorRoomLight.position.set(0, 3, 0)
    interiorRoomLight.castShadow = false
    scene.add(interiorRoomLight)

    // 12 World-Integrated Glowing 3D Doorway Welcome Mats (Click to Walk Straight Inside!)
    const doorMatsGroup = new THREE.Group()
    doorMatsGroup.name = 'walk-in-doorway-mats'
    scene.add(doorMatsGroup)
    const doorMatHitMeshes: THREE.Mesh[] = []
    const doorMatBaseGeo = new THREE.BoxGeometry(1.9, 0.05, 0.96)
    const doorMatStripGeo = new THREE.BoxGeometry(1.62, 0.06, 0.24)
    const doorMatBaseMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.72,
      metalness: 0.2,
    })
    for (const eb of ENTERABLE_BUILDINGS) {
      const mg = new THREE.Group()
      mg.position.set(eb.doorMatPos[0], 0.04, eb.doorMatPos[1])
      mg.rotation.y = eb.doorRotY
      doorMatsGroup.add(mg)

      const base = new THREE.Mesh(doorMatBaseGeo, doorMatBaseMat)
      base.receiveShadow = true
      base.userData.enterableBuildingId = eb.landmarkId
      mg.add(base)
      doorMatHitMeshes.push(base)

      const strip = new THREE.Mesh(
        doorMatStripGeo,
        new THREE.MeshBasicMaterial({ color: eb.accentHex }),
      )
      strip.position.y = 0.015
      strip.userData.enterableBuildingId = eb.landmarkId
      mg.add(strip)
      doorMatHitMeshes.push(strip)
    }

    // =========================================================================
    // FAMOUS MONUMENTAL BRIDGES + GROUND-LEVEL INTER-ISLAND HIGHWAYS & TRAFFIC
    // =========================================================================
    const highways = buildCityHighwaysAndTraffic()
    scene.add(highways.group)
    walkableRayMeshes.push(...highways.walkableMeshes)
    const dynamicHighwayColliders: SolidCollider[] = [
      ...highways.colliders,
      ...macroZones.colliders,
    ]
    disposableTextures.push(...highways.disposableTextures)

    // =========================================================================
    // ANIMATED LANDMARK ASSEMBLIES (NORTH-WEST + SOUTH-EAST) & 15 NPC SCENARIOS
    // =========================================================================
    const nwAssemblies = buildNorthWestAnimatedAssemblies(scene)
    const seAssemblies = buildSouthEastAnimatedAssemblies(scene)
    disposableTextures.push(...nwAssemblies.disposableTextures, ...seAssemblies.disposableTextures)
    const landmarkClickableMeshes: THREE.Object3D[] = [
      ...voxelChunkClickableMeshes,
      ...nwAssemblies.clickableMeshes,
      ...seAssemblies.clickableMeshes,
    ]

    const npcScenarios = buildProjectNpcScenarios()
    scene.add(npcScenarios.group)

    // =========================================================================
    // TRUE PER-OBJECT 3D SPATIAL POSITIONAL AUDIO ENGINE (TAXIS, BOATS, SHIPS, NPCS)
    // =========================================================================
    const spatialAudio = new SpatialWorldAudioEngine({ isMobileTier })
    spatialAudioRef.current = spatialAudio
    spatialAudio.setEnabled(worldSoundEnabledRef.current)
    spatialAudio.registerEmitters(highways.soundEmitters)
    spatialAudio.registerEmitters(npcScenarios.soundEmitters)
    spatialAudio.registerEmitters(macroZones.soundEmitters)

    // Key diorama & sanctuary landmark voices (waterfalls, campfire, roastery, fountain, DC, quantum, pumpjack)
    const gardenShift = GARDEN_SHIFT_X + GARDEN_EXTRA_X
    spatialAudio.registerEmitters([
      createOwnedSoundEmitter({
        id: 'diorama-garden-waterfall',
        kind: 'waterfall',
        label: 'Sakura Cliff Garden Waterfall',
        x: 72.2 + gardenShift,
        y: 2.2,
        z: -31.5,
      }),
      createOwnedSoundEmitter({
        id: 'diorama-garden-campfire',
        kind: 'campfire',
        label: 'Sunken Fireside Campfire',
        x: 78.0 + gardenShift,
        y: 0.9,
        z: 20.0,
      }),
      createOwnedSoundEmitter({
        id: 'diorama-garden-espresso',
        kind: 'espresso',
        label: 'Garden Cafeteria Espresso Bar',
        x: 48.0 + gardenShift,
        y: 1.4,
        z: -20.5,
      }),
      createOwnedSoundEmitter({
        id: 'diorama-garden-fountain',
        kind: 'fountain',
        label: 'Garden Marble Fountain',
        x: 48.0 + gardenShift,
        y: 1.2,
        z: 8.0,
      }),
      createOwnedSoundEmitter({
        id: 'diorama-hyperscale-dc-core',
        kind: 'datacenter',
        label: 'Hyperscale Data Center Chiller Core',
        x: -6.0,
        y: 4.5,
        z: -38.0,
      }),
      createOwnedSoundEmitter({
        id: 'diorama-quantum-chandelier',
        kind: 'quantum',
        label: 'Quantum Lab Dilution Chandelier',
        x: 25.0,
        y: 4.0,
        z: -38.0,
      }),
      createOwnedSoundEmitter({
        id: 'diorama-career-pumpjack',
        kind: 'pumpjack',
        label: 'Career HQ Energy Pumpjack',
        x: 24.0,
        y: 1.8,
        z: -1.92,
      }),
    ])

    const listenerEarPos = new THREE.Vector3()
    const listenerFwd = new THREE.Vector3(0, 0, -1)
    const listenerUp = new THREE.Vector3(0, 1, 0)
    ;(
      window as unknown as {
        __soualaGetAudioDiagnostics?: () => SpatialAudioDiagnostics
      }
    ).__soualaGetAudioDiagnostics = () => spatialAudio.getDiagnostics()

    // Subtle landmark highlight rings
    const landmarkRings = new Map<string, THREE.Mesh>()
    for (const lm of LANDMARKS) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(3.2, 3.65, 36),
        new THREE.MeshBasicMaterial({
          color: lm.accent,
          transparent: true,
          opacity: 0.14,
          side: THREE.DoubleSide,
        }),
      )
      ring.rotation.x = -Math.PI / 2
      ring.position.set(lm.position[0], 0.055, lm.position[2])
      scene.add(ring)
      landmarkRings.set(lm.id, ring)
    }

    // Walk-to-point ground ripple indicator
    const walkTargetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.52, 24),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      }),
    )
    walkTargetRing.rotation.x = -Math.PI / 2
    walkTargetRing.position.y = 0.07
    walkTargetRing.visible = false
    scene.add(walkTargetRing)

    // =========================================================================
    // 3D LOCATOR ECHO WAVE SYSTEM (SPACE KEY) + TELEPORT ARRIVAL / BLOCKED FX
    // =========================================================================
    const echoWavesGroup = new THREE.Group()
    echoWavesGroup.name = 'player-echo-waves'
    scene.add(echoWavesGroup)

    const ECHO_POOL_SIZE = 6
    const ECHO_DURATION = 1.85
    const echoWavePlaneGeo = new THREE.PlaneGeometry(116, 116)
    const echoPillarGeo = new THREE.CylinderGeometry(0.22, 1.25, 48, 20, 1, true)
    const echoXrayRingGeo = new THREE.RingGeometry(0.75, 1.22, 32)

    interface EchoBurstSlot {
      active: boolean
      startMs: number
      duration: number
      originX: number
      originY: number
      originZ: number
      groundMesh: THREE.Mesh
      groundMat: THREE.ShaderMaterial
      pillarMesh: THREE.Mesh
      pillarMat: THREE.ShaderMaterial
      xrayMesh: THREE.Mesh
      xrayMat: THREE.MeshBasicMaterial
    }

    const echoWaveVert = /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `
    const echoWaveFrag = /* glsl */ `
      uniform float uProgress;
      uniform vec3 uColor;
      varying vec2 vUv;

      float sonarRing(float dist, float p, float width, float trail) {
        if (p <= 0.0 || p >= 1.0) return 0.0;
        float radius = mix(0.015, 0.96, 1.0 - pow(1.0 - p, 1.65));
        float d = dist - radius;
        // Crisp leading crest + soft inner wake
        float crest = exp(-pow(d / width, 2.0));
        float wake = d < 0.0 ? exp(d / trail) * smoothstep(0.0, 0.03, radius - dist) * 0.42 : 0.0;
        float lifeFade = (1.0 - smoothstep(0.55, 1.0, p)) * smoothstep(0.0, 0.06, p);
        return (crest + wake) * lifeFade;
      }

      void main() {
        vec2 centered = (vUv - 0.5) * 2.0;
        float dist = length(centered);
        if (dist > 1.0) discard;

        float p1 = uProgress;
        float p2 = clamp((uProgress - 0.14) / 0.86, 0.0, 1.0);
        float p3 = clamp((uProgress - 0.28) / 0.72, 0.0, 1.0);

        float w1 = sonarRing(dist, p1, 0.028, 0.085);
        float w2 = sonarRing(dist, p2, 0.024, 0.072) * 0.82;
        float w3 = sonarRing(dist, p3, 0.020, 0.060) * 0.65;

        // Bright avatar origin pulse at launch so player's exact spot flashes instantly
        float originFlash = exp(-dist * 14.0) * (1.0 - smoothstep(0.0, 0.48, uProgress)) * 0.95;

        float wave = clamp(w1 + w2 + w3 + originFlash, 0.0, 1.0);
        float edgeMask = 1.0 - smoothstep(0.90, 1.0, dist);
        float alpha = clamp(wave * 0.92 * edgeMask, 0.0, 0.94);
        if (alpha < 0.01) discard;

        // High-contrast crisp bright crest over saturated teal-emerald body (readable in bright daylight AND night!)
        vec3 deepTone = uColor * 0.52;
        vec3 brightCrest = mix(uColor, vec3(0.94, 1.0, 0.99), 0.72);
        vec3 col = mix(deepTone, brightCrest, smoothstep(0.22, 0.82, wave));
        gl_FragColor = vec4(col, alpha);
      }
    `

    const echoPillarVert = /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `
    const echoPillarFrag = /* glsl */ `
      uniform float uProgress;
      uniform vec3 uColor;
      varying vec2 vUv;

      void main() {
        float life = (1.0 - smoothstep(0.25, 1.0, uProgress)) * smoothstep(0.0, 0.08, uProgress);
        float vertical = pow(1.0 - vUv.y, 1.25) * smoothstep(0.0, 0.05, vUv.y);
        float scan = 0.78 + 0.22 * sin(vUv.y * 28.0 - uProgress * 22.0);
        float alpha = vertical * life * scan * 0.78;
        if (alpha < 0.008) discard;
        vec3 col = mix(uColor, vec3(0.92, 1.0, 1.0), 0.45 * (1.0 - vUv.y));
        gl_FragColor = vec4(col, alpha);
      }
    `

    const echoPool: EchoBurstSlot[] = []
    for (let i = 0; i < ECHO_POOL_SIZE; i++) {
      const groundMat = new THREE.ShaderMaterial({
        uniforms: {
          uProgress: { value: 0 },
          uColor: { value: new THREE.Color(0x34d399) },
        },
        vertexShader: echoWaveVert,
        fragmentShader: echoWaveFrag,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
        toneMapped: false,
      })
      const groundMesh = new THREE.Mesh(echoWavePlaneGeo, groundMat)
      groundMesh.rotation.x = -Math.PI / 2
      groundMesh.renderOrder = 6
      groundMesh.visible = false
      groundMesh.frustumCulled = false
      echoWavesGroup.add(groundMesh)

      const pillarMat = new THREE.ShaderMaterial({
        uniforms: {
          uProgress: { value: 0 },
          uColor: { value: new THREE.Color(0x38bdf8) },
        },
        vertexShader: echoPillarVert,
        fragmentShader: echoPillarFrag,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        fog: false,
        toneMapped: false,
      })
      const pillarMesh = new THREE.Mesh(echoPillarGeo, pillarMat)
      pillarMesh.renderOrder = 8
      pillarMesh.visible = false
      pillarMesh.frustumCulled = false
      echoWavesGroup.add(pillarMesh)

      const xrayMat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthTest: false,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      })
      const xrayMesh = new THREE.Mesh(echoXrayRingGeo, xrayMat)
      xrayMesh.rotation.x = -Math.PI / 2
      xrayMesh.renderOrder = 14
      xrayMesh.visible = false
      xrayMesh.frustumCulled = false
      echoWavesGroup.add(xrayMesh)

      echoPool.push({
        active: false,
        startMs: 0,
        duration: ECHO_DURATION,
        originX: 0,
        originY: 0,
        originZ: 0,
        groundMesh,
        groundMat,
        pillarMesh,
        pillarMat,
        xrayMesh,
        xrayMat,
      })
    }

    // Pooled Teleport Accepted / Rejected Feedback Rings
    const TELEPORT_FX_POOL = 4
    const teleportRingGeo = new THREE.RingGeometry(0.42, 0.78, 28)
    const teleportBeamGeo = new THREE.CylinderGeometry(0.14, 0.72, 10, 14, 1, true)
    interface TeleportFxSlot {
      active: boolean
      accepted: boolean
      startMs: number
      duration: number
      ringMesh: THREE.Mesh
      ringMat: THREE.MeshBasicMaterial
      beamMesh: THREE.Mesh
      beamMat: THREE.MeshBasicMaterial
    }
    const teleportFxPool: TeleportFxSlot[] = []
    for (let i = 0; i < TELEPORT_FX_POOL; i++) {
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      })
      const ringMesh = new THREE.Mesh(teleportRingGeo, ringMat)
      ringMesh.rotation.x = -Math.PI / 2
      ringMesh.renderOrder = 9
      ringMesh.visible = false
      echoWavesGroup.add(ringMesh)

      const beamMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      })
      const beamMesh = new THREE.Mesh(teleportBeamGeo, beamMat)
      beamMesh.renderOrder = 9
      beamMesh.visible = false
      echoWavesGroup.add(beamMesh)

      teleportFxPool.push({
        active: false,
        accepted: true,
        startMs: 0,
        duration: 0.65,
        ringMesh,
        ringMat,
        beamMesh,
        beamMat,
      })
    }

    let echoCount = 0
    let teleportCount = 0
    let lastSpaceEchoMs = 0

    const playEchoChimeSafe = () => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!AudioCtx) return
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx()
        }
        const ctx = audioCtxRef.current
        if (!ctx) return
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {})
        }
        if (ctx.state !== 'running') return
        const now = ctx.currentTime
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(587.33, now)
        osc.frequency.exponentialRampToValueAtTime(880.0, now + 0.16)
        gain.gain.setValueAtTime(0.0001, now)
        gain.gain.linearRampToValueAtTime(0.04, now + 0.022)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 0.36)
      } catch {
        // Silently ignore if autoplay or WebAudio is restricted
      }
    }

    const spawnTeleportFx = (x: number, y: number, z: number, accepted: boolean) => {
      let slot = teleportFxPool.find((s) => !s.active)
      if (!slot) {
        slot = teleportFxPool.reduce((oldest, cur) =>
          cur.startMs < oldest.startMs ? cur : oldest,
        )
      }
      slot.active = true
      slot.accepted = accepted
      slot.startMs = performance.now()
      slot.duration = accepted ? 0.68 : 0.52
      slot.ringMat.color.setHex(accepted ? 0x34d399 : 0xfb7185)
      slot.ringMat.opacity = 0.92
      slot.ringMesh.position.set(x, Math.max(-0.66, y + 0.1), z)
      slot.ringMesh.scale.setScalar(accepted ? 0.55 : 0.7)
      slot.ringMesh.visible = true

      if (accepted) {
        slot.beamMat.color.setHex(0x38bdf8)
        slot.beamMat.opacity = 0.55
        slot.beamMesh.position.set(x, y + 5.0, z)
        slot.beamMesh.scale.set(1, 0.25, 1)
        slot.beamMesh.visible = true
      } else {
        slot.beamMesh.visible = false
      }
    }

    const dispatchEchoWave = (
      x?: number,
      y?: number,
      z?: number,
      colorHex?: string,
      isSelf = true,
    ) => {
      const ox = typeof x === 'number' && Number.isFinite(x) ? x : selfPoseRef.current.x
      const oy = typeof y === 'number' && Number.isFinite(y) ? y : selfPoseRef.current.y
      const oz = typeof z === 'number' && Number.isFinite(z) ? z : selfPoseRef.current.z
      const colStr = colorHex || (isSelf ? '#34D399' : '#38BDF8')

      let slot = echoPool.find((s) => !s.active)
      if (!slot) {
        slot = echoPool.reduce((oldest, cur) => (cur.startMs < oldest.startMs ? cur : oldest))
      }
      const nowMs = performance.now()
      slot.active = true
      slot.startMs = nowMs
      slot.duration = ECHO_DURATION
      slot.originX = ox
      slot.originY = oy
      slot.originZ = oz

      slot.groundMat.uniforms.uProgress.value = 0.001
      ;(slot.groundMat.uniforms.uColor.value as THREE.Color).set(colStr)
      slot.groundMesh.position.set(ox, oy + 0.16, oz)
      slot.groundMesh.visible = true

      slot.pillarMat.uniforms.uProgress.value = 0.001
      ;(slot.pillarMat.uniforms.uColor.value as THREE.Color).set(isSelf ? '#38BDF8' : colStr)
      slot.pillarMesh.position.set(ox, oy + 24.0, oz)
      slot.pillarMesh.scale.set(1, 0.08, 1)
      slot.pillarMesh.visible = true

      slot.xrayMat.color.set(colStr)
      slot.xrayMat.opacity = 0.92
      slot.xrayMesh.position.set(ox, oy + 0.4, oz)
      slot.xrayMesh.scale.setScalar(0.8)
      slot.xrayMesh.visible = true

      if (isSelf) {
        echoCount += 1
        selfEchoFlashUntilRef.current = nowMs + 1650
        if (rootElRef.current) {
          rootElRef.current.dataset.echoCount = String(echoCount)
          rootElRef.current.dataset.echoActive = 'true'
        }
        playEchoChimeSafe()
        const payload = {
          type: 'echo',
          x: Number(ox.toFixed(2)),
          y: Number(oy.toFixed(2)),
          z: Number(oz.toFixed(2)),
          color: selfProfileRef.current.jacketColor,
        }
        const ws = wsRef.current
        if (ws && ws.readyState === WebSocket.OPEN) {
          try {
            ws.send(JSON.stringify(payload))
          } catch {}
        } else if (bcRef.current) {
          try {
            bcRef.current.postMessage({ ...payload, _senderId: selfIdRef.current })
          } catch {}
        }
      }
    }
    dispatchEchoRef.current = dispatchEchoWave

    const walkableTeleportSet = new Set<THREE.Object3D>(walkableRayMeshes)
    const naturalTerrainMeshSet = new Set<THREE.Object3D>(naturalTerrain.terrainMeshes)

    // Programmatic helper hooks for deterministic automated tests (read-only screen projection + echo)
    const projHelperVec = new THREE.Vector3()
    ;(
      window as unknown as {
        __soualaDispatchEcho?: () => void
        __soualaProjectWorldToScreen?: (
          wx: number,
          wy: number,
          wz: number,
        ) => { x: number; y: number; inFront: boolean }
      }
    ).__soualaDispatchEcho = () => dispatchEchoWave()
    ;(
      window as unknown as {
        __soualaProjectWorldToScreen?: (
          wx: number,
          wy: number,
          wz: number,
        ) => { x: number; y: number; inFront: boolean }
      }
    ).__soualaProjectWorldToScreen = (wx: number, wy: number, wz: number) => {
      const rect = renderer.domElement.getBoundingClientRect()
      projHelperVec.set(wx, wy, wz).project(camera)
      const inFront = projHelperVec.z > -1 && projHelperVec.z < 1
      return {
        x: rect.left + (projHelperVec.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-projHelperVec.y * 0.5 + 0.5) * rect.height,
        inFront,
      }
    }

    // =========================================================================
    // CONTROLLABLE SELF AVATAR + REAL-TIME REMOTE PLAYER AVATARS
    // =========================================================================
    const selfAvatar = createPlayerAvatar(
      selfProfileRef.current.jacketColor,
      selfProfileRef.current.hat,
      true,
    )
    selfAvatar.root.position.set(selfPoseRef.current.x, 0, selfPoseRef.current.z)
    scene.add(selfAvatar.root)

    const remoteAvatars = new Map<string, VoxelAvatarHandle>()

    // =========================================================================
    // POINTER, ORBIT/PAN/WALK, RAYCASTING, SEAT CLICKING & BLOCK PLACEMENT
    // =========================================================================
    const raycaster = new THREE.Raycaster()
    const pointerNdc = new THREE.Vector2()
    const camCurrent = {
      target: new THREE.Vector3(...OVERVIEW_CAMERA.target),
      yaw: OVERVIEW_CAMERA.yaw,
      pitch: OVERVIEW_CAMERA.pitch,
      distance: OVERVIEW_CAMERA.distance,
    }
    const camLookTarget = new THREE.Vector3(...OVERVIEW_CAMERA.target)

    // =========================================================================
    // NATURAL HORIZON-TO-HORIZON DAY/NIGHT SWEEP (ZERO CIRCULAR PATH, ZERO CAMERA HIJACK)
    // =========================================================================
    let celestialAngle = Math.PI * 0.5 // Natural Day sky; advances +π per toggle in 2.2s
    let celestialTargetAngle = Math.PI * 0.5
    const celestialAnim = {
      active: false,
      startTimeMs: 0,
      duration: 2.2,
      startAngle: Math.PI * 0.5,
      endAngle: Math.PI * 0.5,
    }

    triggerDayNightTransitionRef.current = () => {
      celestialTargetAngle += Math.PI
      celestialAnim.active = true
      celestialAnim.startTimeMs = performance.now()
      celestialAnim.startAngle = celestialAngle
      celestialAnim.endAngle = celestialTargetAngle
    }

    let isDragging = false
    let dragButton = 0
    let dragMoved = false
    let lastPointerX = 0
    let lastPointerY = 0
    let hoveredLandmarkId: string | null = null
    let hoveredSeatId: string | null = null
    let lockToastTimer: number | null = null

    const keysDown = new Set<string>()
    let selfJumpVel = 0
    let selfVelX = 0
    let selfVelZ = 0

    const requestPointerLockSafe = () => {
      if (isTouchPrimary) return
      try {
        const res = renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined
        if (res && typeof res.catch === 'function') res.catch(() => {})
      } catch {}
    }

    const exitPointerLockSafe = () => {
      try {
        if (document.pointerLockElement === renderer.domElement) {
          document.exitPointerLock?.()
        }
      } catch {}
    }

    const onPointerLockChange = () => {
      const locked = document.pointerLockElement === renderer.domElement
      pointerLockedRef.current = locked
      setPointerLocked(locked)
      if (locked) {
        isDragging = false
        setLockToastVisible(true)
        if (lockToastTimer !== null) window.clearTimeout(lockToastTimer)
        lockToastTimer = window.setTimeout(() => setLockToastVisible(false), 2600)
      } else {
        setLockToastVisible(false)
      }
    }

    const enterGameCamera = (wantLock = false) => {
      setCameraMode('walk')
      cameraModeRef.current = 'walk'
      setInspectorOpen(false)
      setBuildMode(false)
      setChatPopoverOpen(false)
      setPlayersPopoverOpen(false)
      camDesiredRef.current.target.set(
        selfPoseRef.current.x,
        selfPoseRef.current.y + 1.48,
        selfPoseRef.current.z,
      )
      camDesiredRef.current.distance = clamp(camDesiredRef.current.distance, 4.5, 11.5)
      if (camDesiredRef.current.distance > 11.5 || camDesiredRef.current.distance < 4.5) {
        camDesiredRef.current.distance = 7.8
      } else {
        camDesiredRef.current.distance = 7.8
      }
      camDesiredRef.current.pitch = 0.22
      camDesiredRef.current.yaw = selfPoseRef.current.rotY + Math.PI
      if (wantLock && !isTouchPrimary) {
        requestPointerLockSafe()
      }
    }

    togglePointerLockRef.current = (forceState?: boolean) => {
      const targetLock = forceState ?? !pointerLockedRef.current
      if (targetLock) {
        if (cameraModeRef.current !== 'walk') {
          enterGameCamera(true)
        } else {
          requestPointerLockSafe()
        }
      } else {
        exitPointerLockSafe()
      }
    }

    toggleGameModeRef.current = (wantLock = true) => {
      if (cameraModeRef.current === 'walk') {
        exitPointerLockSafe()
        setCameraMode('orbit')
        cameraModeRef.current = 'orbit'
        camDesiredRef.current.distance = clamp(camDesiredRef.current.distance * 4.5, 42, 168)
        camDesiredRef.current.pitch = 0.44
      } else {
        enterGameCamera(wantLock)
      }
    }

    recentreRef.current = () => {
      exitPointerLockSafe()
      setCameraMode('orbit')
      cameraModeRef.current = 'orbit'
      camDesiredRef.current.target.set(...OVERVIEW_CAMERA.target)
      camDesiredRef.current.yaw = OVERVIEW_CAMERA.yaw
      camDesiredRef.current.pitch = OVERVIEW_CAMERA.pitch
      camDesiredRef.current.distance = OVERVIEW_CAMERA.distance
    }

    const updatePointerNdc = (clientX: number, clientY: number) => {
      if (pointerLockedRef.current) {
        pointerNdc.set(0, 0)
        return
      }
      const rect = renderer.domElement.getBoundingClientRect()
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1
    }

    const hitTestBuildPad = (): {
      gx: number
      gy: number
      gz: number
      hitBlock?: CommunityBlock
    } | null => {
      raycaster.setFromCamera(pointerNdc, camera)
      const targets: THREE.Object3D[] = [padSurface, buildPadSign, ...communityBlocksGroup.children]
      const hits = raycaster.intersectObjects(targets, false)
      if (hits.length === 0) return null
      const hit = hits[0]
      if (hit.object.userData.communityBlock) {
        const blk = hit.object.userData.communityBlock as CommunityBlock
        const n = hit.face?.normal ?? new THREE.Vector3(0, 1, 0)
        return {
          gx: clamp(blk.gx + Math.round(n.x), -16, 16),
          gy: clamp(blk.gy + Math.round(n.y), 0, 16),
          gz: clamp(blk.gz + Math.round(n.z), -16, 16),
          hitBlock: blk,
        }
      }
      const p = hit.point
      return {
        gx: clamp(Math.round((p.x - BUILD_PAD_CENTER[0]) / BUILD_BLOCK_UNIT), -10, 10),
        gy: 0,
        gz: clamp(Math.round((p.z - BUILD_PAD_CENTER[1]) / BUILD_BLOCK_UNIT), -10, 10),
      }
    }

    const hitTestSeat = (): GardenSeat | null => {
      raycaster.setFromCamera(pointerNdc, camera)
      const hits = raycaster.intersectObjects(seatHitMeshes, false)
      if (hits.length === 0) return null
      const sid = hits[0].object.userData.seatId as string | undefined
      return sid ? SEAT_BY_ID.get(sid) ?? null : null
    }

    const hitTestDoorMat = (): EnterableBuilding | null => {
      raycaster.setFromCamera(pointerNdc, camera)
      const hits = raycaster.intersectObjects(doorMatHitMeshes, false)
      if (hits.length === 0) return null
      const bid = hits[0].object.userData.enterableBuildingId as string | undefined
      return bid ? ENTERABLE_BY_LANDMARK.get(bid) ?? null : null
    }

    const hitTestBridgePortal = (): BridgeTravelPortal | null => {
      raycaster.setFromCamera(pointerNdc, camera)
      const hits = raycaster.intersectObjects(macroZones.portalHitMeshes, false)
      if (hits.length === 0) return null
      const pid = hits[0].object.userData.bridgePortalId as string | undefined
      return pid ? BRIDGE_PORTAL_BY_ID.get(pid) ?? null : null
    }

    const bridgeCruise = {
      active: false,
      startTimeMs: 0,
      duration: 2.1,
      startX: 0,
      startZ: 0,
      endX: 0,
      endZ: 0,
      arrivalYaw: 0.4,
      portalId: '',
    }

    const startBridgeCruise = (portal: BridgeTravelPortal) => {
      if (seatedSeatIdRef.current) {
        standUpRef.current?.(true)
      }
      walkTargetRef.current = null
      walkTargetRing.visible = false
      setInspectorOpen(false)
      setBuildMode(false)
      setChatPopoverOpen(false)
      setPlayersPopoverOpen(false)

      bridgeCruise.active = true
      bridgeCruise.startTimeMs = performance.now()
      bridgeCruise.duration = 2.1
      bridgeCruise.startX = portal.fromPos[0]
      bridgeCruise.startZ = portal.fromPos[1]
      bridgeCruise.endX = portal.toPos[0]
      bridgeCruise.endZ = portal.toPos[1]
      bridgeCruise.arrivalYaw = portal.arrivalYaw
      bridgeCruise.portalId = portal.id

      selfPoseRef.current.x = portal.fromPos[0]
      selfPoseRef.current.z = portal.fromPos[1]
      selfPoseRef.current.y = getSurfaceHeight(portal.fromPos[0], portal.fromPos[1])
      selfPoseRef.current.rotY = Math.atan2(
        portal.toPos[0] - portal.fromPos[0],
        portal.toPos[1] - portal.fromPos[1],
      )
      camDesiredRef.current.distance = clamp(camDesiredRef.current.distance, 26, 72)
      camDesiredRef.current.pitch = clamp(camDesiredRef.current.pitch, 0.24, 0.46)
    }

    // Allow programmatic or keyboard bridge transit triggers cleanly
    ;(window as unknown as { __soualaCrossBridge?: (portalId: string) => boolean }).__soualaCrossBridge = (
      portalId: string,
    ) => {
      const p = BRIDGE_PORTAL_BY_ID.get(portalId)
      if (!p) return false
      startBridgeCruise(p)
      return true
    }

    const hitTestLandmark = (): LandmarkMeta | null => {
      raycaster.setFromCamera(pointerNdc, camera)
      const visibleClickables = landmarkClickableMeshes.filter((m) => m.visible)
      const hits = raycaster.intersectObjects(visibleClickables, false)
      for (const h of hits) {
        const instMap = h.object.userData.instanceToLandmark as Map<number, string> | undefined
        if (instMap && h.instanceId !== undefined) {
          const lmId = instMap.get(h.instanceId)
          if (lmId) {
            return LANDMARKS.find((l) => l.id === lmId) ?? null
          }
        }
        const directId = h.object.userData.landmarkId as string | undefined
        if (directId) {
          return LANDMARKS.find((l) => l.id === directId) ?? null
        }
      }
      return null
    }

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault()
    }

    const onPointerDown = (e: PointerEvent) => {
      if (worldSoundEnabledRef.current) {
        spatialAudio.unlockFromGesture()
      }
      if (e.button !== 0 && e.button !== 1 && e.button !== 2) return
      if (pointerLockedRef.current && e.button === 0) {
        // Center-reticle left-click interaction while mouse-locked in Game Camera!
        pointerNdc.set(0, 0)
        const doorMatTarget = hitTestDoorMat()
        if (doorMatTarget) {
          exitPointerLockSafe()
          handleEnterBuildingRef.current?.(doorMatTarget)
          return
        }
        const portalTarget = hitTestBridgePortal()
        if (portalTarget) {
          startBridgeCruise(portalTarget)
          return
        }
        const seat = hitTestSeat()
        if (seat) {
          sitAtSeatRef.current?.(seat)
          return
        }
        const lm = hitTestLandmark()
        if (lm) {
          exitPointerLockSafe()
          handleSelectLandmarkRef.current(lm)
        }
        return
      }
      isDragging = true
      dragButton = e.button
      dragMoved = false
      lastPointerX = e.clientX
      lastPointerY = e.clientY
    }

    const onPointerMove = (e: PointerEvent) => {
      // Natural Game-Centered Pointer Lock Mouse-Look (zero button holding!)
      if (pointerLockedRef.current) {
        const mx = clamp(e.movementX || 0, -140, 140)
        const my = clamp(e.movementY || 0, -140, 140)
        camDesiredRef.current.yaw -= mx * 0.0022
        const minPitch = !insideBuildingRef.current ? -0.32 : 0.04
        camDesiredRef.current.pitch = clamp(
          camDesiredRef.current.pitch + my * 0.0019,
          minPitch,
          1.08,
        )
        return
      }

      updatePointerNdc(e.clientX, e.clientY)

      if (isDragging) {
        const dx = e.clientX - lastPointerX
        const dy = e.clientY - lastPointerY
        if (Math.hypot(dx, dy) > 3) dragMoved = true
        lastPointerX = e.clientX
        lastPointerY = e.clientY

        const mode = cameraModeRef.current
        // Right-click drag or Middle-click drag pans smoothly even while in Orbit mode!
        const shouldPan = mode === 'pan' || (mode === 'orbit' && (dragButton === 2 || dragButton === 1))
        if (shouldPan) {
          const panScale = camDesiredRef.current.distance * 0.00165
          const sinY = Math.sin(camDesiredRef.current.yaw)
          const cosY = Math.cos(camDesiredRef.current.yaw)
          camDesiredRef.current.target.x = clamp(
            camDesiredRef.current.target.x - (dx * cosY + dy * sinY) * panScale,
            -295,
            275,
          )
          camDesiredRef.current.target.z = clamp(
            camDesiredRef.current.target.z - (-dx * sinY + dy * cosY) * panScale,
            -185,
            210,
          )
        } else {
          camDesiredRef.current.yaw -= dx * 0.0052
          const minPitch =
            mode === 'walk' && !insideBuildingRef.current ? -0.30 : 0.08
          camDesiredRef.current.pitch = clamp(
            camDesiredRef.current.pitch + dy * 0.0046,
            minPitch,
            1.22,
          )
        }
        return
      }

      // Build Mode Ghost Preview + World-Integrated Build Pad Hover
      const padTarget = e.target === renderer.domElement ? hitTestBuildPad() : null
      if (buildModeRef.current && padTarget) {
        const [wx, wy, wz] = getBuildPadWorldPos(padTarget.gx, padTarget.gy, padTarget.gz)
        blockGhost.position.set(wx, wy, wz)
        ;(blockGhost.material as THREE.MeshBasicMaterial).color.set(selectedBuildColorRef.current)
        blockGhost.visible = true
        renderer.domElement.style.cursor = 'crosshair'
        setHoveredLandmark(null)
        setHoveredSeat(null)
        return
      }
      blockGhost.visible = false

      if (e.target !== renderer.domElement) {
        hoveredSeatId = null
        hoveredLandmarkId = null
        setHoveredSeat(null)
        setHoveredLandmark(null)
        setHoveredPortal(null)
        return
      }

      if (padTarget) {
        hoveredSeatId = null
        hoveredLandmarkId = null
        setHoveredSeat(null)
        setHoveredLandmark(null)
        setHoveredPortal(null)
        renderer.domElement.style.cursor = 'pointer'
        return
      }

      const portal = hitTestBridgePortal()
      if (portal) {
        hoveredSeatId = null
        hoveredLandmarkId = null
        setHoveredSeat(null)
        setHoveredLandmark(null)
        setHoveredPortal({ portal, x: e.clientX, y: e.clientY })
        renderer.domElement.style.cursor = 'pointer'
        return
      }
      setHoveredPortal(null)

      const seat = hitTestSeat()
      if (seat) {
        hoveredSeatId = seat.id
        hoveredLandmarkId = null
        let occupied = false
        for (const rp of remotePlayersRef.current.values()) {
          if (rp.seatId === seat.id) {
            occupied = true
            break
          }
        }
        renderer.domElement.style.cursor = occupied ? 'not-allowed' : 'pointer'
        setHoveredSeat({ seat, occupied, x: e.clientX, y: e.clientY })
        setHoveredLandmark(null)
        return
      }
      hoveredSeatId = null
      setHoveredSeat(null)

      const lm = hitTestLandmark()
      hoveredLandmarkId = lm?.id ?? null
      renderer.domElement.style.cursor = lm
        ? 'pointer'
        : cameraModeRef.current === 'pan'
          ? 'grab'
          : 'default'
      if (lm) {
        setHoveredLandmark({ landmark: lm, x: e.clientX, y: e.clientY })
      } else {
        setHoveredLandmark(null)
      }
    }

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return
      isDragging = false
      if (dragMoved) return

      updatePointerNdc(e.clientX, e.clientY)

      // Clicking the 3D 8×8 Community Build Pad (or any community block) activates build mode directly in-world
      const padTarget = hitTestBuildPad()
      if (padTarget) {
        if (!buildModeRef.current) {
          setBuildMode(true)
          setInspectorOpen(false)
          camDesiredRef.current.target.set(BUILD_PAD_CENTER[0], 0.9, BUILD_PAD_CENTER[1])
          camDesiredRef.current.yaw = 0.48
          camDesiredRef.current.pitch = 0.62
          camDesiredRef.current.distance = 16
        }
        if (e.shiftKey && padTarget.hitBlock) {
          removeBlockAtRef.current?.(
            padTarget.hitBlock.gx,
            padTarget.hitBlock.gy,
            padTarget.hitBlock.gz,
          )
        } else if (buildModeRef.current) {
          placeBlockAtRef.current?.(
            padTarget.gx,
            padTarget.gy,
            padTarget.gz,
            selectedBuildColorRef.current,
          )
        }
        return
      }

      const seat = hitTestSeat()
      if (seat) {
        setInspectorOpen(false)
        setBuildMode(false)
        sitAtSeatRef.current?.(seat)
        return
      }

      const doorMatTarget = hitTestDoorMat()
      if (doorMatTarget) {
        handleEnterBuildingRef.current?.(doorMatTarget)
        return
      }

      const portalTarget = hitTestBridgePortal()
      if (portalTarget) {
        startBridgeCruise(portalTarget)
        return
      }

      const lm = hitTestLandmark()
      if (lm) {
        setBuildMode(false)
        setChatPopoverOpen(false)
        setPlayersPopoverOpen(false)
        handleSelectLandmarkRef.current(lm)
        return
      }

      // Clicking empty ground, road, or ocean dismisses open cards/popovers for pure 3D exploration
      setInspectorOpen(false)
      setChatPopoverOpen(false)
      setPlayersPopoverOpen(false)
      if (buildModeRef.current) {
        setBuildMode(false)
      }

      // Click walkable island deck, street, sidewalk, or bridge deck -> Walk-to-Point!
      raycaster.setFromCamera(pointerNdc, camera)
      const groundHits = raycaster.intersectObjects(walkableRayMeshes, false)
      if (groundHits.length > 0) {
        const pt = groundHits[0].point
        if (
          isOnWalkableSurface(pt.x, pt.z) &&
          !hitsSolidCollider(
            pt.x,
            pt.z,
            getSurfaceHeight(pt.x, pt.z),
            customBlocksRef.current.values(),
            dynamicHighwayColliders,
          )
        ) {
          if (seatedSeatIdRef.current) {
            standUpRef.current?.(true)
          }
          walkTargetRef.current = { x: pt.x, z: pt.z }
          walkTargetRing.position.set(pt.x, getSurfaceHeight(pt.x, pt.z) + 0.07, pt.z)
          walkTargetRing.visible = true
        }
      }
    }

    const onDoubleClick = (e: MouseEvent) => {
      // Cancel any single-click walk target initiated by click #1 of the double-click
      walkTargetRef.current = null
      walkTargetRing.visible = false

      if (pointerLockedRef.current) {
        pointerNdc.set(0, 0)
      } else {
        updatePointerNdc(e.clientX, e.clientY)
      }

      // Raycast against ALL visible world occluders (ocean, terrain, highways, decks, buildings, blocks)
      // so ocean water, steep mountains, and buildings properly block surfaces behind them!
      const occluders: THREE.Object3D[] = [
        oceanMesh,
        ...walkableRayMeshes,
        ...communityBlocksGroup.children,
      ]
      for (let i = 0; i < landmarkClickableMeshes.length; i++) {
        if (landmarkClickableMeshes[i].visible) {
          occluders.push(landmarkClickableMeshes[i])
        }
      }

      raycaster.setFromCamera(pointerNdc, camera)
      const hits = raycaster.intersectObjects(occluders, false)

      const rejectTeleport = (reason: string, hitPoint?: THREE.Vector3) => {
        if (hitPoint) {
          spawnTeleportFx(hitPoint.x, hitPoint.y, hitPoint.z, false)
        }
        if (rootElRef.current) {
          rootElRef.current.dataset.lastTeleport = 'rejected'
          rootElRef.current.dataset.lastTeleportReason = reason
        }
      }

      if (hits.length === 0) {
        rejectTeleport('sky')
        return
      }

      const firstHit = hits[0]
      const pt = firstHit.point

      // 1. Strictly reject open ocean water!
      if (firstHit.object === oceanMesh) {
        rejectTeleport('ocean', pt)
        return
      }

      // 2. Strictly reject buildings, roofs, skyscraper facades, and non-walkable props!
      if (!walkableTeleportSet.has(firstHit.object)) {
        rejectTeleport('obstacle', pt)
        return
      }

      let tx = pt.x
      let tz = pt.z
      let targetY = 0
      const bridgeHit = isOnAnyBridge(tx, tz)
      const isTerrainMesh = naturalTerrainMeshSet.has(firstHit.object)

      // 3. Validate surface elevation, water basins, mountains, and cliffs
      if (bridgeHit) {
        const expectedBridgeY = bridgeHit.heightFn(tx, tz)
        if (Math.abs(pt.y - expectedBridgeY) > 1.25) {
          rejectTeleport('ocean', pt)
          return
        }
        targetY = expectedBridgeY
      } else if (isTerrainMesh) {
        if (pt.y < -0.22) {
          rejectTeleport('ocean', pt)
          return
        }
        if (pt.y > 2.05) {
          rejectTeleport('mountain', pt)
          return
        }
        const safe = isNaturalTerrainTeleportSafe(tx, tz)
        if (!safe.ok) {
          rejectTeleport(safe.reason, pt)
          return
        }
        targetY = getSurfaceHeight(tx, tz)
      } else {
        // Explicit engineered walkable mesh (highway, plaza, boardwalk pier, 8x8 build pad)
        if (pt.y < -0.22 || pt.y > 3.6) {
          rejectTeleport(pt.y < -0.22 ? 'ocean' : 'obstacle', pt)
          return
        }
        targetY = Math.max(getSurfaceHeight(tx, tz), pt.y - 0.06)
      }

      // 4. Confirm the landing footprint is on a walkable surface
      const onElevatedBoardwalk = !isTerrainMesh && pt.y > 0.12 && !bridgeHit
      if (!bridgeHit && !onElevatedBoardwalk && !isOnWalkableSurface(tx, tz)) {
        rejectTeleport('unwalkable', pt)
        return
      }

      // 5. Confirm zero collision with buildings, walls, tree trunks, rocks, or custom blocks
      const isClearAt = (cx: number, cz: number, cy: number) =>
        !hitsSolidCollider(cx, cz, cy, customBlocksRef.current.values(), dynamicHighwayColliders) &&
        !hitsSolidCollider(
          cx + 0.14,
          cz,
          cy,
          customBlocksRef.current.values(),
          dynamicHighwayColliders,
        ) &&
        !hitsSolidCollider(
          cx - 0.14,
          cz,
          cy,
          customBlocksRef.current.values(),
          dynamicHighwayColliders,
        ) &&
        !hitsSolidCollider(
          cx,
          cz + 0.14,
          cy,
          customBlocksRef.current.values(),
          dynamicHighwayColliders,
        ) &&
        !hitsSolidCollider(
          cx,
          cz - 0.14,
          cy,
          customBlocksRef.current.values(),
          dynamicHighwayColliders,
        )

      if (!isClearAt(tx, tz, targetY)) {
        // Try tiny 0.35m curb/post clearance nudge if user clicked just next to a sidewalk lamp
        let nudged = false
        for (const [ox, oz] of [
          [0.35, 0],
          [-0.35, 0],
          [0, 0.35],
          [0, -0.35],
        ]) {
          const nx = tx + ox
          const nz = tz + oz
          if (
            (bridgeHit || onElevatedBoardwalk || isOnWalkableSurface(nx, nz)) &&
            (!isTerrainMesh || isNaturalTerrainTeleportSafe(nx, nz).ok) &&
            isClearAt(nx, nz, targetY)
          ) {
            tx = nx
            tz = nz
            nudged = true
            break
          }
        }
        if (!nudged) {
          rejectTeleport('collider', pt)
          return
        }
      }

      // VALID TELEPORT! Stand up if seated, teleport cleanly, glide camera & sync multiplayer
      if (seatedSeatIdRef.current) {
        standUpRef.current?.(true)
      }
      bridgeCruise.active = false
      selfVelX = 0
      selfVelZ = 0
      selfJumpVel = 0

      const prevX = selfPoseRef.current.x
      const prevY = selfPoseRef.current.y
      const prevZ = selfPoseRef.current.z
      if (Math.hypot(tx - prevX, tz - prevZ) > 0.25) {
        selfPoseRef.current.rotY = Math.atan2(tx - prevX, tz - prevZ)
      }
      selfPoseRef.current.x = tx
      selfPoseRef.current.y = targetY
      selfPoseRef.current.z = tz
      selfPoseRef.current.walking = false
      selfPoseRef.current.jumping = false

      if (cameraModeRef.current !== 'walk') {
        camDesiredRef.current.target.set(tx, targetY + 1.9, tz)
        camDesiredRef.current.distance = clamp(camDesiredRef.current.distance, 18, 72)
      }

      spawnTeleportFx(prevX, prevY, prevZ, true)
      spawnTeleportFx(tx, targetY, tz, true)
      setInspectorOpen(false)
      setChatPopoverOpen(false)
      setPlayersPopoverOpen(false)
      handleZoneChangeRef.current?.(isInsideGarden(tx, tz))
      sendMoveRef.current?.(true)

      teleportCount += 1
      if (rootElRef.current) {
        rootElRef.current.dataset.lastTeleport = 'accepted'
        rootElRef.current.dataset.lastTeleportReason = 'ok'
        rootElRef.current.dataset.teleportCount = String(teleportCount)
        rootElRef.current.dataset.avatarX = tx.toFixed(2)
        rootElRef.current.dataset.avatarY = targetY.toFixed(2)
        rootElRef.current.dataset.avatarZ = tz.toFixed(2)
      }
    }

    // Smooth Multi-Touch 2-Finger Pinch-to-Zoom & 2-Finger Pan for Phones & Tablets
    let pinchLastDist = 0
    let pinchLastMidX = 0
    let pinchLastMidY = 0
    const onTouchStart = (e: TouchEvent) => {
      if (worldSoundEnabledRef.current) {
        spatialAudio.unlockFromGesture()
      }
      if (e.touches.length === 2) {
        isDragging = false
        const t0 = e.touches[0]
        const t1 = e.touches[1]
        pinchLastDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY)
        pinchLastMidX = (t0.clientX + t1.clientX) * 0.5
        pinchLastMidY = (t0.clientY + t1.clientY) * 0.5
      }
    }
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault()
        const t0 = e.touches[0]
        const t1 = e.touches[1]
        const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY)
        const midX = (t0.clientX + t1.clientX) * 0.5
        const midY = (t0.clientY + t1.clientY) * 0.5
        if (pinchLastDist > 10 && dist > 10) {
          const ratio = pinchLastDist / dist
          const minD = insideBuildingRef.current
            ? 2.2
            : cameraModeRef.current === 'walk'
              ? 3.2
              : 10
          const maxD = cameraModeRef.current === 'walk' ? 22 : 310
          camDesiredRef.current.distance = clamp(
            camDesiredRef.current.distance * ratio,
            minD,
            maxD,
          )
        }
        if (cameraModeRef.current !== 'walk') {
          const dx = midX - pinchLastMidX
          const dy = midY - pinchLastMidY
          const panScale = camDesiredRef.current.distance * 0.0018
          const sinY = Math.sin(camDesiredRef.current.yaw)
          const cosY = Math.cos(camDesiredRef.current.yaw)
          camDesiredRef.current.target.x = clamp(
            camDesiredRef.current.target.x - (dx * cosY + dy * sinY) * panScale,
            -295,
            275,
          )
          camDesiredRef.current.target.z = clamp(
            camDesiredRef.current.target.z - (-dx * sinY + dy * cosY) * panScale,
            -185,
            210,
          )
        }
        pinchLastDist = dist
        pinchLastMidX = midX
        pinchLastMidY = midY
      }
    }
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        pinchLastDist = 0
      }
    }

    // Logarithmic proportional scroll-wheel zoom (silky-fine up close, fast high up!)
    const onWheel = (e: WheelEvent) => {
      if (worldSoundEnabledRef.current) {
        spatialAudio.unlockFromGesture()
      }
      e.preventDefault()
      const minD = insideBuildingRef.current
        ? 2.2
        : cameraModeRef.current === 'walk'
          ? 3.0
          : 10
      const maxD = cameraModeRef.current === 'walk' ? 22 : 310
      const clampedDelta = clamp(e.deltaY, -240, 240)
      camDesiredRef.current.distance = clamp(
        camDesiredRef.current.distance * Math.exp(clampedDelta * 0.00105),
        minD,
        maxD,
      )
    }

    const isInputFocused = () => {
      const el = document.activeElement
      if (!el) return false
      const tag = el.tagName
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        exitPointerLockSafe()
        setInspectorOpen(false)
        setBuildMode(false)
        setChatPopoverOpen(false)
        setPlayersPopoverOpen(false)
        return
      }
      if (isInputFocused()) return
      if (worldSoundEnabledRef.current) {
        spatialAudio.unlockFromGesture()
      }
      const key = e.key.toLowerCase()
      keysDown.add(key)

      if (key === 'm' && !e.repeat) {
        handleToggleWorldSoundRef.current?.()
        return
      }

      // Game-Centered Camera & Mouse Pointer Lock Shortcuts!
      if (key === 'g' && !e.repeat) {
        toggleGameModeRef.current?.(true)
        return
      }
      if (key === 'l' && !e.repeat) {
        togglePointerLockRef.current?.()
        return
      }
      if (key === '1' && !e.repeat) {
        exitPointerLockSafe()
        setCameraMode('pan')
        return
      }
      if (key === '2' && !e.repeat) {
        exitPointerLockSafe()
        setCameraMode('orbit')
        return
      }
      if (key === '3' && !e.repeat) {
        enterGameCamera(false)
        return
      }
      if (key === 'r' && !e.repeat) {
        recentreRef.current?.()
        return
      }

      if (e.code === 'Space' || key === ' ') {
        e.preventDefault()
        if (seatedSeatIdRef.current) {
          standUpRef.current?.(true)
        }
        const groundY = getSurfaceHeight(selfPoseRef.current.x, selfPoseRef.current.z)
        if (selfPoseRef.current.y <= groundY + 0.04) {
          selfJumpVel = 6.6
          selfPoseRef.current.jumping = true
        }
        const nowSpaceMs = performance.now()
        if (nowSpaceMs - lastSpaceEchoMs > 260) {
          lastSpaceEchoMs = nowSpaceMs
          dispatchEchoWave()
        }
      }

      if (key === 'f' && !e.repeat) {
        if (insideBuildingRef.current) {
          handleExitBuildingRef.current?.()
        } else if (nearbyLandmarkRef.current && ENTERABLE_BY_LANDMARK.has(nearbyLandmarkRef.current.id)) {
          const eb = ENTERABLE_BY_LANDMARK.get(nearbyLandmarkRef.current.id)
          if (eb) {
            exitPointerLockSafe()
            handleEnterBuildingRef.current?.(eb)
          }
        } else {
          // If standing near a Bridge Travel Portal approach, cross the bridge!
          let nearPortal: BridgeTravelPortal | null = null
          let bestDist = 12
          for (const portal of BRIDGE_PORTAL_BY_ID.values()) {
            const d = Math.hypot(
              selfPoseRef.current.x - portal.gantryPos[0],
              selfPoseRef.current.z - portal.gantryPos[1],
            )
            if (d < bestDist) {
              bestDist = d
              nearPortal = portal
            }
          }
          if (nearPortal) {
            startBridgeCruise(nearPortal)
          } else {
            toggleNearestSitRef.current?.()
          }
        }
      }

      if (key === 'n' && !e.repeat) {
        handleToggleDayNightRef.current?.()
      }

      if ((key === 'e' || key === 'enter') && !e.repeat) {
        if (pointerLockedRef.current) {
          pointerNdc.set(0, 0)
          const aimed = hitTestLandmark()
          if (aimed) {
            exitPointerLockSafe()
            handleSelectLandmarkRef.current(aimed)
            return
          }
        }
        if (nearbyLandmarkRef.current) {
          exitPointerLockSafe()
          handleSelectLandmarkRef.current(nearbyLandmarkRef.current)
        }
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      keysDown.delete(e.key.toLowerCase())
    }

    renderer.domElement.addEventListener('contextmenu', onContextMenu)
    renderer.domElement.addEventListener('dblclick', onDoubleClick)
    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('touchstart', onTouchStart, { passive: true })
    renderer.domElement.addEventListener('touchmove', onTouchMove, { passive: false })
    renderer.domElement.addEventListener('touchend', onTouchEnd, { passive: true })
    document.addEventListener('pointerlockchange', onPointerLockChange)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    const resizeObserver = new ResizeObserver(() => {
      viewW = container.clientWidth || window.innerWidth
      viewH = container.clientHeight || window.innerHeight
      camera.aspect = viewW / Math.max(1, viewH)
      camera.updateProjectionMatrix()
      renderer.setSize(viewW, viewH)
    })
    resizeObserver.observe(container)

    // Preallocated color stops synced seamlessly between SkyDome horizon, Fog, Ocean & Natural Terrain
    const colHorizonDay = new THREE.Color(0xc2e3fa)
    const colHorizonGolden = new THREE.Color(0xf78f47)
    const colHorizonTwilight = new THREE.Color(0x46305e)
    const colHorizonNight = new THREE.Color(0x0b1427)

    const colOceanDay = new THREE.Color(0xffffff)
    const colOceanGolden = new THREE.Color(0xfdba74)
    const colOceanNight = new THREE.Color(0x182f4e)

    const colGroundDay = new THREE.Color(0xffffff)
    const colGroundGolden = new THREE.Color(0xfed7aa)
    const colGroundNight = new THREE.Color(0x3f5270)

    const colSunLightDay = new THREE.Color(0xfff7e6)
    const colSunLightGolden = new THREE.Color(0xfb923c)
    const colSunLightNight = new THREE.Color(0x93c5fd)

    const colWaterGlintDay = new THREE.Color(0xffe9a8)
    const colWaterGlintSunset = new THREE.Color(0xfb923c)
    const colWaterGlintNight = new THREE.Color(0xbfdbfe)

    const colHemiSkyDay = new THREE.Color(0xeef9ff)
    const colHemiSkySunset = new THREE.Color(0xfdba74)
    const colHemiSkyNight = new THREE.Color(0x1e3a5f)

    const colLitScratch = new THREE.Color()
    const sunDir = new THREE.Vector3()
    const moonDir = new THREE.Vector3()
    const projScreenMatrix = new THREE.Matrix4()
    const viewFrustum = new THREE.Frustum()

    let lastDistrictLightFactor = -1
    let currentNightFactor = 0
    let visibleChunkCount = builtWorld.chunks.length
    let fpsGovSamples = 0
    let fpsGovAccumDt = 0
    let fpsGoverned = false

    const projVec = new THREE.Vector3()
    const clock = new THREE.Clock()
    let rafId = 0

    const animate = () => {
      rafId = window.requestAnimationFrame(animate)
      const nowMs = performance.now()
      const dt = Math.min(0.05, clock.getDelta())
      const t = clock.elapsedTime

      // Automatic Desktop FPS Governor: if rolling 50-frame average drops below ~31 FPS on an integrated GPU,
      // gracefully drop post-FX & DPR so the camera & controls stay silky-smooth!
      if (!isMobileTier && !fpsGoverned && t > 2.5) {
        fpsGovAccumDt += dt
        fpsGovSamples++
        if (fpsGovSamples >= 50) {
          const avgDt = fpsGovAccumDt / fpsGovSamples
          if (avgDt > 0.032) {
            fpsGoverned = true
            effectsActive = false
            renderer.setEffects(null)
            renderer.setPixelRatio(1)
            fog.density = 0.00175
          }
          fpsGovSamples = 0
          fpsGovAccumDt = 0
        }
      }

      // =========================================================================
      // NATURAL HORIZON-TO-HORIZON SUN & MOON TRANSITION (2.2s, ZERO CAMERA HIJACK)
      // =========================================================================
      if (celestialAnim.active) {
        const elapsedSec = (nowMs - celestialAnim.startTimeMs) / 1000
        const u = clamp(elapsedSec / celestialAnim.duration, 0, 1)
        const easeU = easeInOutCubic(u)
        celestialAngle =
          celestialAnim.startAngle + (celestialAnim.endAngle - celestialAnim.startAngle) * easeU
        if (u >= 1) {
          celestialAngle = celestialAnim.endAngle
          celestialAnim.active = false
        }
      }

      // Compute wide astronomical East-to-West unit vectors (zero tight circular path!)
      const sunSin = Math.sin(celestialAngle)
      const sunCos = Math.cos(celestialAngle)
      const moonSin = -sunSin
      const moonCos = -sunCos

      const sunAz = -0.22 + sunCos * 0.78 // Sweeps wide from NNE (+32°) -> NNW (-13°) -> WNW (-57°)
      const sunElev = 0.04 + 0.30 * sunSin // +19.5° Day sky, +2.3° Sunset horizon, -15° Night
      sunDir
        .set(
          Math.sin(sunAz) * Math.cos(sunElev),
          Math.sin(sunElev),
          -Math.cos(sunAz) * Math.cos(sunElev),
        )
        .normalize()

      const moonAz = 0.24 + moonCos * 0.76 // NNE (+14°) at Night, wide East-West sweep
      const moonElev = 0.04 + 0.28 * moonSin // +18.3° Night sky, below horizon in Day
      moonDir
        .set(
          Math.sin(moonAz) * Math.cos(moonElev),
          Math.sin(moonElev),
          -Math.cos(moonAz) * Math.cos(moonElev),
        )
        .normalize()

      // Smooth Day / Golden-Hour Sunset / Night atmospheric blend weights (sum = 1.0)
      const nightFactor = smoothstep01(0.24, -0.24, sunSin)
      currentNightFactor = nightFactor
      const twilightBell = Math.exp(-Math.pow((sunSin - 0.02) / 0.28, 2))
      const dayRaw = smoothstep01(-0.14, 0.34, sunSin) * (1 - twilightBell * 0.82)
      const nightRaw = smoothstep01(0.14, -0.34, sunSin) * (1 - twilightBell * 0.72)
      const sunsetRaw = twilightBell
      const wSum = Math.max(0.001, dayRaw + sunsetRaw + nightRaw)
      const dayFactor = dayRaw / wSum
      const sunsetFactor = sunsetRaw / wSum
      const nightSkyFactor = nightRaw / wSum

      // Sync Fog & SkyDome Horizon color seamlessly so distant mountains & ocean have zero horizon seam
      if (sunSin >= 0.30) {
        const k = clamp((sunSin - 0.30) / 0.70, 0, 1)
        bgSkyColor.lerpColors(colHorizonGolden, colHorizonDay, smoothstep01(0, 0.55, k))
      } else if (sunSin >= 0.0) {
        const k = clamp(sunSin / 0.30, 0, 1)
        bgSkyColor.lerpColors(colHorizonTwilight, colHorizonGolden, k)
      } else if (sunSin >= -0.30) {
        const k = clamp((sunSin + 0.30) / 0.30, 0, 1)
        bgSkyColor.lerpColors(colHorizonNight, colHorizonTwilight, k)
      } else {
        bgSkyColor.copy(colHorizonNight)
      }
      fog.color.copy(bgSkyColor)

      skyDomeMat.uniforms.uSunDir.value.copy(sunDir)
      skyDomeMat.uniforms.uMoonDir.value.copy(moonDir)
      skyDomeMat.uniforms.uTime.value = t
      skyDomeMat.uniforms.uDayFactor.value = dayFactor
      skyDomeMat.uniforms.uSunsetFactor.value = sunsetFactor
      skyDomeMat.uniforms.uNightFactor.value = nightSkyFactor
      ;(skyDomeMat.uniforms.uHorizonColor.value as THREE.Color).copy(bgSkyColor)

      // Pre-baked astrophotography Moon visibility & horizon warmth
      const sunHorizonVis = smoothstep01(-0.12, 0.06, sunDir.y)
      const moonHorizonVis = smoothstep01(-0.08, 0.08, moonDir.y)
      const sunsetWarmth = 1 - smoothstep01(0.04, 0.38, Math.max(0, sunDir.y))
      const moonHorizonWarmth = 1 - smoothstep01(0.04, 0.34, Math.max(0, moonDir.y))

      moonMesh.visible = moonHorizonVis > 0.005
      moonMat.uniforms.uHorizonWarmth.value = moonHorizonWarmth
      moonMat.uniforms.uOpacity.value = moonHorizonVis

      // Shimmering solar/lunar specular reflection path across the northern ocean horizon
      const sunActiveForWater = sunDir.y >= -0.02
      const activeWaterVis = sunActiveForWater ? sunHorizonVis : moonHorizonVis
      if (activeWaterVis > 0.01) {
        celestialWaterShimmer.visible = true
        const activeDirX = sunActiveForWater ? sunDir.x : moonDir.x
        celestialWaterShimmer.position.x = clamp(-20 + activeDirX * 210, -210, 175)
        if (sunActiveForWater) {
          ;(waterShimmerMat.uniforms.uColor.value as THREE.Color).lerpColors(
            colWaterGlintDay,
            colWaterGlintSunset,
            sunsetWarmth,
          )
          waterShimmerMat.uniforms.uIntensity.value =
            (0.36 + sunsetWarmth * 0.38) * activeWaterVis
        } else {
          ;(waterShimmerMat.uniforms.uColor.value as THREE.Color).lerpColors(
            colWaterGlintNight,
            colWaterGlintSunset,
            moonHorizonWarmth * 0.45,
          )
          waterShimmerMat.uniforms.uIntensity.value = 0.52 * activeWaterVis
        }
        waterShimmerMat.uniforms.uTime.value = t
      } else {
        celestialWaterShimmer.visible = false
      }

      // Smooth zero-pop ocean & natural mountain terrain tinting
      oceanMat.color.lerpColors(colOceanDay, colOceanNight, nightFactor)
      oceanMat.color.lerp(colOceanGolden, twilightBell * 0.52)

      naturalTerrain.terrainMat.color.lerpColors(colGroundDay, colGroundNight, nightFactor)
      naturalTerrain.terrainMat.color.lerp(colGroundGolden, twilightBell * 0.38)

      // Camera-tracked texel-snapped directional shadow light tracks active Sun/Moon naturally
      const activeDir = sunDir.y >= -0.04 ? sunDir : moonDir
      const shadowCenterX = Math.round(camCurrent.target.x / 4) * 4
      const shadowCenterZ = Math.round(camCurrent.target.z / 4) * 4
      sunLight.target.position.set(shadowCenterX, 0, shadowCenterZ)
      sunLight.target.updateMatrixWorld()
      sunLight.position.set(
        shadowCenterX + activeDir.x * 205,
        Math.max(46, activeDir.y * 235),
        shadowCenterZ + Math.max(36, -activeDir.z * 105),
      )
      sunLight.color.lerpColors(colSunLightDay, colSunLightNight, nightFactor)
      sunLight.color.lerp(colSunLightGolden, twilightBell * 0.72)
      sunLight.intensity = 1.85 - nightFactor * 1.32 + twilightBell * 0.15

      hemiLight.color.lerpColors(colHemiSkyDay, colHemiSkyNight, nightFactor)
      hemiLight.color.lerp(colHemiSkySunset, twilightBell * 0.45)
      hemiLight.intensity = 1.05 - nightFactor * 0.58

      // Crisp pinpoint starfield fade-in + subtle celestial drift
      starPoints.rotation.y = t * 0.0025
      starMat.opacity = smoothstep01(0.24, 0.84, nightFactor) * (0.88 + Math.sin(t * 2.0) * 0.05)

      // Smoothly ramp the 10 district & bridge bounce PointLights
      if (Math.abs(nightFactor - lastDistrictLightFactor) > 0.003) {
        lastDistrictLightFactor = nightFactor
        const nightLightK = smoothstep01(0.1, 0.78, nightFactor)
        for (let i = 0; i < nightDistrictLights.length; i++) {
          nightDistrictLights[i].light.intensity =
            nightDistrictLights[i].maxIntensity * nightLightK
        }
      }

      // Ocean shimmer & orthogonal 90° Manhattan Fiber-Optic Pulses
      oceanDayTex.offset.x = (t * 0.015) % 1
      for (const cp of conduitPulses) {
        const targetDist = ((t * cp.speed + cp.phase) % 1) * cp.totalLen
        let segIdx = 0
        while (segIdx < cp.cumLens.length - 2 && cp.cumLens[segIdx + 1] < targetDist) {
          segIdx++
        }
        const segStart = cp.cumLens[segIdx]
        const segEnd = cp.cumLens[segIdx + 1]
        const frac = segEnd > segStart ? (targetDist - segStart) / (segEnd - segStart) : 0
        cp.mesh.position.lerpVectors(cp.pts[segIdx], cp.pts[segIdx + 1], frac)
        cp.mesh.position.y += 0.14
        cp.mesh.rotation.y = t * 4
      }

      // Update Diorama Assemblies
      nwAssemblies.update(t, dt, nightFactor)
      seAssemblies.update(t, dt, nightFactor)

      // Highlight Garden Seat Cushion Rings
      for (const [sid, ring] of seatRingById.entries()) {
        const mat = ring.material as THREE.MeshBasicMaterial
        const isSelfSeated = seatedSeatIdRef.current === sid
        const isHovered = hoveredSeatId === sid
        let isOcc = false
        for (const rp of remotePlayersRef.current.values()) {
          if (rp.seatId === sid) {
            isOcc = true
            break
          }
        }
        if (isSelfSeated) {
          mat.color.setHex(0x10b981)
          mat.opacity = 0.85
          ring.scale.setScalar(1.18 + Math.sin(t * 5) * 0.08)
        } else if (isHovered) {
          mat.color.setHex(isOcc ? 0xf43f5e : 0x38bdf8)
          mat.opacity = 0.92
          ring.scale.setScalar(1.25)
        } else if (isOcc) {
          mat.color.setHex(0x64748b)
          mat.opacity = 0.22
          ring.scale.setScalar(0.95)
        } else {
          const seat = SEAT_BY_ID.get(sid)
          mat.color.setHex(seat?.holdsCup ? 0xfbbf24 : 0x34d399)
          mat.opacity = 0.34 + Math.sin(t * 2.5) * 0.08
          ring.scale.setScalar(1.0)
        }
      }

      // =========================================================================
      // SELF AVATAR 2.5D SOLID COLLISION + ELEVATED BRIDGE PHYSICS
      // =========================================================================
      updateAvatarAppearance(
        selfAvatar,
        selfProfileRef.current.jacketColor,
        selfProfileRef.current.hat,
      )

      let moveForward = 0
      let moveRight = 0
      if (keysDown.has('w') || keysDown.has('arrowup')) moveForward += 1
      if (keysDown.has('s') || keysDown.has('arrowdown')) moveForward -= 1
      if (keysDown.has('d') || keysDown.has('arrowright')) moveRight += 1
      if (keysDown.has('a') || keysDown.has('arrowleft')) moveRight -= 1

      // Merge Mobile Virtual Thumb Joystick input smoothly
      if (Math.abs(touchJoystickRef.current.x) > 0.06 || Math.abs(touchJoystickRef.current.y) > 0.06) {
        moveRight += touchJoystickRef.current.x
        moveForward -= touchJoystickRef.current.y
      }

      if (touchJumpQueuedRef.current) {
        touchJumpQueuedRef.current = false
        if (seatedSeatIdRef.current) standUpRef.current?.(true)
        const gy = getSurfaceHeight(selfPoseRef.current.x, selfPoseRef.current.z)
        if (selfPoseRef.current.y <= gy + 0.04) {
          selfJumpVel = 6.6
          selfPoseRef.current.jumping = true
        }
      }

      const isSprinting = keysDown.has('shift') || touchSprintRef.current
      const wasWalking = selfPoseRef.current.walking
      let isWalkingNow = false
      const activeBridgeNow = isOnAnyBridge(selfPoseRef.current.x, selfPoseRef.current.z)
      // Natural brisk game run (10.5 m/s), Shift sprint (15.5 m/s), and 2.6× Bridge Express Boost (24–27 m/s)!
      const speed = activeBridgeNow
        ? isSprinting
          ? 27.0
          : 23.5
        : isSprinting
          ? 15.5
          : 10.5

      const hasMoveInput = Math.hypot(moveForward, moveRight) > 0.06
      if (hasMoveInput) {
        bridgeCruise.active = false
        if (seatedSeatIdRef.current) {
          standUpRef.current?.(true)
        }
        walkTargetRef.current = null
        walkTargetRing.visible = false
        const len = Math.max(1, Math.hypot(moveForward, moveRight))
        const nf = moveForward / len
        const nr = moveRight / len
        const yaw = camCurrent.yaw
        const desiredVx = (-Math.sin(yaw) * nf + Math.cos(yaw) * nr) * speed
        const desiredVz = (-Math.cos(yaw) * nf - Math.sin(yaw) * nr) * speed
        const accelAlpha = 1 - Math.exp(-15 * dt)
        selfVelX += (desiredVx - selfVelX) * accelAlpha
        selfVelZ += (desiredVz - selfVelZ) * accelAlpha
      } else {
        const decelAlpha = 1 - Math.exp(-14 * dt)
        selfVelX *= 1 - decelAlpha
        selfVelZ *= 1 - decelAlpha
        if (Math.hypot(selfVelX, selfVelZ) < 0.08) {
          selfVelX = 0
          selfVelZ = 0
        }
      }

      if (Math.hypot(selfVelX, selfVelZ) > 0.08 && !bridgeCruise.active) {
        const resolved = resolveAvatarMove(
          selfPoseRef.current.x,
          selfPoseRef.current.z,
          selfPoseRef.current.y,
          selfPoseRef.current.x + selfVelX * dt,
          selfPoseRef.current.z + selfVelZ * dt,
          customBlocksRef.current.values(),
          dynamicHighwayColliders,
        )
        const movedDist = Math.hypot(
          resolved.x - selfPoseRef.current.x,
          resolved.z - selfPoseRef.current.z,
        )
        selfPoseRef.current.x = resolved.x
        selfPoseRef.current.z = resolved.z
        // Smooth shortest-angle character facing turn (zero 1-frame snap!)
        const targetRotY = Math.atan2(selfVelX, selfVelZ)
        let dRotSelf = targetRotY - selfPoseRef.current.rotY
        while (dRotSelf > Math.PI) dRotSelf -= Math.PI * 2
        while (dRotSelf < -Math.PI) dRotSelf += Math.PI * 2
        selfPoseRef.current.rotY += dRotSelf * (1 - Math.exp(-16 * dt))
        isWalkingNow = movedDist > 0.001
      } else if (bridgeCruise.active) {
        // Guided High-Speed Express Cruise across a Monumental Inter-Island Bridge!
        const elapsed = (nowMs - bridgeCruise.startTimeMs) / 1000
        const u = clamp(elapsed / bridgeCruise.duration, 0, 1)
        const easeU = easeInOutCubic(u)
        const nx = bridgeCruise.startX + (bridgeCruise.endX - bridgeCruise.startX) * easeU
        const nz = bridgeCruise.startZ + (bridgeCruise.endZ - bridgeCruise.startZ) * easeU
        selfPoseRef.current.x = nx
        selfPoseRef.current.z = nz
        selfPoseRef.current.y = getSurfaceHeight(nx, nz)
        selfPoseRef.current.rotY = Math.atan2(
          bridgeCruise.endX - bridgeCruise.startX,
          bridgeCruise.endZ - bridgeCruise.startZ,
        )
        camDesiredRef.current.target.set(nx, selfPoseRef.current.y + 3.2, nz)
        camDesiredRef.current.yaw = bridgeCruise.arrivalYaw
        isWalkingNow = true
        if (u >= 1) {
          bridgeCruise.active = false
        }
      } else if (walkTargetRef.current && !seatedSeatIdRef.current) {
        const dx = walkTargetRef.current.x - selfPoseRef.current.x
        const dz = walkTargetRef.current.z - selfPoseRef.current.z
        const dist = Math.hypot(dx, dz)
        if (dist > 0.28) {
          const step = Math.min(dist, speed * dt)
          const resolved = resolveAvatarMove(
            selfPoseRef.current.x,
            selfPoseRef.current.z,
            selfPoseRef.current.y,
            selfPoseRef.current.x + (dx / dist) * step,
            selfPoseRef.current.z + (dz / dist) * step,
            customBlocksRef.current.values(),
            dynamicHighwayColliders,
          )
          const movedDist = Math.hypot(
            resolved.x - selfPoseRef.current.x,
            resolved.z - selfPoseRef.current.z,
          )
          selfPoseRef.current.x = resolved.x
          selfPoseRef.current.z = resolved.z
          selfPoseRef.current.rotY = Math.atan2(dx, dz)
          if (movedDist < 0.002 && resolved.blocked) {
            walkTargetRef.current = null
            walkTargetRing.visible = false
          } else {
            isWalkingNow = true
            walkTargetRing.scale.setScalar(1 + Math.sin(t * 6) * 0.14)
          }
        } else {
          walkTargetRef.current = null
          walkTargetRing.visible = false
        }
      }

      // Surface elevation tracking & jump arc physics (when not seated)
      if (!seatedSeatIdRef.current) {
        const groundY = getSurfaceHeight(selfPoseRef.current.x, selfPoseRef.current.z)
        if (selfJumpVel !== 0 || selfPoseRef.current.y > groundY + 0.01) {
          selfPoseRef.current.y += selfJumpVel * dt
          selfJumpVel -= 18 * dt
          if (selfPoseRef.current.y <= groundY) {
            selfPoseRef.current.y = groundY
            selfJumpVel = 0
            selfPoseRef.current.jumping = false
          } else {
            selfPoseRef.current.jumping = true
          }
        } else {
          selfPoseRef.current.y += (groundY - selfPoseRef.current.y) * Math.min(1, dt * 18)
          if (Math.abs(selfPoseRef.current.y - groundY) < 0.005) {
            selfPoseRef.current.y = groundY
          }
          selfPoseRef.current.jumping = false
        }
      }

      // Reflect live avatar & celestial telemetry on root DOM attributes (zero React re-renders!)
      if (rootElRef.current) {
        rootElRef.current.dataset.avatarX = selfPoseRef.current.x.toFixed(2)
        rootElRef.current.dataset.avatarY = selfPoseRef.current.y.toFixed(2)
        rootElRef.current.dataset.avatarZ = selfPoseRef.current.z.toFixed(2)
        rootElRef.current.dataset.nightFactor = currentNightFactor.toFixed(3)
        rootElRef.current.dataset.sunY = sunDir.y.toFixed(3)
        rootElRef.current.dataset.moonY = moonDir.y.toFixed(3)
        rootElRef.current.dataset.moonVisible = moonMesh.visible ? '1' : '0'
      }

      // Check Voice Sanctuary Garden Zone boundary continuously
      const nowInGarden = isInsideGarden(selfPoseRef.current.x, selfPoseRef.current.z)
      if (nowInGarden !== inGardenRef.current) {
        handleZoneChangeRef.current?.(nowInGarden)
      }

      selfPoseRef.current.walking = isWalkingNow
      selfAvatar.root.position.set(selfPoseRef.current.x, 0, selfPoseRef.current.z)
      selfAvatar.bodyGroup.rotation.y = selfPoseRef.current.rotY

      applyAvatarPose(selfAvatar, {
        walking: isWalkingNow,
        seatId: seatedSeatIdRef.current,
        y: selfPoseRef.current.y,
        inGarden: inGardenRef.current,
        speaking: selfSpeakingRef.current,
        t,
      })

      if (isWalkingNow) {
        sendMoveRef.current?.(false)
      } else if (wasWalking || selfPoseRef.current.jumping) {
        sendMoveRef.current?.(true)
      }

      // =========================================================================
      // SYNC & 60 FPS INTERPOLATE LIVE REMOTE MULTIPLAYER AVATARS
      // =========================================================================
      const activeRemoteIds = new Set<string>()
      for (const p of remotePlayersRef.current.values()) {
        activeRemoteIds.add(p.id)
        let av = remoteAvatars.get(p.id)
        if (!av) {
          av = createPlayerAvatar(p.jacketColor, p.hat, false)
          av.root.position.set(p.x, 0, p.z)
          av.bodyGroup.rotation.y = p.rotY
          scene.add(av.root)
          remoteAvatars.set(p.id, av)
        } else {
          updateAvatarAppearance(av, p.jacketColor, p.hat)
        }

        const lerpK = Math.min(1, dt * 11)
        av.root.position.x += (p.x - av.root.position.x) * lerpK
        av.root.position.z += (p.z - av.root.position.z) * lerpK

        let dRot = p.rotY - av.bodyGroup.rotation.y
        while (dRot > Math.PI) dRot -= Math.PI * 2
        while (dRot < -Math.PI) dRot += Math.PI * 2
        av.bodyGroup.rotation.y += dRot * lerpK

        applyAvatarPose(av, {
          walking: p.walking,
          seatId: p.seatId,
          y: p.y,
          inGarden: p.inGarden,
          speaking: p.speaking,
          t,
        })
      }

      for (const [id, av] of remoteAvatars.entries()) {
        if (!activeRemoteIds.has(id)) {
          scene.remove(av.root)
          disposeGroupChildren(av.root)
          remoteAvatars.delete(id)
        }
      }

      // Check Walk-In Building Interior Zone & Update Indoor Room Light
      const nowInside = getInteriorBuildingAt(selfPoseRef.current.x, selfPoseRef.current.z)
      if (nowInside?.landmarkId !== insideBuildingRef.current?.landmarkId) {
        insideBuildingRef.current = nowInside
        setInsideBuilding(nowInside)
      }
      if (nowInside) {
        const icx = (nowInside.interiorBounds.minX + nowInside.interiorBounds.maxX) * 0.5
        const icz = (nowInside.interiorBounds.minZ + nowInside.interiorBounds.maxZ) * 0.5
        interiorRoomLight.position.set(icx, nowInside.ceilingY - 0.35, icz)
        interiorRoomLight.intensity += (2.35 - interiorRoomLight.intensity) * Math.min(1, dt * 8)
      } else if (interiorRoomLight.intensity > 0.01) {
        interiorRoomLight.intensity += (0 - interiorRoomLight.intensity) * Math.min(1, dt * 8)
      }

      // Game-Centered Third-Person Camera Follow + Dynamic Sprint FOV + Proximity Landmark Detection
      if (cameraModeRef.current === 'walk') {
        if (nowInside) {
          camDesiredRef.current.target.set(
            selfPoseRef.current.x,
            selfPoseRef.current.y + 1.18,
            selfPoseRef.current.z,
          )
          camDesiredRef.current.distance = clamp(camDesiredRef.current.distance, 2.2, 3.35)
          camDesiredRef.current.pitch = clamp(camDesiredRef.current.pitch, 0.08, 0.24)
        } else {
          camDesiredRef.current.target.set(
            selfPoseRef.current.x,
            selfPoseRef.current.y + 1.48,
            selfPoseRef.current.z,
          )
          camDesiredRef.current.distance = clamp(camDesiredRef.current.distance, 3.0, 22)
        }

        let closest: LandmarkMeta | null = null
        let bestDist = 9.5
        for (const lm of LANDMARKS) {
          const d = Math.hypot(
            selfPoseRef.current.x - lm.position[0],
            selfPoseRef.current.z - lm.position[2],
          )
          if (d < bestDist) {
            bestDist = d
            closest = lm
          }
        }
        if (nearbyLandmarkRef.current?.id !== closest?.id) {
          nearbyLandmarkRef.current = closest
          setNearbyLandmark(closest)
        }
      } else if (nearbyLandmarkRef.current !== null) {
        nearbyLandmarkRef.current = null
        setNearbyLandmark(null)
      }

      // Dynamic subtle sprint FOV kick (42° -> 46° when sprinting in Game mode!)
      const targetFov =
        baseFov + (cameraModeRef.current === 'walk' && isWalkingNow && isSprinting ? 4.2 : 0)
      if (Math.abs(camera.fov - targetFov) > 0.04) {
        camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-8 * dt))
        camera.updateProjectionMatrix()
      }

      // Highlight Landmark Rings (only highlight active building when its detail card is open!)
      const activeBuildingId = inspectorOpenRef.current
        ? activeDistrictRef.current === 'work'
          ? PROJECT_TO_LANDMARK_MAP[activeProjectSlugRef.current]
          : LANDMARKS.find((l) => l.district === activeDistrictRef.current && !l.projectSlug)?.id
        : null

      for (const [id, ring] of landmarkRings.entries()) {
        const hi =
          id === hoveredLandmarkId || id === nearbyLandmarkRef.current?.id || id === activeBuildingId
        const mat = ring.material as THREE.MeshBasicMaterial
        mat.opacity += ((hi ? 0.78 : 0.1) - mat.opacity) * Math.min(1, dt * 8)
        ring.scale.setScalar(hi ? 1.07 + Math.sin(t * 4.5) * 0.05 : 1.0)
      }

      // Frame-rate-independent silky-smooth exponential camera damping
      const camLambda = cameraModeRef.current === 'walk' ? 16 : 11
      const lerpAlpha = 1 - Math.exp(-camLambda * dt)
      camCurrent.target.lerp(camDesiredRef.current.target, lerpAlpha)
      let dYaw = camDesiredRef.current.yaw - camCurrent.yaw
      while (dYaw > Math.PI) dYaw -= Math.PI * 2
      while (dYaw < -Math.PI) dYaw += Math.PI * 2
      camCurrent.yaw += dYaw * lerpAlpha
      camCurrent.pitch += (camDesiredRef.current.pitch - camCurrent.pitch) * lerpAlpha
      camCurrent.distance += (camDesiredRef.current.distance - camCurrent.distance) * lerpAlpha

      // Game-Mode Camera Obstacle Pull-In (prevents buildings from blocking your view of your character!)
      let effectiveDist = camCurrent.distance
      if (cameraModeRef.current === 'walk' && !nowInside && effectiveDist > 3.2) {
        const sinY = Math.sin(camCurrent.yaw)
        const cosY = Math.cos(camCurrent.yaw)
        const cosP = Math.cos(camCurrent.pitch)
        const sinP = Math.sin(camCurrent.pitch)
        for (let frac = 0.35; frac <= 1.0; frac += 0.16) {
          const testD = effectiveDist * frac
          const tx = camCurrent.target.x + sinY * cosP * testD
          const tz = camCurrent.target.z + cosY * cosP * testD
          const ty = camCurrent.target.y + sinP * testD
          if (
            hitsSolidCollider(tx, tz, Math.max(0, ty - 0.5), undefined, dynamicHighwayColliders)
          ) {
            effectiveDist = Math.max(2.6, testD - 0.9)
            break
          }
        }
      }

      const horiz = Math.cos(camCurrent.pitch) * effectiveDist
      const vert = Math.sin(camCurrent.pitch) * effectiveDist
      const camX = camCurrent.target.x + Math.sin(camCurrent.yaw) * horiz
      const camZ = camCurrent.target.z + Math.cos(camCurrent.yaw) * horiz
      const rawCamY = camCurrent.target.y + vert
      const clampedCamY =
        nowInside && cameraModeRef.current === 'walk'
          ? Math.min(rawCamY, nowInside.ceilingY - 0.32)
          : !nowInside
            ? Math.max(rawCamY, Math.max(-0.15, getSurfaceHeight(camX, camZ) + 0.85))
            : rawCamY
      camera.position.set(camX, clampedCamY, camZ)
      const manualSkyTilt =
        !nowInside && camCurrent.pitch < 0.24
          ? (0.24 - camCurrent.pitch) * (cameraModeRef.current === 'walk' ? 28 : 220)
          : 0
      camLookTarget.set(
        camCurrent.target.x,
        camCurrent.target.y + manualSkyTilt,
        camCurrent.target.z,
      )
      camera.lookAt(camLookTarget)
      camera.updateMatrixWorld()

      // Anchor SkyDome, Starfield & Astrophotography Moon at Astronomical Infinity relative to camera
      skyDome.position.copy(camera.position)
      starPoints.position.copy(camera.position)
      if (moonMesh.visible) {
        moonMesh.position.copy(camera.position).addScaledVector(moonDir, 680)
        moonMesh.lookAt(camera.position)
      }

      // =========================================================================
      // RENDER-ONLY-WHAT-CAN-BE-SEEN: PER-FRAME SPATIAL FRUSTUM & DISTANCE LOD CULLING
      // =========================================================================
      projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      viewFrustum.setFromProjectionMatrix(projScreenMatrix)

      let visChunks = 0
      for (let ci = 0; ci < builtWorld.chunks.length; ci++) {
        const ch = builtWorld.chunks[ci]
        const inView = viewFrustum.intersectsSphere(ch.boundsSphere)
        const dist = Math.max(
          0,
          camera.position.distanceTo(ch.boundsSphere.center) - ch.boundsSphere.radius,
        )
        const macroVis = inView && dist < 660
        ch.mesh.visible = macroVis
        ch.mesh.castShadow = macroVis && dist < 230
        if (macroVis) visChunks++

        if (ch.detailMesh) {
          ch.detailMesh.visible = inView && dist < 185
        }
        if (ch.glowMesh) {
          ch.glowMesh.visible = nightFactor > 0.03 && inView && dist < 520
        }

        // Lazy night-color updates ONLY on visible chunks (zero wasted uploads for off-screen islands!)
        if (macroVis && Math.abs(nightFactor - ch.appliedNightFactor) > 0.004) {
          ch.appliedNightFactor = nightFactor
          if (ch.litEntries.length > 0) {
            for (let li = 0; li < ch.litEntries.length; li++) {
              const lit = ch.litEntries[li]
              colLitScratch.copy(lit.dayColor).lerp(lit.nightColor, nightFactor)
              ch.mesh.setColorAt(lit.index, colLitScratch)
            }
            if (ch.mesh.instanceColor) ch.mesh.instanceColor.needsUpdate = true
          }
          if (ch.detailMesh && ch.detailLitEntries.length > 0) {
            for (let li = 0; li < ch.detailLitEntries.length; li++) {
              const lit = ch.detailLitEntries[li]
              colLitScratch.copy(lit.dayColor).lerp(lit.nightColor, nightFactor)
              ch.detailMesh.setColorAt(lit.index, colLitScratch)
            }
            if (ch.detailMesh.instanceColor) ch.detailMesh.instanceColor.needsUpdate = true
          }
          if (ch.glowMesh && ch.glowEntries.length > 0 && nightFactor > 0.03) {
            for (let gi = 0; gi < ch.glowEntries.length; gi++) {
              const g = ch.glowEntries[gi]
              const localK = smoothstep01(g.turnOnAt, g.turnOnAt + 0.22, nightFactor)
              colLitScratch.copy(g.nightColor).multiplyScalar(localK * 0.92)
              ch.glowMesh.setColorAt(g.glowIndex, colLitScratch)
            }
            if (ch.glowMesh.instanceColor) ch.glowMesh.instanceColor.needsUpdate = true
          }
        }
      }
      visibleChunkCount = visChunks

      // Frustum- & distance-culled updates for Terrain Forests, Highways/Traffic, Macro-City Zones & 15 NPC Scenarios
      naturalTerrain.update(t, nightFactor, viewFrustum, camera.position)
      highways.update(t, nightFactor, viewFrustum, camera.position)
      macroZones.update(t, dt, nightFactor, viewFrustum, camera.position)
      npcScenarios.update(t, dt, nightFactor, viewFrustum, camera.position)

      // Update Real-Time 3D Spatial Positional Audio Listener & All Per-Object Owned Voices
      if (cameraModeRef.current === 'walk') {
        listenerEarPos.set(
          selfPoseRef.current.x,
          selfPoseRef.current.y + 1.62,
          selfPoseRef.current.z,
        )
      } else {
        const closeBlend = smoothstep01(95, 16, camCurrent.distance) * 0.78
        listenerEarPos.lerpVectors(camera.position, camCurrent.target, closeBlend)
        listenerEarPos.y = Math.max(1.5, listenerEarPos.y)
      }
      camera.getWorldDirection(listenerFwd).normalize()
      listenerUp.set(0, 1, 0)
      spatialAudio.update(dt, listenerEarPos, listenerFwd, listenerUp)

      // Camera-adaptive optical long-distance vision blur + Rayleigh aerial haze uniforms (desktop only)
      if (effectsActive) {
        const blurStart = Math.max(150, camCurrent.distance * 0.92)
        distanceBlurMat.uniforms.uBlurStart.value = blurStart
        distanceBlurMat.uniforms.uBlurEnd.value = blurStart + 245
        ;(distanceBlurMat.uniforms.uHazeColor.value as THREE.Color).copy(bgSkyColor)
      }

      // Project Landmark World-Space Pins via DOM refs (decluttered to 10 nearest pins on compact <640px screens!)
      {
        const compactPinLimit = viewW < 640 ? 10 : PINNED_LANDMARKS.length
        const pinRank: Array<{ lm: LandmarkMeta; px: number; py: number; dist: number }> = []
        for (const lm of PINNED_LANDMARKS) {
          const el = pinElementsRef.current[lm.id]
          if (!el) continue
          projVec.set(lm.position[0], lm.pinHeight, lm.position[2])
          projVec.project(camera)
          const inFront = projVec.z > -1 && projVec.z < 1
          const px = (projVec.x * 0.5 + 0.5) * viewW
          const py = (-projVec.y * 0.5 + 0.5) * viewH
          const inBounds = px > 28 && px < viewW - 28 && py > 52 && py < viewH - 86
          if (inFront && inBounds) {
            const d = Math.hypot(
              lm.position[0] - camCurrent.target.x,
              lm.position[2] - camCurrent.target.z,
            )
            pinRank.push({ lm, px, py, dist: d })
          } else {
            el.style.opacity = '0'
            el.style.pointerEvents = 'none'
          }
        }
        if (pinRank.length > compactPinLimit) {
          pinRank.sort((a, b) => a.dist - b.dist)
        }
        for (let pi = 0; pi < pinRank.length; pi++) {
          const item = pinRank[pi]
          const el = pinElementsRef.current[item.lm.id]
          if (!el) continue
          if (pi < compactPinLimit) {
            el.style.transform = `translate3d(${item.px.toFixed(1)}px, ${item.py.toFixed(1)}px, 0) translate(-50%, -100%)`
            el.style.opacity = '1'
            el.style.pointerEvents = pointerLockedRef.current ? 'none' : 'auto'
          } else {
            el.style.opacity = '0'
            el.style.pointerEvents = 'none'
          }
        }
      }

      // Project up to 4 nearest Living Per-Project NPC Showcase Callouts
      {
        const candidates: Array<{ dist: number; idx: number }> = []
        if (camCurrent.distance < 105) {
          for (let ci = 0; ci < npcScenarios.callouts.length; ci++) {
            const c = npcScenarios.callouts[ci]
            const d = Math.hypot(
              c.worldPos.x - camCurrent.target.x,
              c.worldPos.z - camCurrent.target.z,
            )
            if (d < 64) {
              candidates.push({ dist: d, idx: ci })
            }
          }
          candidates.sort((a, b) => a.dist - b.dist)
        }
        for (let slot = 0; slot < 4; slot++) {
          const el = scenarioSlotRefs.current[slot]
          if (!el) continue
          const pick = candidates[slot]
          if (!pick) {
            el.style.opacity = '0'
            continue
          }
          const c = npcScenarios.callouts[pick.idx]
          projVec.copy(c.worldPos)
          projVec.project(camera)
          const inFront = projVec.z > -1 && projVec.z < 1
          const px = (projVec.x * 0.5 + 0.5) * viewW
          const py = (-projVec.y * 0.5 + 0.5) * viewH
          if (inFront && px > 40 && px < viewW - 40 && py > 56 && py < viewH - 56) {
            el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%)`
            el.style.opacity = '1'
            const dot = el.firstElementChild as HTMLElement | null
            const txt = el.lastElementChild as HTMLElement | null
            if (dot && dot.style.backgroundColor !== c.accent) dot.style.backgroundColor = c.accent
            if (txt && txt.textContent !== c.label) txt.textContent = c.label
          } else {
            el.style.opacity = '0'
          }
        }
      }

      // Update active 3D Locator Echo Waves & Teleport Arrival/Blocked Rings
      let activeEchoCount = 0
      for (let ei = 0; ei < echoPool.length; ei++) {
        const slot = echoPool[ei]
        if (!slot.active) continue
        const p = (nowMs - slot.startMs) / 1000 / slot.duration
        if (p >= 1) {
          slot.active = false
          slot.groundMesh.visible = false
          slot.pillarMesh.visible = false
          slot.xrayMesh.visible = false
          continue
        }
        activeEchoCount++
        slot.groundMat.uniforms.uProgress.value = p

        const pillarP = clamp(p / 0.84, 0, 1)
        if (pillarP < 1) {
          const rise = smoothstep01(0, 0.16, pillarP)
          const horizScale = 1.0 - pillarP * 0.42
          slot.pillarMesh.visible = true
          slot.pillarMesh.scale.set(horizScale, Math.max(0.05, rise), horizScale)
          slot.pillarMesh.position.y = slot.originY + 24.0 * Math.max(0.05, rise)
          slot.pillarMat.uniforms.uProgress.value = pillarP
        } else {
          slot.pillarMesh.visible = false
        }

        const xrayP = clamp(p / 0.72, 0, 1)
        if (xrayP < 1) {
          slot.xrayMesh.visible = true
          slot.xrayMesh.scale.setScalar(0.8 + xrayP * 3.8)
          slot.xrayMat.opacity = (1 - xrayP) * 0.92
        } else {
          slot.xrayMesh.visible = false
        }
      }

      for (let ti = 0; ti < teleportFxPool.length; ti++) {
        const tf = teleportFxPool[ti]
        if (!tf.active) continue
        const p = (nowMs - tf.startMs) / 1000 / tf.duration
        if (p >= 1) {
          tf.active = false
          tf.ringMesh.visible = false
          tf.beamMesh.visible = false
          continue
        }
        if (tf.accepted) {
          tf.ringMesh.scale.setScalar(0.55 + p * 3.8)
          tf.ringMat.opacity = (1 - p) * 0.92
          tf.beamMesh.scale.set(1 - p * 0.5, 0.25 + p * 0.85, 1 - p * 0.5)
          tf.beamMat.opacity = (1 - p) * 0.52
        } else {
          tf.ringMesh.scale.setScalar(0.75 + p * 1.65)
          tf.ringMat.opacity = (1 - p) * 0.88
        }
      }

      // Project Self Overhead Bubble (pulses brightly during Space Echo so you spot yourself instantly!)
      if (selfBubbleRef.current) {
        projVec.set(
          selfPoseRef.current.x,
          selfAvatar.bodyGroup.position.y + 2.35,
          selfPoseRef.current.z,
        )
        projVec.project(camera)
        const inFront = projVec.z > -1 && projVec.z < 1
        const px = (projVec.x * 0.5 + 0.5) * viewW
        const py = (-projVec.y * 0.5 + 0.5) * viewH
        const echoFlashing = nowMs < selfEchoFlashUntilRef.current
        if (inFront && px > 12 && px < viewW - 12 && py > 40 && py < viewH - 60) {
          const scaleSuffix = echoFlashing ? ' scale(1.16)' : ''
          selfBubbleRef.current.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%)${scaleSuffix}`
          selfBubbleRef.current.style.opacity = '1'
          selfBubbleRef.current.style.filter = echoFlashing
            ? 'drop-shadow(0 0 12px rgba(52,211,153,0.95))'
            : ''
        } else {
          selfBubbleRef.current.style.opacity = '0'
        }
      }

      // Project Remote Players' Nameplates + Voice/Seat/Chat Badges
      for (const [pid, av] of remoteAvatars.entries()) {
        const el = remoteLabelRefs.current[pid]
        if (!el) continue
        projVec.set(av.root.position.x, av.bodyGroup.position.y + 2.35, av.root.position.z)
        projVec.project(camera)
        const inFront = projVec.z > -1 && projVec.z < 1
        const px = (projVec.x * 0.5 + 0.5) * viewW
        const py = (-projVec.y * 0.5 + 0.5) * viewH
        if (inFront && px > 12 && px < viewW - 12 && py > 40 && py < viewH - 60) {
          el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%)`
          el.style.opacity = '1'
        } else {
          el.style.opacity = '0'
        }
      }

      renderer.render(scene, camera)

      // Update live frustum-culling, mobile-tier, draw-call & camera-lock telemetry on root DOM attributes
      if (rootElRef.current) {
        rootElRef.current.dataset.visibleChunks = String(visibleChunkCount)
        rootElRef.current.dataset.totalChunks = String(builtWorld.chunks.length)
        rootElRef.current.dataset.drawCalls = String(
          lastSceneDrawCalls > 0 ? lastSceneDrawCalls : renderer.info.render.calls,
        )
        rootElRef.current.dataset.mobileTier = isMobileTier ? 'true' : 'false'
        rootElRef.current.dataset.pointerLocked = pointerLockedRef.current ? 'true' : 'false'
        rootElRef.current.dataset.cameraModeActive = cameraModeRef.current
        rootElRef.current.dataset.fpsGoverned = fpsGoverned ? 'true' : 'false'
        rootElRef.current.dataset.onBridge = activeBridgeNow ? activeBridgeNow.id : ''
        rootElRef.current.dataset.bridgeCruise = bridgeCruise.active ? bridgeCruise.portalId : ''
        rootElRef.current.dataset.echoActive = activeEchoCount > 0 ? 'true' : 'false'
        rootElRef.current.dataset.worldAudioEnabled = spatialAudio.isEnabled() ? 'true' : 'false'
        rootElRef.current.dataset.worldAudioRunning = spatialAudio.isRunning() ? 'true' : 'false'
        rootElRef.current.dataset.worldAudioSources = String(spatialAudio.getTotalSources())
        rootElRef.current.dataset.worldAudioActiveVoices = String(spatialAudio.getActiveVoiceCount())
      }
    }

    rafId = window.requestAnimationFrame(animate)

    return () => {
      window.cancelAnimationFrame(rafId)
      if (lockToastTimer !== null) window.clearTimeout(lockToastTimer)
      resizeObserver.disconnect()
      exitPointerLockSafe()
      renderer.setEffects(null)
      fsBlurGeo.dispose()
      distanceBlurMat.dispose()
      delete (window as unknown as { __soualaCrossBridge?: unknown }).__soualaCrossBridge
      delete (window as unknown as { __soualaDispatchEcho?: unknown }).__soualaDispatchEcho
      delete (window as unknown as { __soualaProjectWorldToScreen?: unknown })
        .__soualaProjectWorldToScreen
      delete (window as unknown as { __soualaGetAudioDiagnostics?: unknown })
        .__soualaGetAudioDiagnostics
      spatialAudio.dispose()
      spatialAudioRef.current = null
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
      renderer.domElement.removeEventListener('contextmenu', onContextMenu)
      renderer.domElement.removeEventListener('dblclick', onDoubleClick)
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('touchstart', onTouchStart)
      renderer.domElement.removeEventListener('touchmove', onTouchMove)
      renderer.domElement.removeEventListener('touchend', onTouchEnd)
      document.removeEventListener('pointerlockchange', onPointerLockChange)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      renderer.domElement.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)

      syncBlocksToThreeRef.current = null
      triggerDayNightTransitionRef.current = null
      togglePointerLockRef.current = null
      toggleGameModeRef.current = null
      recentreRef.current = null
      dispatchEchoRef.current = null
      registerNaturalTerrainSampler(null)
      echoWavePlaneGeo.dispose()
      echoPillarGeo.dispose()
      echoXrayRingGeo.dispose()
      teleportRingGeo.dispose()
      teleportBeamGeo.dispose()
      communityBlockGeo.dispose()
      seatHitGeo.dispose()
      seatRingGeo.dispose()

      pulseGeo.dispose()
      junctionGeo.dispose()
      disposableTextures.forEach((tex) => tex.dispose())

      scene.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.InstancedMesh ||
          obj instanceof THREE.Line ||
          obj instanceof THREE.LineSegments ||
          obj instanceof THREE.Points ||
          obj instanceof THREE.Sprite
        ) {
          if ('geometry' in obj && obj.geometry) obj.geometry.dispose()
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose())
          } else {
            obj.material?.dispose()
          }
        }
      })

      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  const activeLatency = activeProject ? getProjectLatencyMs(activeProject, latencyMap) : null
  const activePinId = inspectorOpen
    ? activeDistrict === 'work'
      ? PROJECT_TO_LANDMARK_MAP[activeProjectSlug]
      : LANDMARKS.find((l) => l.district === activeDistrict && !l.projectSlug)?.id
    : null

  const gardenPlayers = useMemo(() => {
    const list: Array<{
      id: string
      name: string
      jacketColor: string
      isSelf: boolean
      micActive: boolean
      speaking: boolean
      seatId: string | null
    }> = []
    if (inGarden) {
      list.push({
        id: selfId,
        name: `${selfName} (You)`,
        jacketColor: selfJacket,
        isSelf: true,
        micActive,
        speaking: selfSpeaking,
        seatId: seatedSeatId,
      })
    }
    for (const rp of remotePlayers) {
      if (rp.inGarden) {
        list.push({
          id: rp.id,
          name: rp.name,
          jacketColor: rp.jacketColor,
          isSelf: false,
          micActive: rp.micActive,
          speaking: rp.speaking,
          seatId: rp.seatId,
        })
      }
    }
    return list
  }, [inGarden, selfId, selfName, selfJacket, micActive, selfSpeaking, seatedSeatId, remotePlayers])

  const hudGlass =
    'border-white/15 bg-[#0B1220]/82 text-slate-100 shadow-2xl shadow-black/45 backdrop-blur-xl'
  const hudSubtleCard = 'border-white/10 bg-white/[0.045] text-slate-100'
  const hudMuted = 'text-slate-400'

  const nowTs = Date.now()

  return (
    <div
      ref={rootElRef}
      data-voxel-world="true"
      data-avatar-x="0.00"
      data-avatar-y="0.00"
      data-avatar-z="6.00"
      data-night-factor="0.000"
      data-sky-gaze="0.000"
      data-voice-zone={inGarden ? 'garden' : 'outside'}
      data-voice-receiving={hearingPeerCount > 0 ? 'true' : 'false'}
      data-voice-peer-count={hearingPeerCount}
      data-mic-active={micActive ? 'true' : 'false'}
      data-seated-seat={seatedSeatId || ''}
      data-inside-building={insideBuilding?.landmarkId || ''}
      data-inspector-open={inspectorOpen ? 'true' : 'false'}
      className={cn(
        'relative h-dvh w-screen overflow-hidden select-none',
        isNight ? 'bg-[#060D1C] text-slate-100' : 'bg-[#9AD9F9] text-slate-100',
      )}
    >
      {/* Full-Viewport 3D Dual-Peninsula Micro-Voxel World (or SVG Fallback) */}
      <div className="absolute inset-0 h-full w-full">
        {webglFailed ? (
          <InteractiveSvgFallback
            isNight={isNight}
            activeDistrict={activeDistrict}
            activeProjectSlug={activeProjectSlug}
            onSelectLandmark={handleSelectLandmark}
          />
        ) : (
          <div
            ref={mountRef}
            className="h-full w-full"
            aria-label="SoualaIsland Interactive Real-Time Multiplayer Dual-Peninsula 3D World & Hangout Garden"
          />
        )}
      </div>

      {/* Real 3D Projected World-Space Landmark Pins + Live Multiplayer Nameplates & Bubbles */}
      {!webglFailed && (
        <div
          ref={pinOverlayRef}
          className="pointer-events-none absolute inset-0 z-10 overflow-hidden transition-opacity duration-150"
        >
          {PINNED_LANDMARKS.map((lm) => {
            const ms = lm.projectSlug
              ? Math.round(
                  latencyMap[lm.projectSlug] ?? DEFAULT_LATENCY_BY_SLUG[lm.projectSlug] ?? 0,
                )
              : 0
            const pinText = ms > 0 ? `${lm.pinLabel} · ${ms}ms` : lm.pinLabel
            const isSelected = activePinId === lm.id
            return (
              <button
                key={lm.id}
                data-pin-id={lm.id}
                ref={(el) => {
                  pinElementsRef.current[lm.id] = el
                }}
                type="button"
                onClick={() => handleSelectLandmark(lm)}
                style={{ opacity: 0, pointerEvents: 'none' }}
                className={cn(
                  'absolute top-0 left-0 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold whitespace-nowrap backdrop-blur-md transition-colors',
                  isSelected
                    ? 'border-emerald-400/85 bg-[#07111F]/92 text-white shadow-lg shadow-emerald-500/25 ring-1 ring-emerald-400/50'
                    : 'border-white/20 bg-[#0B1220]/76 text-slate-100 shadow-md hover:border-white/45 hover:bg-[#0B1220]/92',
                )}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: lm.accent }}
                />
                <span>{pinText}</span>
              </button>
            )
          })}

          {/* Living Per-Project NPC Showcase Callouts (up to 4 nearest active flows) */}
          {[0, 1, 2, 3].map((slot) => (
            <div
              key={slot}
              ref={(el) => {
                scenarioSlotRefs.current[slot] = el
              }}
              data-npc-callout={slot}
              style={{ opacity: 0 }}
              className="pointer-events-none absolute top-0 left-0 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#07111F]/88 px-2.5 py-0.5 font-mono text-[10px] font-semibold whitespace-nowrap text-slate-100 shadow-lg backdrop-blur-md"
            >
              <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
              <span />
            </div>
          ))}

          {/* Self Player Overhead Speech/Emote/Voice/Seat Bubble */}
          <div
            ref={selfBubbleRef}
            data-self-chat={selfChat}
            style={{ opacity: 0 }}
            className="pointer-events-none absolute top-0 left-0 flex flex-col items-center gap-1"
          >
            {(selfChat || selfEmote) && (
              <div className="flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-[#0B1220]/92 px-2.5 py-1 text-[11px] font-semibold text-white shadow-lg backdrop-blur-md">
                {selfEmote && <span className="text-sm leading-none">{selfEmote}</span>}
                {selfChat && <span className="max-w-[180px] truncate">{selfChat}</span>}
              </div>
            )}
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-[#0B1220]/82 px-2 py-0.5 text-[10px] font-bold text-emerald-300 backdrop-blur-sm">
              {inGarden && micActive && <span>{selfSpeaking ? '🎙️' : '🎤'}</span>}
              {seatedSeatId && <span>🪑</span>}
              <span>{selfName} (You)</span>
            </span>
          </div>

          {/* Live Remote Players Projected Nameplates + Overhead Speech/Emote/Voice/Seat Badges */}
          {remotePlayers.map((p) => {
            const showEmote = Boolean(p.emote && nowTs - p.emoteTs < 7000)
            const showChat = Boolean(p.chat && nowTs - p.chatTs < 15000)
            return (
              <div
                key={p.id}
                ref={(el) => {
                  remoteLabelRefs.current[p.id] = el
                }}
                data-remote-player={p.id}
                data-remote-chat={p.chat || ''}
                data-remote-seat={p.seatId || ''}
                data-remote-in-garden={p.inGarden ? 'true' : 'false'}
                style={{ opacity: 0 }}
                className="pointer-events-none absolute top-0 left-0 flex flex-col items-center gap-1"
              >
                {(showChat || showEmote) && (
                  <div className="flex items-center gap-1.5 rounded-full border border-sky-400/50 bg-[#0B1220]/92 px-2.5 py-1 text-[11px] font-semibold text-white shadow-lg backdrop-blur-md">
                    {showEmote && <span className="text-sm leading-none">{p.emote}</span>}
                    {showChat && <span className="max-w-[180px] truncate">{p.chat}</span>}
                  </div>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#0B1220]/85 px-2 py-0.5 text-[10px] font-semibold text-slate-100 backdrop-blur-sm">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: p.jacketColor }}
                  />
                  {p.inGarden && p.micActive && <span>{p.speaking ? '🎙️' : '🎤'}</span>}
                  {p.seatId && <span>🪑</span>}
                  <span>{p.name}</span>
                </span>
              </div>
            )
          })}
        </div>
      )}

      {/* Hover Tooltip over 3D Interactive Garden Seats */}
      {hoveredSeat && !webglFailed && (
        <div
          className={cn(
            'pointer-events-none fixed z-30 hidden -translate-x-1/2 -translate-y-[135%] rounded-xl border px-3 py-1.5 text-xs sm:block',
            hudGlass,
          )}
          style={{ left: hoveredSeat.x, top: hoveredSeat.y }}
        >
          <div className="font-semibold text-emerald-300">
            {hoveredSeat.occupied
              ? `🪑 Occupied · ${hoveredSeat.seat.label}`
              : `🪑 Click to Sit · ${hoveredSeat.seat.label}`}
          </div>
          <p className="text-[10.5px] text-slate-300">
            {hoveredSeat.seat.holdsCup
              ? 'Includes artisan espresso cup · Garden Voice Zone'
              : 'Relax & chat live in the Garden Voice Sanctuary'}
          </p>
        </div>
      )}

      {/* Hover Tooltip over 3D Overhead Bridge Travel Portals */}
      {hoveredPortal && !hoveredSeat && !webglFailed && (
        <div
          className={cn(
            'pointer-events-none fixed z-30 hidden -translate-x-1/2 -translate-y-[130%] rounded-xl border border-emerald-400/45 px-3 py-1.5 text-xs sm:block',
            hudGlass,
          )}
          style={{ left: hoveredPortal.x, top: hoveredPortal.y }}
        >
          <div className="flex items-center gap-1.5 font-semibold text-white">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: hoveredPortal.portal.accentHex }}
            />
            <span>Click to Cross Bridge · {hoveredPortal.portal.destTitle}</span>
          </div>
          <p className="text-[11px] text-emerald-300">{hoveredPortal.portal.destSubtitle}</p>
        </div>
      )}

      {/* Hover Tooltip over 3D Micro-Voxel Landmarks */}
      {hoveredLandmark && !hoveredSeat && !hoveredPortal && !webglFailed && (
        <div
          className={cn(
            'pointer-events-none fixed z-30 hidden -translate-x-1/2 -translate-y-[130%] rounded-xl border px-3 py-1.5 text-xs sm:block',
            hudGlass,
          )}
          style={{ left: hoveredLandmark.x, top: hoveredLandmark.y }}
        >
          <div className="flex items-center gap-1.5 font-semibold text-white">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: hoveredLandmark.landmark.accent }}
            />
            <span>{hoveredLandmark.landmark.label}</span>
          </div>
          <p className="text-[11px] text-slate-300">{hoveredLandmark.landmark.subtitle}</p>
        </div>
      )}

      {/* TOP-LEFT FLOATING PILL: SoualaIsland + Algiers Live Time + /bio & /blogs */}
      <header className="pointer-events-none absolute top-3 left-3 z-20 flex max-w-[calc(100vw-24px)] flex-wrap items-center gap-2 sm:top-3.5 sm:left-4">
        <div
          className={cn(
            'pointer-events-auto inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs',
            hudGlass,
          )}
        >
          <span
            className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-emerald-500 text-[11px] font-black text-slate-950"
            aria-hidden="true"
          >
            S
          </span>
          <span className="font-bold tracking-tight text-white">SoualaIsland</span>
          <span
            className="hidden items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10.5px] text-emerald-300 sm:inline-flex"
            title="Algiers Local Time (CET)"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span>DZ {algiersTime}</span>
          </span>
          <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />
          <nav className="flex items-center gap-1" aria-label="Secondary pages">
            <Link
              href={editionHref('/bio')}
              className="rounded-full px-2 py-0.5 text-[11px] font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
            >
              /bio
            </Link>
            <Link
              href={editionHref('/blogs')}
              className="rounded-full px-2 py-0.5 text-[11px] font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
            >
              /blogs
            </Link>
          </nav>
        </div>
      </header>

      {/* TOP-RIGHT MULTIPLAYER & CAMERA PILL BAR */}
      <div className="pointer-events-none absolute top-13 left-3 z-20 flex max-w-[calc(100vw-24px)] flex-col items-start gap-2 sm:top-3.5 sm:right-4 sm:left-auto sm:items-end">
        <div
          role="toolbar"
          aria-label="Live Multiplayer & 3D Camera Controls"
          className={cn(
            'pointer-events-auto inline-flex flex-nowrap items-center gap-0.5 rounded-full border p-1 sm:gap-1',
            hudGlass,
          )}
        >
          <button
            type="button"
            data-mp-online="true"
            data-mp-online-count={onlineCount}
            aria-expanded={playersPopoverOpen}
            onClick={() => setPlayersPopoverOpen((prev) => !prev)}
            className={cn(
              'inline-flex h-7 items-center gap-1 rounded-full px-2 font-mono text-[11px] font-bold transition-all sm:h-7.5 sm:gap-1.5 sm:px-3',
              playersPopoverOpen
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'bg-emerald-500/18 text-emerald-300 hover:bg-emerald-500/28',
            )}
          >
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                wsConnected ? 'animate-pulse bg-emerald-400' : 'bg-amber-400',
                playersPopoverOpen && 'bg-slate-950',
              )}
            />
            <span>{onlineCount}</span>
            <span className="hidden sm:inline">LIVE</span>
          </button>

          <span className="mx-0.5 h-4 w-px bg-white/15" aria-hidden="true" />

          {(
            [
              { id: 'pan' as const, label: 'Pan', keyHint: '1', icon: Hand },
              { id: 'orbit' as const, label: 'Orbit', keyHint: '2', icon: Orbit },
              { id: 'walk' as const, label: 'Game', keyHint: 'G', icon: Gamepad2 },
            ]
          ).map(({ id, label, keyHint, icon: Icon }) => {
            const active = cameraMode === id
            return (
              <button
                key={id}
                type="button"
                data-camera-mode={id}
                aria-pressed={active}
                title={`${label} Camera (${keyHint})`}
                onClick={() => {
                  if (id === 'walk') {
                    if (cameraMode === 'walk') {
                      togglePointerLockRef.current?.(true)
                    } else {
                      toggleGameModeRef.current?.(true)
                    }
                  } else {
                    togglePointerLockRef.current?.(false)
                    setCameraMode(id)
                  }
                }}
                className={cn(
                  'inline-flex h-7 items-center gap-1 rounded-full px-2 text-[11px] font-semibold transition-all sm:h-7.5 sm:px-2.5',
                  active
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white',
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{label}</span>
                <kbd
                  className={cn(
                    'hidden rounded px-1 py-px font-mono text-[9px] leading-none lg:inline',
                    active ? 'bg-slate-900/15 text-slate-800' : 'bg-white/10 text-slate-400',
                  )}
                >
                  {keyHint}
                </kbd>
              </button>
            )
          })}

          {!isTouchDevice && (
            <button
              type="button"
              data-pointer-lock-btn="true"
              aria-pressed={pointerLocked}
              title={
                pointerLocked
                  ? 'Unlock Mouse Look (L or Esc)'
                  : 'Lock Mouse Look in Game Camera (L)'
              }
              onClick={() => togglePointerLockRef.current?.()}
              className={cn(
                'inline-flex h-7 items-center gap-1 rounded-full px-2 text-[11px] font-semibold transition-all sm:h-7.5',
                pointerLocked
                  ? 'bg-emerald-400 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white',
              )}
            >
              {pointerLocked ? (
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="hidden xl:inline">{pointerLocked ? 'Locked' : 'Lock'}</span>
              <kbd
                className={cn(
                  'hidden rounded px-1 py-px font-mono text-[9px] leading-none lg:inline',
                  pointerLocked ? 'bg-slate-900/15 text-slate-900' : 'bg-white/10 text-slate-400',
                )}
              >
                L
              </kbd>
            </button>
          )}

          <span className="mx-0.5 h-4 w-px bg-white/15" aria-hidden="true" />

          <button
            type="button"
            onClick={handleRecentre}
            title="Recentre panoramic camera"
            className="inline-flex h-7 items-center gap-1 rounded-full px-2 text-[11px] font-medium text-slate-200 transition-colors hover:bg-white/10 sm:h-7.5 sm:px-2.5"
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Recentre</span>
          </button>

          <button
            type="button"
            data-world-sound-toggle="true"
            aria-pressed={worldSoundEnabled}
            aria-label={worldSoundEnabled ? 'Mute 3D world sound effects' : 'Listen to 3D world sound effects'}
            title={
              worldSoundEnabled
                ? '3D World Sound ON · Click or press M to Mute'
                : '3D World Sound Muted · Click or press M to Listen'
            }
            onClick={handleToggleWorldSound}
            className={cn(
              'inline-flex h-7 items-center gap-1 rounded-full px-2 text-[11px] font-semibold transition-all sm:h-7.5 sm:px-2.5',
              worldSoundEnabled
                ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                : 'text-slate-400 hover:bg-white/10 hover:text-slate-200',
            )}
          >
            {worldSoundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className="hidden xl:inline">{worldSoundEnabled ? 'Sound' : 'Muted'}</span>
            <kbd
              className={cn(
                'hidden rounded px-1 py-px font-mono text-[9px] leading-none lg:inline',
                worldSoundEnabled ? 'bg-emerald-400/20 text-emerald-200' : 'bg-white/10 text-slate-400',
              )}
            >
              M
            </kbd>
          </button>

          <button
            type="button"
            data-day-night-btn="true"
            onClick={handleToggleDayNight}
            aria-label={isNight ? 'Switch to sunlit day mode' : 'Switch to starry night mode'}
            title={isNight ? 'Switch to Day (Sun & Moon orbit)' : 'Switch to Night (Sun & Moon orbit)'}
            className={cn(
              'inline-flex h-7 items-center gap-1 rounded-full px-2 text-[11px] font-medium transition-colors sm:h-7.5 sm:px-2.5',
              isNight
                ? 'bg-amber-400/20 text-amber-300 hover:bg-amber-400/30'
                : 'bg-sky-400/15 text-sky-200 hover:bg-sky-400/25',
            )}
          >
            {isNight ? (
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{isNight ? 'Day' : 'Night'}</span>
          </button>

          <button
            type="button"
            data-chat-toggle="true"
            aria-expanded={chatPopoverOpen}
            aria-label="Toggle multiplayer chat and emotes"
            title="Chat & Emotes"
            onClick={() => {
              setChatPopoverOpen((prev) => !prev)
              setPlayersPopoverOpen(false)
            }}
            className={cn(
              'inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors sm:h-7.5 sm:w-7.5',
              chatPopoverOpen
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-200 hover:bg-white/10 hover:text-white',
            )}
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* ON-DEMAND OVERHEAD CHAT & EMOTES POPOVER */}
        {chatPopoverOpen && (
          <div
            className={cn(
              'pointer-events-auto w-[270px] rounded-2xl border p-2.5 text-xs',
              hudGlass,
            )}
          >
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1" role="group" aria-label="Quick Emotes">
                {EMOTE_OPTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => handleSendEmote(emoji)}
                    title={`Send ${emoji} emote`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-sm transition hover:scale-110 hover:bg-white/12"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
              <button
                type="button"
                aria-label="Close chat popover"
                onClick={() => setChatPopoverOpen(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                handleSendChat(e)
                setChatPopoverOpen(false)
              }}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                data-mp-chat-input="true"
                value={chatDraft}
                maxLength={64}
                autoFocus
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder="Say something overhead..."
                className="h-7.5 min-w-0 flex-1 rounded-lg border border-white/15 bg-white/8 px-2.5 text-xs text-white placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send overhead chat"
                className="inline-flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-lg bg-sky-500 text-slate-950 transition hover:bg-sky-400"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </form>
          </div>
        )}

        {/* COMPACT PLAYERS & CHARACTER CUSTOMIZER POPOVER */}
        {playersPopoverOpen && (
          <div
            className={cn(
              'pointer-events-auto w-[285px] rounded-2xl border p-3 text-xs sm:w-[300px]',
              hudGlass,
            )}
          >
            <div className="mb-2.5 flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-white">
                <Users className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span>Live Visitors ({onlineCount})</span>
              </div>
              <button
                type="button"
                aria-label="Close character customizer"
                onClick={() => setPlayersPopoverOpen(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleUpdateProfile({ name: nameDraft })
              }}
              className="mb-2.5 flex gap-1.5"
            >
              <input
                type="text"
                value={nameDraft}
                maxLength={18}
                onChange={(e) => setNameDraft(e.target.value)}
                onBlur={() => {
                  if (nameDraft.trim() && nameDraft.trim() !== selfName) {
                    handleUpdateProfile({ name: nameDraft })
                  }
                }}
                placeholder="Display name"
                className="h-7 min-w-0 flex-1 rounded-lg border border-white/15 bg-white/5 px-2 text-xs text-white placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none"
              />
              <button
                type="submit"
                className="h-7 rounded-lg bg-emerald-500 px-2.5 text-[11px] font-bold text-slate-950 hover:bg-emerald-400"
              >
                Save
              </button>
            </form>

            <div className="mb-2.5">
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Jacket Color
              </div>
              <div className="flex flex-wrap gap-1.5">
                {JACKET_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Select jacket color ${hex}`}
                    onClick={() => handleUpdateProfile({ jacketColor: hex })}
                    className={cn(
                      'h-5 w-5 rounded-full border-2 transition-transform hover:scale-110',
                      selfJacket === hex ? 'scale-110 border-white' : 'border-transparent',
                    )}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <div className="mb-3">
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                3D Hat
              </div>
              <div className="flex flex-wrap gap-1">
                {HAT_OPTIONS.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => handleUpdateProfile({ hat: h.id })}
                    className={cn(
                      'rounded-full border px-2 py-0.5 text-[10.5px] font-semibold transition-colors',
                      selfHat === h.id
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                        : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10',
                    )}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-white/10 pt-2">
              <div className="mb-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                <span>Connected ({onlineCount})</span>
                <span className={wsConnected ? 'text-emerald-400' : 'text-amber-300'}>
                  {wsConnected ? 'WS Live' : 'Local Sync'}
                </span>
              </div>
              <ul className="max-h-28 space-y-1 overflow-y-auto">
                <li className="flex items-center justify-between rounded-lg bg-white/5 px-2 py-1 text-[11px]">
                  <span className="flex items-center gap-1.5 truncate font-semibold text-white">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: selfJacket }}
                    />
                    <span className="truncate">{selfName} (You)</span>
                  </span>
                  <span className="font-mono text-[10px] text-emerald-300">
                    {inGarden ? '🌿 Garden' : selfHat}
                  </span>
                </li>
                {remotePlayers.map((rp) => (
                  <li
                    key={rp.id}
                    className="flex items-center justify-between rounded-lg bg-white/5 px-2 py-1 text-[11px]"
                  >
                    <span className="flex items-center gap-1.5 truncate text-slate-200">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: rp.jacketColor }}
                      />
                      <span className="truncate">{rp.name}</span>
                    </span>
                    <span className="font-mono text-[10px] text-sky-300">
                      {rp.inGarden ? (rp.speaking ? '🎙️ Live' : '🌿 Garden') : rp.hat}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* WALK MODE PROXIMITY BUILDING PROMPT (ONLY WHEN STANDING OUTSIDE NEXT TO A BUILDING) */}
      {cameraMode === 'walk' && nearbyLandmark && !insideBuilding && !inspectorOpen && (
        <div className="pointer-events-none absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
          <button
            type="button"
            onClick={() => handleSelectLandmark(nearbyLandmark)}
            className={cn(
              'pointer-events-auto inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition hover:scale-[1.02]',
              hudGlass,
            )}
          >
            <MapPin className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>{nearbyLandmark.label}</span>
            <span className="rounded bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
              E
            </span>
          </button>
          {ENTERABLE_BY_LANDMARK.has(nearbyLandmark.id) && (
            <button
              type="button"
              onClick={() => {
                const eb = ENTERABLE_BY_LANDMARK.get(nearbyLandmark.id)
                if (eb) handleEnterBuilding(eb)
              }}
              className={cn(
                'pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-emerald-400/55 px-3.5 py-1.5 text-xs font-bold text-emerald-200 transition hover:scale-[1.02]',
                hudGlass,
              )}
            >
              <span>🚪 Enter</span>
              <span className="rounded bg-emerald-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                F
              </span>
            </button>
          )}
        </div>
      )}

      {/* CONTEXTUAL INSIDE-BUILDING PILL (APPEARS ONLY WHILE STANDING INSIDE A BUILDING INTERIOR) */}
      {insideBuilding && !inspectorOpen && !buildMode && (
        <div className="pointer-events-none absolute inset-x-0 bottom-5 z-20 flex justify-center px-3">
          <div
            data-interior-pill={insideBuilding.landmarkId}
            className={cn(
              'pointer-events-auto flex flex-wrap items-center gap-2 rounded-full border border-emerald-400/50 px-3 py-1.5 text-xs ring-1 ring-emerald-400/20',
              hudGlass,
            )}
          >
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: insideBuilding.accentHex }}
            />
            <span className="font-semibold text-white">Inside {insideBuilding.title}</span>
            <button
              type="button"
              onClick={() => {
                const lm = LANDMARKS.find((l) => l.id === insideBuilding.landmarkId)
                if (lm) handleSelectLandmark(lm)
              }}
              className="inline-flex h-6.5 items-center rounded-full border border-white/18 bg-white/10 px-2.5 text-[11px] font-semibold text-slate-100 transition hover:bg-white/20"
            >
              Details
            </button>
            <button
              type="button"
              data-exit-building-btn="true"
              onClick={handleExitBuilding}
              className="inline-flex h-6.5 items-center gap-1 rounded-full border border-rose-400/40 bg-rose-500/20 px-2.5 text-[11px] font-bold text-rose-200 transition hover:bg-rose-500/35"
            >
              <LogOut className="h-3 w-3" aria-hidden="true" />
              <span>Step Outside</span>
            </button>
          </div>
        </div>
      )}

      {/* CONTEXTUAL 3D BUILDER SWATCH BAR — APPEARS ONLY AFTER CLICKING THE 3D 8×8 BUILD PAD */}
      {buildMode && (
        <div
          data-build-toolbar="true"
          className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-3"
        >
          <div
            className={cn(
              'pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs',
              hudGlass,
            )}
          >
            <Blocks className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            <div className="flex items-center gap-1">
              {BUILD_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Block color ${hex}`}
                  onClick={() => setSelectedBuildColor(hex)}
                  className={cn(
                    'h-5 w-5 rounded-full border-2 transition-transform hover:scale-110',
                    selectedBuildColor === hex ? 'scale-110 border-white' : 'border-white/20',
                  )}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <span className="h-4 w-px bg-white/15" aria-hidden="true" />
            <button
              type="button"
              data-mp-place-quick="true"
              onClick={handleQuickPlaceBlock}
              className="inline-flex h-6.5 items-center gap-1 rounded-full bg-emerald-500 px-2.5 text-[11px] font-bold text-slate-950 transition hover:bg-emerald-400"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              <span>Place</span>
              <span
                data-mp-block-count={customBlocks.length}
                className="rounded-full bg-slate-950/20 px-1.5 py-0.5 font-mono text-[9.5px] leading-none"
              >
                {customBlocks.length}
              </span>
            </button>
            <button
              type="button"
              onClick={handleClearMyBlocks}
              aria-label="Clear my blocks"
              title="Clear my blocks"
              className="inline-flex h-6.5 items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2 text-[11px] font-medium text-slate-200 transition hover:bg-rose-500/25 hover:text-rose-200"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-build-done-btn="true"
              onClick={() => setBuildMode(false)}
              className="inline-flex h-6.5 items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 text-[11px] font-semibold text-white transition hover:bg-white/20"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              <span>Done</span>
            </button>
          </div>
        </div>
      )}

      {/* CONTEXTUAL GARDEN VOICE PILL — APPEARS ONLY WHEN INSIDE THE HANGOUT GARDEN */}
      {inGarden && !buildMode && (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-3">
          <div
            data-voice-zone="garden"
            data-voice-receiving={hearingPeerCount > 0 ? 'true' : 'false'}
            data-voice-peer-count={hearingPeerCount}
            className={cn(
              'pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-full border border-emerald-400/55 px-2 py-1 ring-1 ring-emerald-400/25',
              hudGlass,
            )}
          >
            <button
              type="button"
              data-mic-btn="true"
              data-mic-active={micActive ? 'true' : 'false'}
              data-voice-zone="garden"
              onClick={() => void handleToggleMic()}
              className={cn(
                'inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-[11px] font-bold transition-all',
                micActive
                  ? 'border-emerald-300 bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/30'
                  : 'border-emerald-400/40 bg-emerald-500/18 text-emerald-200 hover:bg-emerald-500/30',
              )}
            >
              {micActive ? (
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{micActive ? 'Mic Live' : 'Activate Mic'}</span>
              {micActive && (
                <span className="ml-0.5 flex h-2 w-8 overflow-hidden rounded-full bg-slate-950/35">
                  <span
                    className="h-full bg-slate-950 transition-[width] duration-75"
                    style={{ width: `${Math.max(12, Math.round(micLevel * 100))}%` }}
                  />
                </span>
              )}
            </button>

            {hearingPeerCount > 0 && (
              <span className="inline-flex h-7 items-center gap-1 rounded-full bg-sky-500/20 px-2 font-mono text-[10.5px] font-bold text-sky-300">
                <Volume2 className="h-3 w-3 animate-pulse" aria-hidden="true" />
                <span>{hearingPeerCount}</span>
              </span>
            )}

            {seatedSeatId && (
              <button
                type="button"
                data-garden-sit-btn="true"
                data-seated-seat={seatedSeatId}
                onClick={() => handleToggleSitNearest()}
                className="inline-flex h-7 items-center gap-1 rounded-full border border-amber-400/60 bg-amber-500/25 px-2.5 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-500/35"
              >
                <span>🪑 Stand Up</span>
              </button>
            )}

            <button
              type="button"
              data-garden-exit-btn="true"
              onClick={handleExitGarden}
              title="Exit Garden (immediately cuts off voice mic & audio)"
              className="inline-flex h-7 items-center gap-1 rounded-full border border-rose-400/35 bg-rose-500/18 px-2.5 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/30"
            >
              <LogOut className="h-3 w-3" aria-hidden="true" />
              <span>Exit</span>
            </button>

            {micError &&
              (micError === 'HTTPS_REQUIRED' && typeof window !== 'undefined' ? (
                <a
                  href={`https://${window.location.hostname}:3443#garden`}
                  className="inline-flex h-7 items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 text-[10.5px] font-bold text-amber-200 transition hover:bg-amber-500/35"
                >
                  <span>🔒 HTTPS (:3443) for Wi-Fi Mic</span>
                </a>
              ) : (
                <span className="px-2 text-[10px] font-semibold text-rose-300">{micError}</span>
              ))}
          </div>
        </div>
      )}

      {/* CLICK-ONLY BUILDING / PROJECT DETAIL CARD (SHOWN ONLY WHEN A 3D BUILDING IS CLICKED) */}
      {inspectorOpen && (
        <aside
          aria-label="Selected Building Details"
          data-building-card="true"
          className={cn(
            'absolute inset-x-3 bottom-4 z-20 flex max-h-[52dvh] flex-col overflow-hidden rounded-2xl border transition-[width] duration-200 sm:inset-x-auto sm:top-[58px] sm:right-4 sm:bottom-auto sm:max-h-[calc(100dvh-76px)]',
            inspectorExpanded ? 'sm:w-[440px]' : 'w-auto sm:w-[335px] lg:w-[355px]',
            hudGlass,
          )}
        >
          {/* Compact Card Header */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-3 py-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-wider text-emerald-400">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>
                  {activeDistrict === 'work' && 'Production Systems Metropolis'}
                  {activeDistrict === 'benchmarks' && 'Dokploy 51-Container Citadel'}
                  {activeDistrict === 'career' && 'Career & Founders HQ'}
                  {activeDistrict === 'open-source' && 'Open-Source CI/CD Foundry'}
                  {activeDistrict === 'research' && 'IBM Quantum Observatory'}
                  {activeDistrict === 'education' && 'Academic #1 Doctoral Citadel'}
                  {activeDistrict === 'garden' && 'Hangout Garden & Voice Sanctuary'}
                </span>
              </div>
              <h2 className="truncate text-[13px] font-bold text-white">
                {activeDistrict === 'work' && (activeProject?.title ?? 'Shipped Systems')}
                {activeDistrict === 'benchmarks' && '75ms Live Telemetry & Speed Race'}
                {activeDistrict === 'career' && `Engineering Track (${experiences.length})`}
                {activeDistrict === 'open-source' && `Upstream Open Source (${openSource.length})`}
                {activeDistrict === 'research' &&
                  `Research & Credentials (${researchPapers.length + researchCredentials.length})`}
                {activeDistrict === 'education' && `Academic Foundation (${educations.length})`}
                {activeDistrict === 'garden' && 'Open-Air Cafeteria · 42 Seats · Live Voice'}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setInspectorExpanded((prev) => !prev)}
                title={inspectorExpanded ? 'Compact width' : 'Expand width'}
                aria-label={inspectorExpanded ? 'Compact card width' : 'Expand card width'}
                className="hidden h-6.5 w-6.5 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white sm:inline-flex"
              >
                <Maximize2 className="h-3 w-3" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-close-inspector="true"
                onClick={() => setInspectorOpen(false)}
                title="Close card (Esc)"
                aria-label="Close building details"
                className="inline-flex h-6.5 w-6.5 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Scrollable Card Body */}
          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2.5">
            {activePinId && ENTERABLE_BY_LANDMARK.has(activePinId) && (
              <div className="mb-2.5">
                <button
                  type="button"
                  data-enter-building={activePinId}
                  onClick={() => {
                    const eb = ENTERABLE_BY_LANDMARK.get(activePinId)
                    if (eb) handleEnterBuilding(eb)
                  }}
                  className="inline-flex h-8.5 w-full items-center justify-center gap-2 rounded-xl border border-emerald-300/45 bg-emerald-500/22 px-3 text-xs font-bold text-emerald-100 shadow-sm transition hover:bg-emerald-500/35"
                >
                  <span>🚪 {ENTERABLE_BY_LANDMARK.get(activePinId)?.ctaLabel}</span>
                  <span className="rounded bg-emerald-400/25 px-1.5 py-0.5 font-mono text-[9.5px] text-emerald-200">
                    WALK IN
                  </span>
                </button>
              </div>
            )}

            {/* DISTRICT 1: CLICKED PROJECT BUILDING SPOTLIGHT */}
            {activeDistrict === 'work' && activeProject && (
              <div data-district-panel="work" className="space-y-2.5">
                <E2EVideoStage
                  project={activeProject}
                  priority
                  edition="geminisland-voxel"
                  onInspect={() => onInspectProject(activeProject, 'overview')}
                />

                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeProject.category && (
                      <span className="rounded-full bg-sky-500/18 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                        {activeProject.category}
                      </span>
                    )}
                    {activeLatency !== null && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                        <Zap className="h-2.5 w-2.5" aria-hidden="true" />
                        <span>{activeLatency}ms p50</span>
                      </span>
                    )}
                  </div>

                  {(activeProject.live_url || activeProject.link) && (
                    <a
                      href={activeProject.live_url || activeProject.link || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300 underline-offset-2 hover:underline"
                    >
                      <span>Live</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>

                <p className="text-[11.5px] leading-relaxed text-slate-300">
                  {activeProject.tagline || activeProject.description}
                </p>

                {activeProject.tech && activeProject.tech.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {activeProject.tech.slice(0, 6).map((t) => (
                      <span
                        key={t}
                        className="rounded-md border border-white/12 bg-white/5 px-1.5 py-0.5 font-mono text-[9.5px] text-slate-300"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onInspectProject(activeProject, 'architecture')}
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/15 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
                  >
                    <Network className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Architecture</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectProject(activeProject, 'overview')}
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-emerald-400"
                  >
                    <span>Case Study</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* DISTRICT 2: DOKPLOY 51-CONTAINER CITADEL */}
            {activeDistrict === 'benchmarks' && (
              <div data-district-panel="benchmarks" className="space-y-2.5">
                <div className="grid grid-cols-3 gap-1.5">
                  <div className={cn('rounded-xl border p-2 text-center', hudSubtleCard)}>
                    <div className="font-mono text-sm font-black text-emerald-400">
                      {fastestMs}ms
                    </div>
                    <div className={cn('text-[9.5px] font-medium', hudMuted)}>Fastest p50</div>
                  </div>
                  <div className={cn('rounded-xl border p-2 text-center', hudSubtleCard)}>
                    <div className="font-mono text-sm font-black text-white">51</div>
                    <div className={cn('text-[9.5px] font-medium', hudMuted)}>Containers</div>
                  </div>
                  <div className={cn('rounded-xl border p-2 text-center', hudSubtleCard)}>
                    <div className="font-mono text-sm font-black text-sky-300">{reqPerSec}/s</div>
                    <div className={cn('text-[9.5px] font-medium', hudMuted)}>Throughput</div>
                  </div>
                </div>

                <div className={cn('rounded-xl border p-2.5', hudSubtleCard)}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">Speed Race · Real Response</span>
                    <button
                      type="button"
                      onClick={() => setRaceRunId((n) => n + 1)}
                      className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2 py-0.5 text-[10px] font-semibold text-slate-200 transition hover:bg-white/10"
                    >
                      <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
                      <span>Replay</span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    {[
                      {
                        label: `Souala Dokploy (${fastestMs}ms)`,
                        ms: `${fastestMs}ms`,
                        pct: Math.max(8, Math.round((fastestMs / 1400) * 100)),
                        dur: '240ms',
                        barClass: 'bg-emerald-400',
                      },
                      {
                        label: 'Human Eye Blink (400ms)',
                        ms: '400ms',
                        pct: 29,
                        dur: '820ms',
                        barClass: 'bg-amber-400',
                      },
                      {
                        label: 'Typical Web App (1,400ms)',
                        ms: '1,400ms',
                        pct: 100,
                        dur: '1800ms',
                        barClass: 'bg-rose-400',
                      },
                    ].map((row) => (
                      <div key={row.label} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-100">{row.label}</span>
                          <span className={cn('font-mono text-[10px]', hudMuted)}>{row.ms}</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className={cn(
                              'h-full rounded-full transition-[width] ease-out',
                              row.barClass,
                            )}
                            style={{
                              width: raceAnimating ? `${row.pct}%` : '0%',
                              transitionDuration: raceAnimating ? row.dur : '0ms',
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={cn('rounded-xl border p-2.5', hudSubtleCard)}>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold text-white">Live 10-App HTTPS Probes</span>
                    <span className={cn('font-mono text-[10px]', hudMuted)}>TLS 1.3 · p50</span>
                  </div>
                  <div className="space-y-1.5">
                    {liveBenchmarkApps.map((app) => {
                      const pct = Math.min(100, Math.max(12, Math.round((app.ms / 280) * 100)))
                      return (
                        <div key={app.slug} className="space-y-0.5 text-[11px]">
                          <div className="grid grid-cols-[80px_1fr_40px] items-center gap-2">
                            <a
                              href={app.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="truncate font-medium text-slate-200 hover:text-white hover:underline"
                            >
                              {app.name}
                            </a>
                            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                              <div
                                className={cn(
                                  'h-full rounded-full',
                                  app.ms <= 100
                                    ? 'bg-emerald-400'
                                    : app.ms <= 175
                                      ? 'bg-sky-400'
                                      : 'bg-amber-400',
                                )}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-right font-mono text-[10px] font-semibold text-slate-200">
                              {app.ms}ms
                            </span>
                          </div>
                          <div className={cn('font-mono text-[9.5px]', hudMuted)}>
                            {formatCompactCount(app.activeUsers)} active · {formatCompactCount(app.totalUsers)} users/d · {formatCompactCount(app.dailyRequests)} req/d
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onOpenBenchmarks}
                  className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
                >
                  <span>Raw Benchmarks</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* DISTRICT 3: CAREER HQ */}
            {activeDistrict === 'career' && (
              <div data-district-panel="career" className="space-y-2">
                {experiences.map((exp) => (
                  <article key={exp.id} className={cn('rounded-xl border p-2.5', hudSubtleCard)}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-bold leading-snug text-white">{exp.title}</h3>
                        <p className="text-[11px] font-semibold text-emerald-400">{exp.company}</p>
                      </div>
                      <span className="shrink-0 rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[9.5px] text-slate-300">
                        {exp.start} — {exp.end ?? 'Present'}
                      </span>
                    </div>
                    {exp.highlight && (
                      <p className="mt-1 text-[11px] font-medium text-sky-300">{exp.highlight}</p>
                    )}
                    {exp.description && (
                      <p className={cn('mt-1 text-[11px] leading-relaxed', hudMuted)}>
                        {exp.description}
                      </p>
                    )}
                    {exp.impact_bullets && exp.impact_bullets.length > 0 && (
                      <ul className="mt-1.5 list-disc space-y-1 pl-3.5 text-[11px] text-slate-300">
                        {exp.impact_bullets.map((bullet, idx) => (
                          <li key={idx}>{bullet}</li>
                        ))}
                      </ul>
                    )}
                    {exp.tech && exp.tech.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {exp.tech.slice(0, 6).map((t) => (
                          <span
                            key={t}
                            className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[9.5px] text-slate-300"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}

            {/* DISTRICT 4: OPEN-SOURCE FORGE (STRICTLY SEPARATED WEB/TOOLING VS QUANTUM SDK) */}
            {activeDistrict === 'open-source' && (
              <div data-district-panel="open-source" className="space-y-3">
                {openSourceWeb.length > 0 && (
                  <section className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[10.5px] font-bold uppercase tracking-wider text-amber-400">
                        Web Frameworks &amp; Dev Tooling
                      </h3>
                      <span className={cn('font-mono text-[10px]', hudMuted)}>
                        {openSourceWeb.length} PRs
                      </span>
                    </div>
                    {openSourceWeb.map((item) => (
                      <OssItemCard
                        key={item.id}
                        item={item}
                        subtleCard={hudSubtleCard}
                        mutedText={hudMuted}
                      />
                    ))}
                  </section>
                )}

                {openSourceQuantum.length > 0 && (
                  <section className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[10.5px] font-bold uppercase tracking-wider text-sky-400">
                        Quantum Computing SDKs
                      </h3>
                      <span className={cn('font-mono text-[10px]', hudMuted)}>
                        {openSourceQuantum.length} PRs
                      </span>
                    </div>
                    {openSourceQuantum.map((item) => (
                      <OssItemCard
                        key={item.id}
                        item={item}
                        subtleCard={hudSubtleCard}
                        mutedText={hudMuted}
                      />
                    ))}
                  </section>
                )}
              </div>
            )}

            {/* DISTRICT 5: QUANTUM OBSERVATORY (ONLY RESEARCH PAPERS + CREDENTIALS) */}
            {activeDistrict === 'research' && (
              <div data-district-panel="research" className="space-y-3">
                {researchPapers.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="text-[10.5px] font-bold uppercase tracking-wider text-sky-400">
                      Papers, Benchmarks &amp; Theses ({researchPapers.length})
                    </h3>
                    {researchPapers.map((paper) => (
                      <article
                        key={paper.id}
                        className={cn('rounded-xl border p-2.5', hudSubtleCard)}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs font-bold leading-snug text-white">
                            {paper.title}
                          </h4>
                          {paper.link && (
                            <a
                              href={paper.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open ${paper.title}`}
                              className="shrink-0 text-sky-400 hover:opacity-80"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                        {paper.status && (
                          <div className="mt-1 inline-block rounded-full bg-sky-500/20 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                            {paper.status}
                          </div>
                        )}
                        {paper.publication && (
                          <p className={cn('mt-1.5 text-[11px] leading-relaxed', hudMuted)}>
                            {paper.publication}
                          </p>
                        )}
                      </article>
                    ))}
                  </section>
                )}

                {researchCredentials.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="text-[10.5px] font-bold uppercase tracking-wider text-amber-400">
                      Quantum Credentials ({researchCredentials.length})
                    </h3>
                    {researchCredentials.map((cred) => (
                      <article
                        key={cred.id}
                        className={cn('rounded-xl border p-2.5', hudSubtleCard)}
                      >
                        <h4 className="text-xs font-bold leading-snug text-white">{cred.title}</h4>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                          {cred.authors && <span className="text-emerald-400">{cred.authors}</span>}
                          {cred.status && <span className={hudMuted}>· {cred.status}</span>}
                        </div>
                        {cred.publication && (
                          <p className={cn('mt-1 text-[11px] leading-relaxed', hudMuted)}>
                            {cred.publication}
                          </p>
                        )}
                      </article>
                    ))}
                  </section>
                )}
              </div>
            )}

            {/* DISTRICT 6: ACADEMIC CITADEL */}
            {activeDistrict === 'education' && (
              <div data-district-panel="education" className="space-y-2">
                {educations.map((edu) => (
                  <article key={edu.id} className={cn('rounded-xl border p-2.5', hudSubtleCard)}>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-bold leading-snug text-white">{edu.title}</h3>
                      <span className="shrink-0 rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[9.5px] text-slate-300">
                        {edu.start} — {edu.end}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] font-semibold text-emerald-400">
                      {edu.institution}
                    </p>
                    {edu.thesis && (
                      <p className="mt-1 text-[11px] font-medium text-amber-300">
                        Thesis: {edu.thesis}
                      </p>
                    )}
                    {edu.details && (
                      <p className={cn('mt-1 text-[11px] leading-relaxed', hudMuted)}>
                        {edu.details}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}

            {/* DISTRICT 7: HANGOUT GARDEN, CAFETERIA (42 SEATS) & STRICT VOICE SANCTUARY */}
            {activeDistrict === 'garden' && (
              <div data-district-panel="garden" className="space-y-2.5">
                {/* Voice Sanctuary Status Banner */}
                <div
                  className={cn(
                    'rounded-xl border p-2.5',
                    inGarden
                      ? 'border-emerald-400/45 bg-emerald-500/12'
                      : 'border-amber-400/35 bg-amber-500/10',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">
                      {inGarden ? '🌿 Inside Voice Sanctuary' : '🔒 Outside Voice Sanctuary'}
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold',
                        inGarden
                          ? 'bg-emerald-500/25 text-emerald-300'
                          : 'bg-white/10 text-slate-300',
                      )}
                    >
                      {inGarden ? (micActive ? 'MIC LIVE' : 'LISTENING') : 'MUTED'}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                    {inGarden
                      ? 'You can talk & listen live with everyone inside the Garden Peninsula. Walking out immediately cuts off mic & audio.'
                      : 'Cross the Lagoon Promenade Bridge or teleport below to unlock live spatial voice chat and sit at any of the 42 seats.'}
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {!inGarden ? (
                      <button
                        type="button"
                        onClick={() => handleEnterGarden('cafeteria')}
                        className="inline-flex h-7.5 items-center justify-center gap-1 rounded-lg bg-emerald-500 text-[11px] font-bold text-slate-950 transition hover:bg-emerald-400"
                      >
                        <LogIn className="h-3 w-3" aria-hidden="true" />
                        <span>Enter Garden</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleExitGarden}
                        className="inline-flex h-7.5 items-center justify-center gap-1 rounded-lg border border-rose-400/40 bg-rose-500/20 text-[11px] font-bold text-rose-200 transition hover:bg-rose-500/30"
                      >
                        <LogOut className="h-3 w-3" aria-hidden="true" />
                        <span>Exit Garden</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleToggleSitNearest('cafeteria')}
                      className="inline-flex h-7.5 items-center justify-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/20 text-[11px] font-bold text-amber-200 transition hover:bg-amber-500/30"
                    >
                      <Coffee className="h-3 w-3" aria-hidden="true" />
                      <span>{seatedSeatId ? 'Stand Up' : 'Sit at Cafeteria'}</span>
                    </button>
                  </div>
                </div>

                {/* Live Players Currently Inside the Garden */}
                <div className={cn('rounded-xl border p-2.5', hudSubtleCard)}>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[11px] font-bold text-white">
                      Visitors in Garden ({gardenPlayers.length})
                    </span>
                    <span className="font-mono text-[10px] text-emerald-300">42 Seats</span>
                  </div>
                  {gardenPlayers.length === 0 ? (
                    <p className="text-[11px] text-slate-400">
                      No one inside the Garden yet — click Enter Garden to join!
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {gardenPlayers.map((gp) => (
                        <li
                          key={gp.id}
                          className="flex items-center justify-between rounded-lg bg-white/5 px-2 py-1 text-[11px]"
                        >
                          <span className="flex items-center gap-1.5 truncate text-slate-100">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: gp.jacketColor }}
                            />
                            <span className="truncate font-medium">{gp.name}</span>
                          </span>
                          <span className="flex items-center gap-1 font-mono text-[10px] text-emerald-300">
                            {gp.micActive && <span>{gp.speaking ? '🎙️ Live' : '🎤 Ready'}</span>}
                            {gp.seatId && <span>🪑 Seated</span>}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* 4 Interactive Garden Section Teleport Cards */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    4 Garden Sections · Click to Teleport
                  </div>
                  {(
                    [
                      { id: 'cafeteria' as const, icon: Coffee },
                      { id: 'sakura-koi' as const, icon: Flower2 },
                      { id: 'fireside' as const, icon: Flame },
                      { id: 'conservatory' as const, icon: Trees },
                    ]
                  ).map(({ id, icon: Icon }) => {
                    const meta = GARDEN_SECTION_META[id]
                    return (
                      <button
                        key={id}
                        type="button"
                        data-garden-section={id}
                        onClick={() => handleEnterGarden(id)}
                        className={cn(
                          'flex w-full items-start gap-2.5 rounded-xl border p-2 text-left transition hover:border-emerald-400/60 hover:bg-white/10',
                          hudSubtleCard,
                        )}
                      >
                        <span
                          className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-950"
                          style={{ backgroundColor: meta.accent }}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="truncate text-xs font-bold text-white">
                              {meta.title}
                            </span>
                            <span className="shrink-0 rounded-full bg-white/10 px-1.5 py-0.5 font-mono text-[9.5px] text-emerald-300">
                              {meta.badge}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[10.5px] leading-snug text-slate-400">
                            {meta.subtitle}
                          </p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* SUBTLE CENTER AIM RETICLE (ONLY WHILE MOUSE POINTER LOCK IS ACTIVE IN GAME MODE) */}
      {pointerLocked && !webglFailed && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-1/2 left-1/2 z-30 -translate-x-1/2 -translate-y-1/2"
        >
          <span className="block h-1.5 w-1.5 rounded-full bg-white/90 shadow-[0_0_0_2px_rgba(11,18,32,0.55)]" />
        </div>
      )}

      {/* AUTO-FADING 2.6s POINTER LOCK TOAST (ZERO PERMANENT HUD CLUTTER) */}
      {lockToastVisible && !webglFailed && (
        <div className="pointer-events-none absolute top-16 left-1/2 z-30 -translate-x-1/2">
          <div
            className={cn(
              'inline-flex items-center gap-2 rounded-full border border-emerald-400/50 px-3.5 py-1.5 text-[11px] font-semibold text-white',
              hudGlass,
            )}
          >
            <Lock className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>Mouse Look Locked · WASD Move · Shift Sprint · L or Esc to Unlock</span>
          </div>
        </div>
      )}

      {/* MOBILE / TOUCH VIRTUAL THUMB JOYSTICK + SPRINT/JUMP (ONLY ON TOUCH DEVICES IN GAME MODE) */}
      {isTouchDevice && cameraMode === 'walk' && !inspectorOpen && !webglFailed && (
        <>
          <div
            data-touch-joystick="true"
            className="touch-none absolute bottom-6 left-5 z-20 flex h-24 w-24 items-center justify-center rounded-full border border-white/25 bg-[#0B1220]/55 backdrop-blur-md"
            onTouchStart={(e) => {
              const t = e.touches[0]
              if (!t) return
              const rect = e.currentTarget.getBoundingClientRect()
              const cx = rect.left + rect.width * 0.5
              const cy = rect.top + rect.height * 0.5
              const maxR = rect.width * 0.36
              const dx = t.clientX - cx
              const dy = t.clientY - cy
              const dist = Math.hypot(dx, dy)
              const clamped = dist > maxR ? maxR / dist : 1
              const nx = (dx * clamped) / maxR
              const ny = (dy * clamped) / maxR
              touchJoystickRef.current = { x: nx, y: ny }
              setJoystickKnob({ x: nx * maxR, y: ny * maxR })
            }}
            onTouchMove={(e) => {
              const t = e.touches[0]
              if (!t) return
              const rect = e.currentTarget.getBoundingClientRect()
              const cx = rect.left + rect.width * 0.5
              const cy = rect.top + rect.height * 0.5
              const maxR = rect.width * 0.36
              const dx = t.clientX - cx
              const dy = t.clientY - cy
              const dist = Math.hypot(dx, dy)
              const clamped = dist > maxR ? maxR / dist : 1
              const nx = (dx * clamped) / maxR
              const ny = (dy * clamped) / maxR
              touchJoystickRef.current = { x: nx, y: ny }
              setJoystickKnob({ x: nx * maxR, y: ny * maxR })
            }}
            onTouchEnd={() => {
              touchJoystickRef.current = { x: 0, y: 0 }
              setJoystickKnob({ x: 0, y: 0 })
            }}
            onTouchCancel={() => {
              touchJoystickRef.current = { x: 0, y: 0 }
              setJoystickKnob({ x: 0, y: 0 })
            }}
          >
            <span
              className="h-9 w-9 rounded-full border border-emerald-300/60 bg-emerald-400/75 shadow-md"
              style={{
                transform: `translate3d(${joystickKnob.x.toFixed(1)}px, ${joystickKnob.y.toFixed(1)}px, 0)`,
              }}
            />
          </div>

          <div className="touch-none absolute right-5 bottom-6 z-20 flex flex-col items-end gap-2">
            <button
              type="button"
              onClick={() => dispatchEchoRef.current?.()}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-emerald-400/50 bg-[#0B1220]/70 px-3.5 text-xs font-bold text-emerald-300 backdrop-blur-md active:scale-95"
            >
              <Radio className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Echo</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !touchSprintRef.current
                touchSprintRef.current = next
                setTouchSprintActive(next)
              }}
              className={cn(
                'inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold backdrop-blur-md transition',
                touchSprintActive
                  ? 'border-emerald-300 bg-emerald-400 text-slate-950'
                  : 'border-white/25 bg-[#0B1220]/65 text-slate-100',
              )}
            >
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sprint</span>
            </button>
            <button
              type="button"
              onTouchStart={(e) => {
                e.preventDefault()
                touchJumpQueuedRef.current = true
              }}
              onClick={() => {
                touchJumpQueuedRef.current = true
              }}
              className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-[#0B1220]/65 text-xs font-bold text-white backdrop-blur-md active:scale-95"
            >
              Jump
            </button>
          </div>
        </>
      )}

      {/* Blended Footer-Only Buy Me a Coffee Support Pill (non-blocking bottom-left) */}
      <footer
        aria-label="Support footer"
        className="pointer-events-auto fixed bottom-3 left-3 z-20 hidden rounded-full border border-white/15 bg-[#0B1220]/75 px-2.5 py-1 shadow-lg backdrop-blur-md sm:block"
      >
        <BmcFooterSupport edition="geminisland-voxel" variant="compact-hud" />
      </footer>
    </div>
  )
}

function OssItemCard({
  item,
  subtleCard,
  mutedText,
}: {
  item: PublicationData
  subtleCard: string
  mutedText: string
}) {
  const ecosystem = getOssEcosystemLabel(item)
  const isQuantum = /quantum/i.test(ecosystem)

  return (
    <article className={cn('rounded-xl border p-2.5', subtleCard)}>
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-xs font-bold leading-snug text-white">{item.title}</h4>
        {item.link && (
          <a
            href={item.link}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${item.title}`}
            className="shrink-0 text-emerald-400 hover:opacity-80"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        <span
          className={cn(
            'rounded-full px-2 py-0.5 text-[10px] font-bold',
            isQuantum ? 'bg-sky-500/20 text-sky-300' : 'bg-amber-500/20 text-amber-300',
          )}
        >
          {ecosystem}
        </span>
        {item.status && (
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-slate-300">
            {item.status}
          </span>
        )}
      </div>
      {item.publication && (
        <p className={cn('mt-1.5 text-[11px] leading-relaxed', mutedText)}>{item.publication}</p>
      )}
    </article>
  )
}

function InteractiveSvgFallback({
  isNight,
  activeDistrict,
  activeProjectSlug,
  onSelectLandmark,
}: {
  isNight: boolean
  activeDistrict: DistrictId
  activeProjectSlug: string
  onSelectLandmark: (landmark: LandmarkMeta) => void
}) {
  const activeId =
    activeDistrict === 'work'
      ? PROJECT_TO_LANDMARK_MAP[activeProjectSlug]
      : LANDMARKS.find((l) => l.district === activeDistrict && !l.projectSlug)?.id

  const islandColors: Record<1 | 2 | 3 | 4 | 5 | 6, string> = isNight
    ? {
        1: '#1E293B',
        2: '#242C37',
        3: '#1E3F2B',
        4: '#1F2937',
        5: '#28313E',
        6: '#183D2C',
      }
    : {
        1: '#334155',
        2: '#9AA5B4',
        3: '#63B45A',
        4: '#8592A2',
        5: '#C9C0B1',
        6: '#5EC168',
      }

  return (
    <div
      className={cn(
        'flex h-full w-full items-center justify-center',
        isNight ? 'bg-[#071020]' : 'bg-[#7EC8E3]',
      )}
    >
      <svg
        viewBox="-150 -80 290 212"
        className="h-full w-full max-w-[1380px]"
        role="img"
        aria-label="SoualaIsland 6-Island Orthogonal Archipelago Interactive Fallback Map"
      >
        {/* 6 Irregular Composite Islands */}
        {WALKABLE_ISLAND_DECKS.map((deck) => (
          <rect
            key={deck.id}
            x={deck.minX}
            y={deck.minZ}
            width={deck.maxX - deck.minX}
            height={deck.maxZ - deck.minZ}
            rx="0.6"
            fill={islandColors[deck.island]}
            stroke={deck.island === 6 ? '#34D399' : '#64748B'}
            strokeWidth={deck.island === 6 ? '0.6' : '0.45'}
          />
        ))}

        {/* 9 Orthogonal Inter-Island Bridges */}
        {WALKABLE_BRIDGES.map((br) => (
          <rect
            key={br.id}
            x={br.minX}
            y={br.minZ}
            width={br.maxX - br.minX}
            height={br.maxZ - br.minZ}
            fill={br.style === 'moon' ? '#B91C1C' : br.style === 'city' ? '#334155' : '#92400E'}
            stroke="#F59E0B"
            strokeWidth="0.35"
          />
        ))}

        {/* Orthogonal Manhattan 90° Fiber-Optic Conduits */}
        {CONDUIT_TARGETS.map((ct) => (
          <polyline
            key={ct.slug}
            points={ct.waypoints.map(([x, z]) => `${x},${z}`).join(' ')}
            fill="none"
            stroke={ct.defaultMs <= 100 ? '#10B981' : '#38BDF8'}
            strokeWidth="0.45"
            strokeDasharray="1.4 0.8"
          />
        ))}

        {/* Community 8x8 Build Plaza on Island 5 */}
        <rect
          x={BUILD_PAD_CENTER[0] - 3.7}
          y={BUILD_PAD_CENTER[1] - 3.7}
          width="7.4"
          height="7.4"
          rx="0.5"
          fill="#DFD3BE"
          stroke="#334155"
          strokeWidth="0.4"
        />

        {LANDMARKS.map((lm) => {
          const selected = lm.id === activeId
          return (
            <g
              key={lm.id}
              transform={`translate(${lm.position[0]}, ${lm.position[2]})`}
              onClick={() => onSelectLandmark(lm)}
              className="cursor-pointer"
            >
              <circle
                r={selected ? 3.2 : 2.3}
                fill={lm.accent}
                stroke="#FFFFFF"
                strokeWidth={selected ? 0.6 : 0.3}
              />
              <text y="-3.2" textAnchor="middle" fontSize="2.2" fontWeight="700" fill="#FFFFFF">
                {lm.pinLabel ?? lm.label.split(' ')[0]}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
