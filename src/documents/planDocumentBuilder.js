const { sumItineraryCost, sumExpenseRows } = require("./validateUserDecisions");
const { defaultTravelUserDecisions, companionLabel } = require("./seedTravelItinerary");
const { buildDurationLabel } = require("./travelDateUtils");
const { defaultSalaryUserDecisions: seedSalaryDecisions } = require("./seedSalaryDecisions");
const { defaultFutureUserDecisions: seedFutureDecisions } = require("./seedFutureDecisions");

const FUTURE_AGE_BANDS = ["24-30", "30-40", "40-50", "50-60", "60-70", "70-80", "80-95", "95+"];
const FUTURE_ROW_IDS = [
  { id: "activities", label: "예상 활동" },
  { id: "motto", label: "모토" },
  { id: "capital", label: "예상 자본" },
  { id: "expenses", label: "예상 지출" },
  { id: "health", label: "건강관리" },
];

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatWon(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "-";
  return `${n.toLocaleString("ko-KR")}원`;
}

function resolveTravelDecisions(answerMap, result, userDecisions) {
  const base = defaultTravelUserDecisions(answerMap, result);
  const merged = { ...base, ...(userDecisions || {}) };
  if (!merged.members && answerMap) {
    merged.members = companionLabel(answerMap);
  }
  if (merged.startDate && merged.endDate) {
    merged.durationLabel = buildDurationLabel(merged.startDate, merged.endDate, answerMap || {});
  }
  if (!Array.isArray(merged.itineraryRows) || merged.itineraryRows.length === 0) {
    merged.itineraryRows = base.itineraryRows;
  }
  const rowSum = sumItineraryCost(merged.itineraryRows);
  if (!merged.totalCostOverride) {
    merged.totalCost = rowSum > 0 ? rowSum : merged.totalCost;
  }
  return merged;
}

function buildTravelDocument(answerMap, result, userDecisions, disclaimer) {
  const decisions = resolveTravelDecisions(answerMap, result, userDecisions);
  const rowSum = sumItineraryCost(decisions.itineraryRows);
  const costMismatch = rowSum > 0 && Number(decisions.totalCost) !== rowSum;

  const document = {
    templateId: "travel-doc.v1",
    header: {
      tripTitle: decisions.tripTitle,
      members: decisions.members,
      startDate: decisions.startDate,
      endDate: decisions.endDate,
      durationLabel: decisions.durationLabel,
      totalCost: decisions.totalCost,
      rowSum,
      costMismatch,
    },
    itineraryRows: decisions.itineraryRows,
    supplement: {
      summary: result.summary,
      budgetRange: result.budgetGuide && result.budgetGuide.totalRangeLabel,
    },
  };

  const html = renderTravelHtml(document, disclaimer);
  return { document, html, userDecisions: decisions };
}

