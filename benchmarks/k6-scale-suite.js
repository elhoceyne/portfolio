import http from 'k6/http';
import { check, sleep } from 'k6';

/**
 * Reproducible k6 Load & 1M-Request Scale Suite for Dokploy Staging / Local Production
 *
 * Usage:
 *   k6 run -e TARGET_URL=http://127.0.0.1:3000 -e PROFILE=smoke benchmarks/k6-scale-suite.js
 *   k6 run -e TARGET_URL=https://testing.opendeskdz.com -e PROFILE=api_200ms_sla benchmarks/k6-scale-suite.js
 *   k6 run -e TARGET_URL=https://testing.opendeskdz.com -e PROFILE=million_request_soak benchmarks/k6-scale-suite.js
 */

const TARGET_URL = __ENV.TARGET_URL || 'http://127.0.0.1:3000';
const PROFILE = __ENV.PROFILE || 'api_200ms_sla';

const SCENARIOS = {
  smoke: {
    executor: 'constant-vus',
    vus: 10,
    duration: '20s',
  },
  api_200ms_sla: {
    executor: 'ramping-vus',
    startVUs: 25,
    stages: [
      { duration: '30s', target: 150 },
      { duration: '1m', target: 300 },
      { duration: '30s', target: 500 },
      { duration: '20s', target: 0 },
    ],
  },
  spike_10k_vus: {
    executor: 'ramping-arrival-rate',
    startRate: 100,
    timeUnit: '1s',
    preAllocatedVUs: 500,
    maxVUs: 2000,
    stages: [
      { duration: '30s', target: 500 },
      { duration: '1m', target: 1500 },
      { duration: '30s', target: 2500 },
      { duration: '30s', target: 0 },
    ],
  },
  million_request_soak: {
    executor: 'shared-iterations',
    vus: 400,
    iterations: 1000000,
    maxDuration: '20m',
  },
};

export const options = {
  scenarios: {
    active_profile: SCENARIOS[PROFILE] || SCENARIOS.api_200ms_sla,
  },
  thresholds: {
    http_req_duration: ['avg<200', 'p(95)<250'],
    http_req_failed: ['rate<0.001'],
  },
};

export default function () {
  const res = http.get(TARGET_URL, {
    headers: { Accept: 'text/html,application/json' },
  });

  check(res, {
    'status is 2xx': (r) => r.status >= 200 && r.status < 300,
    'latency < 200ms': (r) => r.timings.duration < 200,
  });

  if (PROFILE === 'smoke') {
    sleep(0.2);
  }
}
