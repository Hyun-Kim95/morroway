const { buildPlan } = require("./travelPlanGenerator");
const { createLlmClient } = require("../ai/client/llmClient");
const { generateTravelPlanWithLlm } = require("../ai/planner/generateTravelPlan");
const { validateTravelResult } = require("../ai/planner/validateTravelResult");
const { isTravelV3, getActiveTravelQuestionSet } = require("./travelQuestionSet");

function normalizeMode(mode) {
  if (mode === "llm" || mode === "hybrid" || mode === "rule") return mode;
  return "rule";
}

function createPlanService({ config, llmClient }) {
  const aiConfig = config.ai;
  const client =
    llmClient ||
    createLlmClient({
      baseUrl: aiConfig.baseUrl,
      model: aiConfig.model,
      apiKey: aiConfig.apiKey,
      timeoutMs: aiConfig.timeoutMs,
      provider: aiConfig.provider,
      fetchImpl: globalThis.fetch,
    });

  async function generateTravelPlan({ answerMap, mode, requestId }) {
    const effectiveMode = normalizeMode(mode || aiConfig.plannerMode);

    if (effectiveMode === "rule") {
      const result = buildPlan(answerMap);
      result.generation = {
        mode: "rule",
        provider: "rule",
        model: "travelPlanGenerator",
        fallbackUsed: false,
        requestId,
      };
      const schemaVersion = isTravelV3(getActiveTravelQuestionSet()) ? "v3" : "v2";
      const validation = validateTravelResult(result, { schemaVersion });
      if (!validation.ok) {
        const err = new Error(`Rule plan validation failed: ${JSON.stringify(validation.errors)}`);
        err.code = "RULE_VALIDATION_FAILED";
        throw err;
      }
      return { result };
    }

    return generateTravelPlanWithLlm({
      answerMap,
      llmClient: client,
      aiConfig,
      requestId,
      mode: effectiveMode,
    });
  }

  function mergeChecklistDone(previousChecklist, nextChecklist) {
    if (!Array.isArray(previousChecklist) || !Array.isArray(nextChecklist)) {
      return nextChecklist;
    }
    const doneById = new Map(
      previousChecklist.filter((item) => item.done).map((item) => [item.id, true]),
    );
    return nextChecklist.map((item) => ({
      ...item,
      done: doneById.has(item.id) ? true : Boolean(item.done),
    }));
  }

  return { generateTravelPlan, mergeChecklistDone };
}

module.exports = { createPlanService, normalizeMode };
