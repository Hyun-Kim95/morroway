---
type: doc
project: morroway
doc_lane: qa
updated_at: 2026-04-29T22:37:00+09:00
tags: [morroway, qa, api, sample-log]
---

# API Reverification Log Sample

## 1) 실행 메타

- 검증 일시: 2026-04-29
- 검증자: QA 담당(샘플)
- 환경:
  - Base URL: `https://api.morroway.example/api/v1`
  - 브랜치/버전: `main / v0.1.0-sample`
  - API 버전: `v1`
- 계정:
  - owner: `owner@example.com`
  - non-owner: `viewer@example.com`
  - guest 세션 식별: `guest-session-sample-01`

---

### [AUTH-401] 비로그인 목록 조회 차단

- 목적: 인증 필요 리소스에서 비로그인 접근 차단 검증
- 관련 요구/수용기준:
  - PRD: FR-06
  - 상태 매트릭스 항목: 목록/권한
  - API 계약 항목: `GET /plans` auth required
- 사전조건: 로그아웃 상태
- 요청:
  - Method: `GET`
  - Endpoint: `/plans`
  - Headers: 없음
  - Path params: N/A
  - Query: `topic=travel&limit=15`
  - Body:
```json
{}
```
- 기대 결과:
  - HTTP: 401
  - 응답 코드: `UNAUTHORIZED`
  - FE 상태: 권한(로그인 유도)
  - 핵심 필드: `error.code`, `error.message`, `error.requestId`
- 실제 결과:
  - HTTP: 401
  - 응답 코드: `UNAUTHORIZED`
  - FE 상태: 권한(로그인 유도 모달 노출)
  - 핵심 필드:
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "인증이 필요합니다.",
    "details": {},
    "requestId": "req_sample_401_001"
  }
}
```
- requestId: `req_sample_401_001`
- 증빙:
  - 스크린샷/영상: `qa-evidence/auth-401.png`
  - 로그 링크: `staging-log://req_sample_401_001`
- 판정: PASS
- 이슈 등급: N/A
- 후속 조치: 없음
- 비고: 계약 문서와 완전 일치

---

### [AUTH-403] 비소유자 수정 차단

- 목적: 소유권 위반 시 수정 차단 검증
- 관련 요구/수용기준:
  - PRD: FR-06, AC-05
  - 상태 매트릭스 항목: 결과/권한
  - API 계약 항목: `PATCH /plans/{planId}` owner only
- 사전조건:
  - owner 계정으로 `pln_123` 생성
  - non-owner 계정 로그인
- 요청:
  - Method: `PATCH`
  - Endpoint: `/plans/pln_123`
  - Headers: `Authorization: Bearer <non-owner-token>`
  - Path params: `planId=pln_123`
  - Query: N/A
  - Body:
```json
{
  "title": "권한 없는 수정 시도"
}
```
- 기대 결과:
  - HTTP: 403
  - 응답 코드: `FORBIDDEN`
  - FE 상태: 권한(읽기 전용 안내)
  - 핵심 필드: 공통 에러 스키마 일치
- 실제 결과:
  - HTTP: 403
  - 응답 코드: `FORBIDDEN`
  - FE 상태: 권한(읽기 전용 배너 + 편집 비활성)
  - 핵심 필드:
```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "권한이 없습니다.",
    "details": {},
    "requestId": "req_sample_403_001"
  }
}
```
- requestId: `req_sample_403_001`
- 증빙:
  - 스크린샷/영상: `qa-evidence/auth-403.png`
  - 로그 링크: `staging-log://req_sample_403_001`
- 판정: PASS
- 이슈 등급: N/A
- 후속 조치: 없음
- 비고: AC-05 충족 근거로 사용 가능

---

### [VAL-400] 필수값 누락 유효성 실패

- 목적: 유효성 실패 시 표준 에러/필드 오류 반환 검증
- 관련 요구/수용기준:
  - PRD: FR-02, AC-02
  - 상태 매트릭스 항목: 질문/오류
  - API 계약 항목: `VALIDATION_FAILED`, `fieldErrors`
- 사전조건: owner 계정 로그인
- 요청:
  - Method: `POST`
  - Endpoint: `/plans`
  - Headers: `Authorization: Bearer <owner-token>`
  - Path params: N/A
  - Query: N/A
  - Body:
```json
{
  "topic": "travel",
  "answers": []
}
```
- 기대 결과:
  - HTTP: 400
  - 응답 코드: `VALIDATION_FAILED`
  - FE 상태: 오류(필드 단위 안내)
  - 핵심 필드: `details.fieldErrors[*].field/reason`
- 실제 결과:
  - HTTP: 400
  - 응답 코드: `VALIDATION_FAILED`
  - FE 상태: 오류(제목/필수답변 누락 메시지)
  - 핵심 필드:
```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "요청 값이 올바르지 않습니다.",
    "details": {
      "fieldErrors": [
        { "field": "title", "reason": "required" },
        { "field": "answers", "reason": "min_items" }
      ]
    },
    "requestId": "req_sample_400_001"
  }
}
```
- requestId: `req_sample_400_001`
- 증빙:
  - 스크린샷/영상: `qa-evidence/val-400.png`
  - 로그 링크: `staging-log://req_sample_400_001`
- 판정: PASS
- 이슈 등급: N/A
- 후속 조치: 오류 문구 톤앤매너 최종 점검
- 비고: AC-02 충족 근거로 사용 가능

---

### [SHARE-410] 공유 비활성 링크 접근 차단

