## Context

The Alpha route uses CrudLayout and SearchFilterGroup. Option filters serialize as numeric `in` clauses. Backend ownership queries implicitly restrict type to SA, but reject an explicit type clause object when ownership is present. See proposal.md for motivation.

## Goals / Non-Goals

Goals: preserve zero-valued ownership, existing query clauses and consistent batch/list scopes. Keep business rules out of shared components.

Non-goals: change classification, add API endpoints, alter analysis-by-ID, or run schema migrations.

## Decisions

- Define ownership options and a pure normalization helper in `src/lib/wqb-alpha-filters.ts`. Ownership selection removes the redundant type predicate, relying on the existing backend SA scope. A subsequent type edit clears ownership, making the last edited scope authoritative and avoiding contradictory visible selections.
- Add an optional generic filter normalizer to shared CrudLayout and SearchFilterGroup. Apply it during initialization, field changes, search and template load. Lists and batch actions receive the same normalized filters. Components without a normalizer retain existing behavior.
- Keep the existing numeric multi-select and local storage/template flow. Unset ownership means no ownership restriction; zero explicitly means unclassified SA. Label the field as SA only. Add batchNo as a text filter using existing operators.
- Add explicit scalar `wqbTyp: 10` to ownership-based batch action payloads: batch tasks can access CRUD without the list endpoint's automatic scope. Lists rely on the API scope, giving both paths equivalent predicates.
- Consume `/quants/wqb/alpha` without changing backend contracts; analysis page has explicit ID selection rather than list filters and is unaffected.

## Risks / Trade-offs

- Schema/backfill may lag frontend deployment → deploy backend column and historical backfill first; frontend does not infer classification from expressions.
- Saved contradictory scopes → normalize on initialization and template load, prioritizing ownership unless type was explicitly edited.
- Changes to shared filters → optional identity default and focused checks of unaffected filters.

## Migration Plan

Deploy after backend schema synchronization. Existing saved filters remain valid. Rollback removes the UI additions; persisted backend classifications remain unchanged.
