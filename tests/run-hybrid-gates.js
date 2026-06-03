const assert = require("node:assert/strict");
const { validateTravelResult } = require("../src/ai/planner/validateTravelResult");

const BASE = process.env.GATE_BASE_URL || "http://127.0.0.1:4274/api/v1";
const answers = {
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

function budgetSum(split) {
  return split.transport + split.lodging + split.food + split.activity;
}

async function request(path, options = {}) {
  const response = await fetch(`${BASE}${path}`, options);
  const body = await response.json().catch(() => null);
  return { response, body };
}

function assertGeneration(result, label) {
  assert.ok(result.generation, `${label}: generation missing`);
  assert.ok(
    result.generation.mode === "hybrid" || result.generation.mode === "llm",
    `${label}: mode=${result.generation.mode}`,
  );
  assert.equal(
    result.generation.fallbackUsed,
    false,
    `${label}: fallbackUsed must be false (LLM path)`,
  );
  const latency = result.generation.latencyMs;
  if (typeof latency === "number") {
    assert.ok(latency >= 200, `${label}: latencyMs ${latency} too low for LLM`);
  }
}

async function gate4() {
  const started = Date.now();
  const { response, body } = await request("/plans/preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic: "travel", answers }),
  });
  const elapsed = Date.now() - started;
  assert.equal(response.status, 200, `preview status ${response.status}`);
  assert.ok(body.result.summary, "preview summary");
  assert.ok(body.result.checklist?.length >= 3, "checklist length");
  assert.ok(Math.abs(budgetSum(body.result.budgetSplit) - 100) <= 1, "budget sum");
  const validation = validateTravelResult(body.result);
  assert.equal(validation.ok, true, JSON.stringify(validation.errors));
  assertGeneration(body.result, "preview");
  return { gate: 4, elapsed, generation: body.result.generation };
}

async function gate5() {
  const login = await request("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: "ollama-gate-user", displayName: "Gate User" }),
  });
  assert.equal(login.response.status, 200);
  const token = login.body.accessToken;

  const create = await request("/plans", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      topic: "travel",
      title: "Hybrid Gate Plan",
      answers,
    }),
  });
  assert.equal(create.response.status, 201);
  const planId = create.body.planId;

  await request(`/plans/${planId}/checklist/chk_1`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ done: true }),
  });

  const regen = await request(`/plans/${planId}/regenerate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ preserveChecklistDone: true }),
  });
  assert.equal(regen.response.status, 200);
  assertGeneration(regen.body.result, "regenerate");
  const chk1 = regen.body.result.checklist.find((item) => item.id === "chk_1");
  assert.equal(chk1?.done, true, "preserveChecklistDone chk_1");
  return { gate: 5, generation: regen.body.result.generation, planId };
}

async function main() {
  const results = [];
  results.push(await gate4());
  results.push(await gate5());
  console.log(JSON.stringify({ ok: true, results }, null, 2));
}

main().catch((error) => {
  console.error(JSON.stringify({ ok: false, error: error.message }));
  process.exit(1);
});
