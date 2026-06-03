---
type: doc
project: morroway
doc_lane: design
updated_at: 2026-06-03T12:00:00+09:00
tags: [morroway, track-b, stitch]
---

# Morroway Track B (Stitch) 산출 기록

## 프로젝트/디자인시스템 식별자

- Stitch Project: `projects/16522165260455213393`
- Project ID: `16522165260455213393`
- Design System Asset: `assets/7848307618381836093`
- Design System Name: `Morroway Core DS v1`

## 핵심 화면 (기본 · Desktop)

| 앱 | 제목 | Screen ID |
|----|------|-----------|
| 메인 | Main Selection - Default | `f71dfb318a0f45f9a799f1f742f8986f` |
| 질문 | Questionnaire - Default | `477477dd682d43feb9456b751272fb55` |
| 결과 | Results - Default Plan View | `c00d72795333470ca52f71c445141f1f` |
| 목록 | My Plans - Default List | `e03e36fb636441e0bcaba76433cc6173` |
| 공유 | Shared Plan - Default View | `7579f43502f54df3a061e6a471c7b46e` |

## 상태·변형 화면 (Stitch MCP `list_screens` 기준)

| 앱 | 상태 | Screen ID |
|----|------|-----------|
| 메인 | Loading | `1e888046575541c59e681461ed5d612d` |
| 메인 | Error | `ae8fc9c11dfb408487733947e99d1907` |
| 메인 | Completed | `bdfc3c5842104d5a9db57cdd212a7fb5` |
| 질문 | Loading | `9b98e2c6453f44249477a8a5748985f9` |
| 질문 | Empty | `12acb79af5664bc5bc1bca9305f3f606` |
| 질문 | Error | `4c4afd08dd7f44708cbf8d88e58e842f` |
| 질문 | Login/Permission | `555b861f834f403d84757441d9750487` |
| 질문 | Completion | `4bd0908eceb347be96f79a50e786c369` |
| 결과 | Generating | `4d7ab6f355204a8cb932e1c8064a80fc` |
| 결과 | Missing info | `81af2250633b4bc2af94b5468ed6f165` |
| 결과 | Error | `c2eca032ab814a3db1f2b0dcd56995eb` |
| 결과 | Read-only | `8de120fd57c3434d85f68ef9796d426b` |
| 결과 | Save success | `113c28b8120d415e8659c37286863f09` |
| 목록 | Loading | `8d9d5b8454d64f538814c0bc6661ebbf` |
| 목록 | Empty | `5437316cedc4451ba278b1da51d0bf8a` |
| 목록 | Error | `d5ca47cdd4a34772b88403cb09a185f3` |
| 목록 | Unauthorized | `13716d5e5b6b40a395d65da9bffa4271` |
| 목록 | Search results | `93f43f76e7594a268498b09a2bcd730e` |
| 공유 | Loading | `eff0b7e8ac5f4d5c951956e58729a224` |
| 공유 | Expired/Empty | `0fb1d3cef29149ba87d37710b238aa41` |
| 공유 | Error | `1984ca9c765e4c01b02495fe54df45a1` |
| 공유 | Access restricted | `b971a7f5ac44490c9785708af87576b8` |

## 모바일·다크

- **모바일:** 런타임 `@media` (768px / 1024px) — Stitch desktop 시안 기반 스택 레이아웃 (`morroway-stitch-implementation-contract-v1.md`)
- **다크:** M3 토큰 → `web/styles.css` `[data-theme="dark"]` (`morroway-tokens-v1.md`)

## 로컬 참조

- HTML 참조: `docs/design/stitch-export/main-default.html` (및 `download_assets` 산출)
- 토큰: `docs/design/morroway-tokens-v1.md`

## 정합 메모

- 5개 핵심 화면 + 상태 변형 다수 확보됨 (2026-06-03 `list_screens` 재확인).
- 런타임 이식: `web/` + `web/partials/shell.html` (개발 5링크 네비 제거).

## 스크린샷 (기본 5화면)

- Main: [screenshot](https://lh3.googleusercontent.com/aida/AP1WRLtIbj_bKKrvGFpWH78W6lofPD1qqIgE3tXSqen1ndhZAX8dvMNcG1RnuyBQ1TzvJrUORBzI6NEZZuySFX6iZc2ftOubQyMV_93uusc9iuzsOPb3jc9ELiZnU508NkNI5BKewJXdHYUc5xs22XpWSoZdo2bdydSKc9zHH0B0-DCs-TFU_VVIoXLnicCoJz6L8vQa0nFPwC5gEwmZLwMFhUYEVhz_octe621x6Oyez6Wnh_2UhzLkcNLzvUSz)
- Questionnaire: [screenshot](https://lh3.googleusercontent.com/aida/AP1WRLu0EcOCsX-reXmULzYOAP2bnARzvtL8RCDIxMi6hkGMDX7dmWKTKdAP768jW9rpvF4NIi0Np5yTPC693Sc2_UiEvnEfNyhtdSAVxYAgNdLeeXLrf_sCW-dNEF3IEZQmLxYEmeK0kuTrtH47A3X_wXl4w5rAMEt25guDO1ec8M0XLaSxUdoHreO114IB9ENLRuC8FUngxGawsA8co7RxWAcvkDDdh41uSKQApHAvthzzdwN46DiRku1md6a7)
- Results: [screenshot](https://lh3.googleusercontent.com/aida/AP1WRLsrlBT-oENAQEz7Ag_wdGcR2A78HBcIkiIVoXSXXhphfdZg7FHrBFlLJxk5St-obAGfXlU5Fa7MXEgddvp4ux_c7tXPJ57tzdo90jlCDsajxm6-rGlN6HL90pzucWbCW-4jsXmww5SV7Vo9n2LpO7K4WIE-rMB6Y-AdsDSp8hI3Go7Wr6XYSa8v33-cAjRK6tWno_SPMG96awyVkHrJ9aF2E3cPvPDsC7gLIVyGrRjzP-wSj1PrkmiVtQjO)
- My Plans: [screenshot](https://lh3.googleusercontent.com/aida/AP1WRLt7cxFYs-CPEwbCyvMm1gNWvLGmrB7nsFJs6nO9BFQr77I6JrR2crCyLxunBNjvN0vibgcdjKBEfCy9jGzPUJef6ZUSDXRHrmcIhJMu8kaSxqGs4FSV1yzy2dnPvEju4y7KTaUH3ceTP4tPcl-7N3hVA_8oeudwOVTIvT_EZDJ5jlhk_iWQN5KIjT0HL_ePh5_6yVLkmv6gxLgvJcY2Jr4Nw7uaNN5_yCArUQb0tk_CnoP-FZ7p5PXC-oe6)
- Shared: [screenshot](https://lh3.googleusercontent.com/aida/AP1WRLsn0XOmw7A00jCJ3YIsV0TdEQFKkMETGY7mRIzM-SrJzg0ktMtW4dO4CBaVsxZ7hW0JvhDWb1mvwJxU4TsjOA6EMLZFboGz7N-GhIArzrmTFulStaAvkhlLn6eT0A9YwrLTi-tdKZQSCYIr2-q7lX7nflG9Cl934O0Vc1xaSE1IKATvt5676QnNb55dE274nGgMuIn6vy5s2iwFr1lVrJAWEEzfJcNueS0VwmG7KIUDuDBeJFQw-KxPzB0)
