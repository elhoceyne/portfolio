import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import http from 'node:http'
import https from 'node:https'
import net from 'node:net'
import { execFileSync } from 'node:child_process'

const HTTPS_PORT = Number(process.env.LAN_HTTPS_PORT || 3443)
const TARGET_HTTP_PORT = Number(process.env.TARGET_HTTP_PORT || 3007)
const TARGET_WS_PORT = Number(process.env.MULTIPLAYER_PORT || 3020)
const TLS_DIR = path.resolve(process.cwd(), 'backend', 'storage', 'app', 'lan-tls')

function getLanIpv4Addresses() {
  const nets = os.networkInterfaces()
  const ips = []
  for (const entries of Object.values(nets)) {
    if (!entries) continue
    for (const entry of entries) {
      if (entry.family === 'IPv4' && !entry.internal && !entry.address.startsWith('169.254.')) {
        ips.push(entry.address)
      }
    }
  }
  return Array.from(new Set(ips))
}

function findOpenSslBin() {
  const candidates = [
    process.env.OPENSSL_BIN,
    'openssl',
    'C:\\Program Files\\Git\\usr\\bin\\openssl.exe',
    'C:\\Program Files\\Git\\mingw64\\bin\\openssl.exe',
  ].filter(Boolean)

  for (const bin of candidates) {
    try {
      execFileSync(bin, ['version'], { stdio: 'ignore' })
      return bin
    } catch {
      // Try next candidate
    }
  }
  return null
}

function ensureSelfSignedCert(lanIps) {
  fs.mkdirSync(TLS_DIR, { recursive: true })
  const keyPath = path.join(TLS_DIR, 'key.pem')
  const certPath = path.join(TLS_DIR, 'cert.pem')
  const metaPath = path.join(TLS_DIR, 'ips.txt')
  const cfgPath = path.join(TLS_DIR, 'openssl.cnf')

  const ipSig = lanIps.slice().sort().join(',')
  if (
    fs.existsSync(keyPath) &&
    fs.existsSync(certPath) &&
    fs.existsSync(metaPath) &&
    fs.readFileSync(metaPath, 'utf8').trim() === ipSig
  ) {
    return {
      key: fs.readFileSync(keyPath),
      cert: fs.readFileSync(certPath),
    }
  }

  const openssl = findOpenSslBin()
  if (!openssl) {
    return null
  }

  const sanLines = ['DNS.1 = localhost', 'IP.1 = 127.0.0.1']
  lanIps.forEach((ip, idx) => {
    sanLines.push(`IP.${idx + 2} = ${ip}`)
  })

  const cfg = [
    '[req]',
    'default_bits = 2048',
    'prompt = no',
    'default_md = sha256',
    'distinguished_name = dn',
    'x509_extensions = v3_req',
    '',
    '[dn]',
    'CN = SoualaIsland LAN',
    '',
    '[v3_req]',
    'basicConstraints = CA:FALSE',
    'keyUsage = digitalSignature, keyEncipherment',
    'extendedKeyUsage = serverAuth',
    'subjectAltName = @alt_names',
    '',
    '[alt_names]',
    ...sanLines,
    '',
  ].join('\n')

  fs.writeFileSync(cfgPath, cfg, 'utf8')

  execFileSync(
    openssl,
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-keyout',
      keyPath,
      '-out',
      certPath,
      '-days',
      '365',
      '-config',
      cfgPath,
      '-extensions',
      'v3_req',
    ],
    { stdio: 'ignore' },
  )

  fs.writeFileSync(metaPath, ipSig, 'utf8')
  return {
    key: fs.readFileSync(keyPath),
    cert: fs.readFileSync(certPath),
  }
}

const lanIps = getLanIpv4Addresses()
const tlsCreds = ensureSelfSignedCert(lanIps)

if (!tlsCreds) {
  console.warn('[WARN] OpenSSL not found; skipping optional :3443 HTTPS Wi-Fi Mic proxy.')
  process.exit(0)
}

const server = https.createServer(tlsCreds, (req, res) => {
  const proxyReq = http.request(
    {
      host: '127.0.0.1',
      port: TARGET_HTTP_PORT,
      method: req.method,
      path: req.url,
      headers: {
        ...req.headers,
        'x-forwarded-proto': 'https',
        'x-forwarded-host': req.headers.host || '',
      },
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers)
      proxyRes.pipe(res)
    },
  )

  proxyReq.on('error', () => {
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'text/plain' })
    }
    res.end('Upstream :3007 unavailable')
  })

  req.pipe(proxyReq)
})

// Proxy WebSocket upgrades (/mp-ws -> :3012; everything else -> :3007)
server.on('upgrade', (req, clientSocket, head) => {
  const isMpWs = (req.url || '').startsWith('/mp-ws')
  const targetPort = isMpWs ? TARGET_WS_PORT : TARGET_HTTP_PORT
  const upstream = net.connect(targetPort, '127.0.0.1', () => {
    const reqPath = isMpWs ? '/' : req.url || '/'
    let rawReq = `${req.method} ${reqPath} HTTP/${req.httpVersion}\r\n`
    for (let i = 0; i < req.rawHeaders.length; i += 2) {
      const k = req.rawHeaders[i]
      const v = req.rawHeaders[i + 1]
      if (k.toLowerCase() === 'host') {
        rawReq += `Host: 127.0.0.1:${targetPort}\r\n`
      } else {
        rawReq += `${k}: ${v}\r\n`
      }
    }
    rawReq += '\r\n'
    upstream.write(rawReq)
    if (head && head.length > 0) upstream.write(head)
    upstream.pipe(clientSocket)
    clientSocket.pipe(upstream)
  })

  const cleanup = () => {
    try {
      upstream.destroy()
    } catch {}
    try {
      clientSocket.destroy()
    } catch {}
  }

  upstream.on('error', cleanup)
  clientSocket.on('error', cleanup)
})

server.on('error', (err) => {
  console.error(`[ERR:HTTPS:${HTTPS_PORT}] ${err.message}`)
  process.exit(1)
})

server.listen(HTTPS_PORT, '0.0.0.0', () => {
  const primaryLan = lanIps[0] || 'localhost'
  console.log(
    `[READY] https://0.0.0.0:${HTTPS_PORT} -> Wi-Fi HTTPS+WSS Mic Proxy (https://${primaryLan}:${HTTPS_PORT})`,
  )
})

function shutdown() {
  try {
    server.close()
  } catch {}
  process.exit(0)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
