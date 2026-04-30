const { spawn } = require("node:child_process");
const { performance } = require("node:perf_hooks");

const PORT = Number(process.env.LOADTEST_PORT || 4573);
const BASE_URL = `http://127.0.0.1:${PORT}`;

const SLO = {
  p95Ms: Number(process.env.LOADTEST_SLO_P95_MS || 800),
  errorRate: Number(process.env.LOADTEST_SLO_ERROR_RATE || 0.02),
  minRps: Number(process.env.LOADTEST_SLO_MIN_RPS || 8),
};

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function request(path, options = {}) {
  const start = performance.now();
  try {
    const response = await fetch(`${BASE_URL}${path}`, options);
    const elapsedMs = performance.now() - start;
    return { ok: response.ok, status: response.status, elapsedMs };
  } catch (_error) {
    return { ok: false, status: 0, elapsedMs: performance.now() - start };
  }
}

function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[index];
}

async function loginToken() {
  const response = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: "load-user", displayName: "Load User" }),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error("login failed for load test");
  return payload.accessToken;
}

async function runScenario() {
  const token = await loginToken();
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
  const answers = {
    q1_goal: "rest",
    q2_tripType: "domestic",
    q3_duration: "3d2n",
    q4_budget: "30_70",
    q5_departure: "within_1m",
    q6_companion: "couple",
    q7_goalBranch: "rest_slow",
    q8_constraints: ["avoid_early"],
    q9_blocker: "block_time",
    q10_commitment: "commit_1h",
  };

  const metrics = [];
  const runStart = performance.now();
  const concurrency = Number(process.env.LOADTEST_CONCURRENCY || 5);
  const perWorker = Number(process.env.LOADTEST_ITERATIONS || 8);

  async function worker() {
    for (let i = 0; i < perWorker; i += 1) {
      const create = await request("/api/v1/plans", {
        method: "POST",
        headers,
        body: JSON.stringify({
          topic: "travel",
          title: `Load ${Date.now()}_${i}`,
          answers,
        }),
      });
      metrics.push({ route: "create_plan", ...create });
      if (!create.ok) continue;

      const list = await request("/api/v1/plans?limit=1", { headers });
      metrics.push({ route: "list_plan", ...list });
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  const runSeconds = (performance.now() - runStart) / 1000;
  const total = metrics.length;
  const failed = metrics.filter((m) => !m.ok).length;
  const durations = metrics.map((m) => m.elapsedMs);
  const p95 = percentile(durations, 95);
  const p99 = percentile(durations, 99);
  const rps = total / runSeconds;
  const errorRate = total === 0 ? 1 : failed / total;

  const report = {
    requests: total,
    failed,
    errorRate,
    rps,
    p95Ms: Number(p95.toFixed(2)),
    p99Ms: Number(p99.toFixed(2)),
    slo: SLO,
    pass: p95 <= SLO.p95Ms && errorRate <= SLO.errorRate && rps >= SLO.minRps,
  };
  console.log(JSON.stringify(report));

  if (!report.pass) {
    throw new Error("loadtest slo failed");
  }
}

async function main() {
  const server = spawn("node", ["src/server.js"], {
    stdio: "ignore",
    env: {
      ...process.env,
      NODE_ENV: "staging",
      PORT: String(PORT),
      JWT_SECRET: process.env.JWT_SECRET || "load-jwt-secret",
      JWT_EXPIRES_IN: "3600",
      DATABASE_PATH: process.env.DATABASE_PATH || "d:/cursor/morroway/data/morroway.load.db",
    },
  });

  try {
    await wait(900);
    await runScenario();
  } finally {
    if (!server.killed) server.kill();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
