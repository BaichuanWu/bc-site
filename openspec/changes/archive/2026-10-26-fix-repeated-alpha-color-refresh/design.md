## Context

The color menu first patches the platform, applies the confirmed color immutably to cached rows, refreshes list queries, then reloads the row. useCrud uses keepPreviousData. The shared refresh helper calls mutate with an explicit undefined payload; SWR clears matching cache data and starts an unawaited revalidation. A second color save can therefore find no cached items to update, and the table keeps its older display. A browser fixture with a slow list GET and fast row GET reproduces red updating and the subsequent green save still rendering red.

## Goals / Non-Goals

**Goals:** every confirmed color is visible immediately; refreshing retains cached rows and resolves after active revalidation.

**Non-Goals:** changing endpoints, list shapes, filter semantics, styling, other Alpha actions, or deploying to the hosted environment.

## Decisions

- Repair useCrudListRefresh in src/hooks/use-crud.ts by invoking SWR's revalidation-only mutation overload, passing only the key predicate. This keeps existing data and awaits active fetches without adding redundant state or manual cache keys.
- Keep cache ownership in useCrud and the existing Alpha callbacks. The color menu continues to show the confirmed value before server refresh, and the existing busy state now spans the refresh as originally intended.
- Preserve prefix-based matching of all cached queries for the requested endpoint. Unmounted caches retain data; active subscriptions revalidate. Alpha and agent list consumers gain the same non-destructive refresh behavior.
- Use real SWR cache mutation in a focused regression to cover retention while pending, completion timing, repeated set/clear edits, and endpoint isolation. Browser checks exercise actual Actions menus with intercepted fixture APIs; no live Alpha is modified.

## Risks / Trade-offs

- Color actions remain busy until refresh finishes, making latency visible → confirmed row color is already shown, and existing failure feedback and retry controls remain.
- Inactive cached lists do not have an active fetcher → retain their last data, matching SWR revalidation behavior; confirmed Alpha updates already patch all matching cached pages.

## Migration Plan

Normal frontend build/deployment; no backend or storage migration. Revert the hook change to roll back. Existing uncommitted Alpha page changes are preserved.
