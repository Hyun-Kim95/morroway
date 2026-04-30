# Morroway Alert Policy (Stage 9)

## 1) 경보 지표 계약

- 평가 윈도우: 5분 롤링(기본), 15분 보조 확인
- 핵심 지표:
  - `p95LatencyMs`
  - `errorRate`
  - `authFailures`

## 2) 임계치(SLO 기반)

- `warning`:
  - p95LatencyMs > 400ms (5분)
  - errorRate > 1% (5분)
  - authFailures >= 20건 (5분)
- `critical`:
  - p95LatencyMs > 800ms (5분)
  - errorRate > 2% (5분)
  - authFailures >= 50건 (5분)

## 3) 알림 라우팅

- `warning`: 운영 채널 알림 + 근무중 담당자 확인
- `critical`: 운영 채널 + 온콜 즉시 호출 + 15분 내 1차 조치

## 4) 대응 SLA

- warning: 30분 내 1차 분석, 2시간 내 완화
- critical: 15분 내 1차 조치, 1시간 내 서비스 안정화 시도

## 5) 경보 노이즈 조정 원칙

- 동일 원인 경보 중복 발행 방지(쿨다운 10분)
- 1회성 스파이크는 15분 보조 윈도우로 재확인
- 2회 이상 반복 시 임계치 재보정 후보로 기록
