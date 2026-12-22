# Design
`formatOpsPair(distinct, total)` in `src/lib/wqb-alpha-display.ts` takes the
distinct count first. The Alpha list Ops column switches its key to
`distinctOp` so sorting follows the displayed leading number, and renders
`formatOpsPair(item.distinctOp, item.operatorCount)` with an updated hover text.
