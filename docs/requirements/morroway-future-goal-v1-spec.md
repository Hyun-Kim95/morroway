---
type: doc
project: morroway
doc_lane: requirements
updated_at: 2026-06-03T18:00:00+09:00
tags: [morroway, future-goal, v1]
---

# Morroway Future Goal v1 Spec

## 전제

- rule-only 플래너. 연령 매트릭스는 참고용(비자문).
- `ageBands` / `rowIds` enum은 [`plan-document-template-spec.md`](plan-document-template-spec.md) SSOT.

## 질문셋

- 버전: `future-goal.v1`
- 문항: 9 (`src/question-sets/future-goal.v1.json`)

## 결과(result)

| 필드 | 설명 |
|------|------|
| summary | 인생·재무 방향 요약 |
| whyThisPlan | 근거 |
| horizonLabel | 시간 관점 라벨 |
| scenarioHints | 3 시나리오 힌트(카페/직장 등) |
| checklist | 실행 항목 |
| firstActionToday | 오늘 할 일 |

## userDecisions (future-doc.v1)

| 필드 | 필수 |
|------|------|
| ageMatrix[rowId][ageBand] | 각 row 최소 1개 ageBand에 비어 있지 않은 텍스트 |
| scenarioLabels | 선택 (기본 3줄 라벨) |

## seed 규칙

- `fq2_aspiration`, `fq5_path`, `fq4_horizon` → 24–30·30–40 열 초안 텍스트
- 나머지 셀은 빈 문자열(사용자 입력)

## AC

- 질문 완료 → 매트릭스 편집 → 8×5 HTML 미리보기·다운로드
