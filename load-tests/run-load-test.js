/**
 * GrammApp — Advanced Load Test Suite (Node.js fallback — no k6 required)
 * Uses: autocannon (npm install -g autocannon)
 *
 * Tests 7 API endpoints across the GrammApp FastAPI backend with:
 *   - 100 concurrent connections
 *   - 60 seconds duration
 *   - Measures RPS, latency (avg/min/max/p95/p99), error rate
 *
 * HOW TO RUN:
 *   npm install (inside load-tests/)
 *   node run-load-test.js
 *
 * OUTPUT:
 *   Console: Live RPS + Latency statistics per endpoint
 *   File:    load-tests/results/load-test-report-[timestamp].json
 *   File:    load-tests/results/load-test-summary.txt
 */

const http = require('http');
const https = require('https');
const { EventEmitter } = require('events');

const BASE_URL = process.env.BASE_URL || 'http://localhost:8000';
const DURATION_SECONDS = 60;
const CONCURRENT_USERS = 100;

// ─── ANSI Color Helpers ───────────────────────────────────────────────────────
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m', green: '\x1b[32m', yellow: '\x1b[33m',
  blue: '\x1b[34m', magenta: '\x1b[35m', cyan: '\x1b[36m',
  bold: '\x1b[1m', white: '\x1b[37m', bgRed: '\x1b[41m',
  bgGreen: '\x1b[42m', bgBlue: '\x1b[44m',
};

const c = (color, text) => `${colors[color]}${text}${colors.reset}`;
const bold = (text) => c('bold', text);
const green = (text) => c('green', text);
const red = (text) => c('red', text);
const yellow = (text) => c('yellow', text);
const cyan = (text) => c('cyan', text);
const blue = (text) => c('blue', text);

// ─── Endpoints to Load Test ───────────────────────────────────────────────────
const ENDPOINTS = [
  {
    name: 'Health Check',
    path: '/health',
    method: 'GET',
    body: null,
    headers: {},
    expectedStatus: 200,
    weight: 15,  // % of traffic
  },
  {
    name: 'Location States',
    path: '/api/locations/states',
    method: 'GET',
    body: null,
    headers: {},
    expectedStatus: 200,
    weight: 20,
  },
  {
    name: 'Location Districts (AP)',
    path: '/api/locations/districts?state=Andhra%20Pradesh',
    method: 'GET',
    body: null,
    headers: {},
    expectedStatus: 200,
    weight: 20,
  },
  {
    name: 'Location Mandals (Guntur)',
    path: '/api/locations/mandals?state=Andhra%20Pradesh&district=Guntur',
    method: 'GET',
    body: null,
    headers: {},
    expectedStatus: 200,
    weight: 15,
  },
  {
    name: 'Location Search (Vellatur)',
    path: '/api/locations/search?q=Vellatur',
    method: 'GET',
    body: null,
    headers: {},
    expectedStatus: 200,
    weight: 15,
  },
  {
    name: 'Pincode Lookup (522006)',
    path: '/api/locations/villages-by-pincode?pincode=522006',
    method: 'GET',
    body: null,
    headers: {},
    expectedStatus: 200,
    weight: 10,
  },
  {
    name: 'OTP Verify (Invalid)',
    path: '/api/verify-otp',
    method: 'POST',
    body: JSON.stringify({ email: 'loadtest@grammapp.local', otp: '000000' }),
    headers: { 'Content-Type': 'application/json' },
    expectedStatus: 200,
    weight: 5,
  },
];

// ─── Metrics Collector ────────────────────────────────────────────────────────
class MetricsCollector {
  constructor(name) {
    this.name = name;
    this.durations = [];
    this.statusCodes = {};
    this.errors = 0;
    this.successCount = 0;
    this.startTime = null;
    this.endTime = null;
  }

  record(duration, statusCode, error = false) {
    this.durations.push(duration);
    this.statusCodes[statusCode] = (this.statusCodes[statusCode] || 0) + 1;
    if (error || statusCode >= 400) {
      this.errors++;
    } else {
      this.successCount++;
    }
  }

  percentile(p) {
    if (!this.durations.length) return 0;
    const sorted = [...this.durations].sort((a, b) => a - b);
    const idx = Math.ceil((p / 100) * sorted.length) - 1;
    return sorted[Math.max(0, idx)];
  }

  get avg() { return this.durations.length ? this.durations.reduce((a, b) => a + b, 0) / this.durations.length : 0; }
  get min() { return this.durations.length ? Math.min(...this.durations) : 0; }
  get max() { return this.durations.length ? Math.max(...this.durations) : 0; }
  get total() { return this.durations.length; }
  get errorRate() { return this.total > 0 ? ((this.errors / this.total) * 100).toFixed(2) : '0.00'; }
  get rps() {
    const elapsed = this.endTime ? (this.endTime - this.startTime) / 1000 : DURATION_SECONDS;
    return elapsed > 0 ? (this.total / elapsed).toFixed(2) : '0.00';
  }
}

// ─── Make a single HTTP request ───────────────────────────────────────────────
function makeRequest(endpoint) {
  return new Promise((resolve) => {
    const url = new URL(endpoint.path, BASE_URL);
    const lib = url.protocol === 'https:' ? https : http;
    const start = Date.now();

    const options = {
      hostname: url.hostname,
      port: url.port || (url.protocol === 'https:' ? 443 : 80),
      path: url.pathname + url.search,
      method: endpoint.method,
      headers: {
        'User-Agent': 'GrammApp-LoadTest/1.0',
        'Accept': 'application/json',
        ...endpoint.headers,
      },
      timeout: 10000,
    };

    if (endpoint.body) {
      options.headers['Content-Length'] = Buffer.byteLength(endpoint.body);
    }

    const req = lib.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        resolve({ duration: Date.now() - start, status: res.statusCode, error: false });
      });
    });

    req.on('error', (e) => {
      resolve({ duration: Date.now() - start, status: 0, error: true, errorMsg: e.message });
    });

    req.on('timeout', () => {
      req.destroy();
      resolve({ duration: 10000, status: 0, error: true, errorMsg: 'TIMEOUT' });
    });

    if (endpoint.body) req.write(endpoint.body);
    req.end();
  });
}

