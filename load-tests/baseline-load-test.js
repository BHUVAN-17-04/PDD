/**
 * GrammApp — Baseline / Load Test Suite
 * Tool: k6 (https://k6.io)
 * Target: FastAPI Backend at http://localhost:8000
 * Config: 100 Virtual Users | 1 Minute Duration | Measures RPS & Response Time
 *
 * HOW TO RUN:
 *   k6 run baseline-load-test.js
 *
 * INSTALL k6:
 *   Windows: winget install k6
 *   Mac:     brew install k6
 *   Linux:   sudo apt install k6
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';

// ─── Custom Metrics ────────────────────────────────────────────────────────────
const errorRate          = new Rate('error_rate');
const healthResponseTime = new Trend('health_response_time_ms', true);
const otpResponseTime    = new Trend('otp_response_time_ms', true);
const locResponseTime    = new Trend('location_response_time_ms', true);
const totalRequests      = new Counter('total_requests');

// ─── Load Test Configuration ──────────────────────────────────────────────────
export const options = {
  // ── 100 Virtual Users, 1-Minute Duration (Baseline) ──
  scenarios: {
    baseline_load: {
      executor: 'constant-vus',
      vus: 100,           // 100 concurrent virtual users
      duration: '1m',     // Run for exactly 1 minute
    },
  },

  // ── Performance Thresholds ──────────────────────────────────────────────────
  thresholds: {
    // Overall HTTP
    http_req_duration:         ['p(95)<2000', 'p(99)<4000'],  // 95% of reqs < 2s, 99% < 4s
    http_req_failed:           ['rate<0.05'],                  // Error rate < 5%

    // Per-endpoint thresholds
    health_response_time_ms:   ['p(95)<200', 'avg<150'],      // Health: 95% < 200ms
    otp_response_time_ms:      ['p(95)<3000', 'avg<1500'],    // OTP: 95% < 3s (SMTP latency)
    location_response_time_ms: ['p(95)<500',  'avg<300'],     // Locations: 95% < 500ms

    // Error rate must stay < 5%
    error_rate:                ['rate<0.05'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8000';

// ─── Test Data Pools ──────────────────────────────────────────────────────────
const TEST_EMAILS = [
  'loadtest001@grammapp.local',
  'loadtest002@grammapp.local',
  'loadtest003@grammapp.local',
  'loadtest004@grammapp.local',
  'loadtest005@grammapp.local',
];

const STATES = ['Andhra Pradesh', 'Telangana', 'Tamil Nadu', 'Karnataka', 'Maharashtra'];
const DISTRICTS = ['Guntur', 'Kadapa', 'Krishna', 'Hyderabad', 'Chennai'];
const SEARCH_TERMS = ['Vellatur', 'Korrapadu', 'Medikonduru', 'Tenali', 'Narasaraopet'];
const PINCODES = ['522006', '516001', '500001', '600001', '560001'];

// ─── Virtual User Behavior ────────────────────────────────────────────────────
export default function () {
  const vuId    = __VU;
  const iterNum = __ITER;

  // ── Group 1: Health Check ──────────────────────────────────────────────────
  group('Health Check', () => {
    const res = http.get(`${BASE_URL}/health`, {
      tags: { endpoint: 'health' },
    });

    totalRequests.add(1);
    healthResponseTime.add(res.timings.duration);

    const ok = check(res, {
      'Health: status is 200':              (r) => r.status === 200,
      'Health: responds in < 500ms':        (r) => r.timings.duration < 500,
      'Health: body contains status ok':    (r) => {
        try { return JSON.parse(r.body).status === 'ok'; } catch { return false; }
      },
    });
    errorRate.add(!ok);
  });

  sleep(0.1);

  // ── Group 2: Location API — States ────────────────────────────────────────
  group('Location API - States', () => {
    const res = http.get(`${BASE_URL}/api/locations/states`, {
      tags: { endpoint: 'locations_states' },
    });

    totalRequests.add(1);
    locResponseTime.add(res.timings.duration);

    const ok = check(res, {
      'States: status is 200':          (r) => r.status === 200,
      'States: responds in < 1000ms':   (r) => r.timings.duration < 1000,
      'States: returns states array':   (r) => {
        try { return Array.isArray(JSON.parse(r.body).states); } catch { return false; }
      },
      'States: returns > 0 states':     (r) => {
        try { return JSON.parse(r.body).states.length > 0; } catch { return false; }
      },
    });
    errorRate.add(!ok);
  });

  sleep(0.1);

  // ── Group 3: Location API — Districts ─────────────────────────────────────
  group('Location API - Districts', () => {
    const state = STATES[vuId % STATES.length];
    const res = http.get(`${BASE_URL}/api/locations/districts?state=${encodeURIComponent(state)}`, {
      tags: { endpoint: 'locations_districts' },
    });

    totalRequests.add(1);
    locResponseTime.add(res.timings.duration);

    const ok = check(res, {
      'Districts: status is 200':         (r) => r.status === 200,
      'Districts: responds in < 1000ms':  (r) => r.timings.duration < 1000,
      'Districts: returns array':         (r) => {
        try { return Array.isArray(JSON.parse(r.body).districts); } catch { return false; }
      },
    });
    errorRate.add(!ok);
  });

  sleep(0.1);

  // ── Group 4: Location Search ───────────────────────────────────────────────
  group('Location Search', () => {
    const term = SEARCH_TERMS[(vuId + iterNum) % SEARCH_TERMS.length];
    const res = http.get(`${BASE_URL}/api/locations/search?q=${encodeURIComponent(term)}`, {
      tags: { endpoint: 'location_search' },
    });

    totalRequests.add(1);
    locResponseTime.add(res.timings.duration);

    const ok = check(res, {
      'Search: status is 200':          (r) => r.status === 200,
      'Search: responds in < 1500ms':   (r) => r.timings.duration < 1500,
      'Search: returns results array':  (r) => {
        try { return Array.isArray(JSON.parse(r.body).results); } catch { return false; }
      },
    });
    errorRate.add(!ok);
  });

  sleep(0.1);

  // ── Group 5: Location API — Villages by Pincode ───────────────────────────
  group('Location - Villages by Pincode', () => {
    const pincode = PINCODES[(vuId + iterNum) % PINCODES.length];
    const res = http.get(
      `${BASE_URL}/api/locations/villages-by-pincode?pincode=${pincode}`,
      { tags: { endpoint: 'villages_pincode' } }
    );

    totalRequests.add(1);
    locResponseTime.add(res.timings.duration);

    const ok = check(res, {
      'Pincode Villages: status is 200':          (r) => r.status === 200,
      'Pincode Villages: responds in < 2000ms':   (r) => r.timings.duration < 2000,
      'Pincode Villages: returns pincode field':  (r) => {
        try { return JSON.parse(r.body).pincode !== undefined; } catch { return false; }
      },
    });
    errorRate.add(!ok);
  });

  sleep(0.2);

  // ── Group 6: OTP Send (sampled — only 5% of VUs to avoid email spam) ──────
  if (vuId % 20 === 0) {
    group('OTP Send API (Sampled)', () => {
      const email = TEST_EMAILS[vuId % TEST_EMAILS.length];
      const payload = JSON.stringify({ email: email, purpose: 'verification' });

      const res = http.post(`${BASE_URL}/api/send-otp`, payload, {
        headers: { 'Content-Type': 'application/json' },
        tags: { endpoint: 'send_otp' },
      });

      totalRequests.add(1);
      otpResponseTime.add(res.timings.duration);

      const ok = check(res, {
        'OTP Send: status 200 or 429':      (r) => r.status === 200 || r.status === 429,
        'OTP Send: responds in < 5000ms':   (r) => r.timings.duration < 5000,
        'OTP Send: returns email field':    (r) => {
          try {
            const b = JSON.parse(r.body);
            return b.email !== undefined || r.status === 429;
          } catch { return false; }
        },
      });
      errorRate.add(!ok);
    });
  }

  // ── Group 7: Mandals lookup ────────────────────────────────────────────────
  group('Location API - Mandals', () => {
    const state    = STATES[vuId % STATES.length];
    const district = DISTRICTS[vuId % DISTRICTS.length];
    const res = http.get(
      `${BASE_URL}/api/locations/mandals?state=${encodeURIComponent(state)}&district=${encodeURIComponent(district)}`,
      { tags: { endpoint: 'locations_mandals' } }
    );

    totalRequests.add(1);
    locResponseTime.add(res.timings.duration);

    const ok = check(res, {
      'Mandals: status is 200':         (r) => r.status === 200,
      'Mandals: responds in < 1000ms':  (r) => r.timings.duration < 1000,
      'Mandals: returns mandals array': (r) => {
        try { return Array.isArray(JSON.parse(r.body).mandals); } catch { return false; }
      },
    });
    errorRate.add(!ok);
  });

  sleep(0.3);
}

// ─── Lifecycle Hooks ──────────────────────────────────────────────────────────
export function setup() {
  console.log('╔══════════════════════════════════════════════════════════════╗');
  console.log('║      GrammApp — Baseline Load Test Starting                 ║');
  console.log('║  100 VUs  |  1 Minute Duration  |  FastAPI Backend          ║');
  console.log(`║  Target: ${BASE_URL.padEnd(51)}║`);
  console.log('╚══════════════════════════════════════════════════════════════╝');

  // Verify backend is reachable before starting
  const healthCheck = http.get(`${BASE_URL}/health`);
  if (healthCheck.status !== 200) {
    throw new Error(`❌ Backend unreachable at ${BASE_URL}/health (status: ${healthCheck.status}). Start backend first: cd backend && python main.py`);
  }
  console.log(`✅ Backend is reachable. Starting load test...`);
}

export function teardown(data) {
  console.log('\n╔══════════════════════════════════════════════════════════════╗');
  console.log('║      GrammApp — Baseline Load Test Complete                 ║');
  console.log('║  Check the report above for:                                ║');
  console.log('║  • Requests/sec (RPS)                                       ║');
  console.log('║  • Response Time (avg, min, max, p95, p99)                  ║');
  console.log('║  • Error Rate                                                ║');
  console.log('║  • Threshold Pass/Fail Results                              ║');
  console.log('╚══════════════════════════════════════════════════════════════╝');
}
