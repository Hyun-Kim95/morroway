const BANNED_PATTERNS = [
  /반드시\s*(투자|매수|매도)/i,
  /의사\s*없이\s*(복용|중단)/i,
  /법적으로\s*보장/i,
];

function collectStrings(value, out) {
  if (typeof value === "string") {
    out.push(value);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => collectStrings(item, out));
    return;
  }
  if (value && typeof value === "object") {
    Object.values(value).forEach((item) => collectStrings(item, out));
  }
}

function hasBannedAdvice(result) {
  const texts = [];
  collectStrings(result, texts);
  return texts.some((text) => BANNED_PATTERNS.some((pattern) => pattern.test(text)));
}

function isV3Shape(result) {
  return (
    Array.isArray(result?.locationHints) ||
    (result?.budgetGuide && typeof result.budgetGuide === "object") ||
    (result?.blockerFocus && typeof result.blockerFocus === "object")
  );
}

function resolveSchemaVersion(result, options) {
  if (options.schemaVersion === "v3") return "v3";
  if (options.schemaVersion === "v2") return "v2";
  return isV3Shape(result) ? "v3" : "v2";
}

function validateStringArray(field, arr, errors, min, max) {
  if (!Array.isArray(arr)) {
    errors.push({ field, reason: "must_be_array" });
    return;
  }
  if (arr.length < min || arr.length > max) {
    errors.push({ field, reason: "length_out_of_range" });
    return;
  }
  if (!arr.every((item) => typeof item === "string" && item.trim().length > 0)) {
    errors.push({ field, reason: "invalid_string_items" });
  }
}

function validateLocationHints(hints, errors) {
  if (!Array.isArray(hints)) {
    errors.push({ field: "locationHints", reason: "must_be_array" });
    return;
  }
  if (hints.length < 2 || hints.length > 4) {
    errors.push({ field: "locationHints", reason: "length_out_of_range" });
    return;
  }
  for (const item of hints) {
    if (!item || typeof item.id !== "string") {
      errors.push({ field: "locationHints.id", reason: "required" });
    }
    if (!item.regionLabel || typeof item.regionLabel !== "string" || !item.regionLabel.trim()) {
      errors.push({ field: "locationHints.regionLabel", reason: "required" });
    }
    if (!item.tripFit || typeof item.tripFit !== "string" || !item.tripFit.trim()) {
      errors.push({ field: "locationHints.tripFit", reason: "required" });
    }
    if (!item.caution || typeof item.caution !== "string" || !item.caution.trim()) {
      errors.push({ field: "locationHints.caution", reason: "required" });
    }
  }
}

function validateBudgetGuide(guide, errors) {
  if (!guide || typeof guide !== "object") {
    errors.push({ field: "budgetGuide", reason: "required" });
    return;
  }
  if (!guide.totalRangeLabel || typeof guide.totalRangeLabel !== "string") {
    errors.push({ field: "budgetGuide.totalRangeLabel", reason: "required" });
  }
  if (!Array.isArray(guide.items) || guide.items.length !== 4) {
    errors.push({ field: "budgetGuide.items", reason: "length_must_be_4" });
    return;
  }
  const keys = new Set(["transport", "lodging", "food", "activity"]);
  for (const item of guide.items) {
    if (!item || !keys.has(item.key)) {
      errors.push({ field: "budgetGuide.items.key", reason: "invalid_key" });
    }
    if (!item.label || typeof item.label !== "string") {
      errors.push({ field: "budgetGuide.items.label", reason: "required" });
    }
    if (typeof item.percent !== "number") {
      errors.push({ field: "budgetGuide.items.percent", reason: "must_be_number" });
    }
    if (!item.amountHint || typeof item.amountHint !== "string") {
      errors.push({ field: "budgetGuide.items.amountHint", reason: "required" });
    }
  }
}

function validatePrepTimeline(timeline, errors) {
  if (!Array.isArray(timeline)) {
    errors.push({ field: "prepTimeline", reason: "must_be_array" });
    return;
  }
  if (timeline.length < 3 || timeline.length > 6) {
    errors.push({ field: "prepTimeline", reason: "length_out_of_range" });
    return;
  }
  for (const item of timeline) {
    if (!item || !item.phase || !item.title || !item.detail) {
      errors.push({ field: "prepTimeline.item", reason: "required_fields" });
    }
  }
}

