## Implementation

- [x] 1. Add optional generic row classes and shared Alpha full-row palette styling.
- [x] 2. Apply row styling to Alpha list and related table, preserving Actions and filtering.
- [x] 3. Verify all-cell/fixed/hover/theme and set/clear behavior, lint/types/contracts/build.
- [x] 4. Record evidence, validate OpenSpec strictly and archive.

## Validation evidence

- Focused ESLint, TypeScript, dashboard standards, API casing and production build passed. git diff --check passed.
- Headless Chrome with intercepted API responses verified all five colors in light/dark themes, both normal and hovered rows, on both tables. All 26 list cells (including both sticky cells) and all 25 related-table cells matched their row's computed background. Horizontal scrolling retained sticky-cell tint.
- Verified missing/unknown colors receive no custom tint, no separate Color column, Actions-based set/clear updates full rows, and cleared-row backgrounds match a neutral control across all 26 cells after transitions. No live WQB writes were made. Screenshot inspected visually.
- Review confirmed consumer-specific palette/CSS stays outside shared tables; optional rowClassName forwards through CrudLayout and default table cell/hover styling is unchanged. No API/persistence changes.
- `openspec validate tint-alpha-table-rows --strict` passed.
