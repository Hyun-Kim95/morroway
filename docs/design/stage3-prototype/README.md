# Morroway Stage3 Prototype

단계 3 FE 트랙 산출물(정적 프로토타입)입니다.

## 파일

- `index.html`: 주제 선택
- `question.html`: 질문 플로우
- `result.html`: 결과
- `plans.html`: 내 계획 목록(웹 테이블 정책 반영)
- `share.html`: 공유 링크 조회(읽기 전용)
- `styles.css`: 반응형/다크모드 공통 스타일
- `app.js`: 라이트/다크 토글 + 로컬 저장소 유지

## 확인 포인트

- 상태 UI 6종(기본/로딩/빈/오류/완료/권한) 반영
- 목록 화면 정책(필터/검색+초기화/페이지당 15/하단 중앙 페이지네이션) 반영
- 다크모드 토글 및 재방문 유지(`localStorage`) 반영
