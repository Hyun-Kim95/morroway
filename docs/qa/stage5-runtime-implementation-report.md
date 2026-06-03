---
type: doc
project: morroway
doc_lane: qa
updated_at: 2026-04-30T17:00:00+09:00
tags: [morroway, stage5, runtime, e2e]
---

# Stage 5 Runtime Implementation Report

## 1) 구현 범위

- FE 런타임 구현: `web/`
  - `index.html`, `question.html`, `result.html`, `plans.html`, `share.html`
  - `app.js`, `styles.css`
- BE 런타임 구현: `src/`
  - `server.js`, `store.js`
- 테스트: `tests/api.test.js`

## 2) 구현 요약

- Stitch B안 기준 5개 화면을 런타임 화면으로 전환했다.
- API Contract v1 핵심 엔드포인트(`/plans`, `/share`)와 인증/권한, 공유 만료/비활성 오류 처리(`SHARE_DISABLED`)를 구현했다.
- 상태 UI(기본/로딩/빈/오류/완료/권한), 다크모드 토글+재방문 유지(localStorage), 웹 목록 정책(필터/검색+초기화/15개/하단 중앙 페이지네이션)을 런타임에서 반영했다.

## 3) 검증 결과

- 실행 검증:
  - `npm start`로 런타임 서버 구동 확인
- 통합 테스트:
  - `npm test` 통과 (3/3)
  - 케이스
    - 비인증 저장 요청 401 검증
    - 플랜 생성 후 목록 조회 검증
    - 공유 링크 생성 후 public 조회 검증

## 4) 남은 리스크

- 현재 저장소는 인메모리(Map)라 서버 재시작 시 데이터가 초기화된다.
- 인증은 데모 토큰(`Bearer demo-user`) 기반으로 단순화되어 실제 토큰 검증이 없다.
- 결과 생성 로직은 MVP 더미 데이터 중심이라 도메인 규칙 고도화가 필요하다.

## 5) Gate 3 관점 판정

- 요구사항 대비 구현/문서/계약 정합: **부분 충족**
  - MVP 범위 런타임/테스트 근거는 확보
  - 실DB/실인증/스테이징 실환경 검증은 후속 필요
- 상태 처리 반영: **충족**
- 웹/다크모드 정책 반영: **충족**
- 회귀 검토(자동화 테스트): **기본 충족**

## 6) Stitch 시각 정합 v1 (2026-06-03)

- `web/styles.css`: Morroway Core DS v1 토큰(`#354ae3` primary, Manrope/Inter)
- 개발용 5링크 네비 제거 → `web/partials/shell.html` 앱 셸
- 주제 카드·테이블·페이지네이션 Stitch 톤 정렬
- 문서: `morroway-stitch-alignment-matrix-v1.md`, `morroway-stitch-ui-verification-v1.md`

## 7) 단계 판정

- **단계 5(런타임 구현 + 기본 E2E): 완료**
- **Stitch UI 정합 v1: 완료** (API 변경 없음)
- **출시 준비: 보류** (실환경 인프라/보안/성능 검증 추가 필요)
