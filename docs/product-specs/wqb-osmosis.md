# Osmosis portfolio dashboard

Status: implemented.

## Goal

Inspect allocations by Region × Delay, portfolio history and member weights without accidental reallocation.

## Current state and desired behavior

The page composes ListPageShell with scope cards, an on-demand normalized portfolio PnL/drawdown panel, an optional same-member equal-weight comparison, member weights and lazy Alpha detail. The detail sheet includes individual history, annual replay Sharpes, complete expression and settings. Missing metrics remain unavailable instead of becoming zero. The former global wide-expression table and automatic Update Points action are retired.

## Public contracts

The page consumes the [Osmosis web APIs](../../../bc-core/docs/product-specs/osmosis-api.md). [PnL semantics](../../../bc-wqb/docs/product-specs/osmosis-dashboard.md) belong to bc-wqb. Curves are labeled current-weight historical replay. Actual realized allocation performance has a separate unavailable state; it is never inferred from editable current points.

## Implementation notes

Refresh rereads saved display evidence. All display/count/replay/preview queries use local data; synchronization is the separate mechanism that keeps it aligned with the platform. Synchronize reads platform points into the local cache without changing the platform. Preview/apply is a separate explicit plan dialog, initially populated with the unchanged current allocation. Editing invalidates the local-evidence preview; a valid change list plus explicit confirmation is required to apply. The writer rechecks current platform facts and the baseline. An application request disarms the confirmation immediately; uncertainty or failure does not offer an automatic replay.

## Acceptance signals

Every scope shows its points, member count, weights and actual synchronization evidence. Switching scopes and opening Alpha details loads only the needed history. Curves retain date gaps; unavailable evidence is visible. Desktop and mobile remain within the shared shell. No browsing, refresh or preview action writes platform points.

## Verification

Run focused eslint/TypeScript, `pnpm run check:dashboard-standards`, `pnpm run check:api-casing` and the production build. With Chrome available:

```sh
node scripts/verify-osmosis-dashboard.mjs http://HOST/dashboard/wqb/osmosis /private/output/directory
```

This acceptance script uses real reads, local-only synchronization and read-only previews, checks desktop/mobile/detail rendering and allocation equality, and intercepts the application request with a synthetic receipt. It never sends a real application request to the server. Screenshots and private member evidence stay in the specified private directory. Set CHROME_PATH when Chrome is installed elsewhere.
