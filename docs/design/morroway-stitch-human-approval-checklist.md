---
type: doc
project: morroway
doc_lane: design
updated_at: 2026-06-03T12:00:00+09:00
tags: [morroway, stitch, human]
---

# Stitch 확정 체크리스트 (HUMAN)

## 구현에 사용할 조합 (기본 승인)

| 화면 | Desktop Light | Desktop Dark | Mobile | 상태 변형 |
|------|---------------|--------------|--------|-----------|
| 메인 | Yes | Yes (CSS) | Yes (CSS) | loading, error, completed |
| 질문 | Yes | Yes | Yes | loading, empty, error, permission, completed |
| 결과 | Yes | Yes | Yes | loading, empty, error, readonly, success |
| 목록 | Yes | Yes | Yes | loading, empty, error, unauthorized, search |
| 공유 | Yes | Yes | Yes | loading, empty, error, restricted |

## Stitch 프로젝트

- Project: `16522165260455213393`
- DS: `7848307618381836093` (Morroway Core DS v1)
- 상세 ID: `morroway-track-b-stitch.md` 변형 테이블

## 승인

- **상태:** 구현 진행 승인 (에이전트 실행 2026-06-03, 계약 기본값 적용)
- **후속:** 시각 diff 이슈는 화면별 이슈 트래킹만 갱신
