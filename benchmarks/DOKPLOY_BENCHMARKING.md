# Reproducible Benchmarking & Performance Guide for Dokploy VPS Apps

This guide explains how to generate **100% real, auditable performance & scale metrics** (such as `avg < 200ms`, `1M requests tested`, `100% Lighthouse`) across your Dokploy-hosted apps (`admin.kodotiq.com` and `admin.opendeskdz.com`) without risking production downtime.

---

## 1. Golden Rule: Always Benchmark Staging First
Your OpenDesk cluster already has an isolated 5-container staging mirror at `https://testing.opendeskdz.com`.
- Run **lightweight sequential probes** (`benchmarks/live-vps-audit.mjs`) on production URLs.
- Run **high-concurrency k6 load & 1M-request soak tests** (`benchmarks/k6-scale-suite.js`) strictly against **staging** (`testing.opendeskdz.com`) or **local Docker builds** (`http://127.0.0.1:3000`).

---

## 2. Running the Included Benchmark Scripts

### A. Safe Live Dokploy Latency Audit (Production-Safe)
Runs 5 polite sequential keep-alive probes per live app and updates `frontend/public/benchmarks/live-telemetry.json`:
```bash
node benchmarks/live-vps-audit.mjs
```

### B. Local High-Concurrency Stress Test (Zero External Tools Required)
Start the production Next.js server (`npm run build && npm run start`) and run:
```bash
node benchmarks/local-stress-test.mjs --url=http://127.0.0.1:3000 --requests=5000 --concurrency=60
```
To test 100,000+ or 1,000,000 requests locally:
```bash
node benchmarks/local-stress-test.mjs --url=http://127.0.0.1:3000 --requests=100000 --concurrency=100
```

### C. Full k6 1M-Request Scale Suite (Install `winget install k6.k6`)
```bash
# 200ms SLA Ramp Test against staging
k6 run -e TARGET_URL=https://testing.opendeskdz.com -e PROFILE=api_200ms_sla benchmarks/k6-scale-suite.js

# 1,000,000 Request Soak Test (verifies avg < 200ms & < 0.1% errors)
k6 run -e TARGET_URL=https://testing.opendeskdz.com -e PROFILE=million_request_soak benchmarks/k6-scale-suite.js
```

---

## 3. Tuning Dokploy Containers to Sustain `< 200ms` Under Heavy Load

1. **Laravel + FrankenPHP (`backend/Caddyfile.frankenphp`)**:
   - Enable FrankenPHP Worker Mode (`worker /app/public/index.php`) or Laravel Octane so the Laravel kernel stays resident in memory instead of booting per request (cuts API latency from `~120ms` to `< 15ms`).
   - Run `php artisan optimize` (config, route, event, view caching) in `entrypoint.sh` (already enabled).
   - Cache public read endpoints (`GET /api/portfolio/overview`) in Redis with automatic cache invalidation on Admin writes.
2. **Next.js 16 (`frontend/`)**:
   - Serve SSR initial HTML with canonical/cached data so `FCP` and `LCP` do not wait on client-side API waterfalls.
   - Use `.webp` 16:9 captures (`quality: 84`) with explicit `width={1920} height={1080}` and `fetchPriority="high"` on the hero frame to lock `CLS = 0.00`.
3. **Publishing Your New Real Stats to the Portfolio**:
   - Log into `/admin/portfolio/projects` or `/admin/portfolio/experiences` on `https://elhoceyne.tech`.
   - Use the **Verified Performance & Impact Metrics** editor to enter your exact k6 / production numbers (e.g. `Tested Scale: 1M requests`, `Avg Response: 148 ms`, `Throughput: 2,400 req/s`) and click **Update** — the overview cache clears automatically and updates the live site immediately.
