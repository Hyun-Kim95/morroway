# Travel v3 질문·결과 계약 (요약)

SSOT: [`morroway-travel-v3-spec.md`](morroway-travel-v3-spec.md)

## 질문셋

- 버전: `travel.v3`
- 파일: `src/question-sets/travel.v3.json`
- UI 시퀀스: 필수 10 + 선택 `q2b_destination_optional` (q2 다음)
- `allowOther`: q1, q2, q4, q6, q7(동적), q8, q9 — 선택 시 `{id}_text` 1~200자 필수

## API

- `GET /api/v1/question-sets/travel` → `travel.v3`
- 신규 저장·미리보기: `questionSetVersion: travel.v3`
- v2 저장 플랜: 기존 result shape, FE는 `locationHints` 없으면 v3 섹션 숨김

## result (v3 필수 추가 필드)

- `locationHints` (2~4)
- `budgetGuide` (items 4)
- `prepTimeline` (3~6)
- `blockerFocus`

## 검증

- `validateAnswers(answerMap, questionSet)` — q2b 비어 있어도 통과
- `validateTravelResult(result, { schemaVersion: 'v3' })` — v3 생성 경로
- v2 조회 플랜: `schemaVersion` 미지정 시 v2 규칙 (신규 필드 없음)
