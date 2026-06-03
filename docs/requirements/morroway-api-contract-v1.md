---
type: doc
project: morroway
doc_lane: requirements
updated_at: 2026-04-29T18:25:00+09:00
tags: [morroway, mvp, api-contract]
---

# Morroway API Contract v1

## 1. 공통 규칙

- Base URL: `/api/v1`
- Content-Type: `application/json; charset=utf-8`
- Timezone: UTC ISO 8601
- 인증:
  - 사용자 리소스: JWT Bearer token 필수
  - 로그인 API에서 발급된 `accessToken`만 허용
  - 공유 조회: 비인증 허용
- 게스트 작성 정책:
  - 게스트는 클라이언트 로컬 상태로 질문 작성/결과 확인 가능
  - 서버 저장 API(`POST /plans` 등)는 인증 사용자만 호출 가능
  - 로그인 후 저장 시 `guestDraftId`를 전달하면 서버가 자동 병합을 수행
- 공유 만료 정책:
  - 공유 링크는 생성/갱신 시점 기준 1년 후 만료
  - 만료/비활성 링크는 조회 시 접근 차단 응답을 반환
- 질문셋 버전 정책:
  - 플랜 생성/조회 응답에 `questionSetVersion`을 포함한다.
  - 기존 플랜은 마이그레이션하지 않고 생성 당시 버전으로만 응답/렌더한다.
  - 조회 응답(`GET /plans/{planId}`, `GET /share/{shareId}`)에는 `isLegacyVersion`(boolean)을 필수 포함한다.
  - `isLegacyVersion=true`이면 UI는 구버전 배지(`v1 플랜`)를 노출한다.

## 2. ID 포맷

- `planId`: `pln_*`
- `shareId`: `shr_*`
- `checklistItemId`: `chk_*`

