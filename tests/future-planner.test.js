const test = require("node:test");
const assert = require("node:assert/strict");
const { buildPlan, validateAnswers } = require("../src/planner/futureGoalPlanBuilder");
const { defaultFutureUserDecisions } = require("../src/documents/seedFutureDecisions");
const { validateFutureUserDecisions } = require("../src/documents/validateUserDecisions");

const fullAnswers = {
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

test("future validateAnswers passes full fixture", () => {
  assert.equal(validateAnswers(fullAnswers).length, 0);
});

test("future buildPlan includes scenarioHints", () => {
  const result = buildPlan(fullAnswers);
  assert.ok(Array.isArray(result.scenarioHints));
  assert.ok(result.scenarioHints.length >= 3);
});

test("future userDecisions seed validates", () => {
  const result = buildPlan(fullAnswers);
  const decisions = defaultFutureUserDecisions(fullAnswers, result);
  const v = validateFutureUserDecisions(decisions);
  assert.equal(v.ok, true);
  assert.ok(decisions.ageMatrix.activities["24-30"]);
});
