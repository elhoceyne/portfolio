import * as THREE from 'three'

export type WorldSoundKind =
  | 'taxi'
  | 'car'
  | 'truck'
  | 'bus'
  | 'ambulance'
  | 'scooter'
  | 'boat'
  | 'ferry'
  | 'cargo-ship'
  | 'npc-talk'
  | 'broken-car'
  | 'mri'
  | 'crane'
  | 'server-cart'
  | 'datacenter'
  | 'quantum'
  | 'pumpjack'
  | 'waterfall'
  | 'campfire'
  | 'fountain'
  | 'espresso'
  | 'seabirds'
  | 'swans'

export interface OwnedSoundEmitter {
  readonly id: string
  kind: WorldSoundKind
  label: string
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  speed: number
  active: boolean
  walking: boolean
  talking: boolean
  sirenActive: boolean
  intensity: number
  voiceSeed: number
  refDistance: number
  maxDistance: number
  baseGain: number
  _prevX: number
  _prevY: number
  _prevZ: number
  _hasPos: boolean
  _nextEventAt: number
  _stepAccum: number
  _lastDist: number
  _lastAudibility: number
  _lastDoppler: number
}

export interface CreateEmitterOptions {
  id: string
  kind: WorldSoundKind
  label: string
  x?: number
  y?: number
  z?: number
  voiceSeed?: number
  refDistance?: number
  maxDistance?: number
  baseGain?: number
  active?: boolean
  walking?: boolean
  talking?: boolean
  sirenActive?: boolean
  intensity?: number
}

interface KindAcousticDefaults {
  refDistance: number
  maxDistance: number
  baseGain: number
}

const KIND_DEFAULTS: Record<WorldSoundKind, KindAcousticDefaults> = {
  taxi: { refDistance: 5.5, maxDistance: 64, baseGain: 0.24 },
  car: { refDistance: 4.8, maxDistance: 54, baseGain: 0.17 },
  truck: { refDistance: 5.8, maxDistance: 64, baseGain: 0.22 },
  bus: { refDistance: 6.2, maxDistance: 68, baseGain: 0.23 },
  ambulance: { refDistance: 7.0, maxDistance: 86, baseGain: 0.24 },
  scooter: { refDistance: 4.5, maxDistance: 48, baseGain: 0.18 },
  boat: { refDistance: 6.5, maxDistance: 78, baseGain: 0.24 },
  ferry: { refDistance: 8.5, maxDistance: 102, baseGain: 0.26 },
  'cargo-ship': { refDistance: 11.0, maxDistance: 132, baseGain: 0.28 },
  'npc-talk': { refDistance: 3.4, maxDistance: 32, baseGain: 0.22 },
  'broken-car': { refDistance: 4.5, maxDistance: 44, baseGain: 0.22 },
  mri: { refDistance: 4.5, maxDistance: 42, baseGain: 0.2 },
  crane: { refDistance: 7.0, maxDistance: 74, baseGain: 0.2 },
  'server-cart': { refDistance: 4.2, maxDistance: 40, baseGain: 0.18 },
  datacenter: { refDistance: 8.5, maxDistance: 78, baseGain: 0.17 },
  quantum: { refDistance: 6.5, maxDistance: 62, baseGain: 0.18 },
  pumpjack: { refDistance: 6.0, maxDistance: 58, baseGain: 0.19 },
  waterfall: { refDistance: 8.0, maxDistance: 84, baseGain: 0.24 },
  campfire: { refDistance: 4.5, maxDistance: 40, baseGain: 0.23 },
  fountain: { refDistance: 4.5, maxDistance: 38, baseGain: 0.18 },
  espresso: { refDistance: 3.8, maxDistance: 30, baseGain: 0.19 },
  seabirds: { refDistance: 9.0, maxDistance: 96, baseGain: 0.2 },
  swans: { refDistance: 5.0, maxDistance: 48, baseGain: 0.15 },
}

function hashSeed(str: string): number {
  let h = 2166136261 >>> 0
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return (h % 10000) / 10000
}

function clampVal(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v
}

