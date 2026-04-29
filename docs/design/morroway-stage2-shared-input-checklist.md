---
type: doc
project: morroway
doc_lane: design
updated_at: 2026-04-29T19:20:00+09:00
tags: [morroway, stage2, design-input]
---

# Morroway Stage 2 Shared Input Checklist

## 1) Source of truth

- PRD: `docs/requirements/morroway-prd-v1.md`
- State matrix: `docs/requirements/morroway-state-ui-matrix-v1.md`
- API contract: `docs/requirements/morroway-api-contract-v1.md`

## 2) Scope lock for both A/B tracks

- Platform: responsive web MVP (mobile-first, desktop supported)
- Core flow: topic select -> question flow -> result -> save/share
- In scope topics: travel, salary management, future goal
- Out of scope: AI auto generation, payment, native app

## 3) Required screens

- Main (topic selection)
- Question flow
- Result
- My plans list
- Shared link view

## 4) Required UI states per major screen

- Base
- Loading
- Empty
- Error
- Success/Completed
- Permission restricted

## 5) Web and responsive policy

- Desktop: information-dense layout allowed
- Mobile: list/card-first layout preferred
- If list is table-style on web:
  - top filter area required
  - page size 15
  - pagination bottom-center
  - reset button on the right side of search button

## 6) Dark mode and accessibility policy

- Explicit light/dark toggle required
- Theme preference must persist across refresh/revisit
- Token/theme-based colors preferred, avoid local hardcoded colors
- Sufficient contrast in both light/dark
- Do not rely on icon-only meaning; pair with text label/help

## 7) Design execution constraints for Stage 2

- Stage 2 outputs are mockups/prototypes only (no real feature wiring)
- A and B tracks use the same scope and state baseline
- Final selection happens only after side-by-side comparison

## 8) Completion criteria for this checklist

- Both tracks referenced this checklist as baseline
- No state omission in any key screen
- No mismatch on responsive/dark mode policy between A/B
