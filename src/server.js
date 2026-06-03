const express = require("express");
const path = require("node:path");
const { loadConfig } = require("./config");
const { initDb } = require("./db");
const { createRepository } = require("./repository");
const { signAccessToken, verifyAccessToken, setAuthConfig } = require("./auth");
const { questionSet, validateAnswers } = require("./planner/travelPlanGenerator");
const { createPlanService } = require("./planner/planService");
const {
  getQuestionSet,
  validateTopicAnswers,
  buildTopicPlan,
} = require("./planner/questionSetRegistry");
const { createPreviewRateLimit } = require("./middleware/previewRateLimit");
const { buildDocument } = require("./documents/planDocumentBuilder");
const { defaultTravelUserDecisions } = require("./documents/seedTravelItinerary");
const { defaultSalaryUserDecisions } = require("./documents/seedSalaryDecisions");
const { defaultFutureUserDecisions } = require("./documents/seedFutureDecisions");
const { validateUserDecisionsForTopic } = require("./documents/validateUserDecisions");
const { polishItineraryContents } = require("./documents/polishTravelDocument");
const { renderDocumentPdfBuffer } = require("./documents/renderDocumentPdf");
const { createLlmClient } = require("./ai/client/llmClient");

const config = loadConfig();
setAuthConfig(config.auth);
const db = initDb(config.db.databasePath);
const repo = createRepository(db);
repo.ensureSeedData();
const planService = createPlanService({ config });
const previewRateLimit = createPreviewRateLimit({
  limitPerMinute: config.ai.previewRateLimitPerMinute,
});
const app = express();
app.set("trust proxy", 1);
const PORT = config.port;
const telemetry = {
  startedAt: new Date().toISOString(),
  requestsTotal: 0,
  requestsFailed: 0,
  authFailures: 0,
  authFailureByCode: {},
  latencyMsTotal: 0,
  latencySamples: [],
  routeStats: {},
};

app.use(express.json());
app.use((req, res, next) => {
  res.setHeader("x-request-id", repo.makeRequestId());
  req._startedAtMs = Date.now();
  res.on("finish", () => {
    const durationMs = Date.now() - req._startedAtMs;
    const routeKey = `${req.method} ${req.path}`;
    telemetry.requestsTotal += 1;
    telemetry.latencyMsTotal += durationMs;
    telemetry.latencySamples.push(durationMs);
    if (telemetry.latencySamples.length > 2000) {
      telemetry.latencySamples.shift();
    }
    if (res.statusCode >= 400) telemetry.requestsFailed += 1;
    if (!telemetry.routeStats[routeKey]) {
      telemetry.routeStats[routeKey] = { count: 0, failed: 0, latencyMsTotal: 0 };
    }
    telemetry.routeStats[routeKey].count += 1;
    telemetry.routeStats[routeKey].latencyMsTotal += durationMs;
    if (res.statusCode >= 400) telemetry.routeStats[routeKey].failed += 1;
    console.log(
      JSON.stringify({
        level: "info",
        type: "http_request",
        requestId: res.getHeader("x-request-id"),
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs,
      }),
    );
  });
  next();
});

function getAuthUser(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  if (!token) return null;
  try {
    const payload = verifyAccessToken(token);
    return payload.sub || null;
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return "TOKEN_EXPIRED";
    }
    return null;
  }
}

function sendError(res, status, code, message, details) {
  if (code === "UNAUTHORIZED" || code === "TOKEN_EXPIRED" || code === "FORBIDDEN") {
    telemetry.authFailures += 1;
    telemetry.authFailureByCode[code] = (telemetry.authFailureByCode[code] || 0) + 1;
  }
  console.error(
    JSON.stringify({
      level: "error",
      type: "api_error",
      requestId: res.getHeader("x-request-id"),
      status,
      code,
      message,
    }),
  );
  return res.status(status).json({
    error: {
      code,
      message,
      details: details || {},
      requestId: res.getHeader("x-request-id"),
    },
  });
}

