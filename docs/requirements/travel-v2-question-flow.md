---
type: doc
project: morroway
doc_lane: requirements
updated_at: 2026-04-30T17:55:00+09:00
tags: [morroway, travel, question-flow, v2]
---

# Travel v2 Question Flow

## 1) 목적

- 여행 주제 질문을 단순 자유입력에서 분기형 선택 구조로 전환해 계획 생성 품질을 높인다.

## 2) 질문 계약

- questionSet version: `travel.v2`
- 총 문항: 10
- 질문 타입:
  - `single`
  - `multi`
  - `single_dynamic` (`q1_goal` 응답에 따라 `q7_goalBranch` 옵션 분기)

## 3) 저장/생성 계약

- 저장 요청:
  - `POST /api/v1/plans`
  - `topic=travel`일 때 `answers`는 `questionId -> optionId` 맵 구조
- 생성 결과 필드:
  - `summary`
  - `whyThisPlan[]`
  - `plan7d[]`
  - `plan30d[]`
  - `checklist[]`
  - `budgetSplit`
  - `firstActionToday`
  - `confidence`
  - `followupNeeded`, `followups[]`

## 4) 검증 규칙

- `travel.v2` 필수 질문 10개 응답 누락 시 `VALIDATION_FAILED`
- `q8_constraints`는 최소 1개 선택 필요

## 5) 연계 파일

- 질문셋: `src/question-sets/travel.v2.json`
- 생성기: `src/planner/travelPlanGenerator.js`
- FE 렌더러: `web/app.js`

## 6) 후속 (v3)

- 확장 스펙: [`morroway-travel-v3-spec.md`](morroway-travel-v3-spec.md) — 기타 입력, locationHints, budgetGuide, prepTimeline, blockerFocus
