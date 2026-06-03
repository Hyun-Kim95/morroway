const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

const { loadConfig } = require("../src/config");
const { createPlanService } = require("../src/planner/planService");
const { validateTravelResult } = require("../src/ai/planner/validateTravelResult");
const { normalizeTravelResult } = require("../src/ai/planner/normalizeTravelResult");
const { buildPlan, validateAnswers } = require("../src/planner/travelPlanGenerator");
const { buildPlanV3 } = require("../src/planner/travelV3PlanBuilder");

const validLlmJson = JSON.parse(
  fs.readFileSync(path.join(__dirname, "fixtures", "travel-plan-result.valid.json"), "utf8"),
);
const validV3Json = JSON.parse(
  fs.readFileSync(path.join(__dirname, "fixtures", "travel-plan-result.v3.valid.json"), "utf8"),
);
const goldenCases = JSON.parse(
  fs.readFileSync(path.join(__dirname, "fixtures", "travel-answers.golden.json"), "utf8"),
);
const goldenV3Cases = JSON.parse(
  fs.readFileSync(path.join(__dirname, "fixtures", "travel-answers.v3.golden.json"), "utf8"),
);

const fullTravelAnswers = goldenCases[0].answers;

function budgetSum(split) {
  return split.transport + split.lodging + split.food + split.activity;
}

function makeConfig(overrides = {}) {
  const base = loadConfig();
  return {
    ...base,
    ai: { ...base.ai, ...overrides },
  };
}

function mockFetchSuccess() {
  return async function mockFetch() {
    return {
      ok: true,
      async json() {
        return {
          choices: [{ message: { content: JSON.stringify(validLlmJson) } }],
        };
      },
    };
  };
}

function mockFetchFail() {
  return async function mockFetch() {
    throw new Error("LLM unavailable");
  };
}

function createMockLlmClient(fetchImpl) {
  const { createLlmClient } = require("../src/ai/client/llmClient");
  return createLlmClient({
    baseUrl: "http://mock.local/v1",
    model: "mock-model",
    provider: "mock",
    timeoutMs: 5000,
    fetchImpl,
  });
}

test("validateTravelResult accepts valid v2 fixture", () => {
  const validation = validateTravelResult(validLlmJson, { schemaVersion: "v2" });
  assert.equal(validation.ok, true);
});

test("validateTravelResult accepts valid v3 fixture", () => {
  const validation = validateTravelResult(validV3Json, { schemaVersion: "v3" });
  assert.equal(validation.ok, true);
});

test("buildPlanV3 golden includes locationHints and budgetGuide", () => {
  const result = buildPlanV3(goldenV3Cases[0].answers);
  const validation = validateTravelResult(result, { schemaVersion: "v3" });
  assert.equal(validation.ok, true, JSON.stringify(validation.errors));
  assert.ok(result.locationHints[0].regionLabel.includes("제주"));
  assert.equal(result.budgetGuide.items.length, 4);
});

test("validateAnswers requires other text", () => {
  const missing = validateAnswers({
    ...fullTravelAnswers,
    q4_budget: "other",
  });
  assert.ok(missing.includes("q4_budget_text"));
});

test("validateAnswers allows empty q2b", () => {
  const missing = validateAnswers(fullTravelAnswers);
  assert.ok(!missing.includes("q2b_destination_optional"));
});

test("normalizeTravelResult fixes common LLM shape mistakes", () => {
  const malformed = {
    summary: "저예산/효율 국내 2박 3일",
    whyThisPlan: ["전체 균형 절감"],
    plan7d: "2박 3일",
    plan30d: "",
    checklist: [{ id: "chk_1", label: "출발 preparation", done: false, sortOrder: 1 }],
    budgetSplit: { transport: 20, lodging: 10, food: 0, activity: 0 },
    firstActionToday: "출발 preparation",
    confidence: 85,
    followupNeeded: false,
    followups: [],
  };
  const normalized = normalizeTravelResult(malformed, fullTravelAnswers);
  const validation = validateTravelResult(normalized, { schemaVersion: "v3" });
  assert.equal(validation.ok, true, JSON.stringify(validation.errors));
  assert.ok(Array.isArray(normalized.locationHints) && normalized.locationHints.length >= 2);
  assert.ok(Array.isArray(normalized.plan7d));
  assert.ok(normalized.checklist.length >= 3);
  assert.ok(Math.abs(budgetSum(normalized.budgetSplit) - 100) <= 1);
});

