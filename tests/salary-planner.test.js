const test = require("node:test");
const assert = require("node:assert/strict");
const { buildPlan, validateAnswers } = require("../src/planner/salaryPlanBuilder");
const { defaultSalaryUserDecisions } = require("../src/documents/seedSalaryDecisions");
const { validateSalaryUserDecisions } = require("../src/documents/validateUserDecisions");

const fullAnswers = {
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

test("salary validateAnswers passes full fixture", () => {
  assert.equal(validateAnswers(fullAnswers).length, 0);
});

test("salary buildPlan includes incomeGuide", () => {
  const result = buildPlan(fullAnswers);
  assert.ok(result.incomeGuide);
  assert.equal(result.incomeGuide.incomeTotal, 250);
  assert.ok(result.summary.includes("250"));
});

test("salary userDecisions seed validates", () => {
  const result = buildPlan(fullAnswers);
  const decisions = defaultSalaryUserDecisions(fullAnswers, result);
  const v = validateSalaryUserDecisions(decisions);
  assert.equal(v.ok, true);
  assert.equal(decisions.incomeTotal, 250);
});
