# Morroway 운영 Runbook

## 1) 필수 환경변수

- `NODE_ENV`: `development|test|staging|production`
- `PORT`: 서버 포트 (양의 정수)
- `DATABASE_PATH`: SQLite DB 파일 경로
- `JWT_SECRET`: JWT 서명 시크릿 (production에서 필수)
- `JWT_EXPIRES_IN`: 토큰 만료(초 단위 정수, 예: `3600`)
- `JWT_ISSUER`, `JWT_AUDIENCE`: JWT 검증 컨텍스트

## 2) 시작/검증 절차

1. 의존성 설치: `npm ci` (또는 `npm install`)
2. 테스트 실행: `npm test`
3. 스모크 실행: `npm run test:smoke`
4. 부하 기준선 실행: `npm run test:load`
5. 서버 시작: `npm start`

## 3) 실패 대응

- 서버가 `[config] Missing required env: JWT_SECRET`로 종료되면:
  - `NODE_ENV=production`에서 시크릿 누락 상태이므로 즉시 배포 중단
  - 비밀 저장소/환경 변수 주입 경로 점검 후 재시작
- `TOKEN_EXPIRED` 증가 시:
  - `JWT_EXPIRES_IN` 정책과 클라이언트 재로그인 흐름 점검
- DB 잠금/쓰기 오류 시:
  - SQLite 파일 경로 권한, 동시 접근 프로세스 점검

## 4) 배포 전 체크

- 필수 환경변수 주입 완료
- `npm test` 및 `npm run test:smoke` 성공
- `npm run test:load` 기준치 통과
  - p95 <= 800ms
  - errorRate <= 2%
  - RPS >= 8
- `npm run test:alert-drill` 경보 드릴 통과(최소 warning 이상)
- API 계약/README/QA 리포트 최신화 확인

## 5) 운영 대응 문서

- 경보 정책: `docs/ops/alert-policy.md`
- 장애 대응/에스컬레이션/SLA: `docs/ops/incident-response.md`
