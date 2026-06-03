const { isValidIsoDateString } = require("./travelDateUtils");

const TRAVEL_REQUIRED = ["tripTitle", "startDate", "endDate"];
const FUTURE_AGE_BANDS = ["24-30", "30-40", "40-50", "50-60", "60-70", "70-80", "80-95", "95+"];
const FUTURE_ROW_IDS = ["activities", "motto", "capital", "expenses", "health"];

function validateTravelUserDecisions(userDecisions) {
  const errors = [];
  if (!userDecisions || typeof userDecisions !== "object") {
    return { ok: false, errors: [{ field: "userDecisions", reason: "required" }] };
  }
  for (const field of TRAVEL_REQUIRED) {
    if (field === "startDate" || field === "endDate") {
      if (!isValidIsoDateString(userDecisions[field])) {
        errors.push({ field, reason: "required" });
      }
      continue;
    }
    if (!userDecisions[field] || typeof userDecisions[field] !== "string" || !userDecisions[field].trim()) {
      errors.push({ field, reason: "required" });
    }
  }
  if (
    isValidIsoDateString(userDecisions.startDate) &&
    isValidIsoDateString(userDecisions.endDate) &&
    userDecisions.endDate < userDecisions.startDate
  ) {
    errors.push({ field: "endDate", reason: "before_start" });
  }
  const rows = userDecisions.itineraryRows;
  if (!Array.isArray(rows) || rows.length < 1) {
    errors.push({ field: "itineraryRows", reason: "min_one_row" });
  } else {
    rows.forEach((row, index) => {
      if (!row || typeof row !== "object") {
        errors.push({ field: `itineraryRows[${index}]`, reason: "invalid" });
        return;
      }
      for (const col of ["dayLabel", "time", "destination", "content"]) {
        if (!row[col] || typeof row[col] !== "string" || !String(row[col]).trim()) {
          errors.push({ field: `itineraryRows[${index}].${col}`, reason: "required" });
        }
      }
    });
  }
  return { ok: errors.length === 0, errors };
}

function sumItineraryCost(rows) {
  if (!Array.isArray(rows)) return 0;
  return rows.reduce((acc, row) => {
    const n = Number(row && row.cost);
    return acc + (Number.isFinite(n) && n >= 0 ? n : 0);
  }, 0);
}

function sumExpenseRows(rows) {
  if (!Array.isArray(rows)) return 0;
  return rows.reduce((acc, row) => {
    const n = Number(row && row.amount);
    return acc + (Number.isFinite(n) && n >= 0 ? n : 0);
  }, 0);
}

function validateSalaryUserDecisions(userDecisions) {
  const errors = [];
  if (!userDecisions || typeof userDecisions !== "object") {
    return { ok: false, errors: [{ field: "userDecisions", reason: "required" }] };
  }
  const income = Number(userDecisions.incomeTotal);
  if (!Number.isFinite(income) || income <= 0) {
    errors.push({ field: "incomeTotal", reason: "required" });
  }
  const incomeRows = userDecisions.incomeRows;
  if (!Array.isArray(incomeRows) || incomeRows.length < 1) {
    errors.push({ field: "incomeRows", reason: "min_one_row" });
  } else {
    incomeRows.forEach((row, index) => {
      if (!row || !row.category || !String(row.category).trim()) {
        errors.push({ field: `incomeRows[${index}].category`, reason: "required" });
      }
      if (!Number.isFinite(Number(row.amount)) || Number(row.amount) < 0) {
        errors.push({ field: `incomeRows[${index}].amount`, reason: "invalid" });
      }
    });
  }
  const expenseRows = userDecisions.expenseRows;
  if (!Array.isArray(expenseRows) || expenseRows.length < 1) {
    errors.push({ field: "expenseRows", reason: "min_one_row" });
  } else {
    expenseRows.forEach((row, index) => {
      if (!row || !row.category || !String(row.category).trim()) {
        errors.push({ field: `expenseRows[${index}].category`, reason: "required" });
      }
      if (!Number.isFinite(Number(row.amount)) || Number(row.amount) < 0) {
        errors.push({ field: `expenseRows[${index}].amount`, reason: "invalid" });
      }
    });
  }
  const goals = userDecisions.financialGoals;
  if (!Array.isArray(goals) || goals.length < 1) {
    errors.push({ field: "financialGoals", reason: "min_one_goal" });
  } else {
    goals.forEach((g, index) => {
      if (!g || !g.goalTitle || !String(g.goalTitle).trim()) {
        errors.push({ field: `financialGoals[${index}].goalTitle`, reason: "required" });
      }
      const bullets = g.executionBullets;
      if (!Array.isArray(bullets) || bullets.length < 1 || !bullets.some((b) => String(b).trim())) {
        errors.push({ field: `financialGoals[${index}].executionBullets`, reason: "required" });
      }
    });
  }
  return { ok: errors.length === 0, errors };
}

function validateFutureUserDecisions(userDecisions) {
  const errors = [];
  if (!userDecisions || typeof userDecisions !== "object") {
    return { ok: false, errors: [{ field: "userDecisions", reason: "required" }] };
  }
  const matrix = userDecisions.ageMatrix;
  if (!matrix || typeof matrix !== "object") {
    errors.push({ field: "ageMatrix", reason: "required" });
    return { ok: false, errors };
  }
  let filledCells = 0;
  for (const rowId of FUTURE_ROW_IDS) {
    const row = matrix[rowId];
    if (!row || typeof row !== "object") {
      errors.push({ field: `ageMatrix.${rowId}`, reason: "required" });
      continue;
    }
    for (const band of FUTURE_AGE_BANDS) {
      const val = row[band];
      if (typeof val === "string" && val.trim()) filledCells += 1;
    }
  }
  if (filledCells < 3) {
    errors.push({ field: "ageMatrix", reason: "min_filled_cells" });
  }
  return { ok: errors.length === 0, errors };
}

function validateUserDecisionsForTopic(topic, userDecisions) {
  if (topic === "travel") return validateTravelUserDecisions(userDecisions);
  if (topic === "salary") return validateSalaryUserDecisions(userDecisions);
  if (topic === "future-goal") return validateFutureUserDecisions(userDecisions);
  return { ok: false, errors: [{ field: "topic", reason: "unsupported" }] };
}

module.exports = {
  validateTravelUserDecisions,
  validateSalaryUserDecisions,
  validateFutureUserDecisions,
  validateUserDecisionsForTopic,
  sumItineraryCost,
  sumExpenseRows,
  TRAVEL_REQUIRED,
  FUTURE_AGE_BANDS,
  FUTURE_ROW_IDS,
};
