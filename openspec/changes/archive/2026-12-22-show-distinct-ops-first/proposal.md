# Show distinct operations first in the Ops cell

## Why
The compact Ops cell shows `operatorCount/distinctOp`. Distinct operations are
the primary complexity signal when reviewing Alphas, so they should lead.

## What Changes
- The Ops cell shows `distinctOp/operatorCount`.
- Sorting the Ops column follows the leading number (`distinctOp`); the Operator
  Count and Distinct Ops filters are unchanged.

## Compatibility
Frontend only. Uses the existing `distinctOp` sort field of
`GET /quants/wqb/alpha`; no backend or API contract change.
