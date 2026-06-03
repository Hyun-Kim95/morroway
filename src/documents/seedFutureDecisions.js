const FUTURE_AGE_BANDS = ["24-30", "30-40", "40-50", "50-60", "60-70", "70-80", "80-95", "95+"];
const FUTURE_ROW_IDS = ["activities", "motto", "capital", "expenses", "health"];

function emptyMatrix() {
  const ageMatrix = {};
  for (const rowId of FUTURE_ROW_IDS) {
    ageMatrix[rowId] = {};
    for (const band of FUTURE_AGE_BANDS) {
      ageMatrix[rowId][band] = "";
    }
  }
  return ageMatrix;
}

function defaultFutureUserDecisions(answerMap, result) {
  const ageMatrix = emptyMatrix();
  const aspiration =
    (result && result.goal) ||
    (answerMap && answerMap.fq2_aspiration === "business"
      ? "사업·창업"
      : "장기 목표");
  const path = answerMap && answerMap.fq5_path;
  const scenarios =
    (result && result.scenarioHints) ||
    (path === "cafe"
      ? ["카페 창업 성공", "카페 maybe", "직장 병행"]
      : ["낙관", "기본", "보수"]);

  ageMatrix.activities["24-30"] = `학습·시도: ${aspiration}`;
  ageMatrix.activities["30-40"] = "역량·네트워크 확장";
  ageMatrix.motto["24-30"] = "작게 시작·기록";
  ageMatrix.capital["24-30"] = scenarios[0] || "";
  ageMatrix.capital["30-40"] = scenarios[1] || "";
  ageMatrix.capital["40-50"] = scenarios[2] || "";
  ageMatrix.expenses["30-40"] = "주거·가족 비용 검토";
  ageMatrix.health["24-30"] =
    answerMap && answerMap.fq6_health === "high"
      ? "주 3회 운동·수면 루틴"
      : "기본 건강검진·수면";

  return {
    planTitle: "연령대별 미래목표 계획표",
    ageMatrix,
    scenarioLabels: scenarios,
  };
}

module.exports = {
  defaultFutureUserDecisions,
  emptyMatrix,
  FUTURE_AGE_BANDS,
  FUTURE_ROW_IDS,
};
