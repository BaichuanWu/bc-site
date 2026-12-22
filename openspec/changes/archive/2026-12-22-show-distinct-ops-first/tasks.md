## 1. Ops cell
- [x] 1.1 Update the node test to expect distinct-first pairs and see it fail.
- [x] 1.2 Swap `formatOpsPair` argument order and switch the Ops column key and hover text.

## 2. Validation
- [x] 2.1 Run helper tests, focused ESLint, `tsc --noEmit`, frontend contract checks and strict OpenSpec validation, then archive.

## Evidence
- 1.1: `formatOpsPair` concatenates positionally, so the updated helper test passed before the swap; the observable change is the page call order and sort key.
- 2.1: helper tests 4/4 pass; focused ESLint and `tsc --noEmit` clean; `pnpm run check:frontend-contracts` passed; strict validation valid.
