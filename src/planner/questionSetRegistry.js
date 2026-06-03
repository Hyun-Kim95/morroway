const travelSet = require("../question-sets/travel.v3.json");
const salarySet = require("../question-sets/salary.v1.json");
const futureSet = require("../question-sets/future-goal.v1.json");
const { validateAnswersForSet } = require("./answerValidation");
const { buildPlan: buildSalaryPlan } = require("./salaryPlanBuilder");
const { buildPlan: buildFuturePlan } = require("./futureGoalPlanBuilder");

const REGISTRY = {
  travel: travelSet,
  salary: salarySet,
  "future-goal": futureSet,
};

function getQuestionSet(topic) {
  return REGISTRY[topic] || null;
}

function validateTopicAnswers(topic, answerMap) {
  const set = getQuestionSet(topic);
  if (!set) return ["topic"];
  return validateAnswersForSet(answerMap, set);
}

function buildTopicPlan(topic, answerMap) {
  if (topic === "salary") return buildSalaryPlan(answerMap);
  if (topic === "future-goal") return buildFuturePlan(answerMap);
  return null;
}

function listQuestionSetIds() {
  return Object.keys(REGISTRY);
}

module.exports = {
  getQuestionSet,
  validateTopicAnswers,
  buildTopicPlan,
  listQuestionSetIds,
  REGISTRY,
};