app.get("/internal/metrics", (_req, res) => {
  const avgLatencyMs = telemetry.requestsTotal
    ? Number((telemetry.latencyMsTotal / telemetry.requestsTotal).toFixed(2))
    : 0;
  const sorted = [...telemetry.latencySamples].sort((a, b) => a - b);
  const p95LatencyMs = sorted.length
    ? Number(sorted[Math.max(0, Math.ceil(sorted.length * 0.95) - 1)].toFixed(2))
    : 0;
  const p99LatencyMs = sorted.length
    ? Number(sorted[Math.max(0, Math.ceil(sorted.length * 0.99) - 1)].toFixed(2))
    : 0;
  const errorRate = telemetry.requestsTotal
    ? Number((telemetry.requestsFailed / telemetry.requestsTotal).toFixed(4))
    : 0;
  const routeStats = Object.entries(telemetry.routeStats).map(([route, stat]) => ({
    route,
    count: stat.count,
    failed: stat.failed,
    avgLatencyMs: stat.count ? Number((stat.latencyMsTotal / stat.count).toFixed(2)) : 0,
  }));
  return res.json({
    startedAt: telemetry.startedAt,
    requestsTotal: telemetry.requestsTotal,
    requestsFailed: telemetry.requestsFailed,
    errorRate,
    authFailures: telemetry.authFailures,
    authFailureByCode: telemetry.authFailureByCode,
    avgLatencyMs,
    p95LatencyMs,
    p99LatencyMs,
    routeStats,
  });
});

function ensureAuth(req, res) {
  const userId = getAuthUser(req);
  if (userId === "TOKEN_EXPIRED") {
    sendError(res, 401, "TOKEN_EXPIRED", "토큰이 만료되었습니다.");
    return null;
  }
  if (!userId) {
    sendError(res, 401, "UNAUTHORIZED", "인증이 필요합니다.");
    return null;
  }
  return userId;
}

function ensureTopic(topic) {
  return repo.TOPICS.includes(topic);
}

function toAnswerMap(answers) {
  return Array.isArray(answers)
    ? Object.fromEntries(answers.map((item) => [item.questionId, item.value]))
    : answers;
}

const AI_DISCLAIMER = {
  version: "v1",
  text: "Morroway는 계획 작성을 돕는 참고 도구입니다. AI 초안은 사용자가 검토·수정해야 합니다.",
};

const DEFAULT_DISCLAIMER = {
  version: "v1",
  text: "Morroway는 계획 작성을 돕는 참고 도구입니다.",
};

function suggestedUserDecisionsForTopic(topic, answerMap, result) {
  if (topic === "travel") return defaultTravelUserDecisions(answerMap, result);
  if (topic === "salary") return defaultSalaryUserDecisions(answerMap, result);
  if (topic === "future-goal") return defaultFutureUserDecisions(answerMap, result);
  return null;
}

async function generateTopicResult(topic, answerMap, plannerMode, requestId) {
  if (topic === "travel") {
    return generateTravelResult(answerMap, plannerMode, requestId);
  }
  if (topic !== "salary" && topic !== "future-goal") {
    return {
      error: {
        status: 400,
        code: "VALIDATION_FAILED",
        message: "지원하지 않는 topic입니다.",
      },
    };
  }
  const missing = validateTopicAnswers(topic, answerMap);
  if (missing.length > 0) {
    return {
      error: {
        status: 400,
        code: "VALIDATION_FAILED",
        message: "필수 질문 응답이 누락되었습니다.",
        details: {
          fieldErrors: missing.map((questionId) => ({ field: questionId, reason: "required" })),
        },
      },
    };
  }
  const set = getQuestionSet(topic);
  const result = buildTopicPlan(topic, answerMap);
  return {
    result,
    questionSetVersion: set.version,
    disclaimer: DEFAULT_DISCLAIMER,
  };
}

async function generateTravelResult(answerMap, plannerMode, requestId) {
  const missing = validateAnswers(answerMap);
  if (missing.length > 0) {
    return {
      error: {
        status: 400,
        code: "VALIDATION_FAILED",
        message: "필수 질문 응답이 누락되었습니다.",
        details: {
          fieldErrors: missing.map((questionId) => ({ field: questionId, reason: "required" })),
        },
      },
    };
  }
  const { result } = await planService.generateTravelPlan({
    answerMap,
    mode: plannerMode || config.ai.plannerMode,
    requestId,
  });
  return {
    result,
    questionSetVersion: questionSet.version,
    disclaimer: AI_DISCLAIMER,
  };
}

