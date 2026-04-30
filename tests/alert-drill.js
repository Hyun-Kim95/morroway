const { spawn } = require("node:child_process");

const PORT = Number(process.env.ALERT_DRILL_PORT || 4673);
const BASE_URL = `http://127.0.0.1:${PORT}`;

const THRESHOLDS = {
  warnLatencyMs: 400,
  criticalLatencyMs: 800,
  warnErrorRate: 0.01,
  criticalErrorRate: 0.02,
  warnAuthFailures: 20,
  criticalAuthFailures: 50,
};

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runAuthFailureDrill() {
  const total = 60;
  await Promise.all(
    Array.from({ length: total }, () =>
      fetch(`${BASE_URL}/api/v1/plans?limit=1`, {
        headers: { Authorization: "Bearer invalid-token" },
      }).catch(() => null),
    ),
  );
}

function getSeverity(metrics) {
  if (
    metrics.p95LatencyMs > THRESHOLDS.criticalLatencyMs ||
    metrics.errorRate > THRESHOLDS.criticalErrorRate ||
    metrics.authFailures >= THRESHOLDS.criticalAuthFailures
  ) {
    return "critical";
  }
  if (
    metrics.p95LatencyMs > THRESHOLDS.warnLatencyMs ||
    metrics.errorRate > THRESHOLDS.warnErrorRate ||
    metrics.authFailures >= THRESHOLDS.warnAuthFailures
  ) {
    return "warning";
  }
  return "ok";
}

async function main() {
  const server = spawn("node", ["src/server.js"], {
    stdio: "ignore",
    env: {
      ...process.env,
      NODE_ENV: "staging",
      PORT: String(PORT),
      JWT_SECRET: process.env.JWT_SECRET || "alert-drill-secret",
      DATABASE_PATH: process.env.DATABASE_PATH || "d:/cursor/morroway/data/morroway.alertdrill.db",
    },
  });
  try {
    await wait(900);
    await runAuthFailureDrill();
    await wait(200);
    const metricsRes = await fetch(`${BASE_URL}/internal/metrics`);
    const metrics = await metricsRes.json();
    const severity = getSeverity(metrics);
    const report = {
      severity,
      authFailures: metrics.authFailures,
      errorRate: metrics.errorRate,
      p95LatencyMs: metrics.p95LatencyMs,
      threshold: THRESHOLDS,
    };
    console.log(JSON.stringify(report));
    if (severity === "ok") {
      throw new Error("alert drill did not trigger warning/critical");
    }
  } finally {
    if (!server.killed) server.kill();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
