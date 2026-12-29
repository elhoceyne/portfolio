import { spawn } from 'node:child_process'
import os from 'node:os'
import path from 'node:path'

const FRONTEND_DIR = path.resolve(process.cwd(), 'frontend')
const NEXT_BIN = path.join(FRONTEND_DIR, 'node_modules', 'next', 'dist', 'bin', 'next')
const MULTIPLAYER_SCRIPT = path.resolve(process.cwd(), 'scripts', 'multiplayer-ws-server.mjs')
const LAN_HTTPS_PROXY_SCRIPT = path.resolve(process.cwd(), 'scripts', 'lan-https-proxy.mjs')
const MULTIPLAYER_PORT = process.env.MULTIPLAYER_PORT || '3020'
const LAN_HTTPS_PORT = process.env.LAN_HTTPS_PORT || '3443'

function getPrimaryLanIp() {
  const nets = os.networkInterfaces()
  for (const entries of Object.values(nets)) {
    if (!entries) continue
    for (const entry of entries) {
      if (entry.family === 'IPv4' && !entry.internal && !entry.address.startsWith('169.254.')) {
        return entry.address
      }
    }
  }
  return 'localhost'
}
const LAN_IP = getPrimaryLanIp()

const SERVERS = [
  { port: 3000, style: 'hub', label: 'Review Hub' },
  { port: 3001, style: 'washi-kanji', label: 'Washi & Sumi Monumental Kanji' },
  { port: 3002, style: 'yoru-kanji', label: 'Yoru Indigo & Gold Kanji Theater' },
  { port: 3003, style: 'emerald-forest', label: 'Nordic Cypress & Mint Studio' },
  { port: 3004, style: 'solenne-glacier', label: 'Glacier Ice & Cobalt Tower' },
  { port: 3005, style: 'swiss-vermilion', label: 'Zurich Chalk & Signal Vermilion' },
  { port: 3006, style: 'terracotta-atelier', label: 'Limestone Sand & Aubergine Atelier' },
  { port: 3007, style: 'geminisland-voxel', label: 'SoualaIsland 3D Voxel World (No Scroll)' },
  { port: 3008, style: 'gamepad-console', label: 'SOUALA-BOY Tactile Gamepad OS (No Scroll)' },
  { port: 3009, style: 'table-workbench', label: 'Zero-Scroll Data-Table & Split Inspector' },
  { port: 3010, style: 'flip-tile-wall', label: '100vh Pop-Bauhaus 3D Flip-Tile Wall (No Scroll)' },
  { port: 3011, style: 'light-table-canvas', label: 'Spatial Blueprint Light-Table Canvas (No Scroll)' },
  { port: 3012, style: 'plain-minimal', label: 'Pure Blank-HTML Text-First Engineering Sheet' },
]

const children = []

// Spawn live WebSocket multiplayer server on :3012 for SoualaIsland (:3007)
const wsChild = spawn(process.execPath, [MULTIPLAYER_SCRIPT], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    MULTIPLAYER_PORT,
  },
  stdio: ['ignore', 'pipe', 'pipe'],
})

wsChild.stdout.on('data', (chunk) => {
  const text = chunk.toString().trim()
  if (text) console.log(text)
})

wsChild.stderr.on('data', (chunk) => {
  const text = chunk.toString().trim()
  if (text) console.error(`[ERR:WS:${MULTIPLAYER_PORT}] ${text}`)
})

wsChild.on('exit', (code) => {
  console.log(`[EXIT:WS:${MULTIPLAYER_PORT}] code=${code}`)
})

children.push(wsChild)

// Spawn optional Wi-Fi HTTPS+WSS proxy on 0.0.0.0:3443 -> :3007 + :3012 (unlocks browser getUserMedia mic over LAN Wi-Fi)
const httpsProxyChild = spawn(process.execPath, [LAN_HTTPS_PROXY_SCRIPT], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    LAN_HTTPS_PORT,
    TARGET_HTTP_PORT: '3007',
    MULTIPLAYER_PORT,
  },
  stdio: ['ignore', 'pipe', 'pipe'],
})

httpsProxyChild.stdout.on('data', (chunk) => {
  const text = chunk.toString().trim()
  if (text) console.log(text)
})

httpsProxyChild.stderr.on('data', (chunk) => {
  const text = chunk.toString().trim()
  if (text) console.error(`[ERR:HTTPS:${LAN_HTTPS_PORT}] ${text}`)
})

children.push(httpsProxyChild)

for (const srv of SERVERS) {
  const childEnv = {
    ...process.env,
    PORTFOLIO_STYLE: srv.style,
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api',
  }
  // Leave NEXT_PUBLIC_MULTIPLAYER_WS_URL unset unless explicitly overridden so LAN clients resolve ws://<host>:3012 or wss://<host>:3443/mp-ws dynamically
  if (process.env.NEXT_PUBLIC_MULTIPLAYER_WS_URL) {
    childEnv.NEXT_PUBLIC_MULTIPLAYER_WS_URL = process.env.NEXT_PUBLIC_MULTIPLAYER_WS_URL
  } else {
    delete childEnv.NEXT_PUBLIC_MULTIPLAYER_WS_URL
  }

  const child = spawn(process.execPath, [NEXT_BIN, 'start', '-H', '0.0.0.0', '-p', String(srv.port)], {
    cwd: FRONTEND_DIR,
    env: childEnv,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  child.stdout.on('data', (chunk) => {
    const text = chunk.toString().trim()
    if (text.includes('Ready')) {
      const lanSuffix =
        srv.port === 3007 ? ` | Wi-Fi: http://${LAN_IP}:3007 & https://${LAN_IP}:${LAN_HTTPS_PORT}` : ''
      console.log(`[READY] http://0.0.0.0:${srv.port} -> ${srv.style} (${srv.label})${lanSuffix}`)
    }
  })

  child.stderr.on('data', (chunk) => {
    const text = chunk.toString().trim()
    if (text) console.error(`[ERR:${srv.port}] ${text}`)
  })

  child.on('exit', (code) => {
    console.log(`[EXIT:${srv.port}] code=${code}`)
  })

  children.push(child)
}

function shutdown() {
  for (const child of children) {
    try {
      child.kill()
    } catch {}
  }
  process.exit(0)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
process.on('exit', () => {
  for (const child of children) {
    try {
      child.kill()
    } catch {}
  }
})
