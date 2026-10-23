## Why

Saved Alpha color currently tints only the Actions button. The user expects the full row to reflect its color, including pinned cells and hover states.

## What Changes

- Tint the entire Alpha list and related Alpha row using the saved wqbData.color.
- Support generic per-item row classes in DataTable/CrudLayout so existing fixed-cell and hover backgrounds can inherit the consumer's row color.
- Keep default styling for missing or unknown colors, light/dark readability, and Actions color editing.

## Impact

bc-site only. No API, persistence, synchronization or filter changes. Existing table consumers retain their current appearance when row classes are absent.
