# Design

## Ownership
- `src/components/alpha/alpha-state-badge.tsx` exports `AlphaStateBadge` and
  `useAlphaStateOptions`. Both read `useMeta()`; the file keeps only the colour
  rules, which are presentation.
- `src/lib/sys-task-boards.ts` replaces the module-level zone constant with
  `zoneDate(date, timeZone)`, `zoneLabel(timeZone)` and passes
  `schedule.timezone` through `scheduleCalendar` and `scheduleTimeText`.
- `src/lib/workspace-tabs.ts` `ensureWorkspaceDefaults` only restores the
  Overview tab and normalizes tabs.

## Routes and backend dependencies
No route changes. Depends on the existing `GET /api/v1/meta` (bc-core, which
returns bc-wqb `get_alpha_metadata()`), and on `timezone` in
`GET /api/v1/sys/tasks/boards` schedules.

## Trade-offs
- Until `/meta` has loaded, a state badge shows the numeric state. `/meta` is
  fetched once per session with `useSWRImmutable`.
- A tab stored for a route that no longer exists opens the not-found page and
  can be closed. The removed filter ran on every dashboard load since those
  three routes were deleted, so a browser that has opened the dashboard since
  then no longer stores such a tab.
