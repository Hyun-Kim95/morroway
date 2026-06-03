const travelV2 = require("../question-sets/travel.v2.json");
const {
  getActiveTravelQuestionSet,
  getTravelQuestionSetByVersion,
  isTravelV3,
} = require("./travelQuestionSet");
const { buildPlanV3 } = require("./travelV3PlanBuilder");
const { getLabel } = require("./travelLabels");

const questionSet = getActiveTravelQuestionSet();

function isOtherValue(value) {
  return value === "other";
}

function hasOtherInMulti(value) {
  return Array.isArray(value) && value.includes("other");
}

function validateOtherText(answerMap, questionId, missing) {
  const key = `${questionId}_text`;
  const text = answerMap[key];
  if (typeof text !== "string" || text.trim().length < 1 || text.trim().length > 200) {
    missing.push(key);
  }
}

function validateAnswers(answerMap, set = questionSet) {
  const missing = [];
  for (const question of set.questions) {
    if (question.type === "text_optional") continue;

    const value = answerMap[question.id];

    if (question.type === "multi") {
      if (!Array.isArray(value) || value.length < (question.minSelect || 1)) {
        missing.push(question.id);
        continue;
      }
      if (question.maxSelect && value.length > question.maxSelect) {
        missing.push(question.id);
      }
      if (hasOtherInMulti(value)) validateOtherText(answerMap, question.id, missing);
      continue;
    }

    if (!value) {
      missing.push(question.id);
      continue;
    }

    if (question.allowOther && isOtherValue(value)) {
      validateOtherText(answerMap, question.id, missing);
    }
  }
  return missing;
}

function createBudgetSplit(goal) {
  const base = { transport: 30, lodging: 30, food: 20, activity: 20 };
  if (goal === "rest") return { transport: 20, lodging: 45, food: 20, activity: 15 };
  if (goal === "explore") return { transport: 35, lodging: 25, food: 15, activity: 25 };
  if (goal === "food") return { transport: 20, lodging: 25, food: 35, activity: 20 };
  if (goal === "efficiency") return { transport: 35, lodging: 35, food: 20, activity: 10 };
  return base;
}

function buildPlanV2(answerMap) {
  const constraints = Array.isArray(answerMap.q8_constraints) ? answerMap.q8_constraints : [];
  const constraintsLabel = constraints.map((item) => getLabel("q8_constraints", item)).join(", ");
  const confidence = Math.min(
    95,
    60 + Object.keys(answerMap).length * 3 + (constraints.length > 0 ? 5 : 0),
  );

  const result = {
    summary: `${getLabel("q2_tripType", answerMap.q2_tripType)} ${getLabel("q3_duration", answerMap.q3_duration)} / 핵심목표: ${getLabel("q1_goal", answerMap.q1_goal)} / 전략: ${getLabel("q7_goalBranch", answerMap.q7_goalBranch)}`,
    whyThisPlan: [
      `출발이 ${getLabel("q5_departure", answerMap.q5_departure)}이고 예산이 ${getLabel("q4_budget", answerMap.q4_budget)}이므로 초기 예약과 비용 통제를 우선합니다.`,
      `여행 목표 '${getLabel("q1_goal", answerMap.q1_goal)}'에 맞춰 '${getLabel("q7_goalBranch", answerMap.q7_goalBranch)}' 중심으로 일정을 설계합니다.`,
      `주요 방해요인 '${getLabel("q9_blocker", answerMap.q9_blocker)}'를 줄이기 위해 회피조건(${constraintsLabel || "없음"})을 일정 필터로 반영합니다.`,
    ],
    plan7d: [
      "후보 지역/숙소/교통 2~3안을 비교표로 정리합니다.",
      "우선순위에 맞는 예약 1건을 즉시 확정합니다.",
      "날씨/이동/예산 리스크 대비 대체 플랜 1개를 준비합니다.",
    ],
    plan30d: [
      "여행 일정표를 일자별로 확정하고 동행과 공유합니다.",
      "실제 지출을 예산 배분표와 비교해 조정합니다.",
      "다음 여행에 재사용할 체크리스트 템플릿을 정리합니다.",
    ],
    checklist: [
      { id: "chk_1", label: "예약 및 결제 확인", done: false, sortOrder: 1 },
      { id: "chk_2", label: "이동 동선/시간표 확정", done: false, sortOrder: 2 },
      { id: "chk_3", label: "일정 공유 및 역할 분담", done: false, sortOrder: 3 },
      { id: "chk_4", label: "우천/지연 대체 플랜 준비", done: false, sortOrder: 4 },
      { id: "chk_5", label: "필수 준비물 최종 점검", done: false, sortOrder: 5 },
    ],
    budgetSplit: createBudgetSplit(answerMap.q1_goal),
    firstActionToday:
      answerMap.q10_commitment === "commit_15m"
        ? "오늘 15분: 후보 지역 2곳만 확정하세요."
        : answerMap.q10_commitment === "commit_1h"
          ? "오늘 1시간: 숙소/교통 비교표 작성 후 1건 예약하세요."
          : "오늘 반나절: 일정 초안과 예약/서류 준비를 한 번에 끝내세요.",
    confidence,
    followupNeeded: confidence < 70,
    followups:
      confidence < 70
        ? [
            { id: "f1_destination", title: "우선순위 지역 1곳을 정해주세요." },
            { id: "f2_nonnegotiable", title: "반드시 지키고 싶은 조건 1가지를 적어주세요." },
          ]
        : [],
  };

  if (answerMap.q2_tripType === "far_abroad") {
    result.checklist.push({
      id: "chk_6",
      label: "여권/비자/보험 유효성 확인",
      done: false,
      sortOrder: 6,
    });
  }

  if (answerMap.q5_departure === "within_2w") {
    result.plan7d[0] = "출발 임박 일정이므로 예약 우선순위를 먼저 확정합니다.";
  }

  return result;
}

function buildPlan(answerMap, set = questionSet) {
  if (isTravelV3(set)) return buildPlanV3(answerMap);
  return buildPlanV2(answerMap);
}

module.exports = {
  questionSet,
  travelV2,
  validateAnswers,
  buildPlan,
  buildPlanV2,
  getActiveTravelQuestionSet,
  getTravelQuestionSetByVersion,
  isTravelV3,
};
