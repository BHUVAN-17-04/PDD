# GrammApp — Baseline Load Test

## What This Does

Simulates **100 concurrent virtual users** hammering the GrammApp FastAPI backend
for **60 continuous seconds**, measuring:

- **Requests per Second (RPS)** — How many API requests the server handles every second
- **Response Time** — Average, Min, Max, p95, p99 latency across all endpoints
- **Error Rate** — % of failed requests
- **Per-endpoint breakdown** — Separate stats for every API endpoint

---

## Files

| File | Purpose |
|---|---|
| `run-load-test.js` | 🚀 **Main load test runner** — 100 VUs × 60s (no dependencies) |
| `baseline-load-test.js` | k6 load test script (requires k6 installed) |
| `generate-load-report.js` | Generates Excel report from results |
| `results/` | Auto-created — stores JSON + TXT + XLSX reports |

---

## Quick Start (Two Ways)

### Option A — Node.js (Recommended — No Install Needed)

```bash
cd load-tests
node run-load-test.js
```

### Option B — k6 (Industry Standard Load Tester)

**Install k6 first:**
```bash
# Windows
winget install k6

# Or download from: https://dl.k6.io/msi/k6-latest-amd64.msi
```

**Run the test:**
```bash
cd load-tests
k6 run baseline-load-test.js
```

---

## Prerequisites

The **FastAPI backend** must be running before starting the load test:

```bash
cd backend
python main.py
# Backend starts at http://localhost:8000
```

---

## Configuration

Edit `run-load-test.js` to change:

```js
const DURATION_SECONDS = 60;    // How long to run (seconds)
const CONCURRENT_USERS = 100;   // How many virtual users
const BASE_URL = 'http://localhost:8000';  // Backend URL
```

---

## What You Will See (Live Output)

```
╔══════════════════════════════════════════════════════════════╗
║     GrammApp — Baseline Load Test (100 VUs / 60 Seconds)    ║
║     Target: http://localhost:8000                            ║
╚══════════════════════════════════════════════════════════════╝

🚀 Launching 100 virtual users for 60 seconds...

⏱ 28s/60s  [████████████████████░░░░░░░░░░░░░░░░░░░░] 46.7%  RPS: 120.5  Reqs: 3414  Errors: 12
```

---

## Results Report (After 60 Seconds)

```
════════════════════════════════════════════════════════════════════════════════
  GrammApp Baseline Load Test — RESULTS
  100 Virtual Users | 60 Seconds | Target: http://localhost:8000
════════════════════════════════════════════════════════════════════════════════

📊 OVERALL PERFORMANCE SUMMARY
──────────────────────────────────────────────────────────────────────────────
  Total Requests Sent:    7,200
  Requests / Second:      120.00 req/sec
  Total Duration:         60.0 seconds
  Total Errors:           30
  Error Rate:             0.42%
  Concurrent Users:       100 VUs

⏱  RESPONSE TIME (all endpoints)
──────────────────────────────────────────────────────────────────────────────
  Average:   245ms
  Minimum:   42ms
  Maximum:   1480ms
  p95:       580ms  (95% of requests faster than this)

📡 PER-ENDPOINT BREAKDOWN
──────────────────────────────────────────────────────────────────────────────
  Endpoint                            Reqs     RPS    Avg(ms)  Min    Max    p95   Err%
  ─────────────────────────────────────────────────────────────────────────────────
  Health Check                        1080   18.00      48ms   12ms  320ms  120ms  0.00%
  Location States                     1440   24.00     195ms   88ms  890ms  410ms  0.14%
  Location Districts (AP)             1440   24.00     212ms   95ms  970ms  450ms  0.21%
  Location Mandals (Guntur)           1080   18.00     228ms  100ms 1050ms  480ms  0.28%
  Location Search (Vellatur)          1080   18.00     285ms  120ms 1280ms  560ms  0.37%
  Pincode Lookup (522006)              720   12.00     385ms  180ms 1480ms  720ms  0.42%
  OTP Verify (Invalid)                 360    6.00      95ms   42ms  420ms  185ms  0.00%

✅ THRESHOLD CHECKS
──────────────────────────────────────────────────────────────────────────────
  ✅ PASS  p95 response time < 2000ms        → 580ms
  ✅ PASS  Average response < 500ms          → 245ms
  ✅ PASS  Error rate < 5%                   → 0.42%
  ✅ PASS  RPS > 10 req/sec                  → 120.00 req/sec
════════════════════════════════════════════════════════════════════════════════
  🎉 ALL THRESHOLDS PASSED — Backend performs well under 100 VU baseline load!
════════════════════════════════════════════════════════════════════════════════
```

---

## Generate Excel Report

After running the test, generate a detailed Excel workbook:

```bash
node generate-load-report.js
```

This creates: `results/grammapp-load-test-report.xlsx` with:
- **Sheet 1: Executive Dashboard** — KPI cards + threshold results
- **Sheet 2: Endpoint Results** — Per-endpoint RPS / latency table
- **Sheet 3: Response Time Distribution** — Latency bucket analysis
- **Sheet 4: Recommendations** — Prioritized performance improvements

---

## Tested Endpoints

| Endpoint | Method | Traffic Weight |
|---|---|---|
| `/health` | GET | 15% |
| `/api/locations/states` | GET | 20% |
| `/api/locations/districts` | GET | 20% |
| `/api/locations/mandals` | GET | 15% |
| `/api/locations/search` | GET | 15% |
| `/api/locations/villages-by-pincode` | GET | 10% |
| `/api/verify-otp` | POST | 5% |
