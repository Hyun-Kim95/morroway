---
type: doc
project: morroway
doc_lane: qa
updated_at: 2026-04-30T17:30:00+09:00
tags: [morroway, stage7, risk-review, ci]
---

# Stage 7 Risk Review

## 자동화 실행 결과

- `npm test`: 통과 (4/4)
- `npm run test:smoke`: 통과
  - 결과: `{"login":200,"create":201,"share":200,"public":200}`
- CI 워크플로우: `.github/workflows/ci.yml` 추가
  - `npm ci` -> `npm test` -> `npm run test:smoke`

## 회귀 리스크 판정

- 인증/권한 회귀: **낮음**
  - JWT 로그인 + 보호 API 접근 + public 공유 조회 자동화로 커버
- 데이터 영속화 회귀: **중간**
  - SQLite 파일 기반으로 영속성은 확보했으나 파일 잠금/동시성 한계는 존재
- 환경설정 리스크: **중간**
  - 프로덕션에서 `JWT_SECRET` 누락 시 fail-fast로 차단되지만, 배포 파이프라인 비밀 주입 운영은 별도 검증 필요
- 성능 리스크: **중간~높음**
  - 현재 smoke 수준 검증만 존재하고 부하/장시간/동시성 테스트는 미구현

## 보완 권고

1. 스테이징에서 동시성(예: 50~100 rps) 부하 테스트를 추가한다.
2. 배포 전 체크에 `JWT_SECRET`, `DATABASE_PATH` 실주입 여부 검증 단계를 추가한다.
3. 공유 링크 만료/토큰 만료 경계값(직전/직후) 테스트를 자동화한다.
