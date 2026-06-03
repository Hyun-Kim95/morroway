const LABELS = {
  fq1_life_stage: {
    early20: "20대 초반",
    late20: "20대 후반",
    "30s": "30대",
    "40plus": "40대 이상",
  },
  fq2_aspiration: {
    business: "사업·창업",
    career: "커리어",
    stability: "안정·가족",
    freedom: "시간·자유",
    other: "기타",
  },
  fq3_risk: { conservative: "안정", balanced: "균형", aggressive: "도전" },
  fq4_horizon: { "5y": "5년", "10y": "10년", life: "평생" },
  fq5_path: { cafe: "카페·소상공", employee: "직장인", hybrid: "부업+본업", other: "기타" },
  fq6_health: { high: "최우선", medium: "균형", later: "나중에" },
  fq7_family: { solo: "개인", partner: "파트너", family: "가족·부양" },
  fq8_milestone: {
    first_save: "첫 1천만",
    asset: "자산 5천만+",
    income: "소득 구조 변경",
  },
  fq9_commitment: { "30m": "30분", "1h": "1시간", "2h": "2시간+" },
};

function getLabel(questionId, optionId) {
  const map = LABELS[questionId];
  if (!map) return optionId || "";
  return map[optionId] || optionId || "";
}

module.exports = { getLabel, LABELS };
