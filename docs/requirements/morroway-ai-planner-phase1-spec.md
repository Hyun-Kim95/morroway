---
type: doc
project: morroway
doc_lane: requirements
updated_at: 2026-06-03T00:00:00+09:00
tags: [morroway, ai, phase1, api-contract]
---

# Morroway AI Planner — Phase 1 구현 초안

## 0. 전제·가정

| 항목 | 값 |
|------|-----|
| 사업자 | 없음 |
| 수익 | 광고·후원만 (유료·PG·사업자 정산 기본 제외) |
| 제품 서사 | **AI-assisted self-planning** — 질문으로 사용자가 스스로 정리하고, LLM은 초안·구체화·재작성만 담당 |
| Phase 1 범위 | LLM 생성 + JSON 스키마 검증 + rule-based fallback + 재생성 API 1개. **RAG·벡터DB 없음** |

기존 PRD v1의 「AI 자동 생성」 비목표와의 관계: MVP는 규칙 기반 생성을 유지하고, Phase 1은 **옵션 레이어**로 추가한다. `PLANNER_MODE=rule`(기본)이면 현재와 동일하게 동작한다.

---

## 1. 목표 (Phase 1 DoD)

1. `travel` topic에 대해 LLM이 `buildPlan`과 **동일한 result 스키마**를 JSON으로 생성한다.
2. 스키마 검증 실패·LLM 오류·타임아웃 시 **기존 `buildPlan` fallback**으로 응답한다.
3. `POST /api/v1/plans/preview`(비저장 미리보기)와 `POST /api/v1/plans/:planId/regenerate`(재생성)를 제공한다.
4. `npm test`·`npm run test:smoke` 회귀 통과 + golden 샘플 3건 스키마 검증 테스트 추가.
5. 생성 메타(`generation`)를 result에 기록해 포트폴리오·디버깅에 활용한다.

---

## 2. 폴더 구조 (추가·변경)

```text
morroway/
  src/
    ai/
      client/
        llmClient.js           # OpenAI-compatible HTTP (Ollama/vLLM/클라우드 공통)
      planner/
        generateTravelPlan.js  # LLM 호출 → parse → validate → fallback
        promptTravel.js        # system/user 프롬프트·few-shot
        validateTravelResult.js
      schemas/
        travelPlanResult.schema.json
    planner/
      travelPlanGenerator.js   # 변경 최소 — rule fallback SSOT 유지
      planService.js           # NEW — mode 분기 단일 진입점
    config.js                  # AI env 추가
    server.js                  # preview/regenerate 라우트·planService 연동
  tests/
    api.test.js                # 기존 회귀
    ai-planner.test.js         # NEW — mock LLM + golden 샘플
    fixtures/
      travel-answers.golden.json
      travel-plan-result.valid.json
  docs/requirements/
    morroway-ai-planner-phase1-spec.md   # 본 문서
    morroway-api-contract-v1.md          # Phase 1 절 추가(별도 PR)
```

### 모듈 책임

| 모듈 | 책임 |
|------|------|
| `planService.js` | `generateTravelPlan({ answerMap, mode })` — server.js가 planner 구현을 몰라도 됨 |
| `generateTravelPlan.js` | 프롬프트 조립, LLM 호출, JSON 파싱, validate, fallback |
| `validateTravelResult.js` | 스키마·비즈니스 규칙(필수 필드, checklist id 형식, budgetSplit 합 100 등) |
| `llmClient.js` | `completeJson({ system, user, schemaHint })` — provider별 URL/키만 config에서 주입 |
| `travelPlanGenerator.js` | 규칙 기반 baseline + fallback SSOT (기존 로직 유지) |

---

## 3. 환경 변수 (config 확장)

`src/config.js`에 `ai` 섹션 추가:

