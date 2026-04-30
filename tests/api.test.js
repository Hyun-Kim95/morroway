const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");

const TEST_PORT = 4273;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;
let server;
let accessToken = "";
const fullTravelAnswers = {
  q1_goal: "efficiency",
  q2_tripType: "domestic",
  q3_duration: "3d2n",
  q4_budget: "under_30",
  q5_departure: "within_2w",
  q6_companion: "friends",
  q7_goalBranch: "eff_total",
  q8_constraints: ["avoid_crowd"],
  q9_blocker: "block_budget",
  q10_commitment: "commit_1h",
};

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function request(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, options);
  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json") ? await response.json() : null;
  return { response, body };
}

test.before(async () => {
  server = spawn("node", ["src/server.js"], {
    stdio: "ignore",
    env: {
      ...process.env,
      NODE_ENV: "test",
      PORT: String(TEST_PORT),
      JWT_SECRET: "test-jwt-secret",
      JWT_EXPIRES_IN: "3600",
      DATABASE_PATH: "d:/cursor/morroway/data/morroway.test.db",
    },
  });
  for (let i = 0; i < 20; i += 1) {
    try {
      const health = await request("/api/v1/meta/topics");
      if (health.response.ok) return;
    } catch (_error) {
      await wait(150);
    }
  }
  throw new Error("테스트용 서버 시작 실패");
});

test.after(() => {
  if (server && !server.killed) server.kill();
});

test("로그인 시 JWT 발급", async () => {
  const login = await request("/api/v1/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: "demo-user", displayName: "Demo User" }),
  });
  assert.equal(login.response.status, 200);
  assert.equal(login.body.tokenType, "Bearer");
  assert.ok(typeof login.body.accessToken === "string");
  accessToken = login.body.accessToken;
});

test("여행 질문셋 조회 가능", async () => {
  const set = await request("/api/v1/question-sets/travel");
  assert.equal(set.response.status, 200);
  assert.equal(set.body.version, "travel.v2");
  assert.equal(set.body.questions.length, 10);
});

test("비인증 저장 요청은 401", async () => {
  const { response, body } = await request("/api/v1/plans", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic: "travel", title: "T", answers: [] }),
  });
  assert.equal(response.status, 401);
  assert.equal(body.error.code, "UNAUTHORIZED");
});

test("플랜 생성 후 목록 조회 가능", async () => {
  const create = await request("/api/v1/plans", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      topic: "travel",
      title: "테스트 플랜",
      answers: fullTravelAnswers,
    }),
  });

  assert.equal(create.response.status, 201);
  assert.ok(create.body.planId.startsWith("pln_"));

  const list = await request("/api/v1/plans?limit=15", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  assert.equal(list.response.status, 200);
  assert.ok(Array.isArray(list.body.items));
  assert.ok(list.body.items.length >= 1);
});

test("공유 링크 생성 후 public 조회 가능", async () => {
  const detail = await request("/api/v1/plans?limit=1", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const planId = detail.body.items[0].planId;

  const shared = await request(`/api/v1/plans/${planId}/share`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ enabled: true }),
  });
  assert.equal(shared.response.status, 200);
  assert.ok(shared.body.shareId.startsWith("shr_"));

  const publicView = await request(`/api/v1/share/${shared.body.shareId}`);
  assert.equal(publicView.response.status, 200);
  assert.equal(publicView.body.readOnly, true);
});
