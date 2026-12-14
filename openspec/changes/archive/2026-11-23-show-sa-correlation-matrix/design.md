## Context
The SA planning response already contains region candidates and one signed correlation observation per unordered pair. The page currently defaults to a filtered flat list. See proposal.md.

## Decisions
- A feature-owned CorrelationMatrix component replaces the list under each Region's correlation heading. No shared DataTable behavior or page shell changes; matrix semantics require a native table with both row and column headers.
- Use the metric/identity-valid candidate cohort (including candidates excluded solely by compatibility optimization), in its saved stable order. Both axes use the same platform IDs with local IDs as secondary identifiers/fallbacks.
- A pure helper indexes unordered pair IDs once and mirrors values into both directions. Legitimate zero and negative values remain numeric; missing/nonfinite evidence is unknown. Diagonal displays self rather than an invented measurement or threshold violation.
- Classify conflicts using unrounded signed value >= the applied pcMax, including equality. Red conflict, green compatible, amber unknown, gray self. Include visible legend/status and accessible/native tooltip labels with exact values, pair identities and threshold so meaning is not color-only.
- Always show the full candidate matrix; remove the list-only conflicts filter. One explicit bounded overflow container owns both scroll directions, with sticky top/left axes. Maximum candidate count remains governed by the existing backend budget; no truncation or new network calls.

## Compatibility and Migration
Route, filters, payload, backend consumers, optimizer and API casing unchanged. Frontend-only replacement; no data migration or dependencies. Existing regional pair data is projected locally; no platform PC recalculation or Alpha submission.

## Risks / Trade-offs
Large square matrices → bounded local scrolling and constant-time pair lookup after indexing. Rounded display at a threshold → classify before rounding and retain raw value in cell labels/tooltips. Missing pair evidence → explicitly unknown, never zero.