| 변수 | 기본값 | 설명 |
|------|--------|------|
| `PLANNER_MODE` | `rule` | `rule` \| `llm` \| `hybrid` |
| `LLM_PROVIDER` | `ollama` | `ollama` \| `openai_compatible` |
| `LLM_BASE_URL` | `http://127.0.0.1:11434/v1` | OpenAI-compatible base |
| `LLM_MODEL` | `llama3.2` | 모델명 |
| `LLM_API_KEY` | (비어 있음) | 클라우드 사용 시 |
| `LLM_TIMEOUT_MS` | `15000` | 초과 시 fallback |
| `LLM_MAX_RETRIES` | `1` | JSON 파싱/검증 실패 시 1회 재시도 |

`hybrid` 모드: LLM 시도 → 실패 시 rule fallback (운영 기본 권장).

---

## 4. Result 스키마 (travel — LLM·rule 공통)

기존 `buildPlan` 출력 + `generation` 메타. 웹 `result.html`/`app.js`는 기존 필드를 그대로 사용하고, `generation`은 선택 표시.

```json
{
  "summary": "string",
  "whyThisPlan": ["string"],
  "plan7d": ["string"],
  "plan30d": ["string"],
  "checklist": [
    { "id": "chk_1", "label": "string", "done": false, "sortOrder": 1 }
  ],
  "budgetSplit": {
    "transport": 30,
    "lodging": 30,
    "food": 20,
    "activity": 20
  },
  "firstActionToday": "string",
  "confidence": 85,
  "followupNeeded": false,
  "followups": [],
  "generation": {
    "mode": "llm",
    "provider": "ollama",
    "model": "llama3.2",
    "fallbackUsed": false,
    "latencyMs": 842,
    "requestId": "req_01J..."
  }
}
```

### 검증 규칙 (validateTravelResult)

- `summary`, `firstActionToday`: 비어 있지 않음
- `whyThisPlan`, `plan7d`, `plan30d`: 각 1~5개 문자열
- `checklist`: 3~8개, `id`는 `chk_*`, `sortOrder` unique
- `budgetSplit` 네 키 합 = 100 (±1 허용)
- `confidence`: 0~100 정수
- LLM 원문에 금융·의료·법률 **확정 조언** 패턴 포함 시 reject → fallback

---

## 5. API 초안 (Phase 1)

Base: `/api/v1` (기존 에러 스키마·`requestId` 유지)

### 5.1 계획 미리보기 (신규)

- `POST /plans/preview`
- 인증: **불필요** (게스트 결과 확인용). Rate limit: IP당 분당 10회(기존 middleware 확장).
- 저장하지 않음.

Request

```json
{
  "topic": "travel",
  "answers": {
    "q1_goal": "rest",
    "q2_tripType": "domestic",
    "q3_duration": "3d2n",
    "q4_budget": "30_70",
    "q5_departure": "within_1m",
    "q6_companion": "couple",
    "q7_goalBranch": "rest_stay",
    "q8_constraints": ["avoid_crowd"],
    "q9_blocker": "block_time",
    "q10_commitment": "commit_1h"
  }
}
```

Response `200`

```json
{
  "topic": "travel",
  "questionSetVersion": "travel.v2",
  "result": { "...": "위 스키마" },
  "disclaimer": {
    "version": "v1",
    "text": "Morroway는 계획 작성을 돕는 참고 도구입니다. AI 초안은 사용자가 검토·수정해야 합니다."
  }
}
```

에러: `VALIDATION_FAILED`(400), `RATE_LIMITED`(429), `INTERNAL_ERROR`(500)

### 5.2 플랜 생성 (기존 변경)

- `POST /plans` (auth required)
- 변경: `topic === "travel"`일 때 `planService.generateTravelPlan` 호출. 응답 shape는 기존과 동일.

Optional request field:

```json
{
  "plannerMode": "hybrid"
}
```

미전달 시 서버 `PLANNER_MODE` env 사용.

### 5.3 플랜 재생성 (신규)

- `POST /plans/{planId}/regenerate` (auth required, owner only)

Request

```json
{
  "plannerMode": "llm",
  "preserveChecklistDone": true
}
```

동작:

1. 기존 `answers`로 LLM 재생성
2. `preserveChecklistDone=true`면 완료된 checklist `done` 상태 유지(id 매칭)
3. `result`·`updatedAt` 갱신, `questionSetVersion` 유지

