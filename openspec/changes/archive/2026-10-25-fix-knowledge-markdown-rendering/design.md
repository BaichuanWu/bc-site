## Context

See proposal.md for motivation. The report at note:alpha-exploration-report/A1QRaNQQ/RA contains 6,703 characters, a long Python code block, and a ten-column GFM table; it is not truncated. ReactMarkdown already parses the content. Tailwind preflight resets headings, markers and table borders, and the page's prose classes have no provider.

## Goals / Non-Goals

**Goals:** explicit, reusable document typography and bounded horizontal overflow.

**Non-Goals:** report rewriting, new Markdown dialects, syntax highlighting, raw HTML execution, or changes to fetching and pagination.

## Decisions

- A shared content-only MarkdownContent component in src/components/common owns ReactMarkdown, remark-gfm and table/code scroll containers. The WQB detail route keeps API access, offsets, pinned references and workspace behavior.
- Use scoped .markdown-content styles and existing semantic theme variables. This avoids adding a typography package for a single consumer and gives code and table overflow explicit ownership. Existing editor and conversation presentation stay outside the scope.
- Tables receive a keyboard-focusable, labelled horizontal scroll region. Preformatted code retains whitespace with its own overflow and focus target; ordinary text and inline code wrap. Existing remark-generated alignment is preserved.
- Keep ReactMarkdown's default HTML and URL handling. No rehype-raw or HTML injection is introduced. No backend dependency changes, API migrations, package boundary changes or provision mirrors are involved.

## Risks / Trade-offs

- Long documents still use the existing character pagination, which can split Markdown constructs across pages. This change fixes presentation for each returned slice; complete-document loading requires a separate contract decision.
- Global CSS can leak → scope every rule to .markdown-content and use theme tokens.
- Wide content can expand grid tracks → constrain the content root and scroll regions; validate real and synthetic wide content at desktop/mobile widths.

## Migration Plan

Deploy the normal bc-site frontend build. Rollback consists of reverting this component, its scoped styles, and the page integration; data and API contracts do not change.
