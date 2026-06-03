const GOAL_TEMPLATES = {
  independence: {
    goalTitle: "독립자금",
    goalSummary: "3년 내 목표 금액 설정",
    executionBullets: ["저축 계좌 자동이체", "전세·월세 시나리오 비교"],
  },
  debt_payoff: {
    goalTitle: "부채 상환",
    goalSummary: "이자·원금 상환 일정",
    executionBullets: ["상환 우선순위 정리", "추가 상환 여력 확인"],
  },
  emergency: {
    goalTitle: "비상예비자금",
    goalSummary: "생활비 N개월분",
    executionBullets: ["비상 전용 계좌 분리", "목표 금액 월 적립"],
  },
  retirement: {
    goalTitle: "노후자금",
    goalSummary: "연금·장기 저축",
    executionBullets: ["퇴직·개인연금 현황 점검", "정기 재무 리뷰"],
  },
};

function defaultSalaryUserDecisionsFromPlan(answerMap, result) {
  const guide = (result && result.incomeGuide) || {};
  const incomeTotal = guide.incomeTotal || 190;
  const savings = guide.savings ?? 72;
  const fixed = guide.fixed ?? 50;
  const variable = guide.variable ?? 55;
  const annual = guide.annual ?? 13;

  const goals = Array.isArray(answerMap.sq6_goals) ? answerMap.sq6_goals : ["emergency"];
  const financialGoals = goals
    .filter((g) => g !== "other")
    .map((g) => GOAL_TEMPLATES[g] || GOAL_TEMPLATES.emergency)
    .slice(0, 4);
  if (financialGoals.length === 0) {
    financialGoals.push(GOAL_TEMPLATES.emergency);
  }

  return {
    planTitle: "월 소득 및 지출계획서",
    incomeTotal,
    incomeRows: [{ category: "월 소득(세후)", amount: incomeTotal, detail: "" }],
    expenseRows: [
      { category: "저축", amount: savings, detail: "적금·투자·청약" },
      { category: "고정비", amount: fixed, detail: "주거·보험·구독" },
      { category: "변동비", amount: variable, detail: "식비·교통·용돈" },
      { category: "연간비정기", amount: annual, detail: "명절·경조·의류 등" },
    ],
    financialGoals,
  };
}

function staticSalaryFallback() {
  return {
    planTitle: "월 소득 및 지출계획서",
    incomeTotal: 190,
    incomeRows: [{ category: "월 소득(세후)", amount: 190, detail: "" }],
    expenseRows: [
      { category: "저축", amount: 72, detail: "" },
      { category: "고정비", amount: 50, detail: "" },
      { category: "변동비", amount: 55, detail: "" },
      { category: "연간비정기", amount: 13, detail: "" },
    ],
    financialGoals: [GOAL_TEMPLATES.emergency],
  };
}

function defaultSalaryUserDecisions(answerMap, result) {
  if (result && result.incomeGuide) {
    return defaultSalaryUserDecisionsFromPlan(answerMap, result);
  }
  return staticSalaryFallback();
}

module.exports = {
  defaultSalaryUserDecisions,
  defaultSalaryUserDecisionsFromPlan,
  GOAL_TEMPLATES,
};
