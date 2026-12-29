import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { WebSocketServer } = require(
  path.resolve(process.cwd(), 'frontend', 'node_modules', 'ws', 'index.js'),
)

const PORT = Number(process.env.MULTIPLAYER_PORT || 3020)
const BLOCKS_FILE = path.resolve(
  process.cwd(),
  'backend',
  'storage',
  'app',
  'soualaisland-blocks.json',
)
const MAX_BLOCKS = 500
const WORLD_MIN_X = -310
const WORLD_MAX_X = 295
const WORLD_MIN_Y = -0.5
const WORLD_MAX_Y = 20
const WORLD_MIN_Z = -210
const WORLD_MAX_Z = 235
const ALLOWED_HATS = new Set(['visor', 'hardhat', 'gradcap', 'halo', 'crown'])
const ALLOWED_EMOTES = new Set(['👋', '⚡', '🔥', '⚛️', '🚀'])
const DEFAULT_COLORS = ['#2563EB', '#10B981', '#F97316', '#8B5CF6', '#EC4899', '#06B6D4', '#EAB308']

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v))
}

function sanitizeText(raw, maxLen) {
  if (typeof raw !== 'string') return ''
  return raw.replace(/[\x00-\x1F\x7F]/g, '').trim().slice(0, maxLen)
}

function sanitizeHex(raw, fallback = '#2563EB') {
  if (typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.trim())) {
    return raw.trim()
  }
  return fallback
}

function isInsideGarden(x, z) {
  if (typeof x !== 'number' || typeof z !== 'number') return false
  return x >= 124.0 && x <= 187.0 && z >= -38 && z <= 40
}

// Persistent community build blocks
const blocksMap = new Map()
let saveTimer = null

function loadBlocks() {
  try {
    if (!fs.existsSync(BLOCKS_FILE)) return
    const parsed = JSON.parse(fs.readFileSync(BLOCKS_FILE, 'utf8'))
    if (Array.isArray(parsed)) {
      for (const b of parsed.slice(0, MAX_BLOCKS)) {
        if (
          b &&
          typeof b.gx === 'number' &&
          typeof b.gy === 'number' &&
          typeof b.gz === 'number'
        ) {
          const gx = clamp(Math.round(b.gx), -16, 16)
          const gy = clamp(Math.round(b.gy), 0, 16)
          const gz = clamp(Math.round(b.gz), -16, 16)
          const key = `${gx},${gy},${gz}`
          blocksMap.set(key, {
            key,
            gx,
            gy,
            gz,
            color: sanitizeHex(b.color, '#38BDF8'),
            ownerId: sanitizeText(b.ownerId || 'community', 24) || 'community',
          })
        }
      }
    }
  } catch {
    // Ignore corrupt state file and start clean
  }
}

function scheduleSaveBlocks() {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    try {
      fs.mkdirSync(path.dirname(BLOCKS_FILE), { recursive: true })
      fs.writeFileSync(BLOCKS_FILE, JSON.stringify(Array.from(blocksMap.values())), 'utf8')
    } catch {
      // Non-fatal persistence error
    }
  }, 250)
}

loadBlocks()

const players = new Map() // id -> PlayerState
const sockets = new Map() // id -> WebSocket

function broadcast(payload, excludeId = null) {
  const serialized = JSON.stringify(payload)
  for (const [id, ws] of sockets.entries()) {
    if (excludeId && id === excludeId) continue
    if (ws.readyState === 1) {
      try {
        ws.send(serialized)
      } catch {
        // Ignore broken pipe
      }
    }
  }
}

const wss = new WebSocketServer({
  host: '0.0.0.0',
  port: PORT,
  maxPayload: 65536,
})

wss.on('listening', () => {
  console.log(`[READY] ws://localhost:${PORT} -> soualaisland-multiplayer`)
})

