import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { performance } from 'node:perf_hooks';

function parseArg(name, fallback) {
  const prefix = `--${name}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

const TARGET_URL = parseArg('url', 'http://127.0.0.1:3000/');
const API_URL = parseArg('api', '');
const TOTAL_REQUESTS = Number(parseArg('requests', '3000'));
const CONCURRENCY = Number(parseArg('concurrency', '60'));

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(2));
}

function requestOnce(url, agent) {
  return new Promise((resolve) => {
    const start = performance.now();
    const req = http.get(url, { agent, timeout: 10000 }, (res) => {
      let bytes = 0;
      res.on('data', (c) => {
        bytes += c.length;
      });
      res.on('end', () => {
        resolve({
          ok: res.statusCode >= 200 && res.statusCode < 400,
          status: res.statusCode,
          ms: performance.now() - start,
          bytes,
        });
      });
    });
    req.on('error', () => resolve({ ok: false, status: 0, ms: performance.now() - start, bytes: 0 }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ ok: false, status: 0, ms: performance.now() - start, bytes: 0 });
    });
  });
}

async function runSuite(url, totalRequests, concurrency) {
  const agent = new http.Agent({ keepAlive: true, maxSockets: concurrency });

  // Warmup
  for (let i = 0; i < 15; i++) {
    await requestOnce(url, agent);
  }

  let dispatched = 0;
  let errors = 0;
  let totalBytes = 0;
  const latencies = [];
  const startedAt = performance.now();

  async function worker() {
    while (true) {
      const idx = dispatched++;
      if (idx >= totalRequests) break;
      const res = await requestOnce(url, agent);
      latencies.push(res.ms);
      totalBytes += res.bytes;
      if (!res.ok) errors++;
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  const elapsedSec = (performance.now() - startedAt) / 1000;
  agent.destroy();

  latencies.sort((a, b) => a - b);
  const avgMs = Number((latencies.reduce((acc, v) => acc + v, 0) / latencies.length).toFixed(2));
  const rps = Number((totalRequests / elapsedSec).toFixed(1));
  const errorRatePercent = Number(((errors / totalRequests) * 100).toFixed(3));

  return {
    target: url,
    totalRequests,
    concurrency,
    elapsedSeconds: Number(elapsedSec.toFixed(2)),
    requestsPerSecond: rps,
    avgMs,
    p50Ms: percentile(latencies, 50),
    p95Ms: percentile(latencies, 95),
    p99Ms: percentile(latencies, 99),
    throughputMBps: Number((totalBytes / 1024 / 1024 / elapsedSec).toFixed(2)),
    errorRatePercent,
  };
}

async function main() {
  console.log(`Running local stress benchmark: ${TOTAL_REQUESTS} reqs @ ${CONCURRENCY} concurrency -> ${TARGET_URL}`);
  const webResult = await runSuite(TARGET_URL, TOTAL_REQUESTS, CONCURRENCY);
  console.log(
    `WEB: ${webResult.requestsPerSecond} req/s | avg=${webResult.avgMs}ms p50=${webResult.p50Ms}ms p95=${webResult.p95Ms}ms p99=${webResult.p99Ms}ms | err=${webResult.errorRatePercent}%`
  );

  let apiTarget = undefined;
  if (API_URL) {
    const apiRes = await runSuite(API_URL, Math.min(1000, TOTAL_REQUESTS), Math.min(30, CONCURRENCY));
    apiTarget = {
      url: API_URL,
      requestsPerSecond: apiRes.requestsPerSecond,
      avgMs: apiRes.avgMs,
      p95Ms: apiRes.p95Ms,
    };
    console.log(`API: ${apiRes.requestsPerSecond} req/s | avg=${apiRes.avgMs}ms p95=${apiRes.p95Ms}ms`);
  }

  const report = {
    generatedAt: new Date().toISOString(),
    ...webResult,
    ...(apiTarget ? { apiTarget } : {}),
  };

  const outPaths = [
    path.resolve('frontend/public/benchmarks/portfolio-stress.json'),
    path.resolve('benchmarks/results/portfolio-stress.json'),
  ];
  for (const outPath of outPaths) {
    await fs.mkdir(path.dirname(outPath), { recursive: true });
    await fs.writeFile(outPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
  }
  console.log(`\nSaved stress report to ${outPaths.join(' and ')}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
