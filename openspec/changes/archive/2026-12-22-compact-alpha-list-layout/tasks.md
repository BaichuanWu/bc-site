## 1. Display helpers
- [x] 1.1 Add failing node tests for classification parsing/labels and the settings summary.
- [x] 1.2 Implement `src/lib/wqb-alpha-display.ts` and the classification badge component.

## 2. Alpha list layout
- [x] 2.1 Compose Alpha, Settings and Status columns and narrow numeric columns in the Alpha list page.

## 3. Validation
- [x] 3.1 Run helper tests, focused ESLint, `tsc --noEmit`, dashboard standards and API casing checks.
- [x] 3.2 Verify the Alpha list in the browser, record evidence, validate strictly and archive.

## Evidence
- 1.1: `node --test scripts/test-wqb-alpha-display.mjs` failed with ENOENT before the helper existed, then 4/4 passed.
- 3.1: focused ESLint on the page, helper and badge component clean; `tsc --noEmit` clean; `pnpm run check:frontend-contracts` passed (dashboard standards + API casing); `openspec validate --strict` valid.
- 3.2: the user reviewed the Alpha list in the browser on 2026-12-22 and approved the layout and classification labels.
