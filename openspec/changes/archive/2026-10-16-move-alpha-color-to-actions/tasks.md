## Implementation

- [x] 1. Move palette data and color saving/submenu into the shared Actions flow.
- [x] 2. Remove standalone Color columns and use shared Actions in both tables.
- [x] 3. Verify menu interactions, sync/failure/filter behavior, lint/types/contracts and build.
- [x] 4. Record evidence, validate OpenSpec strictly and archive.

## Validation evidence

- Focused ESLint passed for both Alpha pages, AlphaActionMenu and the palette module.
- TypeScript, dashboard standards, API casing, production build and git diff --check passed.
- Headless Chrome with intercepted API responses verified both tables have Actions and no Color header, saved background color, checked current option, RED to BLUE update, failed PURPLE update retaining BLUE, explicit-null clear, related Alpha GREEN update, cleared row removal under the saved color filter and disabled color submenu for an unlinked Alpha. No live WQB changes were made.
- Code review verified color save state lives outside dropdown content so closing the submenu cannot reset pending protection; shared list refresh and asynchronous row refresh are awaited after success. No backend or persistence contract changes.
- `openspec validate move-alpha-color-to-actions --strict` passed.
