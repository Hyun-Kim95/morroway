---
type: doc
project: morroway
doc_lane: design
updated_at: 2026-06-03T12:00:00+09:00
tags: [morroway, tokens, stitch]
---

# Morroway Design Tokens v1 (Stitch Core DS)

출처: `docs/design/stitch-export/main-default.html` (Stitch `get_screen` htmlCode).

## Color — Light

| Token | Value | CSS var |
|-------|-------|---------|
| primary | #354ae3 | `--mw-primary` |
| on-primary | #f9f6ff | `--mw-on-primary` |
| primary-container | #dfe0ff | `--mw-primary-container` |
| surface | #fcf8f9 | `--mw-surface` |
| on-surface | #333235 | `--mw-on-surface` |
| on-surface-variant | #605e61 | `--mw-on-surface-variant` |
| outline-variant | #b4b1b4 | `--mw-outline-variant` |
| error | #9e3f4e | `--mw-error` |
| tertiary | #545f78 | `--mw-tertiary` |

## Color — Dark (`data-theme="dark"`)

| Token | Value | CSS var |
|-------|-------|---------|
| primary | #7686ff | `--mw-primary` |
| surface | #1a1a1c | `--mw-surface` |
| on-surface | #e5e1e5 | `--mw-on-surface` |
| on-surface-variant | #9f9c9d | `--mw-on-surface-variant` |
| outline-variant | #4a484c | `--mw-outline-variant` |

## Typography

- Headline: Manrope 600
- Body/Label: Inter 400–500
- `--mw-font-headline`, `--mw-font-body`

## Radius / Spacing

- radius sm: 8px, md: 12px, lg: 16px, full: 999px
- spacing: 4 / 8 / 16 / 24 / 32px

## 컴포넌트 클래스

- `.mw-shell-header`, `.mw-btn`, `.mw-btn-primary`, `.mw-card`, `.mw-topic-card`, `.mw-table`, `.mw-pager`, `.mw-badge`, `.mw-skeleton`
