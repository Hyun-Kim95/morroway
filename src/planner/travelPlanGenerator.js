const questionSet = require("../question-sets/travel.v2.json");

const labels = {
  q1_goal: {
    rest: "휴식/회복",
    explore: "관광/체험",
    food: "미식/쇼핑",
    efficiency: "저예산/효율",
  },
  q2_tripType: {
    domestic: "국내",
    near_abroad: "해외(근거리)",
    far_abroad: "해외(장거리)",
  },
  q3_duration: {
    "2d1n": "1박 2일",
    "3d2n": "2박 3일",
    "4d3n": "3박 4일",
    "5d_plus": "5일 이상",
  },
  q4_budget: {
    under_30: "30만원 미만",
    "30_70": "30~70만원",
    "70_150": "70~150만원",
    "150_plus": "150만원 이상",
  },
  q5_departure: {
    within_2w: "2주 이내",
    within_1m: "1개월 이내",
    within_3m: "3개월 이내",
    flexible: "유동적",
  },
  q6_companion: {
    solo: "혼자",
    couple: "커플",
    friends: "친구",
    family_kids: "가족(아이 포함)",
    family_parents: "가족(부모님 포함)",
  },
  q7_goalBranch: {
    rest_stay: "숙소 퀄리티 우선",
    rest_slow: "느긋한 일정 우선",
    rest_nature: "자연/조용함 우선",
    explore_city: "도시 탐방 위주",
    explore_nature: "자연/야외 위주",
    explore_activity: "체험/액티비티 위주",
    food_restaurant: "맛집 중심",
    food_cafe: "카페/디저트 중심",
    food_shopping: "쇼핑 결합형",
    eff_transport: "교통비 절감 우선",
    eff_stay: "숙박비 절감 우선",
    eff_total: "전체 균형 절감",
  },
  q9_blocker: {
    block_budget: "예산 초과 우려",
    block_time: "준비 시간 부족",
    block_info: "정보 부족",
    block_coord: "동행과 조율 어려움",
  },
  q10_commitment: {
    commit_15m: "15분",
    commit_1h: "1시간",
    commit_halfday: "반나절",
  },
  q8_constraints: {
    avoid_crowd: "사람 많은 곳",
    avoid_long_walk: "긴 도보 이동",
    avoid_early: "아주 이른 일정",
    avoid_long_transit: "긴 환승/이동",
    avoid_weather_risk: "날씨 리스크 큰 활동",
  },
};

function getLabel(questionId, optionId) {
  return (labels[questionId] && labels[questionId][optionId]) || optionId || "-";
}

function validateAnswers(answerMap) {
  const missing = [];
  for (const question of questionSet.questions) {
    const value = answerMap[question.id];
    if (question.type === "multi") {
      if (!Array.isArray(value) || value.length === 0) missing.push(question.id);
      continue;
    }
    if (!value) missing.push(question.id);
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

function buildPlan(answerMap) {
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

module.exports = { questionSet, validateAnswers, buildPlan };