function serializePlan(plan, includePrivate = true) {
  const payload = {
    planId: plan.planId,
    topic: plan.topic,
    title: plan.title,
    questionSetVersion: plan.questionSetVersion,
    isLegacyVersion: true,
    status: plan.status,
    createdAt: plan.createdAt,
    updatedAt: plan.updatedAt,
    disclaimer: plan.disclaimer,
  };

  if (includePrivate) {
    payload.answers = plan.answers;
    payload.result = plan.result;
    payload.share = plan.share;
  } else {
    payload.result = plan.result;
    payload.readOnly = true;
    payload.expiresAt = plan.share.expiresAt;
    payload.shareId = plan.share.shareId;
  }

  return payload;
}

function buildListItem(plan) {
  return {
    planId: plan.planId,
    topic: plan.topic,
    title: plan.title,
    questionSetVersion: plan.questionSetVersion,
    status: plan.status,
    updatedAt: plan.updatedAt,
  };
}

app.get("/api/v1/meta/topics", (_req, res) => {
  res.json({
    topics: [
      { id: "travel", name: "여행", questionCount: 10 },
      { id: "salary", name: "월급 관리", questionCount: 11 },
      { id: "future-goal", name: "미래 목표", questionCount: 9 },
    ],
  });
});

app.get("/api/v1/meta/planner", (_req, res) => {
  const mode = config.ai.plannerMode;
  const usesLlm = mode === "llm" || mode === "hybrid";
  res.json({
    mode,
    usesLlm,
    saveDurationHint: usesLlm
      ? "AI 계획 생성에 보통 30초~2분 걸립니다."
      : "보통 몇 초 이내에 완료됩니다.",
  });
});

app.get("/api/v1/question-sets/:topic", (req, res) => {
  const set = getQuestionSet(req.params.topic);
  if (!set) {
    return sendError(res, 404, "PLAN_NOT_FOUND", "질문셋을 찾을 수 없습니다.");
  }
  if (req.params.topic === "travel") {
    return res.json(questionSet);
  }
  return res.json(set);
});

app.post("/api/v1/auth/login", (req, res) => {
  const { userId, displayName } = req.body || {};
  if (!userId) {
    return sendError(res, 400, "VALIDATION_FAILED", "userId는 필수입니다.", {
      fieldErrors: [{ field: "userId", reason: "required" }],
    });
  }
  const user = { id: userId, displayName: displayName || userId };
  repo.upsertUser(user);
  const token = signAccessToken(user);
  res.json({
    accessToken: token,
    tokenType: "Bearer",
    expiresIn: 3600,
    user,
  });
});

app.post("/api/v1/plans/preview", previewRateLimit, async (req, res) => {
  try {
    const { topic, answers } = req.body || {};
    if (!topic || (!Array.isArray(answers) && typeof answers !== "object")) {
      return sendError(
        res,
        400,
        "VALIDATION_FAILED",
        "요청 값이 올바르지 않습니다.",
        { fieldErrors: [{ field: "topic/answers", reason: "required" }] },
      );
    }
    if (!ensureTopic(topic)) {
      return sendError(res, 400, "VALIDATION_FAILED", "지원하지 않는 topic입니다.");
    }

    const answerMap = toAnswerMap(answers);
    const requestId = res.getHeader("x-request-id");
    const generated = await generateTopicResult(
      topic,
      answerMap,
      req.body && req.body.plannerMode,
      requestId,
    );
    if (generated.error) {
      return sendError(
        res,
        generated.error.status,
        generated.error.code,
        generated.error.message,
        generated.error.details,
      );
    }

    const payload = {
      topic,
      questionSetVersion: generated.questionSetVersion,
      result: generated.result,
      disclaimer: generated.disclaimer,
      suggestedUserDecisions: suggestedUserDecisionsForTopic(
        topic,
        answerMap,
        generated.result,
      ),
    };
    if (req.body && req.body.userDecisions) {
      const validation = validateUserDecisionsForTopic(topic, req.body.userDecisions);
      if (validation.ok) {
        const built = buildDocument({
          topic,
          answerMap,
          result: generated.result,
          userDecisions: req.body.userDecisions,
          disclaimer: generated.disclaimer,
        });
        payload.documentPreview = { html: built.html, templateId: built.document.templateId };
      }
    }
    return res.json(payload);
  } catch (_error) {
    return sendError(res, 500, "INTERNAL_ERROR", "계획 미리보기 생성에 실패했습니다.");
  }
});

