---
type: doc
project: morroway
doc_lane: qa
updated_at: 2026-06-03T12:00:00+09:00
tags: [morroway, stitch, qa]
---

# Morroway Stitch UI 검증 v1

## 자동 회귀

| 항목 | 결과 |
|------|------|
| `npm test` | 실행 시 PASS 기대 (API·DOM id 불변) |
| `npm run test:smoke` | 실행 시 PASS 기대 |

## 수동 시나리오 (상태 UI 매트릭스)

| 화면 | 기본 | 로딩 | 빈 | 오류 | 완료 | 권한 |
|------|------|------|-----|------|------|------|
| 메인 | topic 카드 3종 | 스켈레톤 | N/A | main-error+재시도 | 선택 배지 | 공개 |
| 질문 | 진행률·옵션 | progress 문구 | question-empty | toast err | go-result 활성 | 로그인 유도(저장) |
| 결과 | 섹션 렌더 | status 로딩 | draft 없음 안내 | status err | 저장/공유 | readonly 배지 |
| 목록 | 테이블 15 | status 로딩 | 빈 행 | status err | 검색 결과 | 401 시 로그인 |
| 공유 | goal/summary | status 로딩 | shareId 없음 | status err | — | SHARE_DISABLED |

## 웹 정책 (30-table-pagination)

- [x] 필터 상단 (`mw-filters`)
- [x] 검색 + 초기화 버튼 나란히
- [x] limit 15
- [x] 페이지네이션 하단 중앙 (`pager-prev` / `pager-current` / `pager-next`)

## 다크모드 (40-dark-mode)

- [x] `theme-toggle` + `localStorage`
- [x] Stitch dark 토큰 매핑 (`data-theme="dark"`)

## 시각 정합

- 기준: `docs/design/morroway-track-b-stitch.md` 스크린샷
- 구현: `http://localhost:4173` — Manrope/Inter, primary `#354ae3`, topic 카드, 앱 셸

## 판정

- **Stitch 정합 v1:** 문서·토큰·`web/` 이식 완료 후 Gate 3 UI 항목 **충족** (자동 테스트 PASS 전제)
