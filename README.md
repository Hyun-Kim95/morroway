# Morroway

질문을 따라가며 완성하는 나의 다음 계획표.

Morroway는 여행/월급 관리/미래 목표 같은 주제에서 사용자가 직접 답변을 정리해 실행 가능한 계획을 만드는 질문형 셀프 플래닝 프로젝트입니다.

## 저장소

- GitHub: [Hyun-Kim95/morroway](https://github.com/Hyun-Kim95/morroway)
- Clone: `git clone https://github.com/Hyun-Kim95/morroway.git`

## 현재 상태

- 단계: PRD 확정 -> 디자인 A/B -> 단계 3 병렬 산출 -> 단계 4 검증 문서화
- 구현 형태: 문서 중심 + 정적 프로토타입
- 비고: 실서버/API 연동 기반 E2E 검증은 후속 단계에서 진행

## 핵심 문서

- 제품 요구사항(PRD): `docs/requirements/morroway-prd-v1.md`
- API 계약: `docs/requirements/morroway-api-contract-v1.md`
- 상태 UI 매트릭스: `docs/requirements/morroway-state-ui-matrix-v1.md`
- 디자인 비교(A/B): `docs/design/morroway-stage2-ab-comparison.md`
- Stitch 기준안 기록: `docs/design/morroway-track-b-stitch.md`

## 프로토타입

단계 3 산출 프로토타입:

- `docs/design/stage3-prototype/index.html`
- `docs/design/stage3-prototype/question.html`
- `docs/design/stage3-prototype/result.html`
- `docs/design/stage3-prototype/plans.html`
- `docs/design/stage3-prototype/share.html`

## QA/검증 문서

- 단계 4 검증 리포트: `docs/qa/stage4-verify-change-report.md`
- 다축 검증 체크리스트: `docs/qa/stage4b-multi-axis-checklist.md`
- API 재검증 템플릿: `docs/qa/api-reverification-log-template.md`
- API 재검증 샘플: `docs/qa/api-reverification-log-sample.md`

## 디렉터리 개요

```text
morroway/
  docs/
    requirements/   # PRD, API 계약, 상태 정책
    design/         # 디자인 산출, Stitch 기록, 프로토타입
    qa/             # 검증 보고서, 체크리스트, 실행 로그
```

## 다음 권장 작업

1. 실서버/API 연동 환경에서 재검증 실행
2. AC-05/AC-06/AC-08 런타임 근거 확보
3. 필요 시 단계 4B(다축 검증) -> 단계 5 테스트 문서/실행으로 전환
