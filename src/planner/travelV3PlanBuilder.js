const { getLabel } = require("./travelLabels");

const BUDGET_MID_WON = {
  under_30: 25,
  "30_70": 50,
  "70_150": 110,
  "150_plus": 200,
  other: 50,
};

const BUDGET_RANGE_LABEL = {
  under_30: "30만원 미만 (1인)",
  "30_70": "30~70만원 (1인)",
  "70_150": "70~150만원 (1인)",
  "150_plus": "150만원 이상 (1인)",
};

function resolveAnswer(answerMap, questionId) {
  const raw = answerMap[questionId];
  if (raw === "other") {
    const text = answerMap[`${questionId}_text`];
    if (typeof text === "string" && text.trim()) return text.trim();
    return "기타";
  }
  if (questionId === "q1_goal" && raw && !["rest", "explore", "food", "efficiency"].includes(raw)) {
    const text = answerMap.q1_goal_text;
    if (typeof text === "string" && text.trim()) return text.trim();
  }
  return getLabel(questionId, raw) || raw || "-";
}

function resolveBudgetMid(answerMap) {
  const budgetId = answerMap.q4_budget;
  if (budgetId === "other") {
    const text = answerMap.q4_budget_text;
    if (typeof text === "string" && text.trim()) {
      const nums = text.match(/\d+/g);
      if (nums && nums.length >= 2) {
        return (Number(nums[0]) + Number(nums[1])) / 2;
      }
      if (nums && nums.length === 1) return Number(nums[0]);
    }
    return BUDGET_MID_WON.other;
  }
  return BUDGET_MID_WON[budgetId] ?? BUDGET_MID_WON.other;
}

function budgetRangeLabel(answerMap) {
  if (answerMap.q4_budget === "other") {
    const text = answerMap.q4_budget_text;
    if (typeof text === "string" && text.trim()) return `${text.trim()} (1인)`;
    return "예산 미지정 (1인)";
  }
  return BUDGET_RANGE_LABEL[answerMap.q4_budget] || "30~70만원 (1인)";
}

function createBudgetSplit(goal) {
  const g = goal === "other" ? "rest" : goal;
  const base = { transport: 30, lodging: 30, food: 20, activity: 20 };
  if (g === "rest") return { transport: 20, lodging: 45, food: 20, activity: 15 };
  if (g === "explore") return { transport: 35, lodging: 25, food: 15, activity: 25 };
  if (g === "food") return { transport: 20, lodging: 25, food: 35, activity: 20 };
  if (g === "efficiency") return { transport: 35, lodging: 35, food: 20, activity: 10 };
  return base;
}

function formatAmountHint(midWon, percent) {
  const low = Math.round(midWon * (percent / 100) * 0.85);
  const high = Math.round(midWon * (percent / 100) * 1.15);
  return `약 ${low}~${high}만`;
}

function buildBudgetGuide(answerMap, budgetSplit) {
  const mid = resolveBudgetMid(answerMap);
  const keys = [
    { key: "lodging", label: "숙박", note: "숙박 일수·성수기에 따라 변동" },
    { key: "food", label: "식비", note: "" },
    { key: "transport", label: "교통", note: "KTX/항공/렌트 포함" },
    { key: "activity", label: "체험·입장", note: "입장료·액티비티" },
  ];
  const items = keys.map(({ key, label, note }) => ({
    key,
    label,
    percent: budgetSplit[key],
    amountHint: formatAmountHint(mid, budgetSplit[key]),
    note,
  }));
  return {
    totalRangeLabel: budgetRangeLabel(answerMap),
    items,
    disclaimer: "성수기·동행 인원·목적지에 따라 달라지는 참고치입니다.",
  };
}

