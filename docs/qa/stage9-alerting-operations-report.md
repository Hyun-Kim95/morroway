---
type: doc
project: morroway
doc_lane: qa
updated_at: 2026-04-30T19:30:00+09:00
tags: [morroway, stage9, alerting, operations]
---

# Stage 9 Alerting & Operations Report

## 1) 구현 범위

- 경보 계약/정책
  - `docs/ops/alert-policy.md`
- 관측 포맷 확장
  - `src/server.js`
  - `/internal/metrics`에 `errorRate`, `p95LatencyMs`, `p99LatencyMs`, `authFailureByCode` 추가
- 경보 드릴
  - `tests/alert-drill.js`
  - `package.json`의 `test:alert-drill`
- 운영 거버넌스
  - `docs/ops/incident-response.md`
  - `docs/ops/runbook.md` 반영
  - `.github/workflows/ci.yml`에 alert drill gate 추가

## 2) 검증 결과

- `npm test`: 통과
- `npm run test:smoke`: 통과
- `npm run test:load`: 통과
- `npm run test:alert-drill`: 통과
  - 결과 예시:
    - severity: `critical`
    - authFailures: `60`
    - errorRate: `1`
    - p95LatencyMs: `1`

## 3) 오탐/미탐 점검

- 인증 실패 급증 시나리오에서 경보가 정상적으로 발화됨(미탐 없음)
- 현재 드릴은 authFailure 중심으로, latency 급상승 시나리오는 후속 확장 권고

## 4) Gate 3 판정

- 경보 정책/관측/드릴/운영 문서 정합: **충족**
- 운영 대응 절차 문서화: **충족**
- 판정: **Stage 9 완료**
