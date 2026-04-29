---
type: doc
project: morroway
doc_lane: requirements
updated_at: 2026-04-29T19:58:00+09:00
tags: [morroway, api, state-mapping]
---

# Morroway API Error -> UI State Mapping v1

본 문서는 단계 3 BE 트랙에서 API 계약과 FE 상태 UI를 직접 매핑하기 위한 기준이다.

## 1) 공통 매핑

| API code | HTTP | FE 상태 | 기본 처리 |
|---|---:|---|---|
| `VALIDATION_FAILED` | 400 | 오류 | 필드 오류 + 다음 액션 표시 |
| `UNAUTHORIZED` | 401 | 권한 | 로그인 유도 |
| `FORBIDDEN` | 403 | 권한 | 읽기 전용 또는 접근 불가 안내 |
| `PLAN_NOT_FOUND` | 404 | 빈 데이터 | 리소스 없음 안내 + 목록 이동 |
| `SHARE_NOT_FOUND` | 404 | 빈 데이터 | 링크 없음 안내 |
| `SHARE_DISABLED` | 410 | 권한 | 접근 차단 안내 |
| `RATE_LIMITED` | 429 | 오류 | 잠시 후 재시도 |
| `INTERNAL_ERROR` | 500 | 오류 | 재시도 버튼 + requestId 표시 |

## 2) 화면별 우선 매핑

### 질문 화면
- `VALIDATION_FAILED`: 오류(필드 단위 메시지)
- `INTERNAL_ERROR`: 오류(토스트 + 재시도)
- 임시저장 실패: 오류 상태로 표시, 입력값 유지

### 결과 화면
- 필수 답변 누락(400 계열): 빈 데이터 + 질문 복귀 CTA
- 생성 실패(500): 오류 + 재시도
- 비소유자 접근(403): 권한 상태 + 읽기 전용

### 목록 화면
- `UNAUTHORIZED`: 권한 상태(로그인 유도)
- 빈 목록(정상 200 + items=0): 빈 데이터 상태
- `INTERNAL_ERROR`: 오류 + 재시도

### 공유 화면
- `SHARE_NOT_FOUND`: 빈 데이터
- `SHARE_DISABLED`: 권한/접근 차단
- `INTERNAL_ERROR`: 오류

## 3) 게스트 병합 예외

- 로그인 직후 저장 시 `guestDraftId` 병합 실패:
  - FE: 질문 화면 오류(병합 실패 안내 + 재시도)
  - BE: `VALIDATION_FAILED` 또는 `INTERNAL_ERROR`를 사용하되 `details`에 병합 실패 원인 포함

## 4) 계약 유지 원칙

- 본 매핑은 `docs/requirements/morroway-api-contract-v1.md`를 우선 참조한다.
- 코드/상태 추가 시 본 문서와 상태 매트릭스를 동시에 갱신한다.
