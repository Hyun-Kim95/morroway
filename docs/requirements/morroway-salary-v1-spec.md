---
type: doc
project: morroway
doc_lane: requirements
updated_at: 2026-06-03T18:00:00+09:00
tags: [morroway, salary, v1]
---

# Morroway Salary v1 Spec

## 전제

- 사업자·PG·세무 정산 없음. 만원 단위 참고 계획표.
- 플래너: **rule-only** (1차). LLM 후속.

## 질문셋

- 버전: `salary.v1`
- 문항: 11 (`src/question-sets/salary.v1.json`)

## 결과(result) 필드

| 필드 | 설명 |
|------|------|
| summary | 한 줄 요약 |
| whyThisPlan | 근거 2~4개 |
| goal | 이번 달 재무 목표 |
| budgetSplit | 저축/고정/변동/연간비정기 비율 |
| checklist | 실행 체크리스트 |
| firstActionToday | 오늘 할 일 |
| incomeGuide | rule 산출 소득·지출 가이드(만원) |

## userDecisions (salary-doc.v1)

| 필드 | 필수 |
|------|------|
| incomeTotal | O (만원) |
| incomeRows[] | O (≥1) |
| expenseRows[] | O (≥1, 합계 ≈ incomeTotal) |
| financialGoals[] | O (≥1, goalTitle + executionBullets) |

## 답변 → rule 매핑 (요약)

- `sq1_income_band` → `incomeTotal` 만원 중간값
- `sq3_savings_goal` → 저축 행 비율
- `sq4_fixed_burden` → 고정비 행
- `sq6_goals` → financialGoals 제목·불릿 seed

## AC

- 질문 완료 → preview → 결과 → 계획서 HTML(표 A·B) 다운로드
- 소득 합계 ≠ 지출 합계 시 문서에 참고 disclaimer