app.post("/api/v1/plans/preview/document-stub", previewRateLimit, async (req, res) => {
  try {
    const { topic } = req.body || {};
    if (topic !== "salary" && topic !== "future-goal") {
      return sendError(res, 400, "VALIDATION_FAILED", "salary 또는 future-goal만 지원합니다.");
    }
    const built = buildDocument({
      topic,
      answerMap: {},
      result: {},
      userDecisions: null,
      disclaimer: DEFAULT_DISCLAIMER,
    });
    return res.json({ topic, html: built.html, templateId: built.document.templateId });
  } catch (_error) {
    return sendError(res, 500, "INTERNAL_ERROR", "양식 생성에 실패했습니다.");
  }
});

app.post("/api/v1/plans/preview/document", previewRateLimit, async (req, res) => {
  try {
    const { topic, answers, result, userDecisions } = req.body || {};
    if (!ensureTopic(topic)) {
      return sendError(res, 400, "VALIDATION_FAILED", "지원하지 않는 topic입니다.");
    }
    if (!result || typeof result !== "object") {
      return sendError(res, 400, "VALIDATION_FAILED", "result가 필요합니다.");
    }
    const validation = validateUserDecisionsForTopic(topic, userDecisions);
    if (!validation.ok) {
      return sendError(res, 400, "VALIDATION_FAILED", "userDecisions 검증 실패", {
        fieldErrors: validation.errors,
      });
    }
    const answerMap = toAnswerMap(answers || {});
    const disclaimer = topic === "travel" ? AI_DISCLAIMER : DEFAULT_DISCLAIMER;
    const built = buildDocument({
      topic,
      answerMap,
      result,
      userDecisions,
      disclaimer,
    });
    return res.json({
      topic,
      templateId: built.document.templateId,
      html: built.html,
      document: built.document,
    });
  } catch (_error) {
    return sendError(res, 500, "INTERNAL_ERROR", "문서 미리보기 생성에 실패했습니다.");
  }
});

app.post("/api/v1/plans", async (req, res) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;

  try {
    const { topic, title, answers } = req.body || {};
    if (!topic || !title || (!Array.isArray(answers) && typeof answers !== "object")) {
      return sendError(
        res,
        400,
        "VALIDATION_FAILED",
        "요청 값이 올바르지 않습니다.",
        { fieldErrors: [{ field: "topic/title/answers", reason: "required" }] },
      );
    }
    if (!ensureTopic(topic)) {
      return sendError(res, 400, "VALIDATION_FAILED", "지원하지 않는 topic입니다.");
    }

    const answerMap = toAnswerMap(answers);

    let generatedResult = {
      goal: "질문 기반으로 생성된 목표",
      currentSituation: "현재 상황 정리",
      priorityActions: ["첫 번째 행동", "두 번째 행동"],
      mustDo: ["이번 주 반드시 해야 할 일"],
      avoidList: ["피해야 할 행동"],
      plan7d: ["7일 계획 항목"],
      plan30d: ["30일 계획 항목"],
      checklist: [{ id: "chk_1", label: "첫 체크리스트", done: false, sortOrder: 1 }],
      memo: "메모를 남겨 보세요.",
    };
    let questionSetVersion = `${topic}.v1`;
    let disclaimer = DEFAULT_DISCLAIMER;

    const requestId = res.getHeader("x-request-id");
    const generated = await generateTopicResult(
      topic,
      answerMap,
      req.body && req.body.plannerMode,
      requestId,
    );
    if (generated.error) {
      return sendError(
        res,
        generated.error.status,
        generated.error.code,
        generated.error.message,
        generated.error.details,
      );
    }
    generatedResult = generated.result;
    questionSetVersion = generated.questionSetVersion;
    disclaimer = generated.disclaimer;
    if (
      topic === "salary" ||
      topic === "future-goal"
    ) {
      generatedResult.userDecisions = suggestedUserDecisionsForTopic(
        topic,
        answerMap,
        generatedResult,
      );
    }

    const plan = repo.createPlan({
      ownerId: userId,
      topic,
      title,
      questionSetVersion,
      answers: answerMap,
      result: generatedResult,
      share: null,
      disclaimer,
    });

    res.status(201).json({
      planId: plan.planId,
      topic: plan.topic,
      title: plan.title,
      questionSetVersion: plan.questionSetVersion,
      status: plan.status,
      createdAt: plan.createdAt,
      updatedAt: plan.updatedAt,
    });
  } catch (_error) {
    return sendError(res, 500, "INTERNAL_ERROR", "플랜 생성에 실패했습니다.");
  }
});

