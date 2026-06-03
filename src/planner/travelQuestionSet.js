const travelV2 = require("../question-sets/travel.v2.json");
const travelV3 = require("../question-sets/travel.v3.json");

const ACTIVE_VERSION = "travel.v3";

function getActiveTravelQuestionSet() {
  return travelV3;
}

function getTravelQuestionSetByVersion(version) {
  if (version === "travel.v2") return travelV2;
  if (version === "travel.v3") return travelV3;
  return getActiveTravelQuestionSet();
}

function isTravelV3(questionSet) {
  return questionSet?.version === "travel.v3";
}

module.exports = {
  travelV2,
  travelV3,
  ACTIVE_VERSION,
  getActiveTravelQuestionSet,
  getTravelQuestionSetByVersion,
  isTravelV3,
};