Response `200`: `GET /plans/{planId}`와 동일 body.

---

## 6. server.js 연동 (변경 요약)

```javascript
// Before (travel branch)
generatedResult = buildPlan(answerMap);

// After
const { result, meta } = await planService.generateTravelPlan({
  answerMap,
  mode: req.body.plannerMode || config.ai.plannerMode,
  requestId: req.requestId,
});
generatedResult = result;
// meta는 result.generation에 이미 포함
```

신규 라우트 2개만 추가하고, 나머지 CRUD·share·checklist는 untouched.

---

## 7. LLM 프롬프트 개요 (promptTravel.js)

**System**

- 역할: 여행 계획 **초안** 작성 보조. 사용자 답변만 근거로 사용.
- 출력: **JSON만** (markdown fence 금지).
- 금지: 특정 상품 추천 URL, 의료·법률 확정 조언, 예산 초과를 무시한 일정.

**User**

- `answerMap`을 사람이 읽을 수 있는 label로 변환한 블록
- `travelPlanResult.schema.json` 요약 또는 example 1건 (few-shot)

**재시도**

- 1차: parse 실패 → "Return valid JSON only" 한 줄 추가
- 2차: validate 실패 → fieldErrors를 user에 되돌려 재요청
- 3차: still fail → `buildPlan(answerMap)` + `generation.fallbackUsed=true`

---

## 8. 테스트 계획

| 테스트 | 파일 | 내용 |
|--------|------|------|
| 회귀 | `tests/api.test.js` | `PLANNER_MODE=rule`로 기존 시나리오 동일 |
| Preview | `tests/ai-planner.test.js` | mock LLM → 200 + 스키마 필드 존재 |
| Fallback | `tests/ai-planner.test.js` | mock LLM throw → rule 결과 + `fallbackUsed: true` |
| Golden | `tests/fixtures/` | answers 3건 → required keys·budget 합·checklist 길이 |
| Smoke | `tests/staging-smoke.js` | `/plans/preview` health (rule mode) |

Mock 전략: `LLM_BASE_URL`을 테스트 더미 서버로 두거나, `llmClient`에 `createLlmClient({ fetchImpl })` 주입.

---

## 9. 웹 클라이언트 (Phase 1 최소)

| 화면 | 변경 |
|------|------|
| `question.html` → `result.html` | 저장 전 `POST /plans/preview`로 result 표시 (localStorage draft answers 전달) |
| `result.html` | 「다시 생성」 버튼 → 로그인 시 `POST .../regenerate`, 게스트는 preview 재호출 |
| UI | `generation.fallbackUsed`일 때 「규칙 기반 초안으로 표시 중」 배지 |

디자인 승인 없이 **기존 result 레이아웃 재사용**, 버튼·배지만 추가.

---

## 10. 구현 순서 (권장)

1. `travelPlanResult.schema.json` + `validateTravelResult.js`
2. `planService.js` (rule-only wrapper)
3. `llmClient.js` + `generateTravelPlan.js` + `promptTravel.js`
4. `config.js` env + `POST /plans/preview`
5. `POST /plans`·`regenerate` 연동
6. `tests/ai-planner.test.js` + golden fixtures
7. `web/app.js` preview/regenerate UX
8. README 포트폴리오 섹션·본 문서 링크

예상 diff 규모: 신규 ~8파일, 수정 ~4파일 (server, config, app.js, README).

---

## 11. Phase 2~3 예고 (본 Phase 범위 아님)

| Phase | 내용 |
|-------|------|
| 2 | Golden rubric 평가 harness, latency/token 메트릭(Stage 8 연동) |
| 3 | 검증된 planning corpus RAG (목적: 환각 억제·템플릿 품질) |
| 4 | Ollama 로컬/클라우드 스위치 문서화, eval 리포트 CI 게이트 |

---

## 12. 포트폴리오 한 줄 (면접용)

> 챗봇이 아니라, **분기형 인터뷰 → 스키마 고정 JSON → 검증·fallback·재생성**까지 있는 Hybrid AI Planner 파이프라인을 Express·SQLite 제품 위에 올렸다.
