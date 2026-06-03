const futureSet = require("../question-sets/future-goal.v1.json");
const { getLabel } = require("./futureLabels");
const { validateAnswersForSet } = require("./answerValidation");

function pathScenarios(answerMap) {
  const path = answerMap.fq5_path;
  if (path === "cafe") {
    return ["카페 창업 성공", "카페 maybe", "직장 병행"];
  }
  if (path === "employee") {
    return ["전문직 성장", "이직·승진", "사이드 프로젝트"];
  }
  if (path === "hybrid") {
    return ["본업 안정", "부업 확대", "전환 준비"];
  }
  return ["낙관 시나리오", "기본 시나리오", "보수 시나리오"];
}

function buildPlan(answerMap) {
  const aspiration = getLabel("fq2_aspiration", answerMap.fq2_aspiration);
  const horizon = getLabel("fq4_horizon", answerMap.fq4_horizon);
  const path = getLabel("fq5_path", answerMap.fq5_path);
  const risk = getLabel("fq3_risk", answerMap.fq3_risk);
  const scenarios = pathScenarios(answerMap);

  return {
    summary: `${horizon} 관점 — ${aspiration} 방향, ${path} 경로 초안`,
    whyThisPlan: [
      `현재 단계: ${getLabel("fq1_life_stage", answerMap.fq1_life_stage)}`,
      `리스크 성향: ${risk}`,
      `건강: ${getLabel("fq6_health", answerMap.fq6_health)}`,
      `마일스톤: ${getLabel("fq8_milestone", answerMap.fq8_milestone)}`,
    ],
    goal: aspiration,
    horizonLabel: horizon,
    scenarioHints: scenarios,
    plan7d: ["24–30열 활동·자본 1칸씩 구체화", "모토 한 줄 작성"],
    plan30d: ["40–50열 지출·건강 목표 적기", "시나리오 3줄 비교"],
    checklist: [
      { id: "fg_chk_1", label: "연령대별 매트릭스 1행 이상 채우기", done: false, sortOrder: 1 },
      { id: "fg_chk_2", label: "시나리오 라벨 검토", done: false, sortOrder: 2 },
    ],
    firstActionToday: "24–30 구간 예상 활동 칸에 이번 주 행동 적기",
    generation: { mode: "rule", fallbackUsed: false },
  };
}

const questionSet = futureSet;

function validateAnswers(answerMap) {
  return validateAnswersForSet(answerMap, questionSet);
}

module.exports = { buildPlan, validateAnswers, questionSet };
