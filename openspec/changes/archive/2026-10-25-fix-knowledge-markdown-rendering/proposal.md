## Why

The WQB knowledge detail page parses Markdown but uses typography classes without an installed typography plugin. Reports lose visible heading hierarchy, list markers, table structure, and readable code layout.

## What Changes

- Render knowledge documents through a shared Markdown content component with explicit theme-aware typography.
- Keep wide tables and code blocks scrollable within the content area on narrow screens.
- Preserve GFM support, safe links, opaque knowledge identities, and existing content/version pagination.

## Capabilities

### New Capabilities

- `wqb-knowledge-markdown`: Readable, responsive Markdown report presentation with safe GFM rendering.

### Modified Capabilities

None.

## Impact

Changes are confined to bc-site's shared content rendering, styles, knowledge detail page, and focused checks. Existing API routes, camelCase payloads, pagination sizes, and backend behavior remain compatible. No dependency or storage migration is required.
