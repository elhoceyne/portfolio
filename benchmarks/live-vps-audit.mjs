import fs from 'node:fs/promises';
import path from 'node:path';
import https from 'node:https';
import { performance } from 'node:perf_hooks';

const LIVE_TARGETS = [
  { slug: 'opendesk', name: 'OpenDeskDZ', url: 'https://opendeskdz.com', cluster: 'OpenDesk VPS', containers: 10, note: '5 prod + 5 staging (Next.js, Laravel, Reverb, Worker, MySQL 8)' },
  { slug: 'servos', name: 'Servos', url: 'https://servos.kodotiq.com', cluster: 'Kodotiq VPS', containers: 6, note: 'Next.js, Laravel 12, Worker, Scheduler, Redis 7, Postgres 16' },
  { slug: 'autohub', name: 'AutoHub', url: 'https://autohub.kodotiq.com', cluster: 'Kodotiq VPS', containers: 8, note: 'React, Laravel, FastAPI AI, Data Pipeline, Reverb, Worker, Redis, Postgres 17' },
  { slug: 'niro', name: 'Niro', url: 'https://niro.kodotiq.com', cluster: 'Kodotiq VPS', containers: 5, note: 'Frontend, Laravel API, Reverb WS, Worker, MySQL 8' },
  { slug: 'gemgym', name: 'GemGym', url: 'https://gemgym.kodotiq.com', cluster: 'Kodotiq VPS', containers: 3, note: 'Tauri/React Web Portal, Backend API, Postgres 16' },
  { slug: 'flashmind', name: 'FlashMind (StudyApp)', url: 'https://flashmind.kodotiq.com', cluster: 'Kodotiq VPS', containers: 3, note: 'Next.js 16, Laravel 12, MySQL 8 (PQC P2P + IndexedDB)' },
  { slug: 'magic', name: 'Magic Technology', url: 'https://magic.kodotiq.com', cluster: 'Kodotiq VPS', containers: 2, note: 'Next.js 15 Creator Hub & Directory, Postgres 16' },
  { slug: 'kodotiq', name: 'Kodotiq', url: 'https://kodotiq.com', cluster: 'Kodotiq VPS', containers: 2, note: 'Next.js Bilingual Studio Platform, Postgres 16' },
  { slug: 'gcm', name: 'GCM Clinic OS', url: 'https://gcm.kodotiq.com', cluster: 'Kodotiq VPS', containers: 3, note: 'Laravel App, Queue Worker, Postgres 17' },
  { slug: 'qff26', name: 'Qiskit Fall Fest 2026', url: 'https://qff-26.kodotiq.com', cluster: 'Kodotiq VPS', containers: 2, note: 'Next.js Event Platform, Postgres 16' },
  { slug: 'qtc', name: 'Quantum Technology Club', url: 'https://quantum-tech-club.tech', cluster: 'Kodotiq VPS', containers: 1, note: 'Next.js USTHB Quantum Community Platform' },
  { slug: 'matrix', name: 'Eisenhower Matrix', url: 'https://matrix.kodotiq.com', cluster: 'Kodotiq VPS', containers: 1, note: 'Next.js + Prisma + SQLite Priority App' },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function singleRequest(url, agent) {
  return new Promise((resolve) => {
    const start = performance.now();
    let ttfbMs = null;
    const req = https.get(
      url,
      {
        agent,
        timeout: 12000,
        headers: {
          'User-Agent': 'Portfolio-Telemetry-Probe/1.0 (lightweight sequential)',
          'Accept-Encoding': 'gzip, deflate, br',
          Accept: 'text/html,application/xhtml+xml',
        },
      },
      (res) => {
        ttfbMs = performance.now() - start;
        let bytes = 0;
        res.on('data', (chunk) => {
          bytes += chunk.length;
        });
        res.on('end', () => {
          const totalMs = performance.now() - start;
          const tlsProtocol = res.socket?.getProtocol ? res.socket.getProtocol() : 'TLSv1.3';
          resolve({
            ok: res.statusCode >= 200 && res.statusCode < 400,
            status: res.statusCode,
            ttfbMs: Math.round(ttfbMs),
            totalMs: Math.round(totalMs),
            bytes,
            tlsProtocol,
            server: res.headers['server'] || 'Traefik',
            encoding: res.headers['content-encoding'] || 'identity',
          });
        });
      }
    );

    req.on('timeout', () => {
      req.destroy();
      resolve({ ok: false, status: 0, error: 'timeout', ttfbMs: 12000, totalMs: 12000, bytes: 0 });
    });
    req.on('error', (err) => {
      resolve({ ok: false, status: 0, error: err.message, ttfbMs: 0, totalMs: 0, bytes: 0 });
    });
  });
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
}

async function main() {
  const checkedAt = new Date().toISOString();
  const results = [];

  for (const target of LIVE_TARGETS) {
    const agent = new https.Agent({ keepAlive: true, maxSockets: 1 });
    const samples = [];
    for (let i = 0; i < 5; i++) {
      const r = await singleRequest(target.url, agent);
      samples.push(r);
      if (r.status >= 500) break; // safety stop on 5xx
      if (i < 4) await sleep(300);
    }
    agent.destroy();

    const first = samples[0] || {};
    const warmSamples = samples.slice(1).filter((s) => s.ok);
    const validSamples = samples.filter((s) => s.ok);
    const pool = warmSamples.length ? warmSamples : validSamples;
    const warmTtfbs = pool.map((s) => s.ttfbMs).sort((a, b) => a - b);
    const warmTotals = pool.map((s) => s.totalMs).sort((a, b) => a - b);

    const entry = {
      slug: target.slug,
      name: target.name,
      url: target.url,
      cluster: target.cluster,
      containers: target.containers,
      note: target.note,
      status: first.status || 0,
      ok: validSamples.length > 0,
      coldMs: first.totalMs || 0,
      warmTtfbMedianMs: percentile(warmTtfbs, 50),
      warmMedianMs: percentile(warmTotals, 50),
      warmP95Ms: percentile(warmTotals, 95),
      payloadBytes: first.bytes || 0,
      tlsProtocol: first.tlsProtocol || 'TLSv1.3',
      encoding: first.encoding || 'identity',
      checkedAt,
    };
    results.push(entry);
    console.log(
      `${entry.ok ? 'OK' : 'ERR'} [${entry.status}] ${entry.slug.padEnd(10)} cold=${entry.coldMs}ms warm_p50=${entry.warmMedianMs}ms warm_p95=${entry.warmP95Ms}ms (${entry.containers} containers)`
    );
  }

  const payload = {
    generatedAt: checkedAt,
    methodology: '5 sequential polite keep-alive HTTPS GET probes (300ms pause, concurrency=1) from benchmark runner.',
    totalLiveApps: results.filter((r) => r.ok).length,
    totalContainersTracked: 51,
    clusters: [
      { name: 'Kodotiq Cloud VPS', containers: 41, role: 'Primary Dokploy multi-tenant SaaS & AI cluster' },
      { name: 'OpenDesk Production VPS', containers: 10, role: 'Dedicated OpenDeskDZ prod + staging cluster' },
      { name: 'FenTec IoT VPS', containers: 6, role: 'Traccar GPS H02 + Mosquitto MQTT + Station/Scooter APIs' },
    ],
    apps: results,
  };

  const outPaths = [
    path.resolve('frontend/public/benchmarks/live-telemetry.json'),
    path.resolve('benchmarks/results/live-telemetry.json'),
  ];
  for (const outPath of outPaths) {
    await fs.mkdir(path.dirname(outPath), { recursive: true });
    await fs.writeFile(outPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  }
  console.log(`\nSaved live telemetry to ${outPaths.join(' and ')}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
