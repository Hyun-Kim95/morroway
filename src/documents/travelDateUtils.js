const { getLabel } = require("../planner/travelLabels");

const DURATION_DAYS = {
  "2d1n": 2,
  "3d2n": 3,
  "4d3n": 4,
  "5d_plus": 5,
};

const DEPARTURE_OFFSET_DAYS = {
  within_2w: 14,
  within_1m: 30,
  within_3m: 60,
  flexible: 45,
};

const WEEKDAY_KO = ["일", "월", "화", "수", "목", "금", "토"];

function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseIsoDate(iso) {
  if (!iso || typeof iso !== "string") return null;
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return Number.isNaN(d.getTime()) ? null : d;
}

function addDays(iso, days) {
  const d = parseIsoDate(iso);
  if (!d) return iso;
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

function tripDayCount(answerMap) {
  return DURATION_DAYS[answerMap.q3_duration] || 3;
}

function suggestStartDate(answerMap) {
  const offset = DEPARTURE_OFFSET_DAYS[answerMap.q5_departure] ?? 30;
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return toIsoDate(d);
}

function suggestEndDate(answerMap, startDate) {
  const days = tripDayCount(answerMap);
  return addDays(startDate, Math.max(0, days - 1));
}

function formatShortDate(iso) {
  const d = parseIsoDate(iso);
  if (!d) return "";
  return `${d.getMonth() + 1}/${d.getDate()}(${WEEKDAY_KO[d.getDay()]})`;
}

function formatDayLabel(startDate, dayIndex) {
  const iso = addDays(startDate, dayIndex);
  return `${dayIndex + 1}일차 ${formatShortDate(iso)}`;
}

function buildDurationLabel(startDate, endDate, answerMap) {
  const dur = getLabel("q3_duration", answerMap.q3_duration) || "";
  if (startDate && endDate) {
    return `${startDate} ~ ${endDate}${dur ? ` (${dur})` : ""}`;
  }
  return dur || "";
}

function defaultDayLabelsFromStart(startDate, answerMap) {
  const count = tripDayCount(answerMap);
  const labels = [];
  for (let i = 0; i < count; i += 1) {
    labels.push(formatDayLabel(startDate, i));
  }
  return labels;
}

function isValidIsoDateString(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !!parseIsoDate(value);
}

module.exports = {
  DURATION_DAYS,
  toIsoDate,
  parseIsoDate,
  addDays,
  tripDayCount,
  suggestStartDate,
  suggestEndDate,
  formatShortDate,
  formatDayLabel,
  buildDurationLabel,
  defaultDayLabelsFromStart,
  isValidIsoDateString,
};