wss.on('connection', (ws) => {
  const id = crypto.randomBytes(4).toString('hex')
  const shortCode = id.slice(0, 4).toUpperCase()
  const idx = players.size
  const angle = (idx * 1.35) % (Math.PI * 2)
  const radius = 2.6 + (idx % 3) * 0.9

  const spawnX = Number((Math.cos(angle) * radius).toFixed(2))
  const spawnZ = Number((6.0 + Math.sin(angle) * 1.8).toFixed(2))
  const player = {
    id,
    name: `Visitor-${shortCode}`,
    jacketColor: DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
    hat: 'visor',
    x: spawnX,
    y: 0,
    z: spawnZ,
    rotY: 0,
    walking: false,
    jumping: false,
    seatId: null,
    inGarden: isInsideGarden(spawnX, spawnZ),
    micActive: false,
    speaking: false,
    emote: '',
    emoteTs: 0,
    chat: '',
    chatTs: 0,
    lastEchoAt: 0,
    lastSeen: Date.now(),
  }

  players.set(id, player)
  sockets.set(id, ws)
  ws.isAlive = true

  ws.on('pong', () => {
    ws.isAlive = true
    const p = players.get(id)
    if (p) p.lastSeen = Date.now()
  })

  try {
    ws.send(
      JSON.stringify({
        type: 'welcome',
        selfId: id,
        onlineCount: players.size,
        players: Array.from(players.values()),
        blocks: Array.from(blocksMap.values()),
      }),
    )
  } catch {
    // Ignore immediate disconnect
  }

  broadcast(
    {
      type: 'player_joined',
      player,
      onlineCount: players.size,
    },
    id,
  )

  ws.on('message', (raw) => {
    let msg
    try {
      msg = JSON.parse(raw.toString('utf8'))
    } catch {
      return
    }
    if (!msg || typeof msg.type !== 'string') return

    const current = players.get(id)
    if (!current) return
    current.lastSeen = Date.now()

    if (msg.type === 'move') {
      const x =
        typeof msg.x === 'number' && Number.isFinite(msg.x)
          ? clamp(msg.x, WORLD_MIN_X, WORLD_MAX_X)
          : current.x
      const y =
        typeof msg.y === 'number' && Number.isFinite(msg.y)
          ? clamp(msg.y, WORLD_MIN_Y, WORLD_MAX_Y)
          : current.y
      const z =
        typeof msg.z === 'number' && Number.isFinite(msg.z)
          ? clamp(msg.z, WORLD_MIN_Z, WORLD_MAX_Z)
          : current.z
      const rotY =
        typeof msg.rotY === 'number' && Number.isFinite(msg.rotY) ? msg.rotY : current.rotY
      const walking = Boolean(msg.walking)
      const jumping = Boolean(msg.jumping)

      current.x = Number(x.toFixed(3))
      current.y = Number(y.toFixed(3))
      current.z = Number(z.toFixed(3))
      current.rotY = Number(rotY.toFixed(3))
      current.walking = walking
      current.jumping = jumping
      if (walking || msg.seatId === null) {
        current.seatId = null
      }
      current.inGarden = isInsideGarden(current.x, current.z)

      if (!current.inGarden && (current.micActive || current.speaking)) {
        current.micActive = false
        current.speaking = false
        broadcast({
          type: 'player_voice_state',
          id,
          inGarden: false,
          micActive: false,
          speaking: false,
        })
      }

      broadcast(
        {
          type: 'player_moved',
          id,
          x: current.x,
          y: current.y,
          z: current.z,
          rotY: current.rotY,
          walking: current.walking,
          jumping: current.jumping,
          seatId: current.seatId,
          inGarden: current.inGarden,
        },
        id,
      )
      return
    }

    if (msg.type === 'seat') {
      const seatId = msg.seatId === null || msg.seatId === '' ? null : sanitizeText(msg.seatId, 32)
      if (seatId) {
        for (const [otherId, otherPlayer] of players.entries()) {
          if (otherId !== id && otherPlayer.seatId === seatId) {
            try {
              ws.send(JSON.stringify({ type: 'seat_denied', seatId }))
            } catch {}
            return
          }
        }
        if (typeof msg.x === 'number' && Number.isFinite(msg.x)) {
          current.x = Number(clamp(msg.x, WORLD_MIN_X, WORLD_MAX_X).toFixed(3))
        }
        if (typeof msg.y === 'number' && Number.isFinite(msg.y)) {
          current.y = Number(clamp(msg.y, WORLD_MIN_Y, WORLD_MAX_Y).toFixed(3))
        }
        if (typeof msg.z === 'number' && Number.isFinite(msg.z)) {
          current.z = Number(clamp(msg.z, WORLD_MIN_Z, WORLD_MAX_Z).toFixed(3))
        }
        if (typeof msg.rotY === 'number' && Number.isFinite(msg.rotY)) {
          current.rotY = Number(msg.rotY.toFixed(3))
        }
        current.seatId = seatId
        current.walking = false
        current.jumping = false
      } else {
        current.seatId = null
        if (typeof msg.x === 'number' && Number.isFinite(msg.x)) {
          current.x = Number(clamp(msg.x, WORLD_MIN_X, WORLD_MAX_X).toFixed(3))
        }
        if (typeof msg.z === 'number' && Number.isFinite(msg.z)) {
          current.z = Number(clamp(msg.z, WORLD_MIN_Z, WORLD_MAX_Z).toFixed(3))
        }
        current.y = 0
      }

      current.inGarden = isInsideGarden(current.x, current.z)
      if (!current.inGarden && (current.micActive || current.speaking)) {
        current.micActive = false
        current.speaking = false
        broadcast({
          type: 'player_voice_state',
          id,
          inGarden: false,
          micActive: false,
          speaking: false,
        })
      }

      broadcast({
        type: 'player_seated',
        id,
        seatId: current.seatId,
        x: current.x,
        y: current.y,
        z: current.z,
        rotY: current.rotY,
        inGarden: current.inGarden,
      })
      return
    }

    if (msg.type === 'voice_state') {
      current.inGarden = isInsideGarden(current.x, current.z)
      current.micActive = current.inGarden ? Boolean(msg.micActive) : false
      current.speaking = current.micActive ? Boolean(msg.speaking) : false
      broadcast({
        type: 'player_voice_state',
        id,
        inGarden: current.inGarden,
        micActive: current.micActive,
        speaking: current.speaking,
      })
      return
    }

    if (msg.type === 'voice_offer' || msg.type === 'voice_answer' || msg.type === 'voice_ice') {
      current.inGarden = isInsideGarden(current.x, current.z)
      if (!current.inGarden) return
      const targetId = sanitizeText(msg.targetId, 24)
      if (!targetId || targetId === id) return
      const targetPlayer = players.get(targetId)
      const targetWs = sockets.get(targetId)
      if (!targetPlayer || !targetPlayer.inGarden || !targetWs || targetWs.readyState !== 1) return
      try {
        targetWs.send(
          JSON.stringify({
            type: msg.type,
            fromId: id,
            sdp: msg.sdp,
            candidate: msg.candidate,
          }),
        )
      } catch {}
      return
    }

    if (msg.type === 'voice_audio') {
      current.inGarden = isInsideGarden(current.x, current.z)
      if (!current.inGarden || !current.micActive) return
      if (typeof msg.pcm !== 'string' || msg.pcm.length === 0 || msg.pcm.length > 24000) return
      const sampleRate = clamp(Number(msg.sampleRate) || 12000, 8000, 24000)
      const rms = typeof msg.rms === 'number' && Number.isFinite(msg.rms) ? clamp(msg.rms, 0, 1) : 0.05
      current.speaking = rms > 0.008
      const out = JSON.stringify({
        type: 'voice_audio',
        fromId: id,
        x: current.x,
        z: current.z,
        sampleRate,
        rms,
        pcm: msg.pcm,
      })
      for (const [peerId, peerWs] of sockets.entries()) {
        if (peerId === id || peerWs.readyState !== 1) continue
        const peer = players.get(peerId)
        if (!peer || !peer.inGarden) continue
        try {
          peerWs.send(out)
        } catch {}
      }
      return
    }

    if (msg.type === 'profile') {
      const name = sanitizeText(msg.name, 18) || current.name
      const jacketColor = sanitizeHex(msg.jacketColor, current.jacketColor)
      const hat = ALLOWED_HATS.has(msg.hat) ? msg.hat : current.hat
      current.name = name
      current.jacketColor = jacketColor
      current.hat = hat
      broadcast({
        type: 'player_profile',
        id,
        name,
        jacketColor,
        hat,
      })
      return
    }

    if (msg.type === 'echo') {
      const now = Date.now()
      if (now - (current.lastEchoAt || 0) < 220) return
      current.lastEchoAt = now
      const ex =
        typeof msg.x === 'number' && Number.isFinite(msg.x)
          ? Number(clamp(msg.x, WORLD_MIN_X, WORLD_MAX_X).toFixed(2))
          : current.x
      const ey =
        typeof msg.y === 'number' && Number.isFinite(msg.y)
          ? Number(clamp(msg.y, WORLD_MIN_Y, WORLD_MAX_Y).toFixed(2))
          : current.y
      const ez =
        typeof msg.z === 'number' && Number.isFinite(msg.z)
          ? Number(clamp(msg.z, WORLD_MIN_Z, WORLD_MAX_Z).toFixed(2))
          : current.z
      broadcast(
        {
          type: 'player_echo',
          id,
          x: ex,
          y: ey,
          z: ez,
          color: sanitizeHex(msg.color, current.jacketColor),
        },
        id,
      )
      return
    }

    if (msg.type === 'emote') {
      const emoji = ALLOWED_EMOTES.has(msg.emoji) ? msg.emoji : '👋'
      current.emote = emoji
      current.emoteTs = Date.now()
      broadcast({
        type: 'player_emote',
        id,
        emoji,
        ts: current.emoteTs,
      })
      return
    }

    if (msg.type === 'chat') {
      const text = sanitizeText(msg.text, 64)
      if (!text) return
      current.chat = text
      current.chatTs = Date.now()
      broadcast({
        type: 'player_chat',
        id,
        text,
        ts: current.chatTs,
      })
      return
    }

    if (msg.type === 'block_place') {
      if (
        typeof msg.gx !== 'number' ||
        typeof msg.gy !== 'number' ||
        typeof msg.gz !== 'number'
      ) {
        return
      }
      const gx = clamp(Math.round(msg.gx), -16, 16)
      const gy = clamp(Math.round(msg.gy), 0, 16)
      const gz = clamp(Math.round(msg.gz), -16, 16)
      const key = `${gx},${gy},${gz}`
      if (!blocksMap.has(key) && blocksMap.size >= MAX_BLOCKS) {
        const oldestKey = blocksMap.keys().next().value
        if (oldestKey) blocksMap.delete(oldestKey)
      }
      const block = {
        key,
        gx,
        gy,
        gz,
        color: sanitizeHex(msg.color, '#38BDF8'),
        ownerId: id,
      }
      blocksMap.set(key, block)
      scheduleSaveBlocks()
      broadcast({
        type: 'block_placed',
        block,
        blockCount: blocksMap.size,
      })
      return
    }

    if (msg.type === 'block_remove') {
      if (
        typeof msg.gx !== 'number' ||
        typeof msg.gy !== 'number' ||
        typeof msg.gz !== 'number'
      ) {
        return
      }
      const key = `${Math.round(msg.gx)},${Math.round(msg.gy)},${Math.round(msg.gz)}`
      if (blocksMap.delete(key)) {
        scheduleSaveBlocks()
        broadcast({
          type: 'block_removed',
          key,
          blockCount: blocksMap.size,
        })
      }
      return
    }

    if (msg.type === 'clear_my_blocks') {
      let removed = false
      for (const [key, b] of blocksMap.entries()) {
        if (b.ownerId === id) {
          blocksMap.delete(key)
          removed = true
        }
      }
      if (removed) {
        scheduleSaveBlocks()
        broadcast({
          type: 'blocks_synced',
          blocks: Array.from(blocksMap.values()),
        })
      }
    }
  })

  ws.on('close', () => {
    players.delete(id)
    sockets.delete(id)
    broadcast({
      type: 'player_left',
      id,
      onlineCount: players.size,
    })
  })
})

const heartbeatInterval = setInterval(() => {
  for (const [id, ws] of sockets.entries()) {
    if (ws.isAlive === false) {
      try {
        ws.terminate()
      } catch {}
      players.delete(id)
      sockets.delete(id)
      broadcast({ type: 'player_left', id, onlineCount: players.size })
      continue
    }
    ws.isAlive = false
    try {
      ws.ping()
    } catch {}
  }
}, 15000)

function shutdown() {
  clearInterval(heartbeatInterval)
  if (saveTimer) clearTimeout(saveTimer)
  try {
    wss.close()
  } catch {}
  process.exit(0)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
