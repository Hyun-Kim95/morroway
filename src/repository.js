const { randomUUID } = require("node:crypto");

const TOPICS = ["travel", "salary", "future-goal"];

function nowIso() {
  return new Date().toISOString();
}

function makePlanId() {
  return `pln_${randomUUID().slice(0, 8)}`;
}

function makeShareId() {
  return `shr_${randomUUID().slice(0, 8)}`;
}

function makeRequestId() {
  return `req_${randomUUID().slice(0, 10)}`;
}

function jsonParse(input, fallback) {
  if (!input) return fallback;
  try {
    return JSON.parse(input);
  } catch (_error) {
    return fallback;
  }
}

function mapPlan(row) {
  if (!row) return null;
  return {
    planId: row.plan_id,
    ownerId: row.owner_id,
    topic: row.topic,
    title: row.title,
    questionSetVersion: row.question_set_version,
    status: row.status,
    answers: jsonParse(row.answers_json, []),
    result: jsonParse(row.result_json, {}),
    share: jsonParse(row.share_json, null),
    disclaimer: jsonParse(row.disclaimer_json, {}),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function createRepository(db) {
  const statements = {
    upsertUser: db.prepare(`
      INSERT INTO users (id, display_name, created_at)
      VALUES (@id, @displayName, @createdAt)
      ON CONFLICT(id) DO UPDATE SET display_name=excluded.display_name
    `),
    findUser: db.prepare("SELECT id, display_name FROM users WHERE id = ?"),
    insertPlan: db.prepare(`
      INSERT INTO plans (
        plan_id, owner_id, topic, title, question_set_version, status,
        answers_json, result_json, share_json, disclaimer_json, created_at, updated_at
      ) VALUES (
        @planId, @ownerId, @topic, @title, @questionSetVersion, @status,
        @answersJson, @resultJson, @shareJson, @disclaimerJson, @createdAt, @updatedAt
      )
    `),
    updatePlan: db.prepare(`
      UPDATE plans
      SET title=@title, answers_json=@answersJson, result_json=@resultJson, share_json=@shareJson, updated_at=@updatedAt
      WHERE plan_id=@planId
    `),
    findPlan: db.prepare("SELECT * FROM plans WHERE plan_id = ?"),
    listPlans: db.prepare(`
      SELECT * FROM plans
      WHERE owner_id = @ownerId
      ORDER BY updated_at DESC
      LIMIT @limit OFFSET @offset
    `),
    countPlans: db.prepare("SELECT COUNT(*) as count FROM plans WHERE owner_id = ?"),
    countPlansByFilter: db.prepare(`
      SELECT COUNT(*) as count FROM plans
      WHERE owner_id = @ownerId
      AND (@topic = '' OR topic = @topic)
      AND (@search = '' OR lower(title) LIKE '%' || @search || '%')
    `),
    listPlansByFilter: db.prepare(`
      SELECT * FROM plans
      WHERE owner_id = @ownerId
      AND (@topic = '' OR topic = @topic)
      AND (@search = '' OR lower(title) LIKE '%' || @search || '%')
      ORDER BY updated_at DESC
      LIMIT @limit OFFSET @offset
    `),
    findPlanByShareId: db.prepare(`
      SELECT * FROM plans WHERE json_extract(share_json, '$.shareId') = ?
    `),
  };

  function ensureSeedData() {
    const createdAt = nowIso();
    statements.upsertUser.run({
      id: "demo-user",
      displayName: "Demo User",
      createdAt,
    });
    const existingCount = statements.countPlans.get("demo-user").count;
    if (existingCount > 0) return;

    const seedPlan = {
      planId: "pln_seed001",
      ownerId: "demo-user",
      topic: "travel",
      title: "2026 제주 여행 계획",
      questionSetVersion: "travel.v1",
      status: "completed",
      answers: [{ questionId: "travel_q1", value: "제주도" }],
      result: {
        goal: "휴식과 맛집 탐방",
        currentSituation: "예산 120만원",
        priorityActions: ["항공권", "숙소"],
        mustDo: ["우도 일정 확정"],
        avoidList: ["무리한 당일치기"],
        plan7d: ["항공권 가격 확인"],
        plan30d: ["세부 일정 확정"],
        checklist: [{ id: "chk_1", label: "숙소 예약", done: false, sortOrder: 1 }],
        memo: "렌터카 비교 필요",
      },
      share: null,
      disclaimer: {
        version: "v1",
        text: "Morroway는 계획 작성을 돕는 참고 도구입니다.",
      },
      createdAt,
      updatedAt: createdAt,
    };
    statements.insertPlan.run({
      planId: seedPlan.planId,
      ownerId: seedPlan.ownerId,
      topic: seedPlan.topic,
      title: seedPlan.title,
      questionSetVersion: seedPlan.questionSetVersion,
      status: seedPlan.status,
      answersJson: JSON.stringify(seedPlan.answers),
      resultJson: JSON.stringify(seedPlan.result),
      shareJson: null,
      disclaimerJson: JSON.stringify(seedPlan.disclaimer),
      createdAt: seedPlan.createdAt,
      updatedAt: seedPlan.updatedAt,
    });
  }

  function upsertUser(user) {
    statements.upsertUser.run({
      id: user.id,
      displayName: user.displayName,
      createdAt: nowIso(),
    });
  }

  function getUserById(id) {
    const row = statements.findUser.get(id);
    if (!row) return null;
    return { id: row.id, displayName: row.display_name };
  }

function createPlan({ ownerId, topic, title, questionSetVersion, answers, result, disclaimer }) {
    const planId = makePlanId();
    const createdAt = nowIso();
    const plan = {
      planId,
      ownerId,
      topic,
      title,
      questionSetVersion: questionSetVersion || `${topic}.v1`,
      status: "draft",
      answers,
      result,
      share: null,
      disclaimer,
      createdAt,
      updatedAt: createdAt,
    };
    statements.insertPlan.run({
      planId,
      ownerId,
      topic,
      title,
      questionSetVersion: plan.questionSetVersion,
      status: plan.status,
      answersJson: JSON.stringify(answers),
      resultJson: JSON.stringify(result),
      shareJson: null,
      disclaimerJson: JSON.stringify(disclaimer),
      createdAt,
      updatedAt: createdAt,
    });
    return plan;
  }

  function getPlanById(planId) {
    return mapPlan(statements.findPlan.get(planId));
  }

  function listPlans({ ownerId, topic, search, limit, cursor }) {
    const topicValue = topic || "";
    const searchValue = (search || "").toLowerCase();
    const offset = Number(cursor) || 0;
    const rows = statements.listPlansByFilter.all({
      ownerId,
      topic: topicValue,
      search: searchValue,
      limit,
      offset,
    });
    const total = statements.countPlansByFilter.get({
      ownerId,
      topic: topicValue,
      search: searchValue,
    }).count;
    const nextCursor = offset + limit < total ? offset + limit : null;
    return { items: rows.map(mapPlan), nextCursor };
  }

  function updatePlan(plan) {
    const updatedAt = nowIso();
    statements.updatePlan.run({
      planId: plan.planId,
      title: plan.title,
      answersJson: JSON.stringify(plan.answers),
      resultJson: JSON.stringify(plan.result),
      shareJson: plan.share ? JSON.stringify(plan.share) : null,
      updatedAt,
    });
    plan.updatedAt = updatedAt;
    return plan;
  }

  function findByShareId(shareId) {
    return mapPlan(statements.findPlanByShareId.get(shareId));
  }

  return {
    TOPICS,
    makeShareId,
    makeRequestId,
    nowIso,
    ensureSeedData,
    upsertUser,
    getUserById,
    createPlan,
    getPlanById,
    listPlans,
    updatePlan,
    findByShareId,
  };
}

module.exports = { createRepository };
