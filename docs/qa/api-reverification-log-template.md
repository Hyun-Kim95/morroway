---
type: doc
project: morroway
doc_lane: qa
updated_at: 2026-04-29T22:20:00+09:00
tags: [morroway, qa, api, log-template]
---

# API Reverification Log Template

실서버/API 재검증 시 요청/응답/판정을 동일 형식으로 남기기 위한 템플릿이다.

## 1) 실행 메타

- 검증 일시:
- 검증자:
- 환경:
  - Base URL:
  - 브랜치/버전:
  - API 버전:
- 계정:
  - owner:
  - non-owner:
  - guest 세션 식별:

---

## 2) 케이스 로그 템플릿 (복붙용)

### [CASE-ID] 케이스명

- 목적:
- 관련 요구/수용기준:
  - PRD: (예: AC-06)
  - 상태 매트릭스 항목:
  - API 계약 항목:
- 사전조건:
- 요청:
  - Method:
  - Endpoint:
  - Headers:
  - Path params:
  - Query:
  - Body:
```json
{}
```
- 기대 결과:
  - HTTP:
  - 응답 코드:
  - FE 상태:
  - 핵심 필드:
- 실제 결과:
  - HTTP:
  - 응답 코드:
  - FE 상태:
  - 핵심 필드:
```json
{}
```
- requestId:
- 증빙:
  - 스크린샷/영상:
  - 로그 링크:
- 판정: PASS / FAIL / BLOCKED
- 이슈 등급: BLOCKER / MAJOR / MINOR / N/A
- 후속 조치:
- 비고:

---

## 3) 권장 케이스 목록

- AUTH-401: 비로그인 `GET /plans` -> `UNAUTHORIZED`
- AUTH-403: 비소유자 `PATCH /plans/{planId}` -> `FORBIDDEN`
- VAL-400: 필수값 누락 `POST /plans` -> `VALIDATION_FAILED`
- SHARE-410: 공유 비활성 후 `GET /share/{shareId}` -> `SHARE_DISABLED`
- GUEST-MERGE: `guestDraftId` 병합 성공/실패 시나리오
- LIST-15: 목록 `limit=15` 정책 및 페이지네이션 확인
- DARK-PERSIST: 다크모드 토글/재방문 유지 확인

---

## 4) 집계 요약 템플릿

- 총 케이스:
- PASS:
- FAIL:
- BLOCKED:
- BLOCKER:
- MAJOR:
- MINOR:

### 미해결 이슈

1.
2.
3.

### 단계 판정

- [ ] 단계 5 진행 가능
- [ ] 수정 후 재검증 필요

판정 근거:
