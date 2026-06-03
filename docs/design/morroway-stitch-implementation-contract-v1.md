---
type: doc
project: morroway
doc_lane: design
updated_at: 2026-06-03T12:00:00+09:00
tags: [morroway, stitch, contract]
---

# Morroway Stitch 이식 계약 v1

## DOM ID 고정 (`web/app.js` 훅)

마크업 변경 시 아래 ID는 **삭제·변경 금지**.

### 공통 셸

- `mw-shell-mount` (셸 삽입 지점)
- `theme-toggle`, `login-btn`, `logout-btn`, `auth-state`

### 메인 (`data-page="main"`)

- `topic-grid`, `main-error`, `retry-topics`

### 질문 (`data-page="question"`)

- `question-empty`, `progress`, `question-text`, `question-options`
- `prev-btn`, `next-btn`, `save-btn`, `go-result-btn`, `question-toast`

### 결과 (`data-page="result"`)

- `result-title`, `result-status`, `generation-badge`
- `result-summary`, `result-why`, `result-goal`, `result-7d`, `result-30d`
- `result-budget`, `result-checklist`, `result-first-action`
- `regenerate-btn`, `load-latest-btn`, `make-share-btn`, `share-state`

### 목록 (`data-page="plans"`)

- `search-input`, `topic-select`, `search-btn`, `reset-btn`
- `plans-tbody`, `plans-status`, `pager-prev`, `pager-next`, `pager-current`

### 공유 (`data-page="share"`)

- `share-version`, `share-status`, `share-goal`, `share-summary`, `share-checklist`

## 금지

- Stitch `htmlCode` 전체를 `web/`에 붙여넣고 `app.js` 대량 수정
- `docs/design/stitch-export/` HTML을 앱에서 직접 서빙

## 허용

- Stitch HTML·스크린샷을 **참조**하여 시맨틱 마크업 + `web/styles.css` 토큰으로 재구현
- Material Symbols Outlined + Manrope/Inter (Stitch DS와 동일)

## 셸 정책

- 제거: 5링크 개발 네비 (`메인/질문/결과/목록/공유`)
- 추가: `web/partials/shell.html` — 브랜드, 페이지별 뒤로가기/액션, 테마·로그인

## 전역 CSS SSOT

- 앱: [`web/styles.css`](../../web/styles.css)
- 토큰 문서: [`morroway-tokens-v1.md`](morroway-tokens-v1.md)
- 근거: Stitch Morroway Core DS v1 (`assets/7848307618381836093`)

## API

- 변경 없음 (`/api/v1/*` 계약 유지)