## 3. 공통 에러 스키마

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "요청 값이 올바르지 않습니다.",
    "details": {
      "fieldErrors": [
        { "field": "title", "reason": "required" }
      ]
    },
    "requestId": "req_01J..."
  }
}
```

### 에러 코드

- `UNAUTHORIZED` (401)
- `FORBIDDEN` (403)
- `TOKEN_EXPIRED` (401)
- `VALIDATION_FAILED` (400)
- `PLAN_NOT_FOUND` (404)
- `SHARE_NOT_FOUND` (404)
- `SHARE_DISABLED` (410)
- `RATE_LIMITED` (429)
- `INTERNAL_ERROR` (500)

## 4. 엔드포인트

### 4.0 로그인

- `POST /auth/login`

Request

```json
{
  "userId": "demo-user",
  "displayName": "Demo User"
}
```

Response `200`

```json
{
  "accessToken": "<JWT>",
  "tokenType": "Bearer",
  "expiresIn": 3600,
  "user": {
    "id": "demo-user",
    "displayName": "Demo User"
  }
}
```

### 4.1 플랜 생성

- `POST /plans` (auth required)

Request

```json
{
  "topic": "travel",
  "title": "2026 제주 여행 계획",
  "guestDraftId": "gd_9f3a2c",
  "answers": [
    { "questionId": "travel_q1", "value": "제주도" },
    { "questionId": "travel_q2", "value": "3박 4일" }
  ]
}
```

Response `201`

```json
{
  "planId": "pln_123",
  "topic": "travel",
  "title": "2026 제주 여행 계획",
  "questionSetVersion": "travel.v1",
  "status": "draft",
  "createdAt": "2026-04-29T08:00:00Z",
  "updatedAt": "2026-04-29T08:00:00Z"
}
```

### 4.2 플랜 상세 조회

- `GET /plans/{planId}` (auth required, owner only)

Response `200`

```json
{
  "planId": "pln_123",
  "topic": "travel",
  "title": "2026 제주 여행 계획",
  "questionSetVersion": "travel.v1",
  "isLegacyVersion": true,
  "status": "completed",
  "answers": [
    { "questionId": "travel_q1", "value": "제주도" }
  ],
  "result": {
    "goal": "휴식과 맛집 탐방",
    "currentSituation": "예산 120만원",
    "priorityActions": ["항공권", "숙소"],
    "mustDo": ["우도 일정 확정"],
    "avoidList": ["무리한 당일치기"],
    "plan7d": ["항공권 가격 확인"],
    "plan30d": ["세부 일정 확정"],
    "checklist": [
      { "id": "chk_1", "label": "숙소 예약", "done": false, "sortOrder": 1 }
    ],
    "memo": "렌터카 비교 필요"
  },
  "share": {
    "enabled": true,
    "shareId": "shr_abc",
    "shareUrl": "https://morroway.app/s/shr_abc",
    "expiresAt": "2027-04-29T08:23:00Z"
  },
  "disclaimer": {
    "version": "v1",
    "text": "Morroway는 계획 작성을 돕는 참고 도구입니다."
  },
  "createdAt": "2026-04-29T08:00:00Z",
  "updatedAt": "2026-04-29T08:10:00Z"
}
```

### 4.3 내 플랜 목록

- `GET /plans?topic=travel&limit=15&cursor=...` (auth required)
- `limit` 기본 15, 최대 50

Response `200`

```json
{
  "items": [
    {
      "planId": "pln_123",
      "topic": "travel",
      "title": "2026 제주 여행 계획",
      "questionSetVersion": "travel.v1",
      "status": "completed",
      "updatedAt": "2026-04-29T08:10:00Z"
    }
  ],
  "nextCursor": null
}
```

### 4.4 플랜 수정

- `PATCH /plans/{planId}` (auth required, owner only)

Request

```json
{
  "title": "제주 여행 최종 계획",
  "answers": [
    { "questionId": "travel_q4", "value": 1200000 }
  ]
}
```

Response `200`

```json
{
  "planId": "pln_123",
  "updatedAt": "2026-04-29T08:20:00Z"
}
```

### 4.5 체크리스트 토글

- `PATCH /plans/{planId}/checklist/{checklistItemId}` (auth required, owner only)

Request

```json
{ "done": true }
```

Response `200`

```json
{
  "id": "chk_1",
  "done": true,
  "updatedAt": "2026-04-29T08:22:00Z"
}
```

### 4.6 공유 켜기/갱신

- `POST /plans/{planId}/share` (auth required, owner only)

Request

```json
{ "enabled": true }
```

Response `200`

```json
{
  "enabled": true,
  "shareId": "shr_abc",
  "shareUrl": "https://morroway.app/s/shr_abc",
  "expiresAt": "2027-04-29T08:23:00Z",
  "updatedAt": "2026-04-29T08:23:00Z"
}
```

### 4.7 공유 끄기

- `DELETE /plans/{planId}/share` (auth required, owner only)
- Response `204` (no body)

### 4.8 공유 링크 조회

- `GET /share/{shareId}` (public)

Response `200`

```json
{
  "shareId": "shr_abc",
  "topic": "travel",
  "title": "2026 제주 여행 계획",
  "questionSetVersion": "travel.v1",
  "isLegacyVersion": true,
  "expiresAt": "2027-04-29T08:23:00Z",
  "result": {
    "goal": "휴식과 맛집 탐방",
    "priorityActions": ["항공권", "숙소"],
    "plan7d": ["항공권 가격 확인"],
    "plan30d": ["세부 일정 확정"],
    "checklist": [
      { "id": "chk_1", "label": "숙소 예약", "done": false, "sortOrder": 1 }
    ],
    "memo": "렌터카 비교 필요"
  },
  "readOnly": true,
  "disclaimer": {
    "version": "v1",
    "text": "Morroway는 계획 작성을 돕는 참고 도구입니다."
  }
}
```

## 5. AI Planner Phase 1 (travel)

### 5.1 계획 미리보기

- `POST /plans/preview` (public, rate limited)
- Request: `{ "topic": "travel", "answers": { ... }, "plannerMode": "rule|llm|hybrid" }` (`plannerMode` optional)
- Response `200`: `{ "topic", "questionSetVersion", "result", "disclaimer" }`
- Errors: `VALIDATION_FAILED` (400), `RATE_LIMITED` (429), `INTERNAL_ERROR` (500)

### 5.2 플랜 생성 확장

- `POST /plans` request에 optional `plannerMode` 필드 추가
- travel topic `result`에 `generation` 메타 포함 가능

### 5.3 플랜 재생성

- `POST /plans/{planId}/regenerate` (auth required, owner only)
- Request: `{ "plannerMode": "rule|llm|hybrid", "preserveChecklistDone": true }`
- Response `200`: `GET /plans/{planId}`와 동일 body

### 5.4 result.generation 필드

```json
{
  "generation": {
    "mode": "rule|llm|hybrid",
    "provider": "rule|ollama|mock",
    "model": "string",
    "fallbackUsed": false,
    "latencyMs": 842,
    "requestId": "req_01J..."
  }
}
```

### 5.5 travel.v3 result 확장

- 신규 플로우 `questionSetVersion`: `travel.v3`
- `result` 추가 필수: `locationHints`(2~4), `budgetGuide`(items 4), `prepTimeline`(3~6), `blockerFocus`
- v2 저장 플랜: 기존 필드만 유지; 클라이언트는 `locationHints` 유무로 v3 섹션 표시
- 질문: `allowOther` 선택 시 `{questionId}_text` 1~200자; `q2b_destination_optional`은 비어 있어도 통과
- 상세: `docs/requirements/travel-v3-question-flow.md`, `morroway-travel-v3-spec.md`

### 5.6 Plan document (travel · salary · future-goal)

- `GET /question-sets/{topic}` — `travel` | `salary` | `future-goal`
- `POST /plans/preview` — 3주제; 응답 `suggestedUserDecisions` (주제별 초안)
- `POST /plans/preview/document` — `{ topic, answers, result, userDecisions }` → `{ html, document }` (3주제)
- `POST /plans/preview/document-stub` — 빈 양식 HTML (레거시; E2E는 preview+seed 사용)
- `PATCH /plans/{planId}/decisions` — topic별 `userDecisions` 검증
- `GET /plans/{planId}/document?format=html|json`
- `GET /plans/{planId}/document.pdf` — 3주제, owner (pdfkit; 미설치 시 HTML fallback)
- `POST /plans/{planId}/document/polish` — travel only, LLM/hybrid
- `POST /plans/{planId}/regenerate` — 3주제 rule 재생성

스펙: `docs/requirements/plan-document-template-spec.md`

### 5.7 환경 변수

- `PLANNER_MODE` (default: `rule`)
- `LLM_BASE_URL`, `LLM_MODEL`, `LLM_API_KEY`, `LLM_TIMEOUT_MS`, `LLM_MAX_RETRIES`
- `PREVIEW_RATE_LIMIT_PER_MINUTE` (default: 10)

상세: `docs/requirements/morroway-ai-planner-phase1-spec.md`

