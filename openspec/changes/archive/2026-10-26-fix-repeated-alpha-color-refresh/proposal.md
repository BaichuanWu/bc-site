## Why

Repeated Alpha color edits can lose immediate row updates while list revalidation is pending. The shared refresh helper currently writes undefined into each matching cache entry and returns before the fetch completes, leaving no records for subsequent confirmed color updates.

## What Changes

- Revalidate matching CRUD lists without erasing cached records and await the requested refresh.
- Keep every successful Alpha color change and clear visible while server refresh is pending, including consecutive edits.
- Cover repeated edits and refresh timing with a regression that uses the real SWR mutation implementation.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `alpha-completion-refresh`: Clarify repeated confirmed color updates and retention of visible rows during refresh.

## Impact

Frontend-only repair to the shared useCrudListRefresh hook used by Alpha and agent lists. Existing color PATCH, list GET, filters, sorting, pagination and camelCase payloads remain unchanged. No dependency, data migration, backend mutation or WQB submission is involved.