app.post("/api/v1/plans/:planId/regenerate", async (req, res) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;

  try {
    const plan = repo.getPlanById(req.params.planId);
    if (!plan) return sendError(res, 404, "PLAN_NOT_FOUND", "플랜을 찾을 수 없습니다.");
    if (plan.ownerId !== userId) return sendError(res, 403, "FORBIDDEN", "접근 권한이 없습니다.");
    if (!["travel", "salary", "future-goal"].includes(plan.topic)) {
      return sendError(res, 400, "VALIDATION_FAILED", "재생성을 지원하지 않는 topic입니다.");
    }

    const answerMap = Array.isArray(plan.answers)
      ? Object.fromEntries(plan.answers.map((item) => [item.questionId, item.value]))
      : plan.answers;

    const requestId = res.getHeader("x-request-id");
    const generated = await generateTopicResult(
      plan.topic,
      answerMap,
      req.body && req.body.plannerMode,
      requestId,
    );
    if (generated.error) {
      return sendError(
        res,
        generated.error.status,
        generated.error.code,
        generated.error.message,
        generated.error.details,
      );
    }

    let nextResult = generated.result;
    const preserveDone = !(req.body && req.body.preserveChecklistDone === false);
    if (preserveDone && plan.result && plan.result.checklist) {
      nextResult = {
        ...nextResult,
        checklist: planService.mergeChecklistDone(plan.result.checklist, nextResult.checklist),
      };
    }
    const prevDecisions = plan.result && plan.result.userDecisions;
    nextResult.userDecisions =
      suggestedUserDecisionsForTopic(plan.topic, answerMap, nextResult) || prevDecisions;

    plan.result = nextResult;
    plan.disclaimer = generated.disclaimer;
    repo.updatePlan(plan);

    return res.json(serializePlan(plan, true));
  } catch (_error) {
    return sendError(res, 500, "INTERNAL_ERROR", "플랜 재생성에 실패했습니다.");
  }
});

app.get("/api/v1/plans/:planId", (req, res) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;

  const plan = repo.getPlanById(req.params.planId);
  if (!plan) return sendError(res, 404, "PLAN_NOT_FOUND", "플랜을 찾을 수 없습니다.");
  if (plan.ownerId !== userId) return sendError(res, 403, "FORBIDDEN", "접근 권한이 없습니다.");

  return res.json(serializePlan(plan, true));
});

app.get("/api/v1/plans", (req, res) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;

  const limit = Math.min(Number(req.query.limit) || 15, 50);
  const topicFilter = req.query.topic;
  const search = (req.query.search || "").toLowerCase();
  const cursor = req.query.cursor ? Number(req.query.cursor) : 0;

  const result = repo.listPlans({
    ownerId: userId,
    topic: topicFilter,
    search,
    limit,
    cursor,
  });
  const sliced = result.items.map(buildListItem);
  const nextCursor = result.nextCursor;
  res.json({ items: sliced, nextCursor });
});

app.patch("/api/v1/plans/:planId", (req, res) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;
  const plan = repo.getPlanById(req.params.planId);
  if (!plan) return sendError(res, 404, "PLAN_NOT_FOUND", "플랜을 찾을 수 없습니다.");
  if (plan.ownerId !== userId) return sendError(res, 403, "FORBIDDEN", "접근 권한이 없습니다.");

  const { title, answers } = req.body || {};
  if (title) plan.title = title;
  if (Array.isArray(answers)) plan.answers = answers;
  repo.updatePlan(plan);

  res.json({ planId: plan.planId, updatedAt: plan.updatedAt });
});

function getPlanAnswerMap(plan) {
  return Array.isArray(plan.answers)
    ? Object.fromEntries(plan.answers.map((item) => [item.questionId, item.value]))
    : plan.answers;
}

