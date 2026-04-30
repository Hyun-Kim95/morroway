const express = require("express");
const path = require("node:path");
const { loadConfig } = require("./config");
const { initDb } = require("./db");
const { createRepository } = require("./repository");
const { signAccessToken, verifyAccessToken, setAuthConfig } = require("./auth");
const { questionSet, validateAnswers, buildPlan } = require("./planner/travelPlanGenerator");

const config = loadConfig();
setAuthConfig(config.auth);
const db = initDb(config.db.databasePath);
const repo = createRepository(db);
repo.ensureSeedData();
const app = express();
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

app.get("/api/v1/question-sets/:topic", (req, res) => {
  if (req.params.topic !== "travel") {
    return sendError(res, 404, "PLAN_NOT_FOUND", "질문셋을 찾을 수 없습니다.");
  }
  return res.json(questionSet);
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

app.post("/api/v1/plans", (req, res) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;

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

  const answerMap = Array.isArray(answers)
    ? Object.fromEntries(answers.map((item) => [item.questionId, item.value]))
    : answers;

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

  if (topic === "travel") {
    const missing = validateAnswers(answerMap);
    if (missing.length > 0) {
      return sendError(res, 400, "VALIDATION_FAILED", "필수 질문 응답이 누락되었습니다.", {
        fieldErrors: missing.map((questionId) => ({ field: questionId, reason: "required" })),
      });
    }
    generatedResult = buildPlan(answerMap);
    questionSetVersion = questionSet.version;
  }

  const plan = repo.createPlan({
    ownerId: userId,
    topic,
    title,
    questionSetVersion,
    answers: answerMap,
    result: generatedResult,
    share: null,
    disclaimer: {
      version: "v1",
      text: "Morroway는 계획 작성을 돕는 참고 도구입니다.",
    },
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
