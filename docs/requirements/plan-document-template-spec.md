---
type: doc
project: morroway
doc_lane: requirements
updated_at: 2026-06-03T16:00:00+09:00
tags: [morroway, document, template, travel, salary, future-goal]
---

# Plan Document Template Spec (SSOT)

주제별 **다운로드 계획서** HTML/PDF의 열·행·`userDecisions` 스키마 단일 출처.

## 참고 이미지

| topic | templateId | 참고 |
|-------|------------|------|
| travel | `travel-doc.v1` | 제주여행계획표 6열 일정표 |
| salary | `salary-doc.v1` | 월 소득·지출 + 재무목표 4블록 |
| future-goal | `future-doc.v1` | 연령 8열 × 5행 매트릭스 |

## 공통

- `userDecisions`는 `plans.result_json` 내 `result.userDecisions`에 저장.
- 게스트: `localStorage` draft 키 `morroway-question-draft` → `userDecisions`.
- 면책 문구: Morroway 비자문·주소·비용 참고용.

---

## travel-doc.v1

### 헤더

| field | 필수 | 설명 |
|-------|------|------|
| tripTitle | O | `{여행명}계획표` |
| members | X | 동행 표시(질문 `q6_companion`에서 유도, solo는 재입력 없음) |
| startDate | O | 시작일 `YYYY-MM-DD` |
| endDate | O | 종료일 `YYYY-MM-DD` |
| durationLabel | X | 표시용 파생 (`시작 ~ 종료 (N박 M일)`) |
| totalCost | O | 총예상비용(원); 행 합계 또는 override |

### itineraryRows[]

| columnId | 라벨 | 필수 |
|----------|------|------|
| dayLabel | 구분 | O |
| time | 시간 | O |
| destination | 목적지 | O |
| content | 내용 | O |
| address | 주소 | X |
| cost | 예상비용 | X (숫자, 원) |

검증: 최소 1행; `time`/`destination`/`content` 비어 있지 않음.

### HTML

- 제목 중앙, 메타 한 줄, 6열 `<table>`, 합계 행, 면책 하단.

---

## salary-doc.v1

### incomeRows / expenseRows (만원)

- `category`, `amount`, `detail` (선택)
- 합계: 소득 = 지출

### financialGoals[]

- `goalTitle`, `goalSummary`, `executionBullets[]`

---

## future-doc.v1

### ageBands

`24-30`, `30-40`, `40-50`, `50-60`, `60-70`, `70-80`, `80-95`, `95+`

### rowIds

`activities`, `motto`, `capital`, `expenses`, `health`

### ageMatrix

`ageMatrix[rowId][ageBand]` = string

---

## API

- `PATCH /api/v1/plans/:planId/decisions` — `{ userDecisions }`
- `GET /api/v1/plans/:planId/document?format=html`
- `GET /api/v1/plans/:planId/document.pdf` (travel, owner)
- `POST /api/v1/plans/preview/document` — guest 미리보기
