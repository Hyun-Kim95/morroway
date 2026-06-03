const { buildPlan } = require("../../planner/travelPlanGenerator");
const { isV3Shape } = require("./validateTravelResult");

const BUDGET_KEYS = ["transport", "lodging", "food", "activity"];

const DEFAULT_CHECKLIST = [
  { id: "chk_1", label: "예약 및 일정 확인", done: false, sortOrder: 1 },
  { id: "chk_2", label: "이동·숙소 동선 점검", done: false, sortOrder: 2 },
  { id: "chk_3", label: "예산·준비물 최종 확인", done: false, sortOrder: 3 },
];

function coerceStringArray(value, fallbacks, max = 5) {
  let items = [];
  if (Array.isArray(value)) {
    items = value
      .filter((item) => typeof item === "string" && item.trim())
      .map((item) => item.trim());
  } else if (typeof value === "string" && value.trim()) {
    items = [value.trim()];
  }
  for (const item of fallbacks) {
    if (items.length >= max) break;
    if (!items.includes(item)) items.push(item);
  }
  while (items.length < 1 && fallbacks.length) {
    items.push(fallbacks[items.length]);
  }
  return items.slice(0, max);
}

function normalizeBudgetSplit(split, answerMap) {
  const ruleSplit = answerMap ? buildPlan(answerMap).budgetSplit : null;
  const raw = {};
  for (const key of BUDGET_KEYS) {
    const fromLlm = Number(split?.[key]);
    const fromRule = Number(ruleSplit?.[key]);
    const picked = Number.isFinite(fromLlm) && fromLlm >= 0 ? fromLlm : fromRule;
    raw[key] = Number.isFinite(picked) && picked >= 0 ? picked : 0;
  }

  let sum = BUDGET_KEYS.reduce((acc, key) => acc + raw[key], 0);
  if (sum <= 0) {
    return ruleSplit || { transport: 25, lodging: 25, food: 25, activity: 25 };
  }

  const scaled = {};
  let roundedSum = 0;
  for (let i = 0; i < BUDGET_KEYS.length; i += 1) {
    const key = BUDGET_KEYS[i];
    if (i === BUDGET_KEYS.length - 1) {
      scaled[key] = 100 - roundedSum;
    } else {
      scaled[key] = Math.round((raw[key] / sum) * 100);
      roundedSum += scaled[key];
    }
  }
  return scaled;
}

function normalizeChecklist(items, answerMap) {
  const ruleList = answerMap ? buildPlan(answerMap).checklist : DEFAULT_CHECKLIST;
  const source = Array.isArray(items) ? items : [];
  const merged = [];

  for (const item of source) {
    if (!item || typeof item.label !== "string" || !item.label.trim()) continue;
    merged.push({
      id: typeof item.id === "string" && /^chk_/.test(item.id) ? item.id : `chk_${merged.length + 1}`,
      label: item.label.trim(),
      done: Boolean(item.done),
      sortOrder: merged.length + 1,
    });
  }

  for (const item of ruleList) {
    if (merged.length >= 8) break;
    if (merged.some((row) => row.label === item.label)) continue;
    merged.push({
      id: `chk_${merged.length + 1}`,
      label: item.label,
      done: Boolean(item.done),
      sortOrder: merged.length + 1,
    });
  }

  for (const item of DEFAULT_CHECKLIST) {
    if (merged.length >= 3) break;
    if (merged.some((row) => row.label === item.label)) continue;
    merged.push({
      id: `chk_${merged.length + 1}`,
      label: item.label,
      done: false,
      sortOrder: merged.length + 1,
    });
  }

  return merged.slice(0, 8).map((item, index) => ({
    ...item,
    id: `chk_${index + 1}`,
    sortOrder: index + 1,
  }));
}

function normalizeLocationHints(raw, rule) {
  const source = Array.isArray(raw) ? raw : [];
  const merged = [];
  for (const item of source) {
    if (!item || typeof item.regionLabel !== "string" || !item.regionLabel.trim()) continue;
    merged.push({
      id: typeof item.id === "string" ? item.id : `hint_${merged.length + 1}`,
      regionLabel: item.regionLabel.trim(),
      tripFit: typeof item.tripFit === "string" ? item.tripFit.trim() : "",
      caution: typeof item.caution === "string" ? item.caution.trim() : "",
    });
  }
  for (const item of rule?.locationHints || []) {
    if (merged.length >= 4) break;
    if (merged.some((h) => h.regionLabel === item.regionLabel)) continue;
    merged.push({ ...item });
  }
  return merged.slice(0, 4);
}

