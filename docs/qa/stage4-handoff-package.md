---
type: doc
project: morroway
doc_lane: qa
updated_at: 2026-04-29T20:08:00+09:00
tags: [morroway, stage4, handoff]
---

# Stage 4 Handoff Package

## 1) 검증 입력 요약

- 디자인 기준: B안(Stitch)
  - `docs/design/morroway-track-b-stitch.md`
- FE 구현 산출: `docs/design/stage3-prototype/`
  - `index.html`, `question.html`, `result.html`, `plans.html`, `share.html`
- BE 계약/매핑 산출:
  - `docs/requirements/morroway-api-contract-v1.md`
  - `docs/requirements/morroway-error-state-mapping-v1.md`
  - `docs/requirements/morroway-api-examples-v1.json`

## 2) 요구사항 대비 체크 포인트

- 핵심 흐름: 주제 선택 -> 질문 -> 결과 -> 저장/공유
- 상태 처리: 기본/로딩/빈/오류/완료/권한
- 웹 목록 정책: 필터 + 검색/초기화, 페이지당 15, 하단 중앙 페이지네이션
- 다크모드: 토글 제공 및 재방문 유지(localStorage)
- 공유/권한: 비활성 링크 차단, 비소유자 권한 제한

## 3) 영향 범위

- 디자인/QA/요구 문서 영역 중심 변경
- 실제 런타임 앱 코드 변경 없음(현재 레포 구조 기준 문서·프로토타입 구현)

## 4) 남은 리스크

- 정적 프로토타입이므로 API 실연동 E2E는 미검증
- Stitch 화면의 상태별 변형은 후속 구현 단계에서 실제 컴포넌트화 필요

## 5) 단계 판정

- 단계 3 산출 완료
- 단계 4(`verify-change`) 진입 가능
