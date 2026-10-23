# Alpha SA ownership filter

Status: completed, 2026-10-19.

## Delivered behavior

The Alpha list exposes SA 归属（仅 SA） with numeric Own (1), Not-own (2) and 未区分 (0) selections, including multi-select. Unset means unrestricted. Selecting ownership clears explicit WQB type; editing type clears ownership. Saved filters and templates restore the same scope. Reset clears it.

Batch No can be combined with ownership, Sharpe and Fitness predicates. List requests consume `wqbSaOwnTyp` through the existing camelCase query API, which scopes ownership to SA. Batch actions additionally send scalar `wqbTyp: 10` because tasks can access CRUD without the list API scope. Both paths exclude regular Alphas from the unclassified group.

## Verification

- 22 focused Node checks passed across Alpha filters (9), diagnosis cells, shared table and task completion. Filter checks cover zero, multi-selection, first-query restoration, conflict resolution, template loading, reset, unrelated predicates and explicit batch scope.
- Focused ESLint passed for the page, shared filter/layout, domain helper and test script.
- `tsc --noEmit --incremental false` passed.
- Dashboard standards and API casing scripts passed.
- OpenSpec strict validation passed; review checked domain ownership of normalization, unchanged default shared behavior, query casing and absence of extra requests or dependencies.
- Existing pnpm wrapper attempted dependency installation and stopped for lack of TTY. Checks were run directly with the installed Node entrypoints; no dependency replacement was performed.

## Deployment dependency and limits

Backend schema synchronization and historical ownership backfill must be completed before querying the new column. Live API/browser acceptance against the migrated database was not performed. Component interactions and payload scopes were verified locally; no database DDL, data mutation, live simulation or submission was performed.