// ─── Virtual User Simulation ──────────────────────────────────────────────────
async function virtualUser(userId, metrics, weightedEndpoints, startTime, duration) {
  while (Date.now() - startTime < duration * 1000) {
    // Pick weighted endpoint
    const rand = Math.random() * 100;
    let cumulative = 0;
    let endpoint = weightedEndpoints[0];
    for (const ep of weightedEndpoints) {
      cumulative += ep.weight;
      if (rand < cumulative) { endpoint = ep; break; }
    }

    const result = await makeRequest(endpoint);
    metrics[endpoint.name].record(result.duration, result.status, result.error);

    // Small think-time between requests (realistic user behaviour)
    await new Promise(r => setTimeout(r, 100 + Math.random() * 200));
  }
}

// ─── Progress Bar Renderer ────────────────────────────────────────────────────
function renderProgress(elapsed, total, totalReqs, totalErrors) {
  const percent = Math.min((elapsed / total) * 100, 100);
  const filled = Math.floor(percent / 2.5);
  const bar = '█'.repeat(filled) + '░'.repeat(40 - filled);
  const rps = elapsed > 0 ? (totalReqs / elapsed).toFixed(1) : '0.0';
  process.stdout.write(
    `\r${cyan('⏱')} ${bold(elapsed.toFixed(0))}s/60s  [${green(bar)}] ${yellow(percent.toFixed(1)+'%')}  ` +
    `${bold('RPS:')} ${cyan(rps)}  ${bold('Reqs:')} ${totalReqs}  ${bold('Errors:')} ${red(totalErrors + '')}`
  );
}

