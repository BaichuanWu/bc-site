# Validation — 2026-12-21

- Root cause: the task detail page requested `/sys/tasks/{id}/events` without
  paging, getting the backend default (oldest 20). For task 27666 the page
  showed 16:01:44–16:08:10 while 640+ events existed and the task was running.
- Backend probe: `sort=-id` with `limit`, and `query={"id":{"lt":N}}` cursor
  paging, already supported; `total` reports events matching the cursor.
- Tests were written first and failed before `src/lib/task-event-pages.ts` existed.
- `node --test scripts/test-task-event-pages.mjs scripts/test-task-action.mjs`: 11 passed, 0 failed.
- Focused ESLint on the page, helper and test: passed.
- `tsc --noEmit --pretty false`: passed.
- `pnpm run check:frontend-contracts` (dashboard standards + API casing): passed.
- Browser (local Next dev proxied read-only to the running backend), task 27666:
  initial load showed "200 audit points (+443 older)" and progress 42% (was
  stuck near the 20th event before); three load-older clicks reached
  "643 audit points" equal to API total 643 and the control disappeared; the
  timeline ran chronologically from 16:01:44 (task start) to 01:38:56 (newest)
  with 643 unique entries.
- Event entrance animation delay is capped at 10 steps so the newest entries
  are not delayed by page length.
- Frontend only; backend API unchanged. Not deployed.
- `openspec validate show-latest-task-events --strict`: passed.
