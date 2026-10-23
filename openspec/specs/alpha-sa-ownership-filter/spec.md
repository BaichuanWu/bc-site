# alpha-sa-ownership-filter Specification

## Purpose

Allow users to compare own, not-own and unclassified Super Alpha results from the Alpha list while keeping list queries, saved filters and batch actions consistently scoped.

## Requirements

### Requirement: Filter SA results by ownership
The Alpha list SHALL offer Own, Not-own and 未区分 ownership options using numeric camelCase `wqbSaOwnTyp` predicates. All ownership queries MUST use the backend SA-only scope. An unset ownership filter SHALL impose no ownership restriction.

#### Scenario: Unclassified SA selection
- **WHEN** a user selects 未区分 and searches
- **THEN** the query includes ownership value zero and uses SA-only scope, excluding regular Alphas

#### Scenario: Multiple ownership classes
- **WHEN** a user selects Own and Not-own
- **THEN** the query includes both numeric ownership values and preserves unrelated filters

### Requirement: Reconcile type and ownership scopes
Selecting ownership SHALL remove an explicit type restriction. Editing type after selecting ownership SHALL clear ownership. Restored contradictory filters SHALL prioritize ownership. List queries and batch actions MUST use the same resulting scope.

#### Scenario: Ownership after regular type
- **WHEN** a user selects ownership while Regular is selected
- **THEN** the Regular type selection is cleared and the search uses the selected SA ownership

#### Scenario: Type after ownership
- **WHEN** a user edits WQB type after selecting ownership
- **THEN** ownership selection is cleared and the selected type is used

#### Scenario: Restore and reset
- **WHEN** saved filters or templates containing ownership are restored
- **THEN** ownership including zero is preserved and contradictory type clauses are removed
- **WHEN** the filters are reset
- **THEN** ownership and other filter restrictions are cleared

### Requirement: Combine batch and ownership filtering
The Alpha list SHALL allow filtering by `batchNo` together with ownership and performance predicates using the existing query mechanism.

#### Scenario: Review a server batch
- **WHEN** a user searches by batch number, ownership, Sharpe and Fitness
- **THEN** the list and batch actions receive all of those predicates together
