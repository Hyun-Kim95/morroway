---
type: doc
project: my-cursor-template
doc_lane: qa
updated_at: 2026-04-21T21:51:12
tags: [docs, vault-sync]
---

# Stage 3 Entry Checklist (Design Selection -> Parallel Delivery)

디자인 선택 이후 3단계 착수 전에 PRD/디자인 기준 완성 여부를 확인하는 체크리스트다.

## 1) PRD 확정 여부

- [x] PRD 문서 경로: `docs/requirements/morroway-prd-v1.md`
- [x] PRD 버전/최종 수정 시각: `v1 / 2026-04-29T19:10:00+09:00`
- [x] 목표/핵심 흐름/범위(핵심·선택)/정책·예외/미확정 항목이 명시됨
- [x] 원본 요구사항과 PRD 간 불일치 항목이 정리됨

## 2) 디자인 기준 확정 여부

- [x] 선택안: `Stitch 기반`
- [x] 선택 근거(링크, 화면 ID, 에셋 ID): `docs/design/morroway-stage2-ab-comparison.md`, `docs/design/morroway-track-b-stitch.md`, `assets/7848307618381836093`, `projects/16522165260455213393/screens/e03e36fb636441e0bcaba76433cc6173` 외 4개
- [x] 주요 화면 상태(기본/로딩/빈/오류/권한) 반영 확인
- [x] 웹/앱 대상 범위와 반응형 기준 확인
- [x] 라이트/다크 모드 지원 및 전환 기능(토글/스위치) 반영 계획 확인

## 3) Gate 2 진입 준비 (API + 상태 UI)

- [x] API 계약 확정(요청/응답 스키마, 인증·권한, 오류 포맷, 주요 상태 코드)
- [x] 상태 UI 정의 확정(기본/로딩/빈/오류/권한)
- [x] 화면 스펙과 API 계약의 용어/상태값 정합 확인
- [x] FE/BE 병렬 진행 시 작업 분할과 인터페이스 책임 구분 완료

## 4) 리스크/오픈 이슈

- [x] 미확정 항목 목록 작성
- [x] 리스크 항목과 대응 방안 작성
- [x] 담당자/기한 지정

### 미확정 항목

- Stitch 산출물의 상태별 세부 변형(로딩/빈/오류/권한) 컴포넌트 레벨 추가 편집 필요

### 리스크 및 대응

- 리스크: 테이블형 목록 정책(15개/하단 중앙 페이지네이션)의 구현 상세 누락 가능
  - 대응: FE 착수 시 목록 페이지 수용 기준에 정책 항목을 테스트 케이스로 고정

### 담당

- FE 상태/UI 상세화: frontend-agent 역할
- API 에러/상태 매핑 확정 유지: backend-agent 역할
- 통합 확인: 메인 에이전트

## 5) 승인 기록

- [x] 작성자: Codex(메인 에이전트)
- [x] 검토자: 사용자(HUMAN)
- [x] 승인 상태: `승인`
- [x] 승인 코멘트: `디자인 선택 B(Stitch) 확정`
- [x] 승인 일시: `2026-04-29`
## Vault

- [[my-cursor-template/docs/my-cursor-template-docs-hub|Hub]]
- [[my-cursor-template/docs/obsidian/dashboards/projects-overview|Dashboards]]
- [[my-cursor-template/docs/obsidian/dashboards/commit-journal-overview|Commit journals (Dataview)]]

