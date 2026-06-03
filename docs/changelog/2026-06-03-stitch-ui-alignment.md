---
type: doc
project: morroway
doc_lane: changelog
updated_at: 2026-06-03T12:00:00+09:00
---

# Stitch UI 정합 v1

## 요약

런타임 `web/` UI를 Stitch B안(Morroway Core DS v1) 토큰·레이아웃에 맞춤. API·`app.js` DOM ID는 유지.

## 변경

- `web/styles.css` — M3 토큰, `.mw-*` 컴포넌트, 다크 테마
- `web/partials/shell.html` — 브랜드 헤더·페이지 네비·테마/로그인
- 5 HTML — Stitch 구조, 개발 5탭 네비 제거
- `web/app.js` — 셸 로드, topic 카드, 진행률 바, 페이지 번호, 공유 상세
- `docs/design/*` — 갭 매트릭스, 이식 계약, 토큰, track-b 갱신
- `docs/qa/morroway-stitch-ui-verification-v1.md`

## 영향

- 프론트만. `npm test` / API 계약 무변.

## 확인

1. `npm start` → `http://localhost:4173`
2. 메인 topic 카드·다크 토글·목록 필터/페이지네이션
3. `npm test` · `npm run test:smoke`
