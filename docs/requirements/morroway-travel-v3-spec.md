---
type: doc
project: morroway
doc_lane: requirements
updated_at: 2026-06-03T14:00:00+09:00
tags: [morroway, travel, v3, prd, planner]
---

# Morroway Travel v3 스펙 (질문·초안·UI)

## 0. 문서 목적

여행 주제(`travel`)의 **질문 입력 깊이**와 **계획 초안 품질**을 v2에서 한 단계 올린다.  
구현 전 Gate 1 산출물로 사용하며, API·프롬프트·`validateTravelResult`·FE는 본 문서를 SSOT로 동기화한다.

**관계**

| 버전 | 질문셋 | 비고 |
|------|--------|------|
| v2 | `travel.v2` | 현재 운영 |
| v3 | `travel.v3` (신규) | 본 스펙. v2와 **병행 기간** 후 기본값 전환 |

---

## 1. 전제·가정

| 항목 | 값 |
|------|-----|
| 사업자·유료 결제 | **없음** (광고·후원 수준만, `product-monetization-default`) |
| 제품 포지션 | 질문으로 사용자가 정리 → **초안**만 제안, 비자문·비예약 대행 |
| 플래너 | `rule` \| `llm` \| `hybrid` (기존 Phase 1). v3 필드는 **rule fallback도 동일 shape** |
| 위치·요금 | **참고용**. 실시간 가격·영업·법적 확정 없음. 구체 상호명은 넣지 않음 |
| 언어 | UI·초안 본문 한국어 |

---

## 2. 목표·비목표

### 목표 (v3)

1. 선택형 질문에 **「기타 + 직접 입력」**으로 누락되는 뉘앙스 수집
2. **가치·범위·동행·제약·막는 요인**을 한 초안에 반영해 “읽었구나” 체감 제공
3. **권역/유형 수준** 목적지 후보 제안 (`locationHints`)
4. 입력 예산 구간 기준 **항목별 비율 + 대략 금액 가이드** (`budgetGuide`)
5. **출발 시점**에 따른 우선 준비 타임라인 (`prepTimeline`)
6. **blocker**별 체크리스트·첫 행동·서술 우선순위 분기 (`blockerFocus`)

### 비목표 (v3)

- 실제 예약·결제·항공/숙소 API 연동
- 특정 호텔·맛집 **실존 검증**·지도 경로 최적화
- RAG/벡터 DB (Phase 3 후보로만 문서화)
- PDF/앱 네이티브

---

## 3. 사용자 여정 (변경 없음, 출력만 확장)

```mermaid
flowchart LR
  main[주제 선택 travel]
  q[질문 v3 10~11문항]
  preview[미리보기/결과]
  save[저장]
  main --> q --> preview --> save
```

- v2와 동일: 메인 → 질문 → 결과(미리보기) → 저장(로그인)
- 결과 화면 **섹션 추가** (§7)

---

## 4. 질문셋 `travel.v3`

### 4.1 공통 규칙

- **필수 문항:** 기존 10개 유지 + **선택 1개** (`q2b_destination_optional`)
- **기타 패턴:** `allowOther: true`인 문항은
  - 선택값: `{questionId}_other` = `true` (또는 option id `other`)
  - 텍스트: `{questionId}_text` = string, **1~200자**, trim 필수
- **answerMap** (저장·생성 공통): `{ [questionId]: optionId | string[] , [questionId]_text?: string }`
- **검증:** `validateAnswers`가 v3 질문셋 + `_text` 규칙 적용

### 4.2 문항 변경표 (v2 → v3)

| ID | 제목 (요약) | v3 변경 |
|----|-------------|---------|
| q1_goal | 중요 가치 | `allowOther` + `q1_goal_text` |
| q2_tripType | 여행 범위 | `allowOther` + `q2_tripType_text` |
| **q2b_destination_optional** | **희망 지역/도시 (선택)** | **신규** `type: text_optional` |
| q3_duration | 일정 길이 | 유지 |
| q4_budget | 1인 예산 구간 | `allowOther` + `q4_budget_text` (대략 금액 서술) |
| q5_departure | 출발 시점 | 유지 |
| q6_companion | 동행 | `allowOther` + `q6_companion_text` |
| q7_goalBranch | 스타일 분기 | 유지 (`single_dynamic`) + 분기 옵션에 `other` |
| q8_constraints | 피하고 싶은 조건 | `multi` + 옵션 `other` + `q8_constraints_text` |
| q9_blocker | 실행 방해 요인 | `allowOther` + `q9_blocker_text` |
| q10_commitment | 이번 주 투자 시간 | 유지 |

