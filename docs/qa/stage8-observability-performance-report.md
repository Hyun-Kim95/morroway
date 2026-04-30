---
type: doc
project: morroway
doc_lane: qa
updated_at: 2026-04-30T18:20:00+09:00
tags: [morroway, stage8, observability, performance]
---

# Stage 8 Observability & Performance Report

## 1) 구현 범위

- 관측성(서버)
  - `src/server.js`
  - 요청 단위 구조화 로그(`requestId`, `method`, `path`, `status`, `durationMs`)
  - 오류 이벤트 구조화 로그
  - 내부 메트릭 엔드포인트: `GET /internal/metrics`
- 부하 테스트
  - `tests/load-baseline.js`
  - 실행 스크립트: `npm run test:load`
- 게이트/운영
  - `.github/workflows/ci.yml`
  - `docs/ops/runbook.md`
  - `docs/qa/stage8-sli-slo-contract.md`

## 2) 성능 기준선 결과

- 실행 명령: `npm run test:load`
- 결과:
  - requests: `80`
  - failed: `0`
  - errorRate: `0`
  - rps: `343.01`
  - p95Ms: `24.85`
  - p99Ms: `34.09`
- SLO 판정:
  - p95 <= 800ms: **충족**
  - errorRate <= 2%: **충족**
  - RPS >= 8: **충족**

## 3) CI/배포 게이트 반영

- CI 단계:
  - `npm ci`
  - `npm test`
  - `npm run test:smoke`
  - `npm run test:load` (성능 게이트)
- 배포 전 체크리스트에 성능 기준 및 필수 환경변수 검증을 추가함.

## 4) Gate 3 판정

- 요구/구현/검증/문서 정합: **충족**
- 운영 추적성(request 단위 로그 + 메트릭): **충족**
- 자동 게이트(테스트/스모크/부하): **충족**
- 판정: **Stage 8 완료**

