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

function formatAnswerValue(questionId, value, answerMap) {
  if (value === "other") {
    const text = answerMap[`${questionId}_text`];
    return typeof text === "string" && text.trim() ? `기타: ${text.trim()}` : "기타";
  }
  if (Array.isArray(value)) {
    return value
      .map((v) =>
        v === "other"
          ? answerMap[`${questionId}_text`] || "기타"
          : getLabel(questionId, v),
      )
      .join(", ");
  }
  return getLabel(questionId, value);
}

function formatAnswerMapForPrompt(answerMap) {
  const lines = [];
  const skip = new Set();
  for (const key of Object.keys(answerMap)) {
    if (key.endsWith("_text")) skip.add(key);
  }
  for (const [questionId, value] of Object.entries(answerMap)) {
    if (skip.has(questionId)) continue;
    if (questionId === "q2b_destination_optional") {
      if (typeof value === "string" && value.trim()) {
        lines.push(`${questionId}: ${value.trim()}`);
      }
      continue;
    }
    if (value === undefined || value === null || value === "") continue;
    lines.push(`${questionId}: ${formatAnswerValue(questionId, value, answerMap)}`);
  }
  return lines.join("\n");
}

module.exports = { labels, getLabel, formatAnswerMapForPrompt };
