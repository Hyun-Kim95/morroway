function isOtherValue(value) {
  return value === "other";
}

function hasOtherInMulti(value) {
  return Array.isArray(value) && value.includes("other");
}

function validateOtherText(answerMap, questionId, missing) {
  const key = `${questionId}_text`;
  const text = answerMap[key];
  if (typeof text !== "string" || text.trim().length < 1 || text.trim().length > 200) {
    missing.push(key);
  }
}

function validateAnswersForSet(answerMap, set) {
  const missing = [];
  for (const question of set.questions) {
    if (question.type === "text_optional") continue;

    const value = answerMap[question.id];

    if (question.type === "multi") {
      if (!Array.isArray(value) || value.length < (question.minSelect || 1)) {
        missing.push(question.id);
        continue;
      }
      if (question.maxSelect && value.length > question.maxSelect) {
        missing.push(question.id);
      }
      if (hasOtherInMulti(value)) validateOtherText(answerMap, question.id, missing);
      continue;
    }

    if (!value) {
      missing.push(question.id);
      continue;
    }
    if (question.allowOther && isOtherValue(value)) {
      validateOtherText(answerMap, question.id, missing);
    }
  }
  return missing;
}

module.exports = {
  validateAnswersForSet,
  isOtherValue,
  hasOtherInMulti,
};
