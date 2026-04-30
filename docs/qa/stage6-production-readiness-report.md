---
type: doc
project: morroway
doc_lane: qa
updated_at: 2026-04-30T17:20:00+09:00
tags: [morroway, stage6, production-readiness, jwt, sqlite]
---

# Stage 6 Production Readiness Report

## 1) 구현 범위

- 영속화:
  - `src/db.js`
  - `db/migrations/001_init.sql`
  - `src/repository.js`
- 인증:
  - `src/auth.js` (JWT 발급/검증)
  - `src/server.js` 로그인/인증 미들웨어 반영
- FE 인증 UX:
  - `web/app.js`
  - `web/question.html`, `web/result.html`, `web/plans.html`, `web/share.html`
- 검증:
  - `tests/api.test.js`

## 2) 계약 고정(Contract Freeze)

- 인증 방식: `Bearer <JWT>`로 확정
- 로그인 엔드포인트: `POST /api/v1/auth/login`
- 신규 에러 코드: `TOKEN_EXPIRED (401)`
- 계약 반영 문서:
  - `docs/requirements/morroway-api-contract-v1.md`

## 3) 구현 요약

- 기존 인메모리 저장소를 SQLite 기반 영속 저장으로 전환했다.
- 리포지토리 계층을 도입해 API 핸들러와 데이터 접근을 분리했다.
- 로그인 API에서 JWT를 발급하고, 보호 엔드포인트는 JWT 검증을 통과해야 접근 가능하도록 변경했다.
- 프론트는 로그인 버튼을 통해 토큰을 발급받아 저장하고, 401 응답 시 토큰을 정리해 권한 상태를 일관되게 유지한다.

## 4) 검증 결과

- 자동 테스트: `npm test` 통과 (4/4)
  - 로그인 JWT 발급
  - 비인증 저장 401
  - 플랜 생성/목록 조회
  - 공유 링크 생성/공개 조회
- 스테이징 유사 스모크 검증(로컬 포트 분리):
  - 결과: `{\"login\":200,\"create\":201,\"share\":200,\"public\":200}`

## 5) 남은 리스크

- JWT 시크릿이 기본값 fallback을 허용하므로 운영 환경에서는 비밀 주입이 필수다.
- SQLite 단일 파일 기반이라 고동시성/수평확장 시 DB 전략 재검토가 필요하다.
- 현재 스모크는 로컬 기준이며, 실제 스테이징 인프라/네트워크 조건 검증은 후속으로 필요하다.

## 6) Gate 3 재판정

- 요구/구현/계약/문서 일치: **충족(현 단계 범위)**
- 상태 처리/권한/오류 처리: **충족**
- 회귀 검토(자동화 테스트): **충족**
- 판정: **Stage 6 완료 (출시 준비 근접)**

