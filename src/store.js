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

function createStore() {
  const plans = new Map();
  const shares = new Map();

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
      checklist: [
        { id: "chk_1", label: "숙소 예약", done: false, sortOrder: 1 },
      ],
      memo: "렌터카 비교 필요",
    },
    share: null,
    disclaimer: {
      version: "v1",
      text: "Morroway는 계획 작성을 돕는 참고 도구입니다.",
    },
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  plans.set(seedPlan.planId, seedPlan);

  return {
    TOPICS,
    makePlanId,
    makeShareId,
    makeRequestId,
    nowIso,
    plans,
    shares,
  };
}

module.exports = { createStore };
