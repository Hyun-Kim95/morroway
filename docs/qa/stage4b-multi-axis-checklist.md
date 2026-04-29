---
type: doc
project: morroway
doc_lane: qa
updated_at: 2026-04-29T19:56:00+09:00
tags: [morroway, qa, stage4b]
---

# Stage 4B Multi-Axis Checklist

단계 4(verify-change) 이후 선택적으로 수행하는 다축 검증 체크리스트다.

## 0) 실행 메타

- [x] 검증 대상 버전/브랜치 기록
  - 문서/프로토타입 기준 점검 (`docs/design/stage3-prototype/`, `docs/requirements/*`, `docs/qa/*`)
- [x] 검증 범위(화면, API, 문서) 기록
  - 화면: 정적 프로토타입 5종
  - API: 계약/에러 매핑 문서
  - 문서: 단계 3/4 산출물
- [x] 검증 담당자 기록
  - Codex(메인 에이전트)
- [x] 검증 일시 기록
  - 2026-04-29

## 1) 기능/수용기준 축 (PRD 정합)

기준 문서:
- `docs/requirements/morroway-prd-v1.md`
- `docs/requirements/morroway-state-ui-matrix-v1.md`

- [x] 주제 선택 -> 질문 -> 결과 -> 저장/공유 핵심 흐름 점검
  - 문서/프로토타입 기준으로 흐름 반영 확인
- [ ] PRD 수용기준 AC-01~AC-08 항목별 충족 여부 기록
  - AC-01~AC-04, AC-07: 프로토타입/문서로 확인 가능
  - AC-05, AC-06, AC-08: 런타임/API 연동 테스트 필요
- [x] 결과 화면의 필수 필드(`goal`, `plan7d`, `plan30d`, `checklist`) 확인
- [ ] 공유 비활성화 후 접근 차단(AC-06) 시나리오 확인
  - 계약/매핑 문서에는 반영, 실호출 미검증
- [x] 비자문성 고지 문구 상시 노출(AC-07) 확인
- [ ] 게스트 작성 -> 로그인 후 저장 병합(AC-08) 확인
  - 문서 반영 완료, 런타임 시나리오 미검증

## 2) 상태 처리 축 (상태 UI 완전성)

기준 문서:
- `docs/requirements/morroway-state-ui-matrix-v1.md`

- [x] 메인 화면: 기본/로딩/오류/완료/권한 상태 확인
- [x] 질문 화면: 기본/로딩/빈/오류/완료/권한 상태 확인
- [x] 결과 화면: 기본/로딩/빈/오류/완료/권한 상태 확인
- [x] 목록 화면: 기본/로딩/빈/오류/완료/권한 상태 확인
- [x] 공유 화면: 기본/로딩/빈/오류/완료/권한 상태 확인
- [x] 각 오류 상태에 재시도 또는 다음 액션 안내 존재 확인
  - 프로토타입 라벨/문구 기준 확인

## 3) 계약/API 축 (정합 및 예외)

기준 문서:
- `docs/requirements/morroway-api-contract-v1.md`
- `docs/requirements/morroway-error-state-mapping-v1.md`

- [ ] 인증 필요 API에서 `401 UNAUTHORIZED` 처리 확인
  - 계약/예시 문서 확인 완료, 실서버 호출 미검증
- [ ] 소유권 위반 시 `403 FORBIDDEN` 처리 확인
  - 계약/매핑 문서 확인 완료, 실서버 호출 미검증
- [ ] 유효성 실패 시 `400 VALIDATION_FAILED`와 `fieldErrors` 확인
  - 예시 문서 확인 완료, 실서버 호출 미검증
- [ ] 공유 비활성 링크 `410 SHARE_DISABLED` 처리 확인
  - 예시/매핑 문서 확인 완료, 실서버 호출 미검증
- [x] 공통 에러 스키마(`code`, `message`, `details`, `requestId`) 일치 확인
- [x] FE 상태 UI와 API 에러 코드 매핑 일치 확인

## 4) 웹 정책/UX 축

관련 정책:
- PRD 9.2

- [x] 목록 상단 필터 영역 존재 확인
- [x] 검색 버튼 오른쪽 초기화 버튼 배치 확인
- [x] 페이지당 기본 15개 정책 반영 확인
- [x] 페이지네이션 하단 중앙 + 꺾쇠 이전/다음 확인
- [x] 모바일(리스트/카드 중심)과 데스크톱(표 허용) 분기 확인
  - 프로토타입 설명/구조 기준 확인