app.patch("/api/v1/plans/:planId/decisions", (req, res) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;
  const plan = repo.getPlanById(req.params.planId);
  if (!plan) return sendError(res, 404, "PLAN_NOT_FOUND", "플랜을 찾을 수 없습니다.");
  if (plan.ownerId !== userId) return sendError(res, 403, "FORBIDDEN", "접근 권한이 없습니다.");

  const { userDecisions } = req.body || {};
  const validation = validateUserDecisionsForTopic(plan.topic, userDecisions);
  if (!validation.ok) {
    return sendError(res, 400, "VALIDATION_FAILED", "userDecisions 검증 실패", {
      fieldErrors: validation.errors,
    });
  }

  plan.result = plan.result || {};
  plan.result.userDecisions = userDecisions;
  plan.result.documentMeta = {
    templateVersion: plan.topic === "travel" ? "travel-doc.v1" : `${plan.topic}-doc.v1`,
    updatedAt: repo.nowIso(),
  };
  repo.updatePlan(plan);
  return res.json({
    planId: plan.planId,
    userDecisions: plan.result.userDecisions,
    updatedAt: plan.updatedAt,
  });
});

app.get("/api/v1/plans/:planId/document", (req, res) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;
  const plan = repo.getPlanById(req.params.planId);
  if (!plan) return sendError(res, 404, "PLAN_NOT_FOUND", "플랜을 찾을 수 없습니다.");
  if (plan.ownerId !== userId) return sendError(res, 403, "FORBIDDEN", "접근 권한이 없습니다.");

  try {
    const answerMap = getPlanAnswerMap(plan);
    const userDecisions = (plan.result && plan.result.userDecisions) || null;
    const validation = validateUserDecisionsForTopic(plan.topic, userDecisions);
    if (!validation.ok) {
      return sendError(res, 400, "VALIDATION_FAILED", "계획서를 만들기 전 결정 항목을 채워 주세요.", {
        fieldErrors: validation.errors,
      });
    }
    const built = buildDocument({
      topic: plan.topic,
      answerMap,
      result: plan.result,
      userDecisions,
      disclaimer: plan.disclaimer,
    });
    const format = (req.query.format || "json").toLowerCase();
    if (format === "html") {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.send(built.html);
    }
    return res.json({
      planId: plan.planId,
      topic: plan.topic,
      templateId: built.document.templateId,
      html: built.html,
      document: built.document,
    });
  } catch (error) {
    return sendError(res, 500, "INTERNAL_ERROR", error.message || "문서 생성 실패");
  }
});

app.get("/api/v1/plans/:planId/document.pdf", async (req, res) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;
  const plan = repo.getPlanById(req.params.planId);
  if (!plan) return sendError(res, 404, "PLAN_NOT_FOUND", "플랜을 찾을 수 없습니다.");
  if (plan.ownerId !== userId) return sendError(res, 403, "FORBIDDEN", "접근 권한이 없습니다.");
  if (!["travel", "salary", "future-goal"].includes(plan.topic)) {
    return sendError(res, 400, "VALIDATION_FAILED", "PDF를 지원하지 않는 topic입니다.");
  }

  try {
    const answerMap = getPlanAnswerMap(plan);
    const userDecisions = plan.result && plan.result.userDecisions;
    const validation = validateUserDecisionsForTopic(plan.topic, userDecisions);
    if (!validation.ok) {
      return sendError(res, 400, "VALIDATION_FAILED", "결정 항목을 먼저 완료해 주세요.", {
        fieldErrors: validation.errors,
      });
    }
    const built = buildDocument({
      topic: plan.topic,
      answerMap,
      result: plan.result,
      userDecisions,
      disclaimer: plan.disclaimer,
    });
    const pdfBuffer = await renderDocumentPdfBuffer(built);
    const slug = plan.topic === "future-goal" ? "future-goal" : plan.topic;
    if (!pdfBuffer) {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="morroway-${slug}-plan-${plan.planId}.html"`,
      );
      return res.send(built.html);
    }
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="morroway-${slug}-plan-${plan.planId}.pdf"`,
    );
    return res.send(pdfBuffer);
  } catch (_error) {
    return sendError(res, 500, "INTERNAL_ERROR", "PDF 생성에 실패했습니다.");
  }
});

