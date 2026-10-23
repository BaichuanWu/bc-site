## Implementation

- [x] 1. Reproduce stale batch completion and review color-save/cache paths.
- [x] 2. Add confirmed-color owner updates, batch completion refresh and race-safe task callbacks.
- [x] 3. Verify delayed refresh/failure and task completion/duplicate/cache cases, lint/types/contracts/build.
- [x] 4. Record evidence, strictly validate OpenSpec and archive.

## Validation evidence

- Reproduced batch simulation with one initial Alpha GET and zero completion subscriptions; the row remained its old color after an injected completion event.
- Added five Node regression tests against the transpiled real useTaskAction hook with isolated hook/provider dependencies. Covered synchronous cached completion, running/duplicate terminal updates, cached failure/settled callbacks, unmount before a queued callback and callback rejection feedback. All five passed.
- Headless Chrome with intercepted API/EventSource verified successful PATCH immediately updates the full list row while GET is deliberately held; failed PATCH retains the original color; batch completion refreshes to the new server color; completion already cached before the task-start response still updates the row; the related table clears color while its refresh is held and keeps the row visible. No page errors, full reloads or live task/platform writes.
- A concurrent-update browser check completed a batch metric update while color PATCH was pending, then held color revalidation. The local confirmed-color callback preserved the newly updated metric instead of overwriting it with stale row props.
- Focused ESLint, TypeScript, dashboard/API casing checks, production build and git diff --check passed. Existing useCrudListRefresh consumers checked; all use refresh effects rather than SWR result arrays.
- Reviewed callback ownership, one-time delivery, cleanup and failure paths; shared provider remains resource-neutral and no polling was introduced. Backend transport/replay semantics were not changed.
- `openspec validate refresh-alpha-color-after-completion --strict` passed.