test("rule mode returns generation meta without fallback", async () => {
  process.env.PLANNER_MODE = "rule";
  const service = createPlanService({ config: makeConfig({ plannerMode: "rule" }) });
  const { result } = await service.generateTravelPlan({
    answerMap: fullTravelAnswers,
    mode: "rule",
    requestId: "req_test_rule",
  });
  assert.ok(result.summary);
  assert.equal(result.generation.mode, "rule");
  assert.equal(result.generation.fallbackUsed, false);
  const validation = validateTravelResult(result, { schemaVersion: "v3" });
  assert.equal(validation.ok, true);
});

test("mock LLM success returns llm generation without fallback", async () => {
  const service = createPlanService({
    config: makeConfig({ plannerMode: "llm" }),
    llmClient: createMockLlmClient(mockFetchSuccess()),
  });
  const { result } = await service.generateTravelPlan({
    answerMap: fullTravelAnswers,
    mode: "llm",
    requestId: "req_test_llm_ok",
  });
  assert.equal(result.generation.fallbackUsed, false);
  assert.equal(result.generation.mode, "llm");
  assert.equal(result.summary, validLlmJson.summary);
});

test("mock LLM failure falls back to rule plan", async () => {
  const service = createPlanService({
    config: makeConfig({ plannerMode: "hybrid" }),
    llmClient: createMockLlmClient(mockFetchFail()),
  });
  const { result } = await service.generateTravelPlan({
    answerMap: fullTravelAnswers,
    mode: "hybrid",
    requestId: "req_test_fallback",
  });
  assert.equal(result.generation.fallbackUsed, true);
  const ruleBaseline = buildPlan(fullTravelAnswers);
  assert.equal(result.summary, ruleBaseline.summary);
});

test("golden v3 answer sets produce valid rule plans", async () => {
  const service = createPlanService({ config: makeConfig({ plannerMode: "rule" }) });
  for (const item of goldenV3Cases) {
    const { result } = await service.generateTravelPlan({
      answerMap: item.answers,
      mode: "rule",
      requestId: `req_golden_v3_${item.name}`,
    });
    const validation = validateTravelResult(result, { schemaVersion: "v3" });
    assert.equal(validation.ok, true, item.name);
    assert.ok(result.blockerFocus && result.blockerFocus.priorities.length >= 2);
  }
});

test("golden answer sets produce valid rule plans", async () => {
  const service = createPlanService({ config: makeConfig({ plannerMode: "rule" }) });
  for (const item of goldenCases) {
    const { result } = await service.generateTravelPlan({
      answerMap: item.answers,
      mode: "rule",
      requestId: `req_golden_${item.name}`,
    });
    const validation = validateTravelResult(result, { schemaVersion: "v3" });
    assert.equal(validation.ok, true, item.name);
    assert.ok(result.checklist.length >= 3);
    assert.ok(Math.abs(budgetSum(result.budgetSplit) - 100) <= 1);
  }
});

test("mergeChecklistDone preserves completed items", () => {
  const service = createPlanService({ config: makeConfig() });
  const merged = service.mergeChecklistDone(
    [
      { id: "chk_1", label: "A", done: true, sortOrder: 1 },
      { id: "chk_2", label: "B", done: false, sortOrder: 2 },
    ],
    [
      { id: "chk_1", label: "A new", done: false, sortOrder: 1 },
      { id: "chk_2", label: "B", done: false, sortOrder: 2 },
      { id: "chk_3", label: "C", done: false, sortOrder: 3 },
    ],
  );
  assert.equal(merged[0].done, true);
  assert.equal(merged[1].done, false);
});
