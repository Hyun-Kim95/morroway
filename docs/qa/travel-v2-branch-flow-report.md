---
type: doc
project: morroway
doc_lane: qa
updated_at: 2026-04-30T17:55:00+09:00
tags: [morroway, travel, v2, branch-flow]
---

# Travel v2 Branch Flow Report

## 1) 구현 범위

- FE
  - `web/question.html`
  - `web/result.html`
  - `web/app.js`
- BE
  - `src/server.js`
  - `src/repository.js`
  - `src/question-sets/travel.v2.json`
  - `src/planner/travelPlanGenerator.js`
- 테스트
  - `tests/api.test.js`
  - `tests/staging-smoke.js`

## 2) 반영 결과

- 질문 흐름이 3문항 하드코딩에서 10문항 분기형(`travel.v2`)으로 전환됨
- `q1_goal` 선택에 따라 `q7_goalBranch` 옵션이 동적으로 변경됨
- 저장 시 답변 맵을 기반으로 결과 템플릿(요약/근거/7일/30일/체크리스트/오늘 액션) 생성

## 3) 검증 결과

- `npm test` 통과 (5/5)
  - 로그인 JWT 발급
  - 여행 질문셋 조회
  - 비인증 저장 401
  - 여행 분기형 답변 저장/목록 조회
  - 공유 링크 공개 조회
- `npm run test:smoke` 통과
  - `{"login":200,"create":201,"share":200,"public":200}`

## 4) Gate 3 판정

- 요구/구현/문서/테스트 정합: **충족**
- 상태 처리(미완료/오류/권한) 반영: **충족**
- 판정: **여행 v2 분기형 질문 반영 완료**