## 5) 다크모드/접근성 축

- [x] 라이트/다크 전환 제어(UI 토글) 확인
- [x] 전환 상태 재방문 유지 확인
- [x] 텍스트/배경 대비 가독성 확인
- [x] 아이콘 단독 의미 전달 지양(텍스트 보조) 확인
- [x] 버튼/링크/입력 역할이 시각적으로 구분되는지 확인

## 6) 문서/전달 축

- [x] 변경사항 문서화 파일 최신화 확인
- [x] API 계약/상태 매트릭스/검증 문서 간 충돌 없음 확인
- [x] 알려진 리스크 및 후속 TODO 기록

## 7) 이슈 분류 및 결론

### BLOCKER
- [x] 없음 / [ ] 있음 (항목 기록)

### MAJOR
- [ ] 없음 / [x] 있음 (항목 기록)
- 런타임/API 실연동 미검증으로 AC-05, AC-06, AC-08 최종 판정 불가

### MINOR
- [ ] 없음 / [x] 있음 (항목 기록)
- 상태 문구 톤앤매너/마이크로카피는 제품 코드 단계에서 다듬기 필요

### 단계 판정
- [ ] 단계 5 진행 가능
- [x] 수정 후 재검증 필요

## 8) 재검증 실행 순서 (실서버/API 호출 기준)

### 사전 준비
- [ ] 테스트 환경 Base URL 확정 (`/api/v1` 실제 호스트)
- [ ] 테스트 계정 2종 준비 (owner 계정, 비소유자 계정)
- [ ] 게스트 작성 상태를 만들 브라우저 세션 준비
- [ ] `requestId` 수집 가능한 로그/네트워크 콘솔 준비

### Step 1. 인증/권한 기본 검증
1. 비로그인 상태에서 `GET /plans` 호출 -> `401 UNAUTHORIZED` 확인
2. owner 계정으로 생성한 `planId`를 비소유자 계정으로 `PATCH /plans/{planId}` 호출 -> `403 FORBIDDEN` 확인
3. 공통 에러 스키마(`code`, `message`, `details`, `requestId`) 필드 존재 확인

### Step 2. 유효성/오류 처리 검증
1. `POST /plans`에 필수 필드 누락 payload 전송 -> `400 VALIDATION_FAILED` + `fieldErrors` 확인
2. 질문 저장/결과 생성 관련 실패 케이스에서 FE가 오류 상태와 재시도 액션을 노출하는지 확인
3. 서버 강제 오류(테스트 플래그 또는 mock)에서 `500 INTERNAL_ERROR` 처리와 UI 오류 상태 매핑 확인

### Step 3. 공유 링크 시나리오 검증 (AC-06)
1. owner 계정으로 `POST /plans/{planId}/share` 실행 -> 공유 URL 생성 확인
2. 공유 URL 조회(`GET /share/{shareId}`) 정상 응답 확인
3. `DELETE /plans/{planId}/share` 실행 후 동일 링크 재조회 -> `410 SHARE_DISABLED` 확인
4. FE에서 접근 차단 상태(권한) 문구 노출 확인

### Step 4. 게스트 병합 시나리오 검증 (AC-08)
1. 게스트 세션에서 질문 작성 후 저장 직전 상태 확보(`guestDraftId`)
2. 로그인 후 `POST /plans`에 `guestDraftId` 포함 호출
3. 병합 성공 시 데이터가 계정 플랜으로 반영되는지 확인
4. 병합 실패 유도 시 FE 오류 안내와 재시도 동작 확인

### Step 5. 목록 정책/다크모드 재검증
1. 목록 API 호출 시 `limit=15` 기본 동작 확인
2. 검색/초기화 버튼 배치 및 동작(필터 reset 즉시 반영) 확인
3. 페이지네이션 하단 중앙/꺾쇠 이동 확인
4. 다크모드 토글 후 새로고침/재방문 시 상태 유지 확인

### Step 6. 결과 판정 및 문서 업데이트
1. AC-05/06/08을 포함한 미완료 체크 항목 재체크
2. MAJOR 이슈 해소 시 단계 판정을 `단계 5 진행 가능`으로 전환
3. 결과를 `docs/qa/stage4-verify-change-report.md`와 본 체크리스트에 동기화
