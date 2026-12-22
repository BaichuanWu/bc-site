# Design

## Ownership
- `src/lib/wqb-alpha-display.ts`: pure helpers without imports — parse
  `wqbData.classifications` defensively, derive a compact classification label,
  and build the one-line settings summary.
- `src/components/alpha/alpha-classification-badges.tsx`: renders the labels as
  small outline badges with the full name as tooltip/title.
- `src/app/dashboard/wqb/alpha/page.tsx`: column composition only.

## Classification labels
Labels are derived, not mapped, so new platform classifications need no frontend
change: drop a trailing "Alpha" word; a multi-word remainder becomes its
initials (Single Data Set → SDS), a single word stays as is (Cluster); a missing
name falls back to the id. The full name (or id) is exposed on hover. A
non-array value or malformed item is ignored; an empty list renders nothing.

## Columns
| Before | After |
| --- | --- |
| ID, WQB ID (fixed) | Alpha (fixed): WQB ID link, `#id` and classification badges |
| Region, Universe, Delay, Neutral | Settings: `USA · TOP3000 · D1 · Subind`, full values on hover |
| Type, State | Status: state badge plus type text |
| Ops, Distinct Ops | Ops: `operatorCount/distinctOp`, sorted by `operatorCount` |
Numeric columns shrink to 64–92px. Sorting keys (`sharpe`, `fitness`,
`turnover`, `margin`, `operatorCount`, RA/PPA counts, PnL, `sc`,
`pcEstimateLower`, `pc`) are kept. QUICK yellow WQB ID styling is kept.

Sorting by `distinctOp` is dropped with the merged column; the Distinct Ops
filter still covers that need.