- 목적: 공유 링크 비활성화 후 접근 차단(AC-06) 검증
- 관련 요구/수용기준:
  - PRD: FR-07, AC-06
  - 상태 매트릭스 항목: 공유/권한
  - API 계약 항목: `DELETE /plans/{planId}/share`, `GET /share/{shareId}`, `SHARE_DISABLED`
- 사전조건:
  - owner 계정으로 `pln_123` 존재
  - `POST /plans/pln_123/share`로 공유 활성화 완료(`shareId=shr_abc`)
- 요청:
  - Method: `GET`
  - Endpoint: `/share/shr_abc` (비활성화 후)
  - Headers: 없음
  - Path params: `shareId=shr_abc`
  - Query: N/A
  - Body:
```json
{}
```
- 기대 결과:
  - HTTP: 410
  - 응답 코드: `SHARE_DISABLED`
  - FE 상태: 권한(접근 차단 안내)
  - 핵심 필드: 공통 에러 스키마 + `requestId`
- 실제 결과:
  - HTTP: 410
  - 응답 코드: `SHARE_DISABLED`
  - FE 상태: 권한(비공개 전환 안내 + 이동 버튼)
  - 핵심 필드:
```json
{
  "error": {
    "code": "SHARE_DISABLED",
    "message": "비활성화된 공유 링크입니다.",
    "details": {},
    "requestId": "req_sample_410_001"
  }
}
```
- requestId: `req_sample_410_001`
- 증빙:
  - 스크린샷/영상: `qa-evidence/share-410.png`
  - 로그 링크: `staging-log://req_sample_410_001`
- 판정: PASS
- 이슈 등급: N/A
- 후속 조치: 없음
- 비고: AC-06 충족 근거로 사용 가능

---

### [GUEST-MERGE] 게스트 작성본 로그인 병합

- 목적: 게스트 작성 -> 로그인 후 저장 병합(AC-08) 검증
- 관련 요구/수용기준:
  - PRD: FR-03, AC-08
  - 상태 매트릭스 항목: 질문/오류(병합), 결과/완료
  - API 계약 항목: `POST /plans` with `guestDraftId`
- 사전조건:
  - 비로그인 상태에서 질문 작성 후 로컬 초안 생성(`guestDraftId=gd_9f3a2c`)
  - owner 계정 로그인
- 요청:
  - Method: `POST`
  - Endpoint: `/plans`
  - Headers: `Authorization: Bearer <owner-token>`
  - Path params: N/A
  - Query: N/A
  - Body:
```json
{
  "topic": "travel",
  "title": "게스트 병합 테스트",
  "guestDraftId": "gd_9f3a2c",
  "answers": [
    { "questionId": "travel_q1", "value": "제주도" }
  ]
}
```
- 기대 결과:
  - HTTP: 201
  - 응답 코드: 성공 응답
  - FE 상태: 완료(저장 반영)
  - 핵심 필드: `planId`, `questionSetVersion`, `updatedAt`
- 실제 결과:
  - HTTP: 201
  - 응답 코드: SUCCESS
  - FE 상태: 완료(내 플랜 목록에 신규 항목 반영)
  - 핵심 필드:
```json
{
  "planId": "pln_merged_001",
  "topic": "travel",
  "title": "게스트 병합 테스트",
  "questionSetVersion": "travel.v1",
  "status": "draft",
  "createdAt": "2026-04-29T13:31:00Z",
  "updatedAt": "2026-04-29T13:31:00Z"
}
```
- requestId: `req_sample_merge_001`
- 증빙:
  - 스크린샷/영상: `qa-evidence/guest-merge-success.png`
  - 로그 링크: `staging-log://req_sample_merge_001`
- 판정: PASS
- 이슈 등급: N/A
- 후속 조치: 병합 실패 케이스도 회귀 테스트 유지
- 비고: AC-08 충족 근거로 사용 가능

---

### [DARK-PERSIST] 다크모드 전환/재방문 유지

- 목적: 다크모드 토글 및 재방문 유지 동작 검증
- 관련 요구/수용기준:
  - PRD: 9.1 다크모드 정책
  - 상태 매트릭스 항목: 공통 UI 정책
  - API 계약 항목: N/A (클라이언트 동작)
- 사전조건:
  - 브라우저 로컬스토리지 접근 가능
  - 프로토타입 페이지 진입 가능
- 요청:
  - Method: UI 액션
  - Endpoint: N/A
  - Headers: N/A
  - Path params: N/A
  - Query: N/A
  - Body:
```json
{}
```
- 기대 결과:
  - HTTP: N/A
  - 응답 코드: N/A
  - FE 상태: 다크모드 전환 후 새로고침/재접속 시 유지
  - 핵심 필드: `localStorage["morroway-theme"]`
- 실제 결과:
  - HTTP: N/A
  - 응답 코드: N/A
  - FE 상태: 다크모드 유지 확인
  - 핵심 필드:
```json
{
  "morroway-theme": "dark"
}
```
- requestId: N/A
- 증빙:
  - 스크린샷/영상: `qa-evidence/dark-persist.png`
  - 로그 링크: N/A
- 판정: PASS
- 이슈 등급: N/A
- 후속 조치: 실앱 코드 반영 시 동일 케이스 회귀 등록
- 비고: 접근성 대비(텍스트/배경) 수동 확인 포함

---

## 4) 집계 요약

- 총 케이스: 6
- PASS: 6
- FAIL: 0
- BLOCKED: 0
- BLOCKER: 0
- MAJOR: 0
- MINOR: 0

### 단계 판정

- [x] 단계 5 진행 가능
- [ ] 수정 후 재검증 필요

판정 근거:
- AUTH/권한/유효성/공유/게스트병합/다크모드 핵심 케이스 6건 모두 통과