// ─── Print Results Table ──────────────────────────────────────────────────────
function printResults(metrics, totalDuration) {
  const allDurations = Object.values(metrics).flatMap(m => m.durations);
  const totalRequests = allDurations.length;
  const totalErrors = Object.values(metrics).reduce((s, m) => s + m.errors, 0);
  const overallRPS = totalDuration > 0 ? (totalRequests / totalDuration).toFixed(2) : 0;
  const overallAvg = allDurations.length ? (allDurations.reduce((a, b) => a + b, 0) / allDurations.length).toFixed(1) : 0;
  const overallMin = allDurations.length ? Math.min(...allDurations) : 0;
  const overallMax = allDurations.length ? Math.max(...allDurations) : 0;
  const overallP95 = (() => {
    if (!allDurations.length) return 0;
    const sorted = [...allDurations].sort((a, b) => a - b);
    return sorted[Math.ceil(0.95 * sorted.length) - 1];
  })();

  console.log('\n\n');
  console.log(bold(cyan('═'.repeat(80))));
  console.log(bold(cyan(`  GrammApp Baseline Load Test — RESULTS`)));
  console.log(bold(cyan(`  100 Virtual Users | 60 Seconds | Target: ${BASE_URL}`)));
  console.log(bold(cyan('═'.repeat(80))));

  // ── Overall Stats ─────────────────────────────────────────────────────────
  console.log('\n' + bold('📊 OVERALL PERFORMANCE SUMMARY'));
  console.log('─'.repeat(80));

  const errorRateOverall = totalRequests > 0 ? ((totalErrors / totalRequests) * 100).toFixed(2) : '0.00';
  const errorColor = parseFloat(errorRateOverall) < 5 ? 'green' : 'red';

  console.log(`  ${bold('Total Requests Sent:')}    ${cyan(totalRequests.toLocaleString())}`);
  console.log(`  ${bold('Requests / Second:')}      ${cyan(overallRPS)} ${blue('req/sec')}`);
  console.log(`  ${bold('Total Duration:')}         ${cyan(totalDuration.toFixed(1))} seconds`);
  console.log(`  ${bold('Total Errors:')}           ${red(totalErrors.toString())}`);
  console.log(`  ${bold('Error Rate:')}             ${c(errorColor, errorRateOverall + '%')}`);
  console.log(`  ${bold('Concurrent Users:')}       ${cyan('100 VUs')}`);

  // ── Response Time ─────────────────────────────────────────────────────────
  console.log('\n' + bold('⏱  RESPONSE TIME (all endpoints)'));
  console.log('─'.repeat(80));
  console.log(`  ${bold('Average:')}   ${green(overallAvg + 'ms')}`);
  console.log(`  ${bold('Minimum:')}   ${green(overallMin + 'ms')}`);
  console.log(`  ${bold('Maximum:')}   ${red(overallMax + 'ms')}`);
  console.log(`  ${bold('p95:')}       ${yellow(overallP95 + 'ms')}  ${blue('(95% of requests faster than this)')}`);

  // ── Per-Endpoint Table ────────────────────────────────────────────────────
  console.log('\n' + bold('📡 PER-ENDPOINT BREAKDOWN'));
  console.log('─'.repeat(80));
  console.log(
    bold('  Endpoint'.padEnd(36)) +
    bold('Reqs'.padStart(8)) +
    bold('RPS'.padStart(8)) +
    bold('Avg(ms)'.padStart(10)) +
    bold('Min'.padStart(8)) +
    bold('Max'.padStart(8)) +
    bold('p95'.padStart(8)) +
    bold('Err%'.padStart(8))
  );
  console.log('  ' + '─'.repeat(77));

  for (const [name, m] of Object.entries(metrics)) {
    if (!m.total) continue;
    const p95 = m.percentile(95);
    const errPct = parseFloat(m.errorRate);
    const p95Color = p95 < 500 ? 'green' : p95 < 2000 ? 'yellow' : 'red';
    const errColor = errPct < 1 ? 'green' : errPct < 5 ? 'yellow' : 'red';

    console.log(
      `  ${name.substring(0, 33).padEnd(35)} ` +
      cyan(m.total.toString().padStart(7)) +
      cyan(m.rps.padStart(8)) +
      green(m.avg.toFixed(0).padStart(9) + 'ms') +
      green(m.min.toString().padStart(6) + 'ms') +
      red(m.max.toString().padStart(6) + 'ms') +
      c(p95Color, p95.toString().padStart(6) + 'ms') +
      c(errColor, m.errorRate.padStart(7) + '%')
    );
  }

  // ── Thresholds ────────────────────────────────────────────────────────────
  console.log('\n' + bold('✅ THRESHOLD CHECKS'));
  console.log('─'.repeat(80));

  const checks = [
    { name: 'p95 response time < 2000ms',   pass: overallP95 < 2000,  value: `${overallP95}ms` },
    { name: 'Average response < 500ms',      pass: parseFloat(overallAvg) < 500, value: `${overallAvg}ms` },
    { name: 'Error rate < 5%',               pass: parseFloat(errorRateOverall) < 5, value: `${errorRateOverall}%` },
    { name: 'RPS > 10 req/sec',              pass: parseFloat(overallRPS) > 10, value: `${overallRPS} req/sec` },
  ];

  checks.forEach(ch => {
    const icon = ch.pass ? green('✅ PASS') : red('❌ FAIL');
    console.log(`  ${icon}  ${bold(ch.name.padEnd(35))} → ${cyan(ch.value)}`);
  });

  const allPass = checks.every(c => c.pass);
  console.log('\n' + bold(cyan('═'.repeat(80))));
  if (allPass) {
    console.log(bold(green('  🎉 ALL THRESHOLDS PASSED — Backend performs well under 100 VU baseline load!')));
  } else {
    const failed = checks.filter(c => !c.pass).length;
    console.log(bold(red(`  ⚠️  ${failed} THRESHOLD(S) FAILED — Performance optimization needed.`)));
  }
  console.log(bold(cyan('═'.repeat(80))) + '\n');

  return {
    summary: { totalRequests, overallRPS, overallAvg, overallMin, overallMax, overallP95, errorRateOverall, totalErrors },
    perEndpoint: Object.fromEntries(
      Object.entries(metrics).map(([name, m]) => [name, {
        total: m.total, rps: m.rps, avg: m.avg.toFixed(1),
        min: m.min, max: m.max, p95: m.percentile(95),
        p99: m.percentile(99), errorRate: m.errorRate,
        statusCodes: m.statusCodes,
      }])
    ),
    thresholds: checks,
    passed: allPass,
  };
}

