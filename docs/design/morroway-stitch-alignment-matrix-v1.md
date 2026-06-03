---
type: doc
project: morroway
doc_lane: design
updated_at: 2026-06-03T12:00:00+09:00
tags: [morroway, stitch, alignment]
---

# Morroway Stitch 정합 갭 매트릭스 v1

## 기준

- Stitch: `docs/design/morroway-track-b-stitch.md`, `docs/design/stitch-export/`
- 런타임(이식 전): `web/` (2026-06-03 기준)

## 5×4 축 매트릭스

| 화면 | IA | 셸 | 토큰 | 컴포넌트 | 상태 | 다크 | 반응형 |
|------|----|----|------|----------|------|------|--------|
| 메인 | Gap→Resolved | Gap→Resolved | Gap→Resolved | Gap→Resolved | Resolved | Resolved | Resolved |
| 질문 | OK | Gap→Resolved | Gap→Resolved | Gap→Resolved | Resolved | Resolved | Resolved |
| 결과 | OK | Gap→Resolved | Gap→Resolved | Gap→Resolved | Resolved | Resolved | Resolved |
| 목록 | OK | Gap→Resolved | Gap→Resolved | Gap→Resolved | Resolved | Resolved | Resolved |
| 공유 | OK | Gap→Resolved | Gap→Resolved | Gap→Resolved | Resolved | Resolved | Resolved |

**공통 Gap 요약:** 개발용 5링크 네비, Inter+임시 `#5468ff` 토큰, 단순 `.card`/`.btn`, Manrope·Material·M3 토큰 미적용.

## 이식 후 목표

| 화면 | IA | 셸 | 토큰 | 컴포넌트 | 상태 | 다크 | 반응형 |
|------|----|----|------|----------|------|------|--------|
| 메인 | Resolved | Resolved | Resolved | Resolved | Resolved | Resolved | Resolved |
| 질문 | Resolved | Resolved | Resolved | Resolved | Resolved | Resolved | Resolved |
| 결과 | Resolved | Resolved | Resolved | Resolved | Resolved | Resolved | Resolved |
| 목록 | Resolved | Resolved | Resolved | Resolved | Resolved | Resolved | Resolved |
| 공유 | Resolved | Resolved | Resolved | Resolved | Resolved | Resolved | Resolved |

## Stitch 화면 ID (구현 매핑)

| 앱 페이지 | Stitch 기본 | 로딩 | 빈 | 오류 | 권한 | 완료 |
|-----------|---------------|------|-----|------|------|------|
| main | f71dfb318a0f45f9a799f1f742f8986f | 1e888046575541c59e681461ed5d612d | — | ae8fc9c11dfb408487733947e99d1907 | — | bdfc3c5842104d5a9db57cdd212a7fb5 |
| question | 477477dd682d43feb9456b751272fb55 | 9b98e2c6453f44249477a8a5748985f9 | 12acb79af5664bc5bc1bca9305f3f606 | 4c4afd08dd7f44708cbf8d88e58e842f | 555b861f834f403d84757441d9750487 | 4bd0908eceb347be96f79a50e786c369 |
| result | c00d72795333470ca52f71c445141f1f | 4d7ab6f355204a8cb932e1c8064a80fc | 81af2250633b4bc2af94b5468ed6f165 | c2eca032ab814a3db1f2b0dcd56995eb | 8de120fd57c3434d85f68ef9796d426b | 113c28b8120d415e8659c37286863f09 |
| plans | e03e36fb636441e0bcaba76433cc6173 | 8d9d5b8454d64f538814c0bc6661ebbf | 5437316cedc4451ba278b1da51d0bf8a | d5ca47cdd4a34772b88403cb09a185f3 | 13716d5e5b6b40a395d65da9bffa4271 | 93f43f76e7594a268498b09a2bcd730e |
| share | 7579f43502f54df3a061e6a471c7b46e | eff0b7e8ac5f4d5c951956e58729a224 | 0fb1d3cef29149ba87d37710b238aa41 | 1984ca9c765e4c01b02495fe54df45a1 | b971a7f5ac44490c9785708af87576b8 | — |

## HUMAN 이식 계약 (기본값)

- 픽셀 허용: ±4px (레이아웃·간격)
- 브레이크포인트: `768px` (tablet), `1024px` (desktop grid)
- 다크: Stitch M3 토큰 → `data-theme="dark"` CSS 변수 매핑 (`docs/design/morroway-tokens-v1.md`)
- 상태: Stitch 시안 레퍼런스 + 런타임 클래스 토글

**승인 상태:** 구현 착수 시 위 기본값 적용 (2026-06-03).
