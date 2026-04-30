# Morroway Incident Response (Stage 9)

## 1) 장애 등급 (Severity)

- `SEV-1` (Critical)
  - 핵심 API 중단/심각한 성능 저하(p95 > 800ms 지속)
  - errorRate > 2% 지속 또는 authFailures 급증(>= 50/5m)
- `SEV-2` (High)
  - 부분 기능 장애, 사용자 영향 중간
  - p95 > 400ms 또는 errorRate > 1%가 반복
- `SEV-3` (Medium/Low)
  - 경미한 오류, 우회 가능, 즉시 복구 불필요

## 2) 에스컬레이션 경로

1. 경보 수신 (warning/critical)
2. 1차 분석 (on-call 엔지니어)
3. 필요 시 메인 오너 호출 및 장애 등급 확정
4. `SEV-1/2`는 운영 채널 공지 + 상태 업데이트 주기 유지

## 3) 응답 SLA

- `SEV-1`: 15분 내 1차 조치, 1시간 내 안정화 시도
- `SEV-2`: 30분 내 1차 조치, 2시간 내 완화
- `SEV-3`: 영업일 내 백로그/후속 처리

## 4) 장애 처리 체크리스트

- [ ] `/internal/metrics` 확인 (errorRate, authFailures, p95LatencyMs)
- [ ] 최근 구조화 로그 확인 (`type=http_request`, `type=api_error`)
- [ ] 영향 범위(로그인/저장/조회/공유) 식별
- [ ] 완화 조치(재시작/롤백/트래픽 제한 등) 실행
- [ ] 사용자 공지 필요 여부 결정

## 5) 사후 분석(Postmortem) 템플릿

- 사건 개요 (언제, 무엇이, 누구에게 영향)
- 탐지 경로 (어떤 경보가 먼저 울렸는지)
- 원인 분석 (기술 원인 + 프로세스 원인)
- 조치 내역 (즉시 조치, 근본 조치)
- 재발 방지 항목 (코드/테스트/운영 정책)