function buildLocationHints(answerMap) {
  const q2b =
    typeof answerMap.q2b_destination_optional === "string"
      ? answerMap.q2b_destination_optional.trim()
      : "";
  const goal = answerMap.q1_goal;
  const trip = answerMap.q2_tripType;
  const companion = answerMap.q6_companion;
  const constraints = Array.isArray(answerMap.q8_constraints) ? answerMap.q8_constraints : [];

  const hints = [];

  if (q2b) {
    hints.push({
      id: "hint_1",
      regionLabel: q2b,
      tripFit: `${resolveAnswer(answerMap, "q1_goal")} · ${resolveAnswer(answerMap, "q2_tripType")} · 희망지역 반영`,
      caution: "성수기·교통 편차를 출발 전에 확인하세요.",
    });
  }

  const matrix = {
    domestic: {
      rest: [
        { regionLabel: "제주 서쪽 해안", tripFit: "휴식·느긋한 일정·국내", caution: "성수기 숙박비 변동 큼" },
        { regionLabel: "강원 동해안 소도시", tripFit: "자연·한적함", caution: "대중교통 편차 — 이동 버퍼 필요" },
        { regionLabel: "경남 남해·통영", tripFit: "국내 단거리·해안 휴식", caution: "주말 혼잡 가능" },
      ],
      explore: [
        { regionLabel: "부산·해운대 일대", tripFit: "도시·해안 탐방", caution: "인파 많은 구간 피하기" },
        { regionLabel: "경주 역사권", tripFit: "문화·도보 탐방", caution: "여름 더위·도보 부담" },
        { regionLabel: "전주·군산", tripFit: "미식·한옥 거리", caution: "주말 숙박 예약 선점" },
      ],
      food: [
        { regionLabel: "서울·성수·을지로", tripFit: "미식·쇼핑·국내", caution: "혼잡 시간대 회피" },
        { regionLabel: "부산 자갈치·해운대", tripFit: "해산물·카페", caution: "성수기 대기" },
      ],
      efficiency: [
        { regionLabel: "대전·충청권", tripFit: "교통 허브·저비용", caution: "액티비티 선택지 제한" },
        { regionLabel: "대구·경북 내륙", tripFit: "국내 단거리·가성비", caution: "대중교통 환승 확인" },
      ],
    },
    near_abroad: {
      rest: [
        { regionLabel: "오키나와·미야코", tripFit: "근거리 해외·휴식", caution: "항공·숙박 환율 변동" },
        { regionLabel: "다낭·호이안", tripFit: "해변·저렴한 숙박", caution: "우기·짐 운반" },
      ],
      explore: [
        { regionLabel: "오사카·교토", tripFit: "도시·문화", caution: "교통패스·예약 필수" },
        { regionLabel: "타이베이·지우펀", tripFit: "미식·야시장", caution: "대기 줄·이동" },
      ],
    },
    far_abroad: {
      explore: [
        { regionLabel: "유럽 소도시 루트", tripFit: "장거리·문화 탐방", caution: "비자·환율·이동일 길음" },
        { regionLabel: "뉴질랜드 남섬", tripFit: "자연·드라이브", caution: "렌트·날씨 리스크" },
      ],
      rest: [
        { regionLabel: "발리·우붓", tripFit: "장거리 휴식", caution: "비행·이동 피로" },
      ],
    },
  };

  const tripKey = trip === "other" ? "domestic" : trip;
  const goalKey = ["rest", "explore", "food", "efficiency"].includes(goal) ? goal : "rest";
  const pool = matrix[tripKey]?.[goalKey] || matrix.domestic?.rest || [];

  for (let i = 0; i < pool.length && hints.length < 4; i += 1) {
    const row = pool[i];
    if (hints.some((h) => h.regionLabel === row.regionLabel)) continue;
    hints.push({
      id: `hint_${hints.length + 1}`,
      regionLabel: row.regionLabel,
      tripFit: `${row.tripFit} · ${resolveAnswer(answerMap, "q6_companion")}`,
      caution: constraints.includes("avoid_crowd")
        ? `${row.caution} · 혼잡 회피 반영`
        : row.caution,
    });
  }

  while (hints.length < 2) {
    hints.push({
      id: `hint_${hints.length + 1}`,
      regionLabel: "국내 근교 휴양권",
      tripFit: resolveAnswer(answerMap, "q1_goal"),
      caution: "후보를 2곳만 비교해 확정하세요.",
    });
  }

  return hints.slice(0, 4);
}

function buildPrepTimeline(answerMap) {
  const dep = answerMap.q5_departure;
  const urgent = dep === "within_2w" || dep === "within_1m";
  const phases = urgent
    ? [
        { phase: "출발 7~3일 전", title: "예약 즉시 확정", detail: "숙소·이동편, 취소 규정 스크린샷" },
        { phase: "출발 3~1일 전", title: "짐·일정 점검", detail: "체크리스트 상위 2개 완료" },
        { phase: "출발 전날", title: "최종 점검", detail: "이동·날씨·대체 플랜 1개" },
      ]
    : [
        { phase: "출발 14~7일 전", title: "후보지·숙소 좁히기", detail: "추천 권역 중 1곳 확정, 숙소 2곳 비교" },
        { phase: "출발 7~3일 전", title: "예약 확정", detail: "숙소·이동편, 취소 규정 보관" },
        { phase: "출발 3~0일 전", title: "짐·일정 공유", detail: "체크리스트 상위 2개 완료, 일정 공유" },
      ];
  if (answerMap.q2_tripType === "far_abroad") {
    phases.unshift({
      phase: "출발 30~14일 전",
      title: "서류·보험",
      detail: "여권·비자·여행자보험 유효기간 확인",
    });
  }
  return phases.slice(0, 6);
}

