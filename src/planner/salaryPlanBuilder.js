const salarySet = require("../question-sets/salary.v1.json");
const { getLabel } = require("./salaryLabels");
const { validateAnswersForSet } = require("./answerValidation");

const INCOME_MID = {
  under_200: 180,
  "200_300": 250,
  "300_400": 350,
  "400_plus": 450,
  other: 190,
};

const SAVINGS_SHARE = { low: 0.15, mid: 0.32, high: 0.45 };
const FIXED_SHARE = { light: 0.22, medium: 0.28, heavy: 0.38 };

function resolveIncomeMid(answerMap) {
  const band = answerMap.sq1_income_band;
  if (band === "other") {
    const text = answerMap.sq1_income_band_text;
    const nums = typeof text === "string" ? text.match(/\d+/g) : null;
    if (nums && nums.length) return Number(nums[0]);
    return INCOME_MID.other;
  }
  return INCOME_MID[band] ?? INCOME_MID.other;
}

function buildPlan(answerMap) {
  const incomeTotal = resolveIncomeMid(answerMap);
  const savingsPct = Math.round((SAVINGS_SHARE[answerMap.sq3_savings_goal] || 0.32) * 100);
  const fixedBase = FIXED_SHARE[answerMap.sq4_fixed_burden] || 0.28;
  const savings = Math.round(incomeTotal * (savingsPct / 100));
  const fixed = Math.round(incomeTotal * fixedBase);
  const annual = Math.max(8, Math.round(incomeTotal * 0.07));
  let variable = incomeTotal - savings - fixed - annual;
  if (variable < 10) variable = incomeTotal - savings - fixed;
  if (variable < 5) variable = Math.round(incomeTotal * 0.25);

  const goals = Array.isArray(answerMap.sq6_goals) ? answerMap.sq6_goals : ["emergency"];
  const goalLabels = goals.map((g) => getLabel("sq6_goals", g));

  const incomeType = getLabel("sq2_income_type", answerMap.sq2_income_type);
  const review = getLabel("sq10_review", answerMap.sq10_review);

  return {
    summary: `세후 월 ${incomeTotal}만원 기준 — 저축 ${savings}만·고정 ${fixed}만·변동 ${variable}만 배분 초안`,
    whyThisPlan: [
      `소득 형태: ${incomeType}`,
      `저축 목표 비중 약 ${savingsPct}%`,
      `고정비 부담: ${getLabel("sq4_fixed_burden", answerMap.sq4_fixed_burden)}`,
      `점검 주기: ${review}`,
    ],
    goal: goalLabels[0] ? `${goalLabels[0]}을(를) 우선하는 월간 계획` : "월간 재무 균형",
    budgetSplit: {
      savings: savingsPct,
      fixed: Math.round((fixed / incomeTotal) * 100),
      variable: Math.round((variable / incomeTotal) * 100),
      annual: Math.round((annual / incomeTotal) * 100),
    },
    plan7d: [
      "지출 카테고리 실제 금액 입력",
      "고정비 자동이체·날짜 확인",
      "저축 계좌 분리 이체 설정",
    ],
    plan30d: [
      "소득·지출 합계 일치 여부 점검",
      "재무목표 1개 실행 항목 완료",
      `${review} 리뷰 루틴 고정`,
    ],
    checklist: [
      { id: "sal_chk_1", label: "만원 단위 지출표 초안 검토", done: false, sortOrder: 1 },
      { id: "sal_chk_2", label: "비상금 목표 금액 적기", done: false, sortOrder: 2 },
      { id: "sal_chk_3", label: "부채 상환 일정 확인", done: false, sortOrder: 3 },
    ],
    firstActionToday: "지출표에서 변동비 1항목 실제 금액으로 수정",
    incomeGuide: {
      incomeTotal,
      savings,
      fixed,
      variable,
      annual,
      goals: goalLabels,
      debt: getLabel("sq5_debt", answerMap.sq5_debt),
      emergency: getLabel("sq7_emergency", answerMap.sq7_emergency),
    },
    generation: { mode: "rule", fallbackUsed: false },
  };
}

const questionSet = salarySet;

function validateAnswers(answerMap) {
  return validateAnswersForSet(answerMap, questionSet);
}

module.exports = { buildPlan, validateAnswers, questionSet };
