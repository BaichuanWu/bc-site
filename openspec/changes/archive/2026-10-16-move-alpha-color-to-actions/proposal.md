## Why

Color editing should live in the existing Alpha Actions menu without consuming a separate table column.

## What Changes

- Remove the Color column from Alpha list and related Alpha tables.
- Add a Color submenu to the shared Alpha Actions menu with the existing five colors and clear action.
- Preserve visible background color on the Actions trigger and menu color labels, existing color filters and WQB synchronization.

## Impact

bc-site only. The existing PATCH endpoint and `wqbData.color` storage contract stay unchanged. No backend, database or migration changes.