function buildBlockerFocus(answerMap) {
  const blocker = answerMap.q9_blocker;
  const id = blocker === "other" ? "block_info" : blocker;
  const map = {
    block_budget: {
      blockerId: "block_budget",
      title: "예산 초과 우려를 줄이는 순서",
      priorities: [
        "예산 가이드 항목별 상한을 먼저 고정",
        "숙박·교통만 예약 확정, 체험은 현장 결정",
        "지출 추적 템플릿을 여행 전에 만든다",
      ],
    },
    block_time: {
      blockerId: "block_time",
      title: "준비 시간 부족을 줄이는 순서",
      priorities: [
        "출발 전 준비 타임라인 상위 1단계만 이번 주 완료",
        "비교는 2안까지만, 3안 이상 금지",
        "오늘 할 수 있는 시간에 맞춰 행동 1개만",
      ],
    },
    block_info: {
      blockerId: "block_info",
      title: "정보 부족을 줄이는 순서",
      priorities: [
        "비교 기준(예산·이동·휴식) 3가지를 먼저 고정",
        "추천 권역 2곳만 깊게 조사",
        "확정 후에만 세부 일정 채우기",
      ],
    },
    block_coord: {
      blockerId: "block_coord",
      title: "동행 조율을 줄이는 순서",
      priorities: [
        "비협상 3가지(예산·숙소·이동)를 먼저 공유",
        "일정은 ‘블록’ 단위로만 합의",
        "역할(예약·짐·이동)을 1인씩 분담",
      ],
    },
  };
  const base = map[id] || map.block_info;
  if (blocker === "other" && answerMap.q9_blocker_text) {
    return {
      ...base,
      blockerId: "other",
      title: `${answerMap.q9_blocker_text.trim()} 대응 순서`,
    };
  }
  return base;
}

function buildChecklistV3(answerMap, blockerFocus) {
  const blockerId = blockerFocus.blockerId;
  const topLabels = {
    block_budget: ["예산 상한·항목별 한도 메모", "숙소·교통 예약 또는 홀드"],
    block_time: ["이번 주 출발 전 준비 1단계 완료", "비교표 2안만 작성 (30분)"],
    block_info: ["후보지 비교표 (가격·이동·취소규정)", "추천 권역 2곳 리서치"],
    block_coord: ["동행과 비협상 3가지 공유", "역할 분담(예약·짐·이동) 확정"],
    other: ["막는 요인 1줄 정리 후 우선 행동 1개", "숙소 예약 또는 홀드"],
  };
  const tops = topLabels[blockerId] || topLabels.block_info;
  const list = tops.map((label, i) => ({
    id: `chk_${i + 1}`,
    label,
    done: false,
    sortOrder: i + 1,
  }));
  if (answerMap.q6_companion !== "solo") {
    list.push({ id: "chk_3", label: "동행과 일정·역할 공유", done: false, sortOrder: 3 });
  }
  list.push({ id: "chk_4", label: "입장료·체험 예산 확인", done: false, sortOrder: 4 });
  if (answerMap.q2_tripType === "far_abroad") {
    list.push({
      id: "chk_5",
      label: "여권·비자·보험 유효성 확인",
      done: false,
      sortOrder: 5,
    });
  }
  return list.slice(0, 6).map((item, index) => ({
    ...item,
    id: `chk_${index + 1}`,
    sortOrder: index + 1,
  }));
}

function buildTimelineLabels(answerMap) {
  const urgent = answerMap.q5_departure === "within_2w" || answerMap.q5_departure === "within_1m";
  const shortTrip = ["2d1n", "3d2n"].includes(answerMap.q3_duration);
  if (urgent) {
    return {
      nearTerm: "출발 전 할 일",
      longTerm: shortTrip ? null : "여행 후 정리",
      showLongTerm: !shortTrip,
    };
  }
  return {
    nearTerm: "7일 안에 할 일",
    longTerm: "30일 안에 할 일",
    showLongTerm: true,
  };
}

