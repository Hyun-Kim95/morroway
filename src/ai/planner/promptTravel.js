const { formatAnswerMapForPrompt } = require("../../planner/travelLabels");

const EXAMPLE_JSON = `{
  "summary": "국내 2박3일 · 휴식 우선 · 친구 동행",
  "whyThisPlan": [
    "예산 구간에 맞춰 숙박 비중을 높였습니다.",
    "2주 내 출발이므로 예약·환불 조건 확인을 최우선으로 둡니다.",
    "정보 부족이 가장 큰 걸림돈이므로 후보지 비교표부터 제안합니다."
  ],
  "locationHints": [
    {
      "id": "hint_1",
      "regionLabel": "제주 서쪽 해안",
      "tripFit": "휴식·느긋한 일정·국내 단거리",
      "caution": "성수기 숙박비 변동 큼"
    },
    {
      "id": "hint_2",
      "regionLabel": "강원 동해안 소도시",
      "tripFit": "자연·한적함·도보 부담 낮음",
      "caution": "대중교통 편차 있음"
    }
  ],
  "budgetSplit": { "transport": 25, "lodging": 40, "food": 25, "activity": 10 },
  "budgetGuide": {
    "totalRangeLabel": "30~70만원 (1인)",
    "items": [
      { "key": "lodging", "label": "숙박", "percent": 40, "amountHint": "약 12~28만", "note": "2박 기준 대략" },
      { "key": "food", "label": "식비", "percent": 25, "amountHint": "약 7.5~17.5만", "note": "" },
      { "key": "transport", "label": "교통", "percent": 25, "amountHint": "약 7.5~17.5만", "note": "" },
      { "key": "activity", "label": "체험·입장", "percent": 10, "amountHint": "약 3~7만", "note": "" }
    ],
    "disclaimer": "성수기·동행 인원에 따라 달라지는 참고치입니다."
  },
  "prepTimeline": [
    { "phase": "D-14~D-7", "title": "후보지·숙소 좁히기", "detail": "locationHints 중 1곳 확정" },
    { "phase": "D-7~D-3", "title": "예약 확정", "detail": "숙소·이동편, 취소 규정 보관" },
    { "phase": "D-3~D-0", "title": "짐·동행 합의", "detail": "체크리스트 상위 2개 완료" }
  ],
  "plan7d": ["오늘: 후보 권역 1곳 리서치", "3일 내: 숙소 1건 예약", "7일 내: 이동편 확정"],
  "plan30d": ["여행 후: 지출 vs budgetGuide 비교", "체크리스트 템플릿 저장"],
  "checklist": [
    { "id": "chk_1", "label": "후보지 비교표", "done": false, "sortOrder": 1 },
    { "id": "chk_2", "label": "숙소 예약 또는 홀드", "done": false, "sortOrder": 2 },
    { "id": "chk_3", "label": "동행과 일정 공유", "done": false, "sortOrder": 3 },
    { "id": "chk_4", "label": "체험 Rough 예산 확인", "done": false, "sortOrder": 4 }
  ],
  "blockerFocus": {
    "blockerId": "block_info",
    "title": "정보 부족을 줄이는 순서",
    "priorities": ["비교 기준 3가지 고정", "locationHints 2곳만 조사", "확정 후 세부 일정"]
  },
  "firstActionToday": "오늘 30분: locationHints 중 1곳만 검색",
  "confidence": 78,
  "followupNeeded": false,
  "followups": []
}`;

const SYSTEM_PROMPT = `You are a travel planning assistant for Morroway.
The user answered structured questions (including optional free-text and "other" fields).
Create a draft plan as a single JSON object.

Hard rules:
- Output valid JSON only. No markdown, no code fences, no commentary.
- Use only the user's answers as evidence. Reflect *_text and q2b_destination_optional when present.
- Do not include URLs, brand endorsements, medical/legal/investment advice.
- All text should be Korean unless the user used another language.
- regionLabel must be city/region level — no specific hotel or restaurant names.
- whyThisPlan MUST include at least one sentence about the user's main blocker (q9_blocker).
- checklist top 2 items should align with blockerFocus priorities.

Type rules (violations cause rejection):
- whyThisPlan, plan7d, plan30d MUST be JSON arrays of 2-5 non-empty strings each. NEVER a single string.
- locationHints MUST be array of 2-4 objects with id, regionLabel, tripFit, caution.
- budgetGuide.items MUST have exactly 4 entries with keys lodging, food, transport, activity (activity label: 체험·입장).
- prepTimeline MUST be array of 3-6 objects with phase, title, detail.
- blockerFocus MUST have blockerId, title, priorities (array of 2+ strings).
- checklist MUST be array of 4-6 objects. Each id must match chk_1, chk_2 pattern.
- budgetSplit MUST have numeric transport, lodging, food, activity that sum to exactly 100.
- confidence MUST be integer 0-100.
- followupNeeded MUST be boolean. followups MUST be array (empty if false).

Example (follow this shape exactly):
${EXAMPLE_JSON}`;

function buildTravelPrompt(answerMap, retryHint) {
  const userBlock = formatAnswerMapForPrompt(answerMap);
  const parts = [
    "User answers:",
    userBlock,
    "",
    "Return one JSON object matching the example shape. Arrays must be JSON arrays, not strings.",
  ];
  if (retryHint) {
    parts.push("", `Correction (required): ${retryHint}`);
  }
  return {
    system: SYSTEM_PROMPT,
    user: parts.join("\n"),
  };
}

module.exports = { SYSTEM_PROMPT, buildTravelPrompt, EXAMPLE_JSON };