**총 문항:** 필수 10 + 선택 1 (`q2b`). 메타 `questionCount`는 UI에 **「필수 10」** 표기.

### 4.3 FE 질문 UI (AC)

| 타입 | 동작 |
|------|------|
| single + other | 라디오/버튼 목록 + 「기타」 선택 시 `<textarea>` 또는 `<input>` 노출 |
| multi + other | 토글 + 기타 선택 시 텍스트 1줄 |
| text_optional | 라벨에 「선택」표시, 비어 있어도 다음 가능 |
| single_dynamic | v2와 동일; `q1_goal` 변경 시 `q7` 옵션 갱신, **q7 기존 답 무효화** |

### 4.4 `q2b_destination_optional` (신규)

- **제목:** 「이미 가고 싶은 지역·도시가 있나요? (선택)」
- **placeholder:** 「예: 제주 서귀포, 부산, 오사카」
- **용도:** `locationHints`가 이 값을 **우선 반영**, 없으면 q1+q2+q6+q8만으로 권역 추론

---

## 5. 계획 초안 JSON (`result` 확장)

v2 필드 **유지·의미 보강**. 신규 필드는 **필수**(rule/llm/hybrid 공통).

### 5.1 필드 목록

| 필드 | 필수 | 설명 |
|------|------|------|
| summary | O | 한 줄 요약 (목적·기간·핵심 가치) |
| whyThisPlan | O | 근거 2~5줄. **1줄은 blocker 전용** |
| locationHints | O | 권역·유형 후보 2~4개 (§5.3) |
| budgetSplit | O | transport/lodging/food/activity 합 100 |
| budgetGuide | O | 구간·항목별 **대략 금액** (§5.4) |
| prepTimeline | O | 출발 기준 준비 단계 3~6개 (§5.5) |
| plan7d | O | **출발 전 7일 안** 실행 가능한 행동 3~5개 |
| plan30d | O | 출발 전~여행 후까지 중기 2~4개 |
| checklist | O | 4~6개, **상위 2개는 blockerFocus와 정합** |
| blockerFocus | O | 막는 요인별 중점 (§5.6) |
| firstActionToday | O | q10_commitment에 맞춘 오늘 행동 |
| confidence | O | 0~100 |
| followupNeeded / followups | O | v2 동일 |
| generation | O | 기존 메타 (hybrid 시) |

### 5.2 JSON 예시 (축약)

```json
{
  "summary": "국내 2박3일 · 휴식 우선 · 친구 동행",
  "whyThisPlan": [
    "예산 구간 30~70만원에 맞춰 숙박 비중을 높였습니다.",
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
      "caution": "대중교통 편차 있음 — 렌트 또는 택시 버퍼"
    }
  ],
  "budgetSplit": { "transport": 25, "lodging": 40, "food": 25, "activity": 10 },
  "budgetGuide": {
    "totalRangeLabel": "30~70만원 (1인)",
    "items": [
      { "key": "lodging", "label": "숙박", "percent": 40, "amountHint": "약 12~28만", "note": "2박 기준 대략" },
      { "key": "food", "label": "식비", "percent": 25, "amountHint": "약 7.5~17.5만", "note": "" },
      { "key": "transport", "label": "교통", "percent": 25, "amountHint": "약 7.5~17.5만", "note": "KTX/렌트/주유 포함" },
      { "key": "activity", "label": "체험·입장", "percent": 10, "amountHint": "약 3~7만", "note": "입장료·액티비티" }
    ],
    "disclaimer": "성수기·동행 인원·목적지에 따라 달라지는 참고치입니다."
  },
  "prepTimeline": [
    { "phase": "D-14~D-7", "title": "후보지·숙소 좁히기", "detail": "locationHints 중 1곳 확정, 숙소 2곳 비교" },
    { "phase": "D-7~D-3", "title": "예약 확정", "detail": "숙소·이동편, 취소 규정 스크린샷 보관" },
    { "phase": "D-3~D-0", "title": "짐·동행 합의", "detail": "체크리스트 상위 2개 완료, 일정 공유" }
  ],
  "plan7d": [
    "오늘: 후보 권역 2곳만 리서치 (30분)",
    "3일 내: 숙소 1건 예약 또는 홀드",
    "7일 내: 이동편·현지 이동 수단 확정"
  ],
  "plan30d": [
    "여행 후: 지출 실제 vs budgetGuide 비교",
    "다음 여행용 체크리스트 템플릿 저장"
  ],
  "checklist": [
    { "id": "chk_1", "label": "후보지 비교표 (가격·이동·취소규정)", "done": false, "sortOrder": 1 },
    { "id": "chk_2", "label": "숙소 예약 또는 홀드", "done": false, "sortOrder": 2 },
    { "id": "chk_3", "label": "동행과 일정·역할 공유", "done": false, "sortOrder": 3 },
    { "id": "chk_4", "label": "입장료·체험 Rough 예산 확인", "done": false, "sortOrder": 4 }
  ],
  "blockerFocus": {
    "blockerId": "block_info",
    "title": "정보 부족을 줄이는 순서",
    "priorities": [
      "비교 기준(예산·이동·휴식) 3가지를 먼저 고정",
      "locationHints 2곳만 깊게 조사",
      "확정 후에만 세부 일정 채우기"
    ]
  },
  "firstActionToday": "오늘 30분: locationHints 중 1곳만 검색해 ‘이동·숙박’ 1줄 메모",
  "confidence": 78,
  "followupNeeded": false,
  "followups": []
}
```