function buildPlanActions(answerMap) {
  const urgent = answerMap.q5_departure === "within_2w" || answerMap.q5_departure === "within_1m";
  if (urgent) {
    return {
      plan7d: [
        "오늘: 추천 권역 1곳만 30분 리서치 (이동·숙박 1줄 메모)",
        "3일 내: 숙소 1건 예약 또는 홀드",
        "출발 전: 이동편·현지 이동 수단 확정",
      ],
      plan30d: ["여행 후: 지출을 예산 가이드와 비교", "다음 여행용 체크리스트 저장"],
    };
  }
  return {
    plan7d: [
      "오늘: 추천 권역 1곳만 30분 리서치 (이동·숙박 1줄 메모)",
      "3일 내: 숙소 1건 예약 또는 홀드",
      "7일 내: 이동편·현지 이동 수단 확정",
    ],
    plan30d: ["여행 후: 지출을 예산 가이드와 비교", "다음 여행용 체크리스트 템플릿 저장"],
  };
}

function buildPlanV3(answerMap) {
  const goalRaw = answerMap.q1_goal;
  const goalForSplit = goalRaw === "other" ? "rest" : goalRaw;
  const constraints = Array.isArray(answerMap.q8_constraints) ? answerMap.q8_constraints : [];
  const constraintsLabel = constraints
    .map((item) => (item === "other" ? answerMap.q8_constraints_text || "기타" : getLabel("q8_constraints", item)))
    .join(", ");

  const budgetSplit = createBudgetSplit(goalForSplit);
  const blockerFocus = buildBlockerFocus(answerMap);
  const locationHints = buildLocationHints(answerMap);
  const budgetGuide = buildBudgetGuide(answerMap, budgetSplit);
  const prepTimeline = buildPrepTimeline(answerMap);
  const timelineLabels = buildTimelineLabels(answerMap);
  const planActions = buildPlanActions(answerMap);

  const confidence = Math.min(
    95,
    60 + Object.keys(answerMap).filter((k) => !k.endsWith("_text")).length * 2 + (constraints.length > 0 ? 5 : 0),
  );

  const blockerLine = `주요 방해요인 '${resolveAnswer(answerMap, "q9_blocker")}' — ${blockerFocus.priorities[0]}`;

  const result = {
    summary: `${resolveAnswer(answerMap, "q2_tripType")} ${resolveAnswer(answerMap, "q3_duration")} · ${resolveAnswer(answerMap, "q1_goal")} · ${resolveAnswer(answerMap, "q6_companion")}`,
    whyThisPlan: [
      `출발이 ${resolveAnswer(answerMap, "q5_departure")}이고 예산이 ${budgetGuide.totalRangeLabel}이므로 초기 예약과 비용 통제를 우선합니다.`,
      `여행 목표 '${resolveAnswer(answerMap, "q1_goal")}'에 맞춰 '${resolveAnswer(answerMap, "q7_goalBranch")}' 중심으로 일정을 설계합니다.`,
      blockerLine,
      `회피조건(${constraintsLabel || "없음"})을 일정 필터로 반영합니다.`,
    ],
    locationHints,
    budgetSplit,
    budgetGuide,
    prepTimeline,
    timelineLabels,
    plan7d: planActions.plan7d,
    plan30d: planActions.plan30d,
    checklist: buildChecklistV3(answerMap, blockerFocus),
    blockerFocus,
    firstActionToday:
      answerMap.q10_commitment === "commit_15m"
        ? "오늘 15분: 추천 권역 1곳만 검색해 이동·숙박 1줄 메모"
        : answerMap.q10_commitment === "commit_1h"
          ? "오늘 1시간: 숙소·교통 비교표 작성 후 1건 예약"
          : "오늘 반나절: 출발 전 준비 1단계와 예약을 한 번에 진행",
    confidence,
    followupNeeded: confidence < 70,
    followups:
      confidence < 70
        ? [
            { id: "f1_destination", title: "우선순위 권역 1곳을 정해주세요." },
            { id: "f2_nonnegotiable", title: "반드시 지키고 싶은 조건 1가지를 적어주세요." },
          ]
        : [],
  };

  if (answerMap.q5_departure === "within_2w") {
    result.plan7d[0] = "출발 임박: 오늘 숙소·이동 예약 우선 확정";
  }

  return result;
}

module.exports = {
  buildPlanV3,
  resolveAnswer,
  resolveBudgetMid,
  createBudgetSplit,
  buildLocationHints,
  buildBudgetGuide,
  buildPrepTimeline,
  buildBlockerFocus,
  buildTimelineLabels,
};
