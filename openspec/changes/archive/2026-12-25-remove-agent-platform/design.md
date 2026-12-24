# Design

`src/app/dashboard/layout.tsx` owns the navigation list and
`src/lib/workspace-tabs.ts` the tab titles; both keep only the remaining routes.
`useCrud` becomes a read-only list hook (query, paging, sorting), which is all
the WQB lists use. The trigger label for old workflow task runs stays, because
those rows are still listed on the task board.

A stored tab for a removed route opens the not-found page and can be closed.