function normalizeBudgetGuide(raw, rule, budgetSplit) {
  const base = rule?.budgetGuide;
  if (!base) return null;
  const guide = raw && typeof raw === "object" ? { ...raw } : {};
  guide.totalRangeLabel =
    typeof guide.totalRangeLabel === "string" && guide.totalRangeLabel.trim()
      ? guide.totalRangeLabel.trim()
      : base.totalRangeLabel;
  guide.disclaimer =
    typeof guide.disclaimer === "string" && guide.disclaimer.trim()
      ? guide.disclaimer.trim()
      : base.disclaimer;
  const items = Array.isArray(guide.items) ? guide.items : [];
  guide.items = BUDGET_KEYS.map((key, index) => {
    const fromLlm = items.find((row) => row && row.key === key);
    const fromRule = base.items.find((row) => row.key === key);
    return {
      key,
      label: fromLlm?.label || fromRule?.label || key,
      percent: budgetSplit[key] ?? fromRule?.percent ?? 25,
      amountHint:
        typeof fromLlm?.amountHint === "string" && fromLlm.amountHint.trim()
          ? fromLlm.amountHint.trim()
          : fromRule?.amountHint || "",
      note: typeof fromLlm?.note === "string" ? fromLlm.note : fromRule?.note || "",
    };
  });
  return guide;
}

function normalizePrepTimeline(raw, rule) {
  const source = Array.isArray(raw) ? raw : [];
  const merged = [];
  for (const item of source) {
    if (!item || !item.phase || !item.title) continue;
    merged.push({
      phase: String(item.phase).trim(),
      title: String(item.title).trim(),
      detail: typeof item.detail === "string" ? item.detail.trim() : "",
    });
  }
  for (const item of rule?.prepTimeline || []) {
    if (merged.length >= 6) break;
    merged.push({ ...item });
  }
  return merged.slice(0, 6);
}

function normalizeBlockerFocus(raw, rule) {
  if (raw && typeof raw === "object" && raw.title && Array.isArray(raw.priorities)) {
    return {
      blockerId: raw.blockerId || rule?.blockerFocus?.blockerId || "block_info",
      title: String(raw.title).trim(),
      priorities: raw.priorities
        .filter((p) => typeof p === "string" && p.trim())
        .map((p) => p.trim())
        .slice(0, 5),
    };
  }
  return rule?.blockerFocus || null;
}

function normalizeConfidence(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 75;
  return Math.min(100, Math.max(0, Math.round(parsed)));
}

function normalizeFollowups(value, followupNeeded) {
  if (!followupNeeded) return [];
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => item && typeof item.title === "string" && item.title.trim())
    .map((item, index) => ({
      id: typeof item.id === "string" && item.id ? item.id : `f${index + 1}`,
      title: item.title.trim(),
    }))
    .slice(0, 5);
}

/**
 * LLM JSON을 validateTravelResult 통과 가능한 형태로 최소 보정한다.
 */
function normalizeTravelResult(raw, answerMap) {
  const rule = answerMap ? buildPlan(answerMap) : null;
  const base = raw && typeof raw === "object" ? { ...raw } : {};
  const useV3 = Boolean(rule && isV3Shape(rule));

  base.summary =
    typeof base.summary === "string" && base.summary.trim()
      ? base.summary.trim()
      : rule?.summary || "여행 계획 초안";

  base.whyThisPlan = coerceStringArray(
    base.whyThisPlan,
    rule?.whyThisPlan || ["사용자 답변을 바탕으로 초안을 구성했습니다."],
    5,
  );

  base.plan7d = coerceStringArray(
    base.plan7d,
    rule?.plan7d || ["이번 주 우선 할 일을 정리합니다.", "예약 1건을 확정합니다."],
    5,
  );

  base.plan30d = coerceStringArray(
    base.plan30d,
    rule?.plan30d || ["한 달 안에 일정을 확정합니다.", "지출을 점검합니다."],
    5,
  );

  base.checklist = normalizeChecklist(base.checklist, answerMap);
  base.budgetSplit = normalizeBudgetSplit(base.budgetSplit, answerMap);

  base.firstActionToday =
    typeof base.firstActionToday === "string" && base.firstActionToday.trim()
      ? base.firstActionToday.trim()
      : rule?.firstActionToday || "오늘 30분: 우선순위 1가지만 확정하세요.";

  base.confidence = normalizeConfidence(base.confidence);
  base.followupNeeded = Boolean(base.followupNeeded);
  base.followups = normalizeFollowups(base.followups, base.followupNeeded);

  if (useV3) {
    base.locationHints = normalizeLocationHints(base.locationHints, rule);
    if (base.locationHints.length < 2 && rule?.locationHints) {
      base.locationHints = rule.locationHints.slice(0, 4);
    }
    base.budgetGuide = normalizeBudgetGuide(base.budgetGuide, rule, base.budgetSplit);
    base.prepTimeline = normalizePrepTimeline(base.prepTimeline, rule);
    if (base.prepTimeline.length < 3 && rule?.prepTimeline) {
      base.prepTimeline = rule.prepTimeline;
    }
    base.blockerFocus = normalizeBlockerFocus(base.blockerFocus, rule);
  }

  return base;
}

module.exports = { normalizeTravelResult, coerceStringArray, normalizeBudgetSplit };