### 5.3 `locationHints` 규칙

- 개수: **2~4**
- `regionLabel`: **도시·권역·노선** 수준 (특정 호텔/맛집명 금지)
- `tripFit`: q1·q2·q6·q8·q2b 반영 한 줄
- `caution`: 제약·범위 리스크 1줄
- `q2b_destination_optional` 있으면 **첫 hint가 이를 반영**하거나 notes에 명시

### 5.4 `budgetGuide` 규칙

- `totalRangeLabel`: q4 라벨 또는 `q4_budget_text`
- `items[]`: key는 `budgetSplit` 키와 동일 4종
  - `activity` 라벨 UI: **「체험·입장」**
- `amountHint`: 구간 중앙값 × percent 기반 **「약 N~M만」** (rule은 표 lookup, LLM은 서술)
- 합계가 구간을 크게 벗어나면 `disclaimer`에 변동 명시

**구간 중앙값 (rule lookup, 1인 1여행)**

| q4 id | 중앙값(만원) |
|-------|-------------|
| under_30 | 25 |
| 30_70 | 50 |
| 70_150 | 110 |
| 150_plus | 200 |
| other | `q4_budget_text` 파싱 실패 시 50 fallback + confidence 감소 |

### 5.5 `prepTimeline` × `q5_departure`

| q5 | prepTimeline 초점 |
|----|-------------------|
| within_2w | D-7/D-3/D-0, 예약·환불·짐 |
| within_1m | D-21/D-7/D-0, 후보 확정·예약 |
| within_3m | D-60/D-30/D-7, 조사·합의·러프 일정 |
| flexible | 마일스톤 3단계(조사→확정→준비), 날짜는 「출발 확정 시」 |

`plan7d`는 **캘린더 D-*** 가 아닌 **오늘부터 7일 안 할 일** (중복 최소화).

### 5.6 `blockerFocus` × `q9_blocker`

| q9 id | blockerFocus.title | checklist·plan7d·firstAction 톤 |
|-------|-------------------|--------------------------------|
| block_budget | 예산 통제 우선 | budgetGuide 상단, 절감 옵션, 환불 가능 예약 |
| block_time | 최소 준비 경로 | 짧은 checklist, 15분 firstAction |
| block_info | 조사·비교 우선 | locationHints 비교, 표 작성 |
| block_coord | 합의·공유 우선 | 동행 일정 공유, 역할 분담 마감 |
| other | `q9_blocker_text` 요약 | 텍스트 키워드 반영 |

**whyThisPlan** 배열 중 **인덱스 1**(또는 마지막 전) = blocker 한 줄 필수.

---

## 6. Rule / LLM / Hybrid 동작

### 6.1 Rule (`buildPlan` v3)

- v2 로직 확장: 동일 answerMap in → **v3 result shape** out
- `locationHints`: 규칙 테이블 (goal × tripType × companion) 2~3개 고정 문구
- `budgetGuide`: §5.4 lookup
- `prepTimeline` / `blockerFocus`: §5.5·§5.6 매트릭스
- `_text` 필드: labels에 없으면 **원문을 summary/why에 인용**

### 6.2 LLM / Hybrid