function renderTravelHtml(document, disclaimer) {
  const d = disclaimer || { text: "Morroway는 계획 작성을 돕는 참고 도구입니다." };
  const rows = document.itineraryRows
    .map(
      (row) => `<tr>
        <td>${escapeHtml(row.dayLabel)}</td>
        <td>${escapeHtml(row.time)}</td>
        <td>${escapeHtml(row.destination)}</td>
        <td>${escapeHtml(row.content)}</td>
        <td>${escapeHtml(row.address || "")}</td>
        <td class="num">${row.cost ? formatWon(row.cost) : "-"}</td>
      </tr>`,
    )
    .join("");

  const mismatchNote = document.header.costMismatch
    ? `<p class="mw-doc-note">표 행 비용 합계(${formatWon(document.header.rowSum)})와 총예상비용이 다릅니다. 참고용으로 확인하세요.</p>`
    : "";

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(document.header.tripTitle)}</title>
  <style>
    body { font-family: "Malgun Gothic", "Apple SD Gothic Neo", sans-serif; margin: 24px; color: #1a1a1a; }
    h1 { text-align: center; font-size: 1.5rem; margin-bottom: 8px; }
    .meta { text-align: center; margin-bottom: 20px; font-size: 0.95rem; }
    .meta span { margin: 0 12px; }
    table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
    th, td { border: 1px solid #333; padding: 8px 6px; vertical-align: top; }
    th { background: #e8eaf6; font-weight: 600; }
    td.num { text-align: right; white-space: nowrap; }
    .total { margin-top: 12px; text-align: right; font-weight: bold; }
    .disclaimer { margin-top: 24px; font-size: 0.75rem; color: #555; border-top: 1px solid #ccc; padding-top: 12px; }
    .supplement { margin-bottom: 16px; font-size: 0.9rem; color: #333; }
    @media print {
      body { margin: 12mm; }
      thead { display: table-header-group; }
      tr { page-break-inside: avoid; }
    }
  </style>
</head>
<body class="mw-print-document">
  <h1>${escapeHtml(document.header.tripTitle)}</h1>
  <p class="meta">
    ${document.header.members ? `<span><strong>동행</strong> ${escapeHtml(document.header.members)}</span>` : ""}
    <span><strong>여행기간</strong> ${escapeHtml(document.header.startDate || "")} ~ ${escapeHtml(document.header.endDate || "")}</span>
    ${document.header.durationLabel ? `<span>(${escapeHtml(document.header.durationLabel)})</span>` : ""}
    <span><strong>총예상비용</strong> ${formatWon(document.header.totalCost)}</span>
  </p>
  ${document.supplement.summary ? `<p class="supplement">${escapeHtml(document.supplement.summary)}</p>` : ""}
  ${mismatchNote}
  <table>
    <thead>
      <tr>
        <th>구분</th><th>시간</th><th>목적지</th><th>내용</th><th>주소</th><th>예상비용</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <p class="total">합계(행 기준): ${formatWon(document.header.rowSum)}</p>
  <p class="disclaimer">${escapeHtml(d.text)} 주소·상호·비용은 참고치이며 예약·법적 효력이 없습니다.</p>
</body>
</html>`;
}

function resolveSalaryDecisions(answerMap, result, userDecisions) {
  const base = seedSalaryDecisions(answerMap, result);
  return { ...base, ...(userDecisions || {}) };
}

function buildSalaryDocument(answerMap, result, userDecisions, disclaimer) {
  const decisions = resolveSalaryDecisions(answerMap, result, userDecisions);
  const income = Number(decisions.incomeTotal) || 0;
  const expenseSum = sumExpenseRows(decisions.expenseRows);
  const balanceMismatch = income > 0 && expenseSum > 0 && income !== expenseSum;
  const document = {
    templateId: "salary-doc.v1",
    decisions,
    income,
    expenseSum,
    balanceMismatch,
  };
  const html = renderSalaryHtml(document, disclaimer);
  return { document, html, userDecisions: decisions };
}

function renderSalaryHtml(document, disclaimer) {
  const d = disclaimer || { text: "Morroway는 계획 작성을 돕는 참고 도구입니다." };
  const dec = document.decisions;
  const expenseRows = (dec.expenseRows || [])
    .map(
      (r) => `<tr><td>${escapeHtml(r.category)}</td><td class="num">${r.amount}</td><td>${escapeHtml(r.detail || "")}</td></tr>`,
    )
    .join("");
  const goals = (dec.financialGoals || [])
    .map(
      (g, i) => `<section><h3>${i + 1}. ${escapeHtml(g.goalTitle)}</h3>
        <p>${escapeHtml(g.goalSummary || "")}</p>
        <ul>${(g.executionBullets || []).map((b) => `<li>${escapeHtml(b)}</li>`).join("")}</ul></section>`,
    )
    .join("");
  const mismatchNote = document.balanceMismatch
    ? `<p class="mw-doc-note">소득 합계(${dec.incomeTotal}만원)와 지출 합계(${document.expenseSum}만원)가 다릅니다. 참고용으로 확인하세요.</p>`
    : "";

  return `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"/><title>월급관리 계획표</title>
<style>
body{font-family:"Malgun Gothic",sans-serif;margin:24px;}
h1{text-align:center;} table{border-collapse:collapse;width:100%;margin:12px 0;}
th,td{border:1px solid #333;padding:8px;} th{background:#e8eaf6;}
.num{text-align:right;} .disclaimer{font-size:0.75rem;color:#555;margin-top:20px;}
</style></head><body class="mw-print-document">
<h1>${escapeHtml(dec.planTitle || "월 소득 및 지출계획서")}</h1>
<p style="text-align:center">단위: 만원</p>
${mismatchNote}
<table><thead><tr><th>구분</th><th>금액(만원)</th><th>세부</th></tr></thead>
<tbody>
<tr><td>월 소득(세후)</td><td class="num">${dec.incomeTotal}</td><td></td></tr>
${expenseRows}
<tr><td><strong>지출 합계</strong></td><td class="num"><strong>${document.expenseSum}</strong></td><td></td></tr>
</tbody></table>
<h2>재무목표와 실행계획</h2>${goals}
<p class="disclaimer">${escapeHtml(d.text)}</p></body></html>`;
}

function resolveFutureDecisions(answerMap, result, userDecisions) {
  const base = seedFutureDecisions(answerMap, result);
  const merged = { ...base, ...(userDecisions || {}) };
  if (!merged.ageMatrix || typeof merged.ageMatrix !== "object") {
    merged.ageMatrix = base.ageMatrix;
  }
  return merged;
}

function buildFutureDocument(answerMap, result, userDecisions, disclaimer) {
  const decisions = resolveFutureDecisions(answerMap, result, userDecisions);
  const document = { templateId: "future-doc.v1", decisions, ageBands: FUTURE_AGE_BANDS, rowIds: FUTURE_ROW_IDS };
  const html = renderFutureHtml(document, disclaimer);
  return { document, html, userDecisions: decisions };
}

function renderFutureHtml(document, disclaimer) {
  const d = disclaimer || { text: "Morroway는 계획 작성을 돕는 참고 도구입니다." };
  const matrix = document.decisions.ageMatrix || {};
  const ageColStyle = (band, idx) => {
    const hues = [210, 180, 150, 120, 90, 60, 40, 25];
    const h = hues[idx % hues.length];
    return `background:hsl(${h},45%,92%)`;
  };
  const header = document.ageBands
    .map((b, idx) => `<th class="age-col" style="${ageColStyle(b, idx)}">${escapeHtml(b)}</th>`)
    .join("");
  const body = document.rowIds
    .map((row) => {
      const cells = document.ageBands
        .map((band) => `<td>${escapeHtml((matrix[row.id] && matrix[row.id][band]) || "")}</td>`)
        .join("");
      return `<tr><th>${escapeHtml(row.label)}</th>${cells}</tr>`;
    })
    .join("");

  return `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"/><title>미래목표 계획표</title>
<style>
body{font-family:"Malgun Gothic",sans-serif;margin:16px;font-size:0.75rem;}
h1{text-align:center;} table{border-collapse:collapse;width:100%;}
th,td{border:1px solid #333;padding:6px;vertical-align:top;}
thead th{background:#e8eaf6;} tbody th{background:#f5f5f5;}
.disclaimer{margin-top:16px;font-size:0.7rem;color:#555;}
</style></head><body class="mw-print-document">
<h1>${escapeHtml(document.decisions.planTitle || "연령대별 미래목표 계획표")}</h1>
<table><thead><tr><th>구분</th>${header}</tr></thead><tbody>${body}</tbody></table>
<p class="disclaimer">${escapeHtml(d.text)}</p></body></html>`;
}

function buildDocument({ topic, answerMap, result, userDecisions, disclaimer }) {
  if (topic === "travel") {
    return buildTravelDocument(answerMap, result, userDecisions, disclaimer);
  }
  if (topic === "salary") {
    return buildSalaryDocument(answerMap, result, userDecisions, disclaimer);
  }
  if (topic === "future-goal") {
    return buildFutureDocument(answerMap, result, userDecisions, disclaimer);
  }
  throw new Error(`Unsupported topic for document: ${topic}`);
}

module.exports = {
  buildDocument,
  buildTravelDocument,
  buildSalaryDocument,
  buildFutureDocument,
  renderTravelHtml,
  resolveTravelDecisions,
  defaultTravelUserDecisions,
  resolveSalaryDecisions,
  resolveFutureDecisions,
  escapeHtml,
  formatWon,
};
