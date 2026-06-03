const test = require("node:test");
const assert = require("node:assert/strict");
const { buildPlan } = require("../src/planner/travelPlanGenerator");
const { buildDocument, defaultTravelUserDecisions } = require("../src/documents/planDocumentBuilder");
const { validateTravelUserDecisions, sumItineraryCost } = require("../src/documents/validateUserDecisions");
const { defaultTravelUserDecisions: seedDefault } = require("../src/documents/seedTravelItinerary");

const fullTravelAnswers = {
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
};

test("defaultTravelUserDecisions seeds itinerary rows", () => {
  const result = buildPlan(fullTravelAnswers);
  const decisions = seedDefault(fullTravelAnswers, result);
  assert.ok(decisions.itineraryRows.length >= 1);
  assert.ok(decisions.tripTitle.includes("계획표"));
});

test("validateTravelUserDecisions accepts complete decisions", () => {
  const result = buildPlan(fullTravelAnswers);
  const decisions = seedDefault(fullTravelAnswers, result);
  const validation = validateTravelUserDecisions(decisions);
  assert.equal(validation.ok, true);
});

test("buildTravelDocument html includes table headers", () => {
  const result = buildPlan(fullTravelAnswers);
  const decisions = seedDefault(fullTravelAnswers, result);
  const built = buildDocument({
    topic: "travel",
    answerMap: fullTravelAnswers,
    result,
    userDecisions: decisions,
    disclaimer: { text: "테스트 면책" },
  });
  assert.ok(built.html.includes("제주") || built.html.includes("계획표") || built.html.includes("<table"));
  assert.ok(built.html.includes("구분"));
  assert.ok(built.html.includes("예상비용"));
  assert.equal(built.document.templateId, "travel-doc.v1");
});

test("salary document renders with expense rows", () => {
  const { buildPlan } = require("../src/planner/salaryPlanBuilder");
  const { defaultSalaryUserDecisions } = require("../src/documents/seedSalaryDecisions");
  const answers = {
    sq1_income_band: "200_300",
    sq2_income_type: "employee",
    sq3_savings_goal: "mid",
    sq4_fixed_burden: "medium",
    sq5_debt: "none",
    sq6_goals: ["emergency"],
    sq7_emergency: "6m",
    sq8_housing: "rent",
    sq9_lifestyle: "balanced",
    sq10_review: "monthly",
    sq11_commitment: "1h",
  };
  const result = buildPlan(answers);
  const decisions = defaultSalaryUserDecisions(answers, result);
  const built = buildDocument({
    topic: "salary",
    answerMap: answers,
    result,
    userDecisions: decisions,
    disclaimer: { text: "면책" },
  });
  assert.equal(built.document.templateId, "salary-doc.v1");
  assert.ok(built.html.includes("월 소득"));
  assert.ok(built.html.includes("저축"));
});

test("future-goal stub document renders matrix", () => {
  const built = buildDocument({
    topic: "future-goal",
    answerMap: {},
    result: {},
    userDecisions: null,
    disclaimer: { text: "면책" },
  });
  assert.equal(built.document.templateId, "future-doc.v1");
  assert.ok(built.html.includes("24-30"));
  assert.ok(built.html.includes("예상 활동"));
});

test("sumItineraryCost totals row costs", () => {
  const sum = sumItineraryCost([
    { cost: 1000 },
    { cost: 2000 },
    { cost: "invalid" },
  ]);
  assert.equal(sum, 3000);
});
