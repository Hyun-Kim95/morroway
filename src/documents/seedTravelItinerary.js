const { getLabel } = require("../planner/travelLabels");
const {
  suggestStartDate,
  suggestEndDate,
  buildDurationLabel,
  defaultDayLabelsFromStart,
  formatDayLabel,
} = require("./travelDateUtils");

function companionLabel(answerMap) {
  const id = answerMap.q6_companion;
  if (!id) return "";
  if (id === "other") {
    const text = answerMap.q6_companion_text;
    return typeof text === "string" && text.trim() ? text.trim() : "기타";
  }
  return getLabel("q6_companion", id) || "";
}

function seedTravelItinerary(answerMap, result, startDate) {
  const rows = [];
  const dayLabels = startDate
    ? defaultDayLabelsFromStart(startDate, answerMap)
    : Array.from({ length: 3 }, (_, i) => `${i + 1}일차`);
  let dayIndex = 0;
  const nextDay = () => {
    const label = dayLabels[Math.min(dayIndex, dayLabels.length - 1)];
    dayIndex += 1;
    return label;
  };

  const region =
    (Array.isArray(result.locationHints) && result.locationHints[0] && result.locationHints[0].regionLabel) ||
    "여행지";

  if (Array.isArray(result.prepTimeline)) {
    result.prepTimeline.forEach((item, i) => {
      rows.push({
        dayLabel: nextDay(),
        time: `${9 + i * 2}:00`,
        destination: region,
        content: `${item.title || item.phase} — ${item.detail || ""}`.trim(),
        address: "",
        cost: 0,
      });
    });
  }

  if (Array.isArray(result.plan7d)) {
    result.plan7d.forEach((line, i) => {
      rows.push({
        dayLabel: dayLabels[Math.min(i, dayLabels.length - 1)] || (startDate ? formatDayLabel(startDate, 0) : "1일차"),
        time: `${10 + i}:00`,
        destination: region,
        content: String(line),
        address: "",
        cost: 0,
      });
    });
  }

  if (rows.length < 2 && Array.isArray(result.checklist)) {
    result.checklist.slice(0, 4).forEach((item, i) => {
      rows.push({
        dayLabel: dayLabels[Math.min(i, dayLabels.length - 1)] || "1일차",
        time: `${14 + i}:00`,
        destination: region,
        content: item.label || "준비 항목",
        address: "",
        cost: 0,
      });
    });
  }

  if (rows.length === 0) {
    rows.push({
      dayLabel: dayLabels[0] || "1일차",
      time: "10:00",
      destination: region,
      content: result.firstActionToday || "여행 준비 시작",
      address: "",
      cost: 0,
    });
  }

  return rows;
}

function defaultTravelUserDecisions(answerMap, result) {
  const startDate = suggestStartDate(answerMap);
  const endDate = suggestEndDate(answerMap, startDate);
  const durationLabel = buildDurationLabel(startDate, endDate, answerMap);
  const tripTitle =
    (result.summary && result.summary.split("·")[0].trim()) || `${getLabel("q2_tripType", answerMap.q2_tripType)} 여행`;
  const rows = seedTravelItinerary(answerMap, result, startDate);
  const totalCost = rows.reduce((s, r) => s + (Number(r.cost) || 0), 0);

  return {
    tripTitle: tripTitle.endsWith("계획표") ? tripTitle : `${tripTitle}계획표`,
    companionId: answerMap.q6_companion || "",
    members: companionLabel(answerMap),
    startDate,
    endDate,
    durationLabel,
    selectedRegion:
      (result.locationHints && result.locationHints[0] && result.locationHints[0].regionLabel) || "",
    totalCost,
    totalCostOverride: false,
    itineraryRows: rows,
  };
}

module.exports = {
  seedTravelItinerary,
  defaultTravelUserDecisions,
  companionLabel,
};