app.post("/api/v1/plans/:planId/document/polish", async (req, res) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;
  const plan = repo.getPlanById(req.params.planId);
  if (!plan) return sendError(res, 404, "PLAN_NOT_FOUND", "플랜을 찾을 수 없습니다.");
  if (plan.ownerId !== userId) return sendError(res, 403, "FORBIDDEN", "접근 권한이 없습니다.");
  if (plan.topic !== "travel") {
    return sendError(res, 400, "VALIDATION_FAILED", "travel만 지원합니다.");
  }

  const mode = config.ai.plannerMode;
  if (mode !== "llm" && mode !== "hybrid") {
    return sendError(res, 400, "VALIDATION_FAILED", "문장 다듬기는 LLM/hybrid 모드에서만 가능합니다.");
  }

  try {
    const userDecisions = (plan.result && plan.result.userDecisions) || {};
    const llmClient = createLlmClient({
      baseUrl: config.ai.baseUrl,
      model: config.ai.model,
      apiKey: config.ai.apiKey,
      timeoutMs: config.ai.timeoutMs,
      provider: config.ai.provider,
      fetchImpl: globalThis.fetch,
    });
    const polished = await polishItineraryContents(userDecisions.itineraryRows, llmClient);
    plan.result.userDecisions = {
      ...userDecisions,
      itineraryRows: polished.rows,
    };
    repo.updatePlan(plan);
    return res.json({
      polished: polished.polished,
      userDecisions: plan.result.userDecisions,
      latencyMs: polished.latencyMs,
    });
  } catch (_error) {
    return sendError(res, 500, "INTERNAL_ERROR", "문장 다듬기에 실패했습니다.");
  }
});

app.patch("/api/v1/plans/:planId/checklist/:checklistItemId", (req, res) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;
  const plan = repo.getPlanById(req.params.planId);
  if (!plan) return sendError(res, 404, "PLAN_NOT_FOUND", "플랜을 찾을 수 없습니다.");
  if (plan.ownerId !== userId) return sendError(res, 403, "FORBIDDEN", "접근 권한이 없습니다.");

  const target = plan.result.checklist.find((item) => item.id === req.params.checklistItemId);
  if (!target) {
    return sendError(res, 404, "VALIDATION_FAILED", "체크리스트 항목을 찾을 수 없습니다.");
  }
  target.done = Boolean(req.body && req.body.done);
  repo.updatePlan(plan);

  res.json({ id: target.id, done: target.done, updatedAt: plan.updatedAt });
});

app.post("/api/v1/plans/:planId/share", (req, res) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;
  const plan = repo.getPlanById(req.params.planId);
  if (!plan) return sendError(res, 404, "PLAN_NOT_FOUND", "플랜을 찾을 수 없습니다.");
  if (plan.ownerId !== userId) return sendError(res, 403, "FORBIDDEN", "접근 권한이 없습니다.");

  const enabled = !(req.body && req.body.enabled === false);
  if (!enabled) {
    plan.share = { enabled: false };
    repo.updatePlan(plan);
    return res.status(200).json({ enabled: false, updatedAt: plan.updatedAt });
  }

  const shareId = plan.share && plan.share.shareId ? plan.share.shareId : repo.makeShareId();
  const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
  const payload = {
    enabled: true,
    shareId,
    shareUrl: `http://localhost:${PORT}/share.html?shareId=${shareId}`,
    expiresAt,
    updatedAt: repo.nowIso(),
  };
  plan.share = payload;
  repo.updatePlan(plan);
  res.json(payload);
});

app.delete("/api/v1/plans/:planId/share", (req, res) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;
  const plan = repo.getPlanById(req.params.planId);
  if (!plan) return sendError(res, 404, "PLAN_NOT_FOUND", "플랜을 찾을 수 없습니다.");
  if (plan.ownerId !== userId) return sendError(res, 403, "FORBIDDEN", "접근 권한이 없습니다.");
  plan.share = { enabled: false };
  repo.updatePlan(plan);
  return res.status(204).send();
});

app.get("/api/v1/share/:shareId", (req, res) => {
  const plan = repo.findByShareId(req.params.shareId);
  if (!plan) return sendError(res, 404, "SHARE_NOT_FOUND", "공유 링크를 찾을 수 없습니다.");
  if (!plan || !plan.share || !plan.share.enabled) {
    return sendError(res, 410, "SHARE_DISABLED", "비활성화된 공유 링크입니다.");
  }
  if (new Date(plan.share.expiresAt).getTime() < Date.now()) {
    return sendError(res, 410, "SHARE_DISABLED", "만료된 공유 링크입니다.");
  }

  return res.json(serializePlan(plan, false));
});

app.use(express.static(path.join(__dirname, "..", "web")));

app.use((req, res) => {
  if (req.path.startsWith("/api/")) {
    return sendError(res, 404, "INTERNAL_ERROR", "요청한 경로가 없습니다.");
  }
  res.sendFile(path.join(__dirname, "..", "web", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Morroway runtime listening on http://localhost:${PORT}`);
});