function validateBlockerFocus(focus, errors) {
  if (!focus || typeof focus !== "object") {
    errors.push({ field: "blockerFocus", reason: "required" });
    return;
  }
  if (!focus.blockerId || typeof focus.blockerId !== "string") {
    errors.push({ field: "blockerFocus.blockerId", reason: "required" });
  }
  if (!focus.title || typeof focus.title !== "string") {
    errors.push({ field: "blockerFocus.title", reason: "required" });
  }
  if (!Array.isArray(focus.priorities) || focus.priorities.length < 2) {
    errors.push({ field: "blockerFocus.priorities", reason: "length_out_of_range" });
  }
}

function validateTravelResult(result, options = {}) {
  const errors = [];
  if (!result || typeof result !== "object") {
    return { ok: false, errors: [{ field: "result", reason: "required" }] };
  }

  const schemaVersion = resolveSchemaVersion(result, options);

  if (!result.summary || typeof result.summary !== "string" || !result.summary.trim()) {
    errors.push({ field: "summary", reason: "required" });
  }
  if (
    !result.firstActionToday ||
    typeof result.firstActionToday !== "string" ||
    !result.firstActionToday.trim()
  ) {
    errors.push({ field: "firstActionToday", reason: "required" });
  }

  validateStringArray("whyThisPlan", result.whyThisPlan, errors, 1, 5);
  validateStringArray("plan7d", result.plan7d, errors, 1, 5);
  validateStringArray("plan30d", result.plan30d, errors, 1, 5);

  if (!Array.isArray(result.checklist)) {
    errors.push({ field: "checklist", reason: "must_be_array" });
  } else if (result.checklist.length < 3 || result.checklist.length > 8) {
    errors.push({ field: "checklist", reason: "length_out_of_range" });
  } else {
    const sortOrders = new Set();
    for (const item of result.checklist) {
      if (!item || typeof item.id !== "string" || !/^chk_/.test(item.id)) {
        errors.push({ field: "checklist.id", reason: "invalid_format" });
      }
      if (!item.label || typeof item.label !== "string" || !item.label.trim()) {
        errors.push({ field: "checklist.label", reason: "required" });
      }
      if (typeof item.done !== "boolean") {
        errors.push({ field: "checklist.done", reason: "must_be_boolean" });
      }
      if (!Number.isInteger(item.sortOrder)) {
        errors.push({ field: "checklist.sortOrder", reason: "must_be_integer" });
      } else {
        sortOrders.add(item.sortOrder);
      }
    }
    if (sortOrders.size !== result.checklist.length) {
      errors.push({ field: "checklist.sortOrder", reason: "must_be_unique" });
    }
  }

  const split = result.budgetSplit;
  if (!split || typeof split !== "object") {
    errors.push({ field: "budgetSplit", reason: "required" });
  } else {
    const keys = ["transport", "lodging", "food", "activity"];
    let sum = 0;
    for (const key of keys) {
      if (typeof split[key] !== "number" || Number.isNaN(split[key])) {
        errors.push({ field: `budgetSplit.${key}`, reason: "must_be_number" });
      } else {
        sum += split[key];
      }
    }
    if (Math.abs(sum - 100) > 1) {
      errors.push({ field: "budgetSplit", reason: "sum_must_be_100" });
    }
  }

  if (!Number.isInteger(result.confidence) || result.confidence < 0 || result.confidence > 100) {
    errors.push({ field: "confidence", reason: "out_of_range" });
  }
  if (typeof result.followupNeeded !== "boolean") {
    errors.push({ field: "followupNeeded", reason: "must_be_boolean" });
  }
  if (!Array.isArray(result.followups)) {
    errors.push({ field: "followups", reason: "must_be_array" });
  }

  if (schemaVersion === "v3") {
    validateLocationHints(result.locationHints, errors);
    validateBudgetGuide(result.budgetGuide, errors);
    validatePrepTimeline(result.prepTimeline, errors);
    validateBlockerFocus(result.blockerFocus, errors);
  }

  if (errors.length === 0 && hasBannedAdvice(result)) {
    errors.push({ field: "content", reason: "banned_advice_pattern" });
  }

  return { ok: errors.length === 0, errors, schemaVersion };
}

module.exports = { validateTravelResult, hasBannedAdvice, isV3Shape, resolveSchemaVersion };
