const { buildPlan } = require("../../planner/travelPlanGenerator");
const { isTravelV3, getActiveTravelQuestionSet } = require("../../planner/travelQuestionSet");
const { validateTravelResult } = require("./validateTravelResult");
const { normalizeTravelResult } = require("./normalizeTravelResult");
const { buildTravelPrompt } = require("./promptTravel");

function validationOptions() {
  const schemaVersion = isTravelV3(getActiveTravelQuestionSet()) ? "v3" : "v2";
  return { schemaVersion };
}

function attachRuleFallback(result, answerMap, meta) {
  const fallback = buildPlan(answerMap);
  const merged = { ...fallback, ...result };
  merged.generation = {
    mode: meta.mode || "llm",
    provider: meta.provider,
    model: meta.model,
    fallbackUsed: true,
    latencyMs: meta.latencyMs,
    requestId: meta.requestId,
  };
  return merged;
}

function attachLlmSuccess(result, meta) {
  const output = { ...result };
  output.generation = {
    mode: meta.mode || "llm",
    provider: meta.provider,
    model: meta.model,
    fallbackUsed: false,
    latencyMs: meta.latencyMs,
    requestId: meta.requestId,
  };
  return output;
}

async function generateTravelPlanWithLlm({ answerMap, llmClient, aiConfig, requestId, mode }) {
  const metaBase = {
    mode: mode === "hybrid" ? "hybrid" : "llm",
    provider: aiConfig.provider,
    model: aiConfig.model,
    requestId,
  };
  let retryHint = null;
  const maxAttempts = 1 + (aiConfig.maxRetries || 0);

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      const prompt = buildTravelPrompt(answerMap, retryHint);
      const llmResult = await llmClient.completeJson(prompt);
      const normalized = normalizeTravelResult(llmResult.parsed, answerMap);
      const validation = validateTravelResult(normalized, validationOptions());
      if (!validation.ok) {
        retryHint = `Fix validation errors: ${JSON.stringify(validation.errors)}. Include locationHints(2-4), budgetGuide(4 items), prepTimeline(3-6), blockerFocus. Arrays for plan7d/plan30d. budgetSplit sum 100.`;
        continue;
      }
      return {
        result: attachLlmSuccess(normalized, {
          ...metaBase,
          latencyMs: llmResult.latencyMs,
        }),
      };
    } catch (error) {
      if (attempt >= maxAttempts - 1) {
        const fallback = buildPlan(answerMap);
        fallback.generation = {
          ...metaBase,
          fallbackUsed: true,
          latencyMs: undefined,
          error: error.message,
        };
        return { result: fallback };
      }
      retryHint = "Return valid JSON only.";
    }
  }

  const fallback = buildPlan(answerMap);
  fallback.generation = { ...metaBase, fallbackUsed: true };
  return { result: fallback };
}

module.exports = { generateTravelPlanWithLlm, attachRuleFallback, attachLlmSuccess };
