# Morroway

질문을 따라가며 완성하는 나의 다음 계획표.

Morroway는 여행/월급 관리/미래 목표 같은 주제에서 사용자가 직접 답변을 정리해 실행 가능한 계획을 만드는 질문형 셀프 플래닝 프로젝트입니다.

## 포트폴리오 (AI Planner)

**Morroway AI Planner — Hybrid 질문 기반 목표 계획 생성 시스템**

챗봇 데모가 아니라, **질문형 셀프 플래닝 제품** 위에 LLM 생성 레이어를 얹은 **Guardrailed Hybrid Planner**입니다. 사용자는 분기형 질문에 답하며 스스로 정리하고, LLM은 실행 계획 **초안**만 JSON으로 생성합니다.

### 한 줄 요약

> 분기형 인터뷰 → 스키마 고정 JSON → 검증·rule fallback·재생성까지 있는 계획 생성 파이프라인

### AI가 담당하는 것 (Phase 1)

| 영역 | 내용 |
|------|------|
| 입력 | `travel.v2` 분기형 질문 답변 → 구조화된 `answerMap` |
| 생성 | LLM이 `summary`·`plan7d/30d`·`checklist`·`budgetSplit` 등 **고정 JSON 스키마** 출력 |
| Guardrail | JSON 스키마 검증, 금지 표현 필터, 타임아웃·파싱 실패 시 **기존 rule-based `buildPlan` fallback** |
| 재생성 | `POST /plans/preview`(미저장), `POST /plans/:planId/regenerate`(저장본) |
| 운영 | 기존 JWT·SQLite·스모크·부하·알림 드릴 CI와 회귀 테스트 유지 |

### 의도적으로 넣지 않은 것 (Phase 1)

- RAG·벡터DB — 코퍼스·개인화 목적이 확정된 뒤 Phase 3에서 검토 ([스펙](docs/requirements/morroway-ai-planner-phase1-spec.md) 참고)
- 유료 결제·사업자 정산 — 기본 전제 외 범위

### 기술 스택 (AI 확장 포함)

- Runtime: Node.js, Express, SQLite, JWT
- Planner: rule baseline (`src/planner/travelPlanGenerator.js`) + LLM layer (`src/ai/planner/`, Phase 1)
- LLM: OpenAI-compatible API (Ollama 로컬 / 클라우드 스위치)
- 검증: `npm test`, `npm run test:smoke`, golden fixture 기반 AI planner 테스트

### 구현 스펙

- Phase 1 상세: [`docs/requirements/morroway-ai-planner-phase1-spec.md`](docs/requirements/morroway-ai-planner-phase1-spec.md)

## 저장소

- GitHub: [Hyun-Kim95/morroway](https://github.com/Hyun-Kim95/morroway)
- Clone: `git clone https://github.com/Hyun-Kim95/morroway.git`

## 현재 상태

- 단계: PRD 확정 -> 디자인 A/B(Stitch B) -> 단계 5/6/7 -> AI Planner Phase 1 -> **Stitch UI 정합 v1** (`web/` M3 토큰·앱 셸·5화면)
- 구현 형태: Node.js 런타임(Express API + 웹 클라이언트 + SQLite + JWT + 분기형 질문/결과 생성 + **AI Planner(rule/llm/hybrid)** + 관측성/부하/알림 드릴 게이트)
- 비고: CI에서 테스트/스모크/부하/알림 드릴을 자동 검증

## 실행 방법

1. 의존성 설치
   - `npm install`
2. 서버 실행
   - `npm start`
3. 브라우저 접속
   - `http://localhost:4173`
4. 테스트 실행
   - `npm test`
5. 스모크 실행
   - `npm run test:smoke`
6. 부하 기준선 실행
   - `npm run test:load`
7. 알림 드릴 실행
   - `npm run test:alert-drill`

## 핵심 문서

- AI Planner Phase 1 스펙: `docs/requirements/morroway-ai-planner-phase1-spec.md`
- Travel v3 (질문·초안 확장): `docs/requirements/morroway-travel-v3-spec.md`
- 제품 요구사항(PRD): `docs/requirements/morroway-prd-v1.md`
- API 계약: `docs/requirements/morroway-api-contract-v1.md`
- 상태 UI 매트릭스: `docs/requirements/morroway-state-ui-matrix-v1.md`
- 디자인 비교(A/B): `docs/design/morroway-stage2-ab-comparison.md`
- Stitch 기준안·변형 ID: `docs/design/morroway-track-b-stitch.md`
- Stitch 정합(갭·계약·토큰): `docs/design/morroway-stitch-alignment-matrix-v1.md`, `morroway-stitch-implementation-contract-v1.md`, `morroway-tokens-v1.md`
- Stitch UI 검증: `docs/qa/morroway-stitch-ui-verification-v1.md`

## 런타임 앱

- API 서버: `src/server.js`
- DB 초기화: `src/db.js`
- 인증: `src/auth.js`
- 질문셋: `src/question-sets/travel.v2.json`
- 생성기: `src/planner/travelPlanGenerator.js`, `src/planner/planService.js`
- AI Planner: `src/ai/client/llmClient.js`, `src/ai/planner/generateTravelPlan.js`
- 리포지토리 계층: `src/repository.js`
- 마이그레이션: `db/migrations/001_init.sql`
- 웹 앱: `web/` (Stitch Core DS v1 토큰·Material Symbols·Manrope/Inter)
  - `index.html`, `question.html`, `result.html`, `plans.html`, `share.html`
  - `app.js`, `styles.css`, `partials/shell.html`

## 프로토타입(참고)

단계 3 산출 프로토타입:

- `docs/design/stage3-prototype/index.html`
- `docs/design/stage3-prototype/question.html`
- `docs/design/stage3-prototype/result.html`
- `docs/design/stage3-prototype/plans.html`
- `docs/design/stage3-prototype/share.html`

## QA/검증 문서

- 단계 4 검증 리포트: `docs/qa/stage4-verify-change-report.md`
- 단계 5 구현/통합 리포트: `docs/qa/stage5-runtime-implementation-report.md`
- 단계 6 영속화/인증/스모크 리포트: `docs/qa/stage6-production-readiness-report.md`
- 단계 7 릴리즈 하드닝 리포트: `docs/qa/stage7-release-hardening-report.md`
- 단계 7 리스크 리뷰: `docs/qa/stage7-risk-review.md`
- 여행 분기형 반영 리포트: `docs/qa/travel-v2-branch-flow-report.md`
- Stage 8 성능·관측성 리포트: `docs/qa/stage8-observability-performance-report.md`
- Stage 9 알림·운영 대응 리포트: `docs/qa/stage9-alerting-operations-report.md`
- 다축 검증 체크리스트: `docs/qa/stage4b-multi-axis-checklist.md`
- API 재검증 템플릿: `docs/qa/api-reverification-log-template.md`
- API 재검증 샘플: `docs/qa/api-reverification-log-sample.md`

## 디렉터리 개요

```text
morroway/
  docs/
    requirements/   # PRD, API 계약, 상태 정책
    design/         # 디자인 산출, Stitch 기록, 프로토타입
    qa/             # 검증 보고서, 체크리스트, 실행 로그
```

## 다음 권장 작업

1. 동시성/부하 테스트(예: k6) 도입 및 기준치 수립
2. 운영 관측성(로그/메트릭/에러 트래킹) 연동
3. 배포 파이프라인에 운영 Runbook 체크를 강제 단계로 연결