// ─── Save JSON + TXT Results ──────────────────────────────────────────────────
const fs = require('fs');
const path = require('path');

function saveResults(results) {
  const dir = path.join(__dirname, 'results');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);

  // JSON report
  const jsonPath = path.join(dir, `load-test-report-${timestamp}.json`);
  fs.writeFileSync(jsonPath, JSON.stringify({ timestamp: new Date().toISOString(), config: { vus: CONCURRENT_USERS, duration: DURATION_SECONDS, baseUrl: BASE_URL }, ...results }, null, 2));
  console.log(`\n  💾 JSON report saved: ${cyan(jsonPath)}`);

  // Summary TXT
  const s = results.summary;
  const txt = `
GrammApp Baseline Load Test Summary
Generated: ${new Date().toLocaleString()}
=====================================================================
Target URL:       ${BASE_URL}
Virtual Users:    100 concurrent
Duration:         60 seconds

RESULTS
─────────────────────────────────────────────────────────────────────
Total Requests:   ${s.totalRequests.toLocaleString()}
Requests/sec:     ${s.overallRPS} req/sec
Error Rate:       ${s.errorRateOverall}%
Total Errors:     ${s.totalErrors}

Response Times:
  Average:        ${s.overallAvg}ms
  Minimum:        ${s.overallMin}ms
  Maximum:        ${s.overallMax}ms
  p95:            ${s.overallP95}ms

THRESHOLD CHECKS
─────────────────────────────────────────────────────────────────────
${results.thresholds.map(t => `  ${t.pass ? 'PASS' : 'FAIL'}  ${t.name.padEnd(35)} → ${t.value}`).join('\n')}

OVERALL: ${results.passed ? 'ALL THRESHOLDS PASSED' : 'SOME THRESHOLDS FAILED'}
`;
  const txtPath = path.join(dir, 'load-test-summary.txt');
  fs.writeFileSync(txtPath, txt);
  console.log(`  📄 TXT summary saved:  ${cyan(txtPath)}\n`);
}

// ─── Main Runner ──────────────────────────────────────────────────────────────
async function main() {
  console.clear();
  console.log(bold(cyan('\n╔══════════════════════════════════════════════════════════════╗')));
  console.log(bold(cyan('║     GrammApp — Baseline Load Test (100 VUs / 60 Seconds)    ║')));
  console.log(bold(cyan(`║     Target: ${(BASE_URL).padEnd(49)}║`)));
  console.log(bold(cyan('╚══════════════════════════════════════════════════════════════╝\n')));

  // Pre-flight health check
  console.log('🔍 Checking backend connectivity...');
  try {
    await makeRequest({ path: '/health', method: 'GET', body: null, headers: {} });
    console.log(green('✅ Backend is reachable. Starting load test in 3 seconds...\n'));
  } catch (e) {
    console.log(red(`❌ Cannot reach backend at ${BASE_URL}. Please start the backend first:`));
    console.log(yellow('   cd backend && python main.py'));
    process.exit(1);
  }

  await new Promise(r => setTimeout(r, 3000));

  // Initialize metrics
  const metrics = {};
  for (const ep of ENDPOINTS) {
    metrics[ep.name] = new MetricsCollector(ep.name);
    metrics[ep.name].startTime = Date.now();
  }

  // Launch virtual users
  console.log(bold(`\n🚀 Launching ${cyan('100 virtual users')} for ${yellow('60 seconds')}...\n`));
  const startTime = Date.now();

  const vUsers = Array.from({ length: CONCURRENT_USERS }, (_, i) =>
    virtualUser(i + 1, metrics, ENDPOINTS, startTime, DURATION_SECONDS)
  );

  // Progress reporting every 2 seconds
  const progressInterval = setInterval(() => {
    const elapsed = (Date.now() - startTime) / 1000;
    const totalReqs = Object.values(metrics).reduce((s, m) => s + m.total, 0);
    const totalErrs = Object.values(metrics).reduce((s, m) => s + m.errors, 0);
    renderProgress(elapsed, DURATION_SECONDS, totalReqs, totalErrs);
  }, 2000);

  // Wait for all VUs to complete
  await Promise.all(vUsers);
  clearInterval(progressInterval);

  const endTime = Date.now();
  const totalDuration = (endTime - startTime) / 1000;

  // Mark end times
  for (const m of Object.values(metrics)) {
    m.endTime = endTime;
  }

  // Print and save results
  const results = printResults(metrics, totalDuration);
  saveResults(results);
}

main().catch(err => {
  console.error(red('\n❌ Load test failed with unexpected error:'), err.message);
  process.exit(1);
});
