---
type: doc
project: morroway
doc_lane: requirements
updated_at: 2026-04-29T18:20:00+09:00
tags: [morroway, mvp, db-schema]
---

# Morroway DB Schema v1 (Draft)

## 1. 목적

MVP 저장/조회/공유 기능을 위한 최소 데이터 구조를 정의한다.

## 2. 테이블 개요

- `plans`: 계획 본문/결과
- `plan_answers`: 질문 답변 원본
- `plan_checklist_items`: 체크리스트 항목
- `plan_shares`: 공유 링크 상태
- `plan_events` (권장): 감사/운영 이벤트 로그

## 3. 상세 스키마

### 3.1 `plans`

- `id` text pk (`pln_*`)
- `user_id` text not null
- `topic` text not null (`travel|salary|future`)
- `title` varchar(120) not null
- `status` text not null default `draft` (`draft|completed|archived`)
- `question_set_version` varchar(30) not null
- `result_json` jsonb not null
- `disclaimer_version` varchar(20) not null
- `created_at` timestamptz not null default now()
- `updated_at` timestamptz not null default now()
- `deleted_at` timestamptz null

Index:
- `(user_id, updated_at desc)`
- `(topic)`

### 3.2 `plan_answers`

- `id` text pk (`ans_*`)
- `plan_id` text not null fk -> `plans.id`
- `question_id` varchar(50) not null
- `value_json` jsonb not null
- `required` boolean not null
- `created_at` timestamptz not null default now()
- `updated_at` timestamptz not null default now()

Constraint:
- unique `(plan_id, question_id)`

### 3.3 `plan_checklist_items`

- `id` text pk (`chk_*`)
- `plan_id` text not null fk -> `plans.id`
- `label` varchar(120) not null
- `done` boolean not null default false
- `sort_order` int not null default 0
- `created_at` timestamptz not null default now()
- `updated_at` timestamptz not null default now()

Index:
- `(plan_id, sort_order)`

### 3.4 `plan_shares`

- `id` text pk (`shr_*`)
- `plan_id` text not null unique fk -> `plans.id`
- `share_token` varchar(64) not null unique
- `enabled` boolean not null default false
- `expires_at` timestamptz not null
- `created_at` timestamptz not null default now()
- `updated_at` timestamptz not null default now()

Index:
- `(share_token)`
- `(enabled)`

### 3.5 `plan_events` (권장)

- `id` bigserial pk
- `plan_id` text not null
- `user_id` text null
- `event_type` text not null (`create|update|share_on|share_off|delete|restore|merge_guest_draft|legacy_render_fallback`)
- `payload_json` jsonb null
- `created_at` timestamptz not null default now()

## 4. 정책 메모

- 공유 기본값은 private(`enabled=false`)를 권장한다.
- 공유 만료는 생성/갱신 시점 기준 1년(`expires_at`)으로 설정한다.
- soft delete는 `deleted_at`으로 처리하고 삭제 시점부터 1년 보관 후 영구 삭제한다.
- 질문셋 버전 관리를 위해 `plans.question_set_version`을 필수 저장한다.
- 질문셋 버전업 시 기존 플랜 데이터는 마이그레이션하지 않고 구버전 렌더만 유지한다.
- 게스트 작성본 승격은 자동 병합을 기본으로 하며, 병합 이벤트(`merge_guest_draft`)를 `plan_events`에 기록한다.

## 5. 미확정 항목

- 없음

