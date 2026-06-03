const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");

const TEST_PORT = Number(process.env.MORROWAY_TEST_PORT) || 4273;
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
      PLANNER_MODE: "rule",
      DATABASE_PATH: "d:/cursor/morroway/data/morroway.test.db",
    },
  });
  for (let i = 0; i < 40; i += 1) {
    try {
      const health = await request("/api/v1/meta/topics");
      if (health.response.ok) return;
    } catch (_error) {
      await wait(200);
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
  assert.equal(set.body.version, "travel.v3");
  assert.equal(set.body.questions.length, 11);
  const q2b = set.body.questions.find((q) => q.id === "q2b_destination_optional");
  assert.ok(q2b && q2b.type === "text_optional");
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

test("travel 미리보기 생성", async () => {
  const preview = await request("/api/v1/plans/preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic: "travel", answers: fullTravelAnswers }),
  });
  assert.equal(preview.response.status, 200);
  assert.equal(preview.body.topic, "travel");
  assert.equal(preview.body.questionSetVersion, "travel.v3");
  assert.ok(preview.body.result.summary);
  assert.ok(Array.isArray(preview.body.result.locationHints));
  assert.ok(preview.body.result.locationHints.length >= 2);
  assert.ok(preview.body.result.budgetGuide);
  assert.equal(preview.body.result.generation.mode, "rule");
});

test("travel v3 other 선택 시 text 필수", async () => {
  const bad = await request("/api/v1/plans/preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      topic: "travel",
      answers: { ...fullTravelAnswers, q4_budget: "other" },
    }),
  });
  assert.equal(bad.response.status, 400);
  assert.equal(bad.body.error.code, "VALIDATION_FAILED");
});

const fullSalaryAnswers = {
  sq1_income_band: "200_300",
  sq2_income_type: "employee",
  sq3_savings_goal: "mid",
  sq4_fixed_burden: "medium",
  sq5_debt: "none",
  sq6_goals: ["independence", "emergency"],
  sq7_emergency: "6m",
  sq8_housing: "rent",
  sq9_lifestyle: "balanced",
  sq10_review: "monthly",
  sq11_commitment: "1h",
};

const fullFutureAnswers = {
  fq1_life_stage: "late20",
  fq2_aspiration: "business",
  fq3_risk: "balanced",
  fq4_horizon: "10y",
  fq5_path: "cafe",
  fq6_health: "high",
  fq7_family: "partner",
  fq8_milestone: "first_save",
  fq9_commitment: "1h",
};

test("salary question set and preview", async () => {
  const set = await request("/api/v1/question-sets/salary");
  assert.equal(set.response.status, 200);
  assert.equal(set.body.version, "salary.v1");

  const preview = await request("/api/v1/plans/preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic: "salary", answers: fullSalaryAnswers }),
  });
  assert.equal(preview.response.status, 200);
  assert.ok(preview.body.suggestedUserDecisions.incomeTotal > 0);
});

test("future-goal question set and document preview", async () => {
  const preview = await request("/api/v1/plans/preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic: "future-goal", answers: fullFutureAnswers }),
  });
  assert.equal(preview.response.status, 200);
  const decisions = preview.body.suggestedUserDecisions;
  const doc = await request("/api/v1/plans/preview/document", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      topic: "future-goal",
      answers: fullFutureAnswers,
      result: preview.body.result,
      userDecisions: decisions,
    }),
  });
  assert.equal(doc.response.status, 200);
  assert.ok(doc.body.html.includes("24-30"));
});

test("travel document preview", async () => {
  const preview = await request("/api/v1/plans/preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic: "travel", answers: fullTravelAnswers }),
  });
  const decisions = preview.body.suggestedUserDecisions;
  assert.ok(decisions.itineraryRows.length >= 1);

  const doc = await request("/api/v1/plans/preview/document", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      topic: "travel",
      answers: fullTravelAnswers,
      result: preview.body.result,
      userDecisions: decisions,
    }),
  });
  assert.equal(doc.response.status, 200);
  assert.ok(doc.body.html.includes("<table"));
});

test("travel v3 q2b 선택 필드 허용", async () => {
  const preview = await request("/api/v1/plans/preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      topic: "travel",
      answers: { ...fullTravelAnswers, q2b_destination_optional: "부산 해운대" },
    }),
  });
  assert.equal(preview.response.status, 200);
  const firstHint = preview.body.result.locationHints[0];
  assert.ok(firstHint.regionLabel.includes("부산") || firstHint.tripFit.includes("부산"));
});

test("travel 플랜 재생성", async () => {
  const create = await request("/api/v1/plans", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      topic: "travel",
      title: "재생성 테스트",
      answers: fullTravelAnswers,
    }),
  });
  assert.equal(create.response.status, 201);

  const regen = await request(`/api/v1/plans/${create.body.planId}/regenerate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ preserveChecklistDone: true }),
  });
  assert.equal(regen.response.status, 200);
  assert.ok(regen.body.result.summary);
  assert.equal(regen.body.result.generation.mode, "rule");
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
