---
type: doc
project: morroway
doc_lane: qa
updated_at: 2026-04-30T18:10:00+09:00
tags: [morroway, stage8, sli, slo, loadtest]
---

# Stage 8 SLI/SLO Contract

## 대상 API (부하 측정 범위)

- `POST /api/v1/auth/login`
- `POST /api/v1/plans`
- `GET /api/v1/plans?limit=1`
- `POST /api/v1/plans/{planId}/share`
- `GET /api/v1/share/{shareId}`

## SLI 정의

- `p95 latency(ms)` : 전체 API 요청 응답시간 95퍼센타일
- `error rate` : 전체 요청 대비 실패 응답(4xx/5xx + 네트워크 실패) 비율
- `RPS` : 테스트 구간 평균 requests per second

## Stage 8 기준 SLO

- `p95 latency <= 800ms`
- `error rate <= 2%`
- `RPS >= 8`

## 측정 도구/재현 경로

- 스크립트: `tests/load-baseline.js`
- 실행 명령: `npm run test:load`
- 환경 변수 오버라이드:
  - `LOADTEST_SLO_P95_MS`
  - `LOADTEST_SLO_ERROR_RATE`
  - `LOADTEST_SLO_MIN_RPS`
  - `LOADTEST_CONCURRENCY`
  - `LOADTEST_ITERATIONS`
