## 1. Repair

- [x] 1.1 Add a real-SWR regression for pending refresh cache retention, awaited completion, repeated set/clear updates and endpoint isolation; verify it fails against the current helper.
- [x] 1.2 Switch the shared refresh hook to revalidation-only mutation; verify focused regression checks pass and existing Alpha callbacks remain unchanged.

## 2. Validate and Close Out

- [x] 2.1 Verify real Actions menus with slow list responses, repeated colors, clear and failed save; run focused ESLint, TypeScript, dashboard standards, API casing and existing relevant tests.
- [x] 2.2 Record validation evidence, pass strict OpenSpec validation, synchronize the modified requirement and archive the completed change.

## Validation Evidence

- Before repair, a local Chromium fixture reproduced the reported behavior with a slow list GET and fast row GET: RED rendered, then a successful GREEN PATCH still displayed RED. All API requests in this test were intercepted; no live Alpha was changed.
- `node --test scripts/test-crud-list-refresh.mjs`: all three cases failed before the fix and pass afterward using real SWR cache mutation. Coverage includes retained data while refresh is pending, awaiting active refresh, repeated colors and clear, all cached endpoint queries, inactive cache retention and unrelated endpoint isolation.
- `node --test scripts/test-crud-list-refresh.mjs scripts/test-alpha-filters.mjs scripts/test-alpha-diagnose-cell.mjs scripts/test-data-table.mjs scripts/test-task-action.mjs`: 25/25 passed.
- Local Chromium Actions-menu checks after repair: RED → GREEN → BLUE → clear → PURPLE all update row classes and accessible menu color without Search while the list GET is pending. The action remains busy until refresh completes. Failed YELLOW PATCH retains PURPLE and selecting the current color sends no extra PATCH.
- `pnpm exec eslint src/hooks/use-crud.ts scripts/test-crud-list-refresh.mjs`: passed.
- `pnpm exec tsc --noEmit`: passed.
- `pnpm run check:frontend-contracts`: dashboard standards and API casing passed.
- `openspec validate fix-repeated-alpha-color-refresh --strict`: passed before closeout.
- No hosted deployment was performed; online behavior changes after the normal frontend deployment.

Closeout: CLI archive synchronized the modified requirement, archived the completed change, and `openspec validate alpha-completion-refresh --type spec --strict` passed. The complete modified requirement matches the main spec.