- `promptTravel.js` 예시 JSON을 §5.2로 교체
- Hard rules에 추가:
  - `locationHints` 2~4, no business names
  - `budgetGuide.items` 4개, `activity` = 체험·입장
  - `blockerFocus` 필수, `whyThisPlan`에 blocker 반영
- `normalizeTravelResult.js`: 신규 필드 기본값·배열 강제

### 6.3 저장·미리보기

- `POST /plans`, `POST /plans/preview`: `questionSetVersion: travel.v3` 시 v3 검증
- **하위 호환:** DB에 v2 플랜은 기존 result shape 유지; FE는 `questionSetVersion`으로 섹션 숨김/폴백

---

## 7. 결과 화면 UI (Stitch 정합 섹션)

| 순서 | 섹션 | 데이터 |
|------|------|--------|
| 1 | 요약 + generation 배지 | summary, generation |
| 2 | 왜 이 계획인가 | whyThisPlan |
| 3 | **추천 권역** | locationHints (카드) |
| 4 | **예산 가이드** | budgetGuide + budgetSplit 막대 |
| 5 | **출발 전 준비** | prepTimeline (타임라인) |
| 6 | 이번 주 행동 | plan7d |
| 7 | **막는 요인 대응** | blockerFocus |
| 8 | 체크리스트 | checklist |
| 9 | 중기 | plan30d |
| 10 | 오늘 할 일 | firstActionToday |

상태 UI: v2 매트릭스 유지. 로딩 시 §5 필드 스켈레톤.

---

## 8. API·계약 변경 요약

| 항목 | 변경 |
|------|------|
| `GET /question-sets/travel` | `version: travel.v3`, questions 배열 |
| `answers` | `_text` 키 허용, `q2b` optional |
| `result` | §5 필드 추가 |
| `validateTravelResult` | v3 스키마 분기 (`questionSetVersion` 또는 result schema version) |
| OpenAPI / `morroway-api-contract-v1.md` | v3 절 추가 (구현 시 `document-change`) |

---

## 9. 수용 기준 (AC)

- **AC-T1:** q1에 기타+텍스트 저장 시 초안 summary/why에 텍스트 반영
- **AC-T2:** q2b 비어 있어도 저장·미리보기 성공; 있으면 locationHints 1순위 반영
- **AC-T3:** budgetGuide 4항목 + 합 100 budgetSplit 동시 표시
- **AC-T4:** q5=within_2w → prepTimeline에 D-7 이내 단계 포함
- **AC-T5:** q9 변경 시 blockerFocus.title·checklist 상위 2개 톤이 달라짐 (rule·LLM 각 1케이스 이상)
- **AC-T6:** v2 플랜 조회 시 기존 UI 깨지지 않음
- **AC-T7:** `npm test` + golden v3 fixture + validate 통과

---

## 10. 구현 순서 (권장)

| 단계 | Owner | 산출 |
|------|-------|------|
| 1 | prd-agent | 본 문서 HUMAN 승인 |
| 2 | backend-agent | `travel.v3.json`, `validateAnswers` v3, `buildPlan` v3, validate/normalize/prompt |
| 3 | frontend-agent | 질문 other UI, 결과 섹션, `app.js` 시퀀스 |
| 4 | qa-agent | AC-T*, 회귀, hybrid 1케이스 |
| 5 | docs-agent | API contract, travel-v2-flow 링크, changelog |

**병렬:** 2·3는 API result shape 확정 후 (Gate 2: 계약 고정).

---

## 11. 리스크·미확정

| 항목 | 대응 |
|------|------|
| LLM 저장 1~2분 | 저장 중 UI (완료), 장기: preview만 LLM 검토 |
| 환각 지명 | regionLabel만, 고지 문구 |
| q7 분기 + other | other 선택 시 `q7_goalBranch_text` 필수 |
| Stitch 재동기화 | 결과 화면 섹션 추가 시 디자인 1라운드 |

**미확정 (HUMAN)**

- [ ] v3 전환 시 기존 v2 draft localStorage 마이그레이션 여부
- [ ] `q4` 기타 시 숫자만 받을지 자유 서술만 받을지

---

## 12. 관련 파일

- v2: `docs/requirements/travel-v2-question-flow.md`, `src/question-sets/travel.v2.json`
- Planner: `src/planner/travelPlanGenerator.js`, `src/ai/planner/promptTravel.js`
- PRD: `docs/requirements/morroway-prd-v1.md` (§6 여행 범위 보강 시 링크)
