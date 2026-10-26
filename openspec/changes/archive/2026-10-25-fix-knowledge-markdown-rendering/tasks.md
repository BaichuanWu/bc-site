## 1. Rendering

- [x] 1.1 Add shared Markdown content rendering and scoped theme-aware typography; verify heading hierarchy, list markers, quote styling, GFM cells/alignment and code whitespace in browser checks.
- [x] 1.2 Integrate the knowledge detail page without changing fetch or pagination; verify existing routing/safe-content checks and keyboard-focusable scroll containers.

## 2. Verification and Closeout

- [x] 2.1 Run focused ESLint, TypeScript, dashboard standards, API casing, existing knowledge checks and desktop/mobile light/dark browser checks with the reported document and overflow fixtures; record results.
- [x] 2.2 Pass strict OpenSpec validation, synchronize observable requirements, archive the completed change, and verify main spec validation afterward.

## Validation evidence

- `node --test scripts/test-wqb-knowledge-routing.mjs`: 8/8 passed; added case failed before implementation and passed afterward. Existing opaque-reference, numeric-link, HTML and URL safety checks pass.
- Focused ESLint: passed for the shared renderer, detail route and changed test script.
- `pnpm exec next typegen` followed by `pnpm exec tsc --noEmit`: passed. Regenerated stale route declarations referencing previously deleted classification pages.
- `pnpm run check:dashboard-standards` and `pnpm run check:api-casing`: passed.
- Local Chromium checks used the actual 6,703-character report returned by the provided URL, with its API response replayed against the local frontend. Both 1440px and 390px viewports pass in light/dark mode: heading hierarchy, table borders/alignment, preserved code whitespace, local table/code scrolling, and no horizontal page overflow. Additional content checks cover nested lists, ordered lists, task lists, very long inline tokens and code lines, plus keyboard horizontal scrolling. No page runtime errors occurred.
- `openspec validate fix-knowledge-markdown-rendering --strict`: passed before closeout.
- Online deployment is outside this local frontend repair; the supplied hosted page will reflect the fix after the normal frontend deployment.

The local dashboard shell also reports an unavailable task SSE backend; this is outside the report renderer and did not block document checks. No hydration errors were observed.

Closeout: `openspec archive fix-knowledge-markdown-rendering --yes` synchronized all three requirements and archived the complete change. `openspec validate wqb-knowledge-markdown --type spec --strict` passed.
