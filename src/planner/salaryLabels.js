const LABELS = {
  sq1_income_band: {
    under_200: "200만원 미만",
    "200_300": "200~300만원",
    "300_400": "300~400만원",
    "400_plus": "400만원 이상",
    other: "기타",
  },
  sq2_income_type: {
    employee: "직장 급여",
    freelance: "프리랜스·사업",
    mixed: "복합",
  },
  sq3_savings_goal: { low: "10% 이하", mid: "20~35%", high: "40% 이상" },
  sq4_fixed_burden: { light: "가벼움", medium: "보통", heavy: "무거움" },
  sq5_debt: { none: "없음", small: "소액", significant: "상환 계획 필요" },
  sq6_goals: {
    independence: "독립·자취 자금",
    debt_payoff: "부채 상환",
    emergency: "비상 예비",
    retirement: "노후·연금",
    other: "기타",
  },
  sq7_emergency: { "3m": "3개월", "6m": "6개월", "12m": "12개월" },
  sq8_housing: { family: "가족 거주", rent: "월세·전세", own: "자가" },
  sq9_lifestyle: { frugal: "절약", balanced: "균형", flexible: "여유" },
  sq10_review: { weekly: "매주", monthly: "매월", quarterly: "분기" },
  sq11_commitment: { "30m": "30분", "1h": "1시간", "2h": "2시간+" },
};

function getLabel(questionId, optionId) {
  const map = LABELS[questionId];
  if (!map) return optionId || "";
  return map[optionId] || optionId || "";
}

module.exports = { getLabel, LABELS };
