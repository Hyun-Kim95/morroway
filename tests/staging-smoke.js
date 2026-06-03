const path = require("node:path");
const { spawn } = require("node:child_process");

const PORT = Number(process.env.SMOKE_PORT || 4473);
const BASE_URL = `http://127.0.0.1:${PORT}`;

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function httpRequest(route, options = {}) {
  const response = await fetch(`${BASE_URL}${route}`, options);
  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json") ? await response.json() : null;
  return { response, body };
}

async function waitForServer(child) {
  for (let i = 0; i < 30; i += 1) {
    try {
      const health = await httpRequest("/api/v1/meta/topics");
      if (health.response.ok) return;
    } catch (_error) {
      await wait(200);
    }
  }
  throw new Error("smoke server did not become ready");
}

async function main() {
  const server = spawn("node", ["src/server.js"], {
    cwd: path.join(__dirname, ".."),
    stdio: "ignore",
    env: {
      ...process.env,
      NODE_ENV: "staging",
      PORT: String(PORT),
      JWT_SECRET: process.env.JWT_SECRET || "smoke-jwt-secret",
      JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "3600",
      PLANNER_MODE: process.env.PLANNER_MODE || "rule",
      DATABASE_PATH:
        process.env.DATABASE_PATH ||
        path.join(__dirname, "..", "data", `morroway.smoke.${PORT}.db`),
    },
  });

  try {
    await waitForServer(server);

    const login = await httpRequest("/api/v1/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "staging-user", displayName: "Staging User" }),
    });
    if (login.response.status !== 200) throw new Error("login failed");
    const token = login.body.accessToken;

    const create = await httpRequest("/api/v1/plans", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        topic: "travel",
        title: "Staging Smoke",
        answers: {
          q1_goal: "rest",
          q2_tripType: "domestic",
          q3_duration: "3d2n",
          q4_budget: "30_70",
          q5_departure: "within_1m",
          q6_companion: "couple",
          q7_goalBranch: "rest_stay",
          q8_constraints: ["avoid_early"],
          q9_blocker: "block_time",
          q10_commitment: "commit_1h",
        },
      }),
    });
    if (create.response.status !== 201) throw new Error("create failed");

    const preview = await httpRequest("/api/v1/plans/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic: "travel",
        answers: {
          q1_goal: "rest",
          q2_tripType: "domestic",
          q3_duration: "3d2n",
          q4_budget: "30_70",
          q5_departure: "within_1m",
          q6_companion: "couple",
          q7_goalBranch: "rest_stay",
          q8_constraints: ["avoid_early"],
          q9_blocker: "block_time",
          q10_commitment: "commit_1h",
        },
      }),
    });
    if (preview.response.status !== 200) throw new Error("preview failed");

    const share = await httpRequest(`/api/v1/plans/${create.body.planId}/share`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ enabled: true }),
    });
    if (share.response.status !== 200) throw new Error("share failed");

    const pub = await httpRequest(`/api/v1/share/${share.body.shareId}`);
    if (pub.response.status !== 200) throw new Error("public fetch failed");

    console.log(
      JSON.stringify({
        login: login.response.status,
        preview: preview.response.status,
        create: create.response.status,
        share: share.response.status,
        public: pub.response.status,
      }),
    );
  } finally {
    if (!server.killed) server.kill();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
