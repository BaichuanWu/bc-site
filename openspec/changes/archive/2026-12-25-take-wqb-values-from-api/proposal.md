# Take WQB values from the API and drop frontend leftovers

## Why
Two pages kept their own copy of the Alpha state names. The copies listed seven
of the twelve states bc-wqb defines, and the analysis page labelled state 20
"Submitted" while the list labelled it "Cancelled". The task board computed
calendar days and firing times with a hard-coded New York zone although every
schedule already carries its own `timezone`. The workspace also still filtered
tabs for three routes that were removed months ago.

## What Changes
- Alpha list and analysis pages take state names, and the list takes its state
  filter options, from `GET /meta` → `QuantsWqbAlpha.STATE_NAME_MAPPING`. One
  shared badge component owns the colours.
- The Alpha type label is the record's `wqbTypName`; the "Regular (0)" fallback
  is removed.
- Task board calendar days, missed/upcoming status and the schedule text use the
  schedule's own `timezone`.
- Stored workspace tabs are restored as saved; the retired-route filter is
  removed.
- Unreferenced code is deleted: `useCrud` text search, the `CrudLayout`
  `children` escape hatch, six unimported component/helper files, unused
  constants and types, the `/ws` rewrite, four unused dependencies.

## Compatibility
Frontend only. `GET /meta` and the task board response are unchanged; no backend
consumer is affected. Alpha states that had no local name (3, 4, 6, 12, 15) now
show their bc-wqb name instead of "Unknown (n)", and state 0 reads "Initial".