function smoothstepVal(edge0: number, edge1: number, x: number): number {
  const t = clampVal((x - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

export function createOwnedSoundEmitter(opts: CreateEmitterOptions): OwnedSoundEmitter {
  const def = KIND_DEFAULTS[opts.kind]
  const seed = opts.voiceSeed ?? hashSeed(opts.id)
  const x = opts.x ?? 0
  const y = opts.y ?? 0
  const z = opts.z ?? 0
  return {
    id: opts.id,
    kind: opts.kind,
    label: opts.label,
    x,
    y,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    speed: 0,
    active: opts.active ?? true,
    walking: opts.walking ?? false,
    talking: opts.talking ?? opts.kind === 'npc-talk',
    sirenActive: opts.sirenActive ?? opts.kind === 'ambulance',
    intensity: opts.intensity ?? 1.0,
    voiceSeed: seed,
    refDistance: opts.refDistance ?? def.refDistance,
    maxDistance: opts.maxDistance ?? def.maxDistance,
    baseGain: opts.baseGain ?? def.baseGain,
    _prevX: x,
    _prevY: y,
    _prevZ: z,
    _hasPos: opts.x !== undefined || opts.z !== undefined,
    _nextEventAt: 0.4 + seed * 3.2,
    _stepAccum: seed * 0.45,
    _lastDist: 9999,
    _lastAudibility: 0,
    _lastDoppler: 1,
  }
}

export function updateEmitterTransform(
  emitter: OwnedSoundEmitter,
  x: number,
  y: number,
  z: number,
  dt: number,
  state?: {
    kind?: WorldSoundKind
    active?: boolean
    walking?: boolean
    talking?: boolean
    sirenActive?: boolean
    intensity?: number
  },
): void {
  if (state) {
    if (state.kind !== undefined) emitter.kind = state.kind
    if (state.active !== undefined) emitter.active = state.active
    if (state.walking !== undefined) emitter.walking = state.walking
    if (state.talking !== undefined) emitter.talking = state.talking
    if (state.sirenActive !== undefined) emitter.sirenActive = state.sirenActive
    if (state.intensity !== undefined) emitter.intensity = state.intensity
  }

  if (emitter._hasPos && dt > 0.0005) {
    const dx = x - emitter._prevX
    const dy = y - emitter._prevY
    const dz = z - emitter._prevZ
    const jumpDist = Math.hypot(dx, dy, dz)
    // Clamp instantaneous loop-wraps or teleports (>18m in 1 frame) to zero velocity so Doppler never spikes
    if (jumpDist > 18) {
      emitter.vx = 0
      emitter.vy = 0
      emitter.vz = 0
      emitter.speed = 0
    } else {
      const invDt = 1 / dt
      const tvx = dx * invDt
      const tvy = dy * invDt
      const tvz = dz * invDt
      const smooth = Math.min(1, dt * 12)
      emitter.vx += (tvx - emitter.vx) * smooth
      emitter.vy += (tvy - emitter.vy) * smooth
      emitter.vz += (tvz - emitter.vz) * smooth
      emitter.speed = Math.hypot(emitter.vx, emitter.vy, emitter.vz)
    }
  } else {
    emitter.vx = 0
    emitter.vy = 0
    emitter.vz = 0
    emitter.speed = 0
  }

  emitter.x = x
  emitter.y = y
  emitter.z = z
  emitter._prevX = x
  emitter._prevY = y
  emitter._prevZ = z
  emitter._hasPos = true
}

interface SpatialVoiceChannel {
  panner: PannerNode
  oscA: OscillatorNode
  oscB: OscillatorNode
  oscGain: GainNode
  noiseSrc: AudioBufferSourceNode
  noiseFilter: BiquadFilterNode
  noiseGain: GainNode
  toneFilter: BiquadFilterNode
  contGain: GainNode
  eventBus: GainNode
  boundId: string | null
  boundKind: WorldSoundKind | null
}

export interface AudioSourceDiagnostic {
  id: string
  kind: WorldSoundKind
  label: string
  dist: number
  gain: number
  doppler: number
  x: number
  y: number
  z: number
  speed: number
  active: boolean
  boundToChannel: boolean
}

export interface SpatialAudioDiagnostics {
  enabled: boolean
  running: boolean
  ctxState: string
  totalSources: number
  activeVoices: number
  listenerPos: [number, number, number]
  nearest: AudioSourceDiagnostic[]
  kindCounts: Record<string, number>
}

// =========================================================================
// TRUE PER-OBJECT 3D SPATIAL POSITIONAL AUDIO ENGINE (WebAudio HRTF + DOPPLER)
// =========================================================================
export class SpatialWorldAudioEngine {
  private readonly isMobileTier: boolean
  private readonly maxChannels: number
  private emitters: OwnedSoundEmitter[] = []
  private emitterById = new Map<string, OwnedSoundEmitter>()
  private channels: SpatialVoiceChannel[] = []
  private channelByOwnerId = new Map<string, SpatialVoiceChannel>()

  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private compressor: DynamicsCompressorNode | null = null
  private noiseBuffer: AudioBuffer | null = null

  private enabled = true
  private disposed = false
  private audioTime = 0
  private suspendTimer: number | null = null

  private listenerX = 0
  private listenerY = 12
  private listenerZ = 12
  private listenerVx = 0
  private listenerVy = 0
  private listenerVz = 0
  private hasListenerPos = false

  private scoredScratch: Array<{ emitter: OwnedSoundEmitter; score: number; dist: number }> = []
  private activeVoiceCount = 0

  constructor(opts?: { isMobileTier?: boolean }) {
    this.isMobileTier = Boolean(opts?.isMobileTier)
    this.maxChannels = this.isMobileTier ? 14 : 24
  }

  registerEmitters(list: readonly OwnedSoundEmitter[]): void {
    for (let i = 0; i < list.length; i++) {
      const e = list[i]
      if (!this.emitterById.has(e.id)) {
        this.emitterById.set(e.id, e)
        this.emitters.push(e)
      }
    }
  }

  registerEmitter(emitter: OwnedSoundEmitter): OwnedSoundEmitter {
    if (!this.emitterById.has(emitter.id)) {
      this.emitterById.set(emitter.id, emitter)
      this.emitters.push(emitter)
    }
    return emitter
  }

  isEnabled(): boolean {
    return this.enabled
  }

  isRunning(): boolean {
    return Boolean(this.enabled && this.ctx && this.ctx.state === 'running')
  }

  getTotalSources(): number {
    return this.emitters.length
  }

  getActiveVoiceCount(): number {
    return this.activeVoiceCount
  }

  setEnabled(nextEnabled: boolean): void {
    this.enabled = nextEnabled
    if (this.suspendTimer !== null) {
      window.clearTimeout(this.suspendTimer)
      this.suspendTimer = null
    }
    if (!this.ctx || !this.masterGain) {
      if (nextEnabled) {
        this.unlockFromGesture()
      }
      return
    }

    const now = this.ctx.currentTime
    if (nextEnabled) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {})
      }
      this.masterGain.gain.cancelScheduledValues(now)
      this.masterGain.gain.setTargetAtTime(0.82, now, 0.045)
    } else {
      this.masterGain.gain.cancelScheduledValues(now)
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.025)
      const ctxRef = this.ctx
      this.suspendTimer = window.setTimeout(() => {
        this.suspendTimer = null
        if (!this.enabled && !this.disposed && ctxRef.state === 'running') {
          ctxRef.suspend().catch(() => {})
        }
      }, 110)
    }
  }

  unlockFromGesture(): void {
    if (this.disposed || !this.enabled || typeof window === 'undefined') return
    if (!this.ctx) {
      this.initAudioGraph()
    }
    if (!this.ctx) return
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    if (this.masterGain) {
      const now = this.ctx.currentTime
      this.masterGain.gain.cancelScheduledValues(now)
      this.masterGain.gain.setTargetAtTime(0.82, now, 0.06)
    }
  }

  private initAudioGraph(): void {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return

    let ctx: AudioContext
    try {
      ctx = new AudioCtx()
    } catch {
      return
    }
    this.ctx = ctx

    // Gentle broadcast safety compressor so converging taxis, ships & NPCs never clip
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.knee.value = 18
    comp.ratio.value = 4.5
    comp.attack.value = 0.008
    comp.release.value = 0.16
    comp.connect(ctx.destination)
    this.compressor = comp

    const master = ctx.createGain()
    master.gain.value = this.enabled ? 0.82 : 0.0001
    master.connect(comp)
    this.masterGain = master

    // One-time 2.0s seamless pink/brown noise buffer shared across all channels (zero GC!)
    const sampleRate = ctx.sampleRate || 44100
    const len = Math.floor(sampleRate * 2.0)
    const buf = ctx.createBuffer(1, len, sampleRate)
    const ch = buf.getChannelData(0)
    let b0 = 0
    let b1 = 0
    let b2 = 0
    let seed = 133791
    for (let i = 0; i < len; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const white = (seed / 0xffffffff) * 2 - 1
      b0 = 0.997 * b0 + white * 0.029
      b1 = 0.985 * b1 + white * 0.032
      b2 = 0.95 * b2 + white * 0.048
      ch[i] = clampVal((b0 + b1 + b2 + white * 0.12) * 1.45, -1, 1)
    }
    // Cross-fade loop ends smoothly so loop seam is inaudible
    const fadeLen = Math.min(2048, Math.floor(len * 0.05))
    for (let i = 0; i < fadeLen; i++) {
      const w = i / fadeLen
      ch[len - fadeLen + i] = ch[len - fadeLen + i] * (1 - w) + ch[i] * w
    }
    this.noiseBuffer = buf

    // Pre-allocate pooled 3D Spatial Voice Channels
    for (let i = 0; i < this.maxChannels; i++) {
      const panner = ctx.createPanner()
      panner.panningModel = this.isMobileTier ? 'equalpower' : 'HRTF'
      panner.distanceModel = 'inverse'
      panner.refDistance = 5.5
      panner.maxDistance = 140
      panner.rolloffFactor = 1.25
      panner.coneInnerAngle = 360
      panner.coneOuterAngle = 360
      panner.coneOuterGain = 1
      panner.connect(master)

      const contGain = ctx.createGain()
      contGain.gain.value = 0.0001
      contGain.connect(panner)

      const eventBus = ctx.createGain()
      eventBus.gain.value = 1.0
      eventBus.connect(panner)

      const toneFilter = ctx.createBiquadFilter()
      toneFilter.type = 'lowpass'
      toneFilter.frequency.value = 320
      toneFilter.Q.value = 1.1
      toneFilter.connect(contGain)

      const oscGain = ctx.createGain()
      oscGain.gain.value = 0.35
      oscGain.connect(toneFilter)

      const oscA = ctx.createOscillator()
      oscA.type = 'sawtooth'
      oscA.frequency.value = 72
      oscA.connect(oscGain)
      oscA.start()

      const oscB = ctx.createOscillator()
      oscB.type = 'triangle'
      oscB.frequency.value = 108
      oscB.connect(oscGain)
      oscB.start()

      const noiseFilter = ctx.createBiquadFilter()
      noiseFilter.type = 'bandpass'
      noiseFilter.frequency.value = 600
      noiseFilter.Q.value = 0.85

      const noiseGain = ctx.createGain()
      noiseGain.gain.value = 0.28
      noiseFilter.connect(noiseGain)
      noiseGain.connect(contGain)

      const noiseSrc = ctx.createBufferSource()
      noiseSrc.buffer = buf
      noiseSrc.loop = true
      noiseSrc.connect(noiseFilter)
      noiseSrc.start(0, (i * 0.13) % 1.9)

      this.channels.push({
        panner,
        oscA,
        oscB,
        oscGain,
        noiseSrc,
        noiseFilter,
        noiseGain,
        toneFilter,
        contGain,
        eventBus,
        boundId: null,
        boundKind: null,
      })
    }
  }

  private setParamSmooth(param: AudioParam | undefined, value: number, now: number, tc = 0.035): void {
    if (!param || !Number.isFinite(value)) return
    try {
      param.setTargetAtTime(value, now, tc)
    } catch {
      // Ignore transient AudioParam error on closing context
    }
  }

  private setPannerPos(panner: PannerNode, x: number, y: number, z: number, now: number): void {
    if (panner.positionX) {
      this.setParamSmooth(panner.positionX, x, now, 0.03)
      this.setParamSmooth(panner.positionY, y, now, 0.03)
      this.setParamSmooth(panner.positionZ, z, now, 0.03)
    } else if (typeof panner.setPosition === 'function') {
      try {
        panner.setPosition(x, y, z)
      } catch {}
    }
  }

  private setListenerPose(
    pos: THREE.Vector3,
    fwd: THREE.Vector3,
    up: THREE.Vector3,
    now: number,
  ): void {
    if (!this.ctx) return
    const l = this.ctx.listener
    if (l.positionX && l.forwardX && l.upX) {
      this.setParamSmooth(l.positionX, pos.x, now, 0.025)
      this.setParamSmooth(l.positionY, pos.y, now, 0.025)
      this.setParamSmooth(l.positionZ, pos.z, now, 0.025)
      this.setParamSmooth(l.forwardX, fwd.x, now, 0.025)
      this.setParamSmooth(l.forwardY, fwd.y, now, 0.025)
      this.setParamSmooth(l.forwardZ, fwd.z, now, 0.025)
      this.setParamSmooth(l.upX, up.x, now, 0.025)
      this.setParamSmooth(l.upY, up.y, now, 0.025)
      this.setParamSmooth(l.upZ, up.z, now, 0.025)
    } else {
      try {
        l.setPosition?.(pos.x, pos.y, pos.z)
        l.setOrientation?.(fwd.x, fwd.y, fwd.z, up.x, up.y, up.z)
      } catch {}
    }
  }

  update(
    dt: number,
    listenerPos: THREE.Vector3,
    listenerFwd: THREE.Vector3,
    listenerUp: THREE.Vector3,
  ): void {
    if (this.disposed) return
    const safeDt = clampVal(dt, 0.001, 0.1)
    this.audioTime += safeDt

    // Track listener 3D velocity (clamping teleport jumps > 18m)
    if (this.hasListenerPos) {
      const ldx = listenerPos.x - this.listenerX
      const ldy = listenerPos.y - this.listenerY
      const ldz = listenerPos.z - this.listenerZ
      const lj = Math.hypot(ldx, ldy, ldz)
      if (lj > 18) {
        this.listenerVx = 0
        this.listenerVy = 0
        this.listenerVz = 0
      } else {
        const k = Math.min(1, safeDt * 12)
        this.listenerVx += (ldx / safeDt - this.listenerVx) * k
        this.listenerVy += (ldy / safeDt - this.listenerVy) * k
        this.listenerVz += (ldz / safeDt - this.listenerVz) * k
      }
    }
    this.listenerX = listenerPos.x
    this.listenerY = listenerPos.y
    this.listenerZ = listenerPos.z
    this.hasListenerPos = true

    // Always compute per-object distance, spatial audibility, and Doppler so diagnostics stay live even before unlock
    this.scoredScratch.length = 0
    for (let i = 0; i < this.emitters.length; i++) {
      const e = this.emitters[i]
      const dx = this.listenerX - e.x
      const dy = this.listenerY - e.y
      const dz = this.listenerZ - e.z
      const dist = Math.hypot(dx, dy, dz)
      e._lastDist = dist

      if (!e.active || dist >= e.maxDistance) {
        e._lastAudibility = 0
        e._lastDoppler = 1
        continue
      }

      const invDist = e.refDistance / (e.refDistance + 1.25 * Math.max(0, dist - e.refDistance))
      const edgeFade = 1 - smoothstepVal(e.maxDistance * 0.72, e.maxDistance, dist)
      const score = e.baseGain * e.intensity * invDist * edgeFade
      e._lastAudibility = score

      // Real radial closing speed -> physical acoustic Doppler shift!
      const safeDist = Math.max(0.6, dist)
      const closingSpeed =
        ((e.vx - this.listenerVx) * dx +
          (e.vy - this.listenerVy) * dy +
          (e.vz - this.listenerVz) * dz) /
        safeDist
      const doppler = clampVal(343 / (343 - clampVal(closingSpeed * 2.35, -85, 85)), 0.82, 1.22)
      e._lastDoppler = doppler

      if (score > 0.002) {
        this.scoredScratch.push({ emitter: e, score, dist })
      }
    }

    if (this.scoredScratch.length > 1) {
      this.scoredScratch.sort((a, b) => b.score - a.score)
    }

    const audioRunning = Boolean(this.enabled && this.ctx && this.ctx.state === 'running')
    if (!audioRunning || !this.ctx) {
      this.activeVoiceCount = 0
      return
    }

    const now = this.ctx.currentTime
    this.setListenerPose(listenerPos, listenerFwd, listenerUp, now)

    const targetCount = Math.min(this.maxChannels, this.scoredScratch.length)
    const desiredIds = new Set<string>()
    for (let i = 0; i < targetCount; i++) {
      desiredIds.add(this.scoredScratch[i].emitter.id)
    }

    // Release channels whose previous owners left the top audible set
    for (let c = 0; c < this.channels.length; c++) {
      const ch = this.channels[c]
      if (ch.boundId && !desiredIds.has(ch.boundId)) {
        this.channelByOwnerId.delete(ch.boundId)
        ch.boundId = null
        ch.boundKind = null
        this.setParamSmooth(ch.contGain.gain, 0.0001, now, 0.05)
      }
    }

    // Bind newly audible owners to free channels (sticky ownership preserves zero-pop continuity!)
    let freeIdx = 0
    for (let i = 0; i < targetCount; i++) {
      const e = this.scoredScratch[i].emitter
      if (this.channelByOwnerId.has(e.id)) continue
      while (freeIdx < this.channels.length && this.channels[freeIdx].boundId !== null) {
        freeIdx++
      }
      if (freeIdx >= this.channels.length) break
      const ch = this.channels[freeIdx]
      ch.boundId = e.id
      ch.boundKind = e.kind
      this.channelByOwnerId.set(e.id, ch)
      this.configureChannelForKind(ch, e, now)
    }

    // Update live 3D position, Doppler synthesis & per-object one-shot events on every active voice
    let activeCount = 0
    for (let i = 0; i < targetCount; i++) {
      const item = this.scoredScratch[i]
      const e = item.emitter
      const ch = this.channelByOwnerId.get(e.id)
      if (!ch) continue
      activeCount++

      if (ch.boundKind !== e.kind) {
        ch.boundKind = e.kind
        this.configureChannelForKind(ch, e, now)
      }

      ch.panner.refDistance = e.refDistance
      ch.panner.maxDistance = e.maxDistance
      this.setPannerPos(ch.panner, e.x, e.y, e.z, now)

      const edgeFade = 1 - smoothstepVal(e.maxDistance * 0.72, e.maxDistance, item.dist)
      const doppler = e._lastDoppler
      this.updateChannelContinuousSynth(ch, e, edgeFade, doppler, now)
      this.maybeTriggerObjectEvent(ch, e, safeDt, edgeFade, doppler, now)
    }

    // Silence any unbound channels
    for (let c = 0; c < this.channels.length; c++) {
      if (this.channels[c].boundId === null) {
        this.setParamSmooth(this.channels[c].contGain.gain, 0.0001, now, 0.05)
      }
    }

    this.activeVoiceCount = activeCount
  }

  private configureChannelForKind(
    ch: SpatialVoiceChannel,
    e: OwnedSoundEmitter,
    now: number,
  ): void {
    switch (e.kind) {
      case 'taxi':
      case 'car':
        ch.oscA.type = 'sawtooth'
        ch.oscB.type = 'triangle'
        ch.toneFilter.type = 'lowpass'
        ch.toneFilter.Q.value = 1.4
        ch.noiseFilter.type = 'bandpass'
        ch.noiseFilter.Q.value = 0.9
        break
      case 'truck':
      case 'bus':
        ch.oscA.type = 'sawtooth'
        ch.oscB.type = 'square'
        ch.toneFilter.type = 'lowpass'
        ch.toneFilter.Q.value = 1.6
        ch.noiseFilter.type = 'lowpass'
        ch.noiseFilter.Q.value = 0.8
        break
      case 'ambulance':
        ch.oscA.type = 'triangle'
        ch.oscB.type = 'sine'
        ch.toneFilter.type = 'bandpass'
        ch.toneFilter.Q.value = 1.8
        ch.noiseFilter.type = 'bandpass'
        ch.noiseFilter.Q.value = 0.9
        break
      case 'scooter':
        ch.oscA.type = 'sine'
        ch.oscB.type = 'triangle'
        ch.toneFilter.type = 'bandpass'
        ch.toneFilter.Q.value = 2.6
        ch.noiseFilter.type = 'highpass'
        ch.noiseFilter.Q.value = 0.7
        break
      case 'boat':
      case 'ferry':
      case 'cargo-ship':
        ch.oscA.type = 'sawtooth'
        ch.oscB.type = 'triangle'
        ch.toneFilter.type = 'lowpass'
        ch.toneFilter.Q.value = 1.1
        ch.noiseFilter.type = 'bandpass'
        ch.noiseFilter.Q.value = 0.65
        break
      case 'waterfall':
      case 'fountain':
      case 'espresso':
      case 'campfire':
      case 'swans':
        ch.oscA.type = 'sine'
        ch.oscB.type = 'sine'
        ch.toneFilter.type = 'lowpass'
        ch.toneFilter.Q.value = 0.7
        ch.noiseFilter.type = 'bandpass'
        ch.noiseFilter.Q.value = e.kind === 'espresso' ? 1.8 : 0.65
        break
      case 'quantum':
      case 'mri':
      case 'server-cart':
      case 'datacenter':
      case 'crane':
      case 'pumpjack':
        ch.oscA.type = e.kind === 'quantum' ? 'sine' : 'triangle'
        ch.oscB.type = 'sine'
        ch.toneFilter.type = 'bandpass'
        ch.toneFilter.Q.value = 2.0
        ch.noiseFilter.type = 'bandpass'
        ch.noiseFilter.Q.value = 1.0
        break
      default:
        // npc-talk, broken-car, seabirds (primarily event-driven with soft floor)
        ch.oscA.type = 'sine'
        ch.oscB.type = 'triangle'
        ch.toneFilter.type = 'bandpass'
        ch.toneFilter.Q.value = 2.2
        ch.noiseFilter.type = 'bandpass'
        ch.noiseFilter.Q.value = 1.2
        break
    }
    this.setParamSmooth(ch.contGain.gain, 0.0001, now, 0.02)
  }

  private updateChannelContinuousSynth(
    ch: SpatialVoiceChannel,
    e: OwnedSoundEmitter,
    edgeFade: number,
    doppler: number,
    now: number,
  ): void {
    const seed = e.voiceSeed
    const spd = e.speed
    const gScale = e.baseGain * e.intensity * edgeFade

    switch (e.kind) {
      case 'taxi': {
        const rpm = (68 + seed * 16 + clampVal(spd * 2.6, 0, 44)) * doppler
        this.setParamSmooth(ch.oscA.frequency, rpm, now)
        this.setParamSmooth(ch.oscB.frequency, rpm * 1.5, now)
        this.setParamSmooth(ch.toneFilter.frequency, (220 + spd * 14) * doppler, now)
        this.setParamSmooth(ch.oscGain.gain, 0.34, now)
        this.setParamSmooth(ch.noiseFilter.frequency, (460 + spd * 24) * doppler, now)
        this.setParamSmooth(ch.noiseGain.gain, 0.16 + clampVal(spd * 0.014, 0, 0.24), now)
        this.setParamSmooth(ch.contGain.gain, gScale * (0.48 + clampVal(spd * 0.035, 0, 0.48)), now)
        break
      }
      case 'car': {
        const rpm = (62 + seed * 22 + clampVal(spd * 2.4, 0, 46)) * doppler
        this.setParamSmooth(ch.oscA.frequency, rpm, now)
        this.setParamSmooth(ch.oscB.frequency, rpm * 1.49, now)
        this.setParamSmooth(ch.toneFilter.frequency, (195 + spd * 13) * doppler, now)
        this.setParamSmooth(ch.oscGain.gain, 0.28, now)
        this.setParamSmooth(ch.noiseFilter.frequency, (520 + spd * 26) * doppler, now)
        this.setParamSmooth(ch.noiseGain.gain, 0.18 + clampVal(spd * 0.015, 0, 0.26), now)
        this.setParamSmooth(ch.contGain.gain, gScale * (0.42 + clampVal(spd * 0.035, 0, 0.5)), now)
        break
      }
      case 'truck':
      case 'bus': {
        const base = e.kind === 'bus' ? 46 : 50
        const rpm = (base + seed * 12 + clampVal(spd * 2.0, 0, 32)) * doppler
        const chug = 1 + 0.08 * Math.sin(this.audioTime * (14 + spd * 1.2) + seed * 10)
        this.setParamSmooth(ch.oscA.frequency, rpm, now)
        this.setParamSmooth(ch.oscB.frequency, rpm * 0.5, now)
        this.setParamSmooth(ch.toneFilter.frequency, (160 + spd * 10) * doppler, now)
        this.setParamSmooth(ch.oscGain.gain, 0.44 * chug, now)
        this.setParamSmooth(ch.noiseFilter.frequency, 280 * doppler, now)
        this.setParamSmooth(ch.noiseGain.gain, 0.24, now)
        this.setParamSmooth(ch.contGain.gain, gScale * (0.55 + clampVal(spd * 0.03, 0, 0.4)), now)
        break
      }
      case 'ambulance': {
        if (e.sirenActive) {
          // Authentic city European Hi-Lo two-tone emergency siren with real Doppler shift!
          const hiTone = Math.sin(this.audioTime * 4.4 + seed * 6) > 0
          const sirenHz = (hiTone ? 675 : 515) * doppler
          this.setParamSmooth(ch.oscA.frequency, sirenHz, now, 0.028)
          this.setParamSmooth(ch.oscB.frequency, sirenHz * 2.0, now, 0.028)
          this.setParamSmooth(ch.toneFilter.frequency, 1150 * doppler, now)
          this.setParamSmooth(ch.oscGain.gain, 0.26, now)
          this.setParamSmooth(ch.noiseFilter.frequency, 520 * doppler, now)
          this.setParamSmooth(ch.noiseGain.gain, 0.14, now)
          this.setParamSmooth(ch.contGain.gain, gScale * 0.68, now)
        } else {
          const rpm = (65 + clampVal(spd * 2.2, 0, 36)) * doppler
          this.setParamSmooth(ch.oscA.frequency, rpm, now)
          this.setParamSmooth(ch.oscB.frequency, rpm * 1.5, now)
          this.setParamSmooth(ch.toneFilter.frequency, 210 * doppler, now)
          this.setParamSmooth(ch.oscGain.gain, 0.3, now)
          this.setParamSmooth(ch.noiseGain.gain, 0.14, now)
          this.setParamSmooth(ch.contGain.gain, gScale * 0.36, now)
        }
        break
      }
      case 'scooter': {
        const whine = (280 + clampVal(spd * 34, 0, 340)) * doppler
        this.setParamSmooth(ch.oscA.frequency, whine, now)
        this.setParamSmooth(ch.oscB.frequency, whine * 1.5, now)
        this.setParamSmooth(ch.toneFilter.frequency, 900 * doppler, now)
        this.setParamSmooth(ch.oscGain.gain, spd > 0.4 ? 0.28 : 0.02, now)
        this.setParamSmooth(ch.noiseFilter.frequency, 1400, now)
        this.setParamSmooth(ch.noiseGain.gain, spd > 0.4 ? 0.1 : 0.01, now)
        this.setParamSmooth(ch.contGain.gain, gScale * (spd > 0.4 ? 0.62 : 0.04), now)
        break
      }
      case 'boat': {
        const outboard = (98 + seed * 22 + clampVal(spd * 4.5, 0, 52)) * doppler
        const flutter = 1 + 0.14 * Math.sin(this.audioTime * 22 + seed * 9)
        this.setParamSmooth(ch.oscA.frequency, outboard, now)
        this.setParamSmooth(ch.oscB.frequency, outboard * 0.5, now)
        this.setParamSmooth(ch.toneFilter.frequency, 360 * doppler, now)
        this.setParamSmooth(ch.oscGain.gain, 0.36 * flutter, now)
        this.setParamSmooth(ch.noiseFilter.frequency, (980 + spd * 35) * doppler, now)
        this.setParamSmooth(ch.noiseGain.gain, 0.38, now)
        this.setParamSmooth(ch.contGain.gain, gScale * 0.72, now)
        break
      }
      case 'ferry': {
        const marine = (48 + seed * 10 + clampVal(spd * 1.6, 0, 18)) * doppler
        const pulse = 1 + 0.1 * Math.sin(this.audioTime * 9.5 + seed * 7)
        this.setParamSmooth(ch.oscA.frequency, marine, now)
        this.setParamSmooth(ch.oscB.frequency, marine * 1.5, now)
        this.setParamSmooth(ch.toneFilter.frequency, 195 * doppler, now)
        this.setParamSmooth(ch.oscGain.gain, 0.44 * pulse, now)
        this.setParamSmooth(ch.noiseFilter.frequency, 520 * doppler, now)
        this.setParamSmooth(ch.noiseGain.gain, 0.42, now)
        this.setParamSmooth(ch.contGain.gain, gScale * 0.76, now)
        break
      }
      case 'cargo-ship': {
        const diesel = (34 + seed * 7 + clampVal(spd * 1.2, 0, 10)) * doppler
        const throb = 1 + 0.14 * Math.sin(this.audioTime * 5.2 + seed * 8)
        this.setParamSmooth(ch.oscA.frequency, diesel, now)
        this.setParamSmooth(ch.oscB.frequency, diesel * 1.5, now)
        this.setParamSmooth(ch.toneFilter.frequency, 130 * doppler, now)
        this.setParamSmooth(ch.oscGain.gain, 0.52 * throb, now)
        this.setParamSmooth(ch.noiseFilter.frequency, 320 * doppler, now)
        this.setParamSmooth(ch.noiseGain.gain, 0.46, now)
        this.setParamSmooth(ch.contGain.gain, gScale * 0.82, now)
        break
      }
      case 'waterfall': {
        this.setParamSmooth(ch.oscGain.gain, 0.02, now)
        this.setParamSmooth(ch.noiseFilter.frequency, 740 + Math.sin(this.audioTime * 1.1) * 90, now)
        this.setParamSmooth(ch.noiseGain.gain, 0.78, now)
        this.setParamSmooth(ch.contGain.gain, gScale * 0.85, now)
        break
      }
      case 'fountain': {
        this.setParamSmooth(ch.oscGain.gain, 0.01, now)
        this.setParamSmooth(ch.noiseFilter.frequency, 1450 + Math.sin(this.audioTime * 2.2) * 140, now)
        this.setParamSmooth(ch.noiseGain.gain, 0.56, now)
        this.setParamSmooth(ch.contGain.gain, gScale * 0.65, now)
        break
      }
      case 'espresso': {
        const steamWave = 0.5 + 0.5 * Math.sin(this.audioTime * 0.75 + seed * 6)
        this.setParamSmooth(ch.oscA.frequency, 118, now)
        this.setParamSmooth(ch.oscGain.gain, 0.08, now)
        this.setParamSmooth(ch.noiseFilter.frequency, 2400 + steamWave * 600, now)
        this.setParamSmooth(ch.noiseGain.gain, 0.18 + steamWave * 0.34, now)
        this.setParamSmooth(ch.contGain.gain, gScale * 0.55, now)
        break
      }
      case 'campfire': {
        const flicker = 0.75 + 0.25 * Math.sin(this.audioTime * 7.3)
        this.setParamSmooth(ch.oscA.frequency, 62, now)
        this.setParamSmooth(ch.oscGain.gain, 0.06, now)
        this.setParamSmooth(ch.noiseFilter.frequency, 420 + flicker * 180, now)
        this.setParamSmooth(ch.noiseGain.gain, 0.45 * flicker, now)
        this.setParamSmooth(ch.contGain.gain, gScale * 0.62, now)
        break
      }
      case 'datacenter': {
        this.setParamSmooth(ch.oscA.frequency, 118 + seed * 14, now)
        this.setParamSmooth(ch.oscB.frequency, 236 + seed * 28, now)
        this.setParamSmooth(ch.toneFilter.frequency, 380, now)
        this.setParamSmooth(ch.oscGain.gain, 0.24, now)
        this.setParamSmooth(ch.noiseFilter.frequency, 880, now)
        this.setParamSmooth(ch.noiseGain.gain, 0.38, now)
        this.setParamSmooth(ch.contGain.gain, gScale * 0.65, now)
        break
      }
      case 'quantum': {
        const shimmer = 220 + Math.sin(this.audioTime * 1.8) * 18
        this.setParamSmooth(ch.oscA.frequency, shimmer, now)
        this.setParamSmooth(ch.oscB.frequency, shimmer * 1.498, now)
        this.setParamSmooth(ch.toneFilter.frequency, 720, now)
        this.setParamSmooth(ch.oscGain.gain, 0.26, now)
        this.setParamSmooth(ch.noiseGain.gain, 0.06, now)
        this.setParamSmooth(ch.contGain.gain, gScale * 0.55, now)
        break
      }
      case 'crane':
      case 'server-cart': {
        const moveFactor = clampVal(spd * 0.35, 0.15, 1.0)
        const baseHz = e.kind === 'crane' ? 84 : 185
        this.setParamSmooth(ch.oscA.frequency, (baseHz + spd * 18) * doppler, now)
        this.setParamSmooth(ch.oscB.frequency, (baseHz * 1.5 + spd * 24) * doppler, now)
        this.setParamSmooth(ch.toneFilter.frequency, 420 * doppler, now)
        this.setParamSmooth(ch.oscGain.gain, 0.28 * moveFactor, now)
        this.setParamSmooth(ch.noiseFilter.frequency, 560, now)
        this.setParamSmooth(ch.noiseGain.gain, 0.16 * moveFactor, now)
        this.setParamSmooth(ch.contGain.gain, gScale * 0.58 * moveFactor, now)
        break
      }
      case 'pumpjack': {
        const stroke = 0.5 + 0.5 * Math.sin(this.audioTime * 2.2)
        this.setParamSmooth(ch.oscA.frequency, 46 + stroke * 18, now)
        this.setParamSmooth(ch.oscB.frequency, 92 + stroke * 28, now)
        this.setParamSmooth(ch.toneFilter.frequency, 240, now)
        this.setParamSmooth(ch.oscGain.gain, 0.3 + stroke * 0.2, now)
        this.setParamSmooth(ch.noiseFilter.frequency, 360, now)
        this.setParamSmooth(ch.noiseGain.gain, 0.18 * stroke, now)
        this.setParamSmooth(ch.contGain.gain, gScale * 0.55, now)
        break
      }
      case 'broken-car': {
        // Sputtering engine idle + rising radiator steam hiss
        const sputter = 0.4 + 0.6 * Math.abs(Math.sin(this.audioTime * 15))
        this.setParamSmooth(ch.oscA.frequency, 42 + sputter * 22, now)
        this.setParamSmooth(ch.oscGain.gain, 0.24 * sputter, now)
        this.setParamSmooth(ch.noiseFilter.frequency, 2600, now)
        this.setParamSmooth(ch.noiseGain.gain, 0.34, now)
        this.setParamSmooth(ch.contGain.gain, gScale * 0.55, now)
        break
      }
      case 'swans': {
        this.setParamSmooth(ch.oscGain.gain, 0.01, now)
        this.setParamSmooth(ch.noiseFilter.frequency, 620 + Math.sin(this.audioTime * 2.4) * 140, now)
        this.setParamSmooth(ch.noiseGain.gain, 0.22, now)
        this.setParamSmooth(ch.contGain.gain, gScale * 0.42, now)
        break
      }
      default: {
        // npc-talk, mri, seabirds rely on discrete spatialized 3D events through ch.eventBus
        this.setParamSmooth(ch.contGain.gain, 0.0001, now, 0.04)
        break
      }
    }
  }

  private maybeTriggerObjectEvent(
    ch: SpatialVoiceChannel,
    e: OwnedSoundEmitter,
    dt: number,
    edgeFade: number,
    doppler: number,
    now: number,
  ): void {
    if (!this.ctx || edgeFade < 0.06) return

    // Continuous footsteps for walking NPCs!
    if (e.kind === 'npc-talk' && e.walking) {
      e._stepAccum += dt * (2.6 + e.voiceSeed * 0.7)
      if (e._stepAccum >= 1.0) {
        e._stepAccum -= 1.0
        this.playFootstepOnChannel(ch, e.baseGain * edgeFade * 0.42, e.voiceSeed, now)
      }
    }

    if (this.audioTime < e._nextEventAt) return

    const gain = e.baseGain * e.intensity * edgeFade
    const seed = e.voiceSeed
    // Deterministic jittered interval per object so objects never fire in unison!
    const pseudoRand = Math.abs(Math.sin(this.audioTime * 1.73 + seed * 47.3))

    switch (e.kind) {
      case 'taxi': {
        // Authentic city dual-tone brassy taxi double-honk ("beep-beep!")
        this.playTaxiHorn(ch, gain * 0.52, doppler, seed, now)
        e._nextEventAt = this.audioTime + 7.5 + pseudoRand * 10.5
        break
      }
      case 'cargo-ship': {
        // Deep iconic ocean container ship foghorn swelling from the strait
        this.playShipFoghorn(ch, gain * 0.72, doppler, seed, now)
        e._nextEventAt = this.audioTime + 11.0 + pseudoRand * 11.0
        break
      }
      case 'ferry': {
        // Alternating harbor brass ship's bell or medium ferry horn
        if (pseudoRand > 0.45) {
          this.playFerryBell(ch, gain * 0.56, doppler, now)
        } else {
          this.playFerryHorn(ch, gain * 0.58, doppler, seed, now)
        }
        e._nextEventAt = this.audioTime + 8.5 + pseudoRand * 9.5
        break
      }
      case 'boat': {
        // Crisp agile motorboat twin marine toot
        this.playBoatHorn(ch, gain * 0.48, doppler, seed, now)
        e._nextEventAt = this.audioTime + 9.0 + pseudoRand * 10.0
        break
      }
      case 'bus':
      case 'truck': {
        // Subtle pneumatic air-brake hiss
        this.playAirBrakeHiss(ch, gain * 0.36, now)
        e._nextEventAt = this.audioTime + 8.5 + pseudoRand * 9.0
        break
      }
      case 'npc-talk': {
        if (e.talking) {
          this.playNpcFormantPhrase(ch, gain * 0.65, seed, doppler, now)
        }
        e._nextEventAt = this.audioTime + 2.2 + pseudoRand * 3.8
        break
      }
      case 'broken-car': {
        // Hazard blinker relay click-clack
        this.playHazardTick(ch, gain * 0.42, now)
        e._nextEventAt = this.audioTime + 0.44
        break
      }
      case 'mri': {
        // Authentic rhythmic MRI gradient-coil pulse
        this.playMriPulse(ch, gain * 0.55, now)
        e._nextEventAt = this.audioTime + 0.52
        break
      }
      case 'campfire': {
        // Warm wood ember crackle/pop
        this.playFireCrackle(ch, gain * 0.48, now)
        e._nextEventAt = this.audioTime + 0.35 + pseudoRand * 0.85
        break
      }
      case 'seabirds': {
        // Overhead circling gull / egret cry
        this.playSeabirdCall(ch, gain * 0.54, doppler, seed, now)
        e._nextEventAt = this.audioTime + 3.2 + pseudoRand * 5.2
        break
      }
      default: {
        e._nextEventAt = this.audioTime + 12.0
        break
      }
    }
  }

  private playTaxiHorn(
    ch: SpatialVoiceChannel,
    peak: number,
    doppler: number,
    seed: number,
    now: number,
  ): void {
    if (!this.ctx) return
    const ctx = this.ctx
    const base = (418 + seed * 36) * doppler
    const pulses = [0, 0.19]
    for (let i = 0; i < pulses.length; i++) {
      const t0 = now + pulses[i]
      const dur = i === 0 ? 0.13 : 0.18
      const g = ctx.createGain()
      const flt = ctx.createBiquadFilter()
      flt.type = 'bandpass'
      flt.frequency.value = 1150 * doppler
      flt.Q.value = 1.6
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.linearRampToValueAtTime(peak, t0 + 0.015)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      flt.connect(g)
      g.connect(ch.eventBus)

      for (const ratio of [1.0, 1.2599]) {
        const osc = ctx.createOscillator()
        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(base * ratio, t0)
        osc.connect(flt)
        osc.start(t0)
        osc.stop(t0 + dur + 0.02)
      }
    }
  }

  private playShipFoghorn(
    ch: SpatialVoiceChannel,
    peak: number,
    doppler: number,
    seed: number,
    now: number,
  ): void {
    if (!this.ctx) return
    const ctx = this.ctx
    const base = (76 + seed * 10) * doppler
    const dur = 1.55
    const g = ctx.createGain()
    const flt = ctx.createBiquadFilter()
    flt.type = 'lowpass'
    flt.frequency.setValueAtTime(280 * doppler, now)
    flt.Q.value = 2.0
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(peak, now + 0.24)
    g.gain.setValueAtTime(peak * 0.9, now + 0.95)
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur)
    flt.connect(g)
    g.connect(ch.eventBus)

    for (const ratio of [1.0, 1.498, 2.0]) {
      const osc = ctx.createOscillator()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(base * ratio, now)
      osc.frequency.linearRampToValueAtTime(base * ratio * 0.97, now + dur)
      osc.connect(flt)
      osc.start(now)
      osc.stop(now + dur + 0.05)
    }
  }

  private playFerryHorn(
    ch: SpatialVoiceChannel,
    peak: number,
    doppler: number,
    seed: number,
    now: number,
  ): void {
    if (!this.ctx) return
    const ctx = this.ctx
    const base = (158 + seed * 22) * doppler
    const dur = 0.72
    const g = ctx.createGain()
    const flt = ctx.createBiquadFilter()
    flt.type = 'lowpass'
    flt.frequency.value = 540 * doppler
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(peak, now + 0.08)
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur)
    flt.connect(g)
    g.connect(ch.eventBus)

    for (const ratio of [1.0, 1.334]) {
      const osc = ctx.createOscillator()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(base * ratio, now)
      osc.connect(flt)
      osc.start(now)
      osc.stop(now + dur + 0.04)
    }
  }

  private playFerryBell(
    ch: SpatialVoiceChannel,
    peak: number,
    doppler: number,
    now: number,
  ): void {
    if (!this.ctx) return
    const ctx = this.ctx
    for (const off of [0, 0.24]) {
      const t0 = now + off
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.linearRampToValueAtTime(peak * 0.7, t0 + 0.008)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.58)
      g.connect(ch.eventBus)
      for (const freq of [1318.5, 1975.5]) {
        const osc = ctx.createOscillator()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq * doppler, t0)
        osc.connect(g)
        osc.start(t0)
        osc.stop(t0 + 0.62)
      }
    }
  }

  private playBoatHorn(
    ch: SpatialVoiceChannel,
    peak: number,
    doppler: number,
    seed: number,
    now: number,
  ): void {
    if (!this.ctx) return
    const ctx = this.ctx
    const base = (540 + seed * 65) * doppler
    const t0 = now
    const dur = 0.24
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.linearRampToValueAtTime(peak * 0.75, t0 + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    g.connect(ch.eventBus)
    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(base, t0)
    osc.connect(g)
    osc.start(t0)
    osc.stop(t0 + dur + 0.02)
  }

  private playAirBrakeHiss(ch: SpatialVoiceChannel, peak: number, now: number): void {
    if (!this.ctx || !this.noiseBuffer) return
    const ctx = this.ctx
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer
    const flt = ctx.createBiquadFilter()
    flt.type = 'highpass'
    flt.frequency.value = 2600
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(peak, now + 0.03)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34)
    src.connect(flt)
    flt.connect(g)
    g.connect(ch.eventBus)
    src.start(now, (now * 0.37) % 1.4, 0.38)
  }

  private playNpcFormantPhrase(
    ch: SpatialVoiceChannel,
    peak: number,
    seed: number,
    doppler: number,
    now: number,
  ): void {
    if (!this.ctx) return
    const ctx = this.ctx
    // Natural human conversational formant syllables (baritone 115Hz -> soprano 245Hz)
    const f0 = (118 + seed * 124) * doppler
    const syllables = 2 + Math.floor((seed * 7 + this.audioTime) % 3)
    const vowels: ReadonlyArray<[number, number]> = [
      [520, 1280],
      [680, 1120],
      [420, 1780],
      [560, 1480],
    ]

    let cursor = now
    for (let s = 0; s < syllables; s++) {
      const sylDur = 0.095 + ((seed * 13 + s * 0.37) % 0.075)
      const [v1, v2] = vowels[Math.floor((seed * 17 + s + this.audioTime) % vowels.length)]
      const inflection = 1 + (s === syllables - 1 ? -0.07 : (s % 2 === 0 ? 0.06 : -0.02))

      const osc = ctx.createOscillator()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(f0 * inflection, cursor)
      osc.frequency.linearRampToValueAtTime(f0 * (inflection + 0.04), cursor + sylDur)

      const f1 = ctx.createBiquadFilter()
      f1.type = 'bandpass'
      f1.frequency.setValueAtTime(v1, cursor)
      f1.Q.value = 4.2

      const f2 = ctx.createBiquadFilter()
      f2.type = 'bandpass'
      f2.frequency.setValueAtTime(v2, cursor)
      f2.Q.value = 5.0

      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, cursor)
      g.gain.linearRampToValueAtTime(peak, cursor + 0.018)
      g.gain.exponentialRampToValueAtTime(0.0001, cursor + sylDur)

      osc.connect(f1)
      osc.connect(f2)
      f1.connect(g)
      f2.connect(g)
      g.connect(ch.eventBus)

      osc.start(cursor)
      osc.stop(cursor + sylDur + 0.02)
      cursor += sylDur + 0.045
    }
  }

  private playFootstepOnChannel(
    ch: SpatialVoiceChannel,
    peak: number,
    seed: number,
    now: number,
  ): void {
    if (!this.ctx || !this.noiseBuffer) return
    const ctx = this.ctx
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer
    const flt = ctx.createBiquadFilter()
    flt.type = 'bandpass'
    flt.frequency.value = 320 + seed * 180
    flt.Q.value = 1.6
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(peak, now + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065)
    src.connect(flt)
    flt.connect(g)
    g.connect(ch.eventBus)
    src.start(now, (now * 0.91 + seed) % 1.5, 0.08)
  }

  private playHazardTick(ch: SpatialVoiceChannel, peak: number, now: number): void {
    if (!this.ctx) return
    const ctx = this.ctx
    const osc = ctx.createOscillator()
    osc.type = 'square'
    osc.frequency.setValueAtTime(980, now)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(peak * 0.45, now + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.032)
    osc.connect(g)
    g.connect(ch.eventBus)
    osc.start(now)
    osc.stop(now + 0.04)
  }

  private playMriPulse(ch: SpatialVoiceChannel, peak: number, now: number): void {
    if (!this.ctx) return
    const ctx = this.ctx
    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(340, now)
    osc.frequency.exponentialRampToValueAtTime(165, now + 0.14)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(peak, now + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18)
    osc.connect(g)
    g.connect(ch.eventBus)
    osc.start(now)
    osc.stop(now + 0.2)
  }

  private playFireCrackle(ch: SpatialVoiceChannel, peak: number, now: number): void {
    if (!this.ctx || !this.noiseBuffer) return
    const ctx = this.ctx
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer
    const flt = ctx.createBiquadFilter()
    flt.type = 'highpass'
    flt.frequency.value = 3200
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(peak, now + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045)
    src.connect(flt)
    flt.connect(g)
    g.connect(ch.eventBus)
    src.start(now, (now * 1.13) % 1.6, 0.06)
  }

  private playSeabirdCall(
    ch: SpatialVoiceChannel,
    peak: number,
    doppler: number,
    seed: number,
    now: number,
  ): void {
    if (!this.ctx) return
    const ctx = this.ctx
    const startHz = (1420 + seed * 320) * doppler
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(startHz, now)
    osc.frequency.exponentialRampToValueAtTime(startHz * 0.64, now + 0.34)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(peak * 0.72, now + 0.04)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.36)
    osc.connect(g)
    g.connect(ch.eventBus)
    osc.start(now)
    osc.stop(now + 0.39)
  }

  getDiagnostics(): SpatialAudioDiagnostics {
    const kindCounts: Record<string, number> = {}
    for (let i = 0; i < this.emitters.length; i++) {
      const k = this.emitters[i].kind
      kindCounts[k] = (kindCounts[k] ?? 0) + 1
    }

    const sortedAll = [...this.emitters].sort((a, b) => a._lastDist - b._lastDist)
    const nearest: AudioSourceDiagnostic[] = sortedAll.slice(0, 14).map((e) => ({
      id: e.id,
      kind: e.kind,
      label: e.label,
      dist: Number(e._lastDist.toFixed(2)),
      gain: Number(e._lastAudibility.toFixed(4)),
      doppler: Number(e._lastDoppler.toFixed(4)),
      x: Number(e.x.toFixed(2)),
      y: Number(e.y.toFixed(2)),
      z: Number(e.z.toFixed(2)),
      speed: Number(e.speed.toFixed(2)),
      active: e.active,
      boundToChannel: this.channelByOwnerId.has(e.id),
    }))

    return {
      enabled: this.enabled,
      running: this.isRunning(),
      ctxState: this.ctx ? this.ctx.state : 'uninitialized',
      totalSources: this.emitters.length,
      activeVoices: this.activeVoiceCount,
      listenerPos: [
        Number(this.listenerX.toFixed(2)),
        Number(this.listenerY.toFixed(2)),
        Number(this.listenerZ.toFixed(2)),
      ],
      nearest,
      kindCounts,
    }
  }

  dispose(): void {
    this.disposed = true
    if (this.suspendTimer !== null) {
      window.clearTimeout(this.suspendTimer)
      this.suspendTimer = null
    }
    for (let i = 0; i < this.channels.length; i++) {
      const ch = this.channels[i]
      try {
        ch.oscA.stop()
        ch.oscB.stop()
        ch.noiseSrc.stop()
      } catch {}
      try {
        ch.panner.disconnect()
      } catch {}
    }
    this.channels.length = 0
    this.channelByOwnerId.clear()
    if (this.ctx) {
      this.ctx.close().catch(() => {})
      this.ctx = null
    }
    this.masterGain = null
    this.compressor = null
    this.noiseBuffer = null
  }
}
