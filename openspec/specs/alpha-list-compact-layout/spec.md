# alpha-list-compact-layout Specification

## Purpose
Keep the WQB Alpha list compact by grouping identity, settings, operator counts and status into shared cells without losing list behavior.

## Requirements

### Requirement: Alpha list groups identity, settings and status
The Alpha list SHALL show one fixed-left Alpha column containing the WQB ID,
the internal id and classification labels; one Settings column summarising
region, universe, delay and neutralization; and one Status column combining
state and type; and one Ops column showing distinct operation count and operator
count as `x/y`. Separate ID, Region, Universe, Delay, Neutral, Type and Distinct
Ops columns SHALL NOT be shown.

#### Scenario: Identity cell
- **WHEN** an Alpha row is displayed
- **THEN** the Alpha column shows its WQB ID (linked when `wqbUrl` exists, yellow for QUICK mode) and `#<id>`
- **AND** the column stays visible while scrolling horizontally

#### Scenario: Settings cell
- **WHEN** an Alpha has region USA, universe TOP3000, delay 1 and neutralization SUBINDUSTRY
- **THEN** the Settings cell shows `USA · TOP3000 · D1 · Subind`
- **AND** hovering exposes the complete original values
- **WHEN** a setting is missing
- **THEN** it is omitted from the summary, and a row with no settings shows an em dash

#### Scenario: Ops cell
- **WHEN** an Alpha has operatorCount 12 and distinctOp 8
- **THEN** the Ops cell shows `8/12`
- **AND** hovering explains distinct operations and total operators
- **WHEN** either count is missing
- **THEN** that side shows `-`
- **AND** sorting the Ops column uses `distinctOp`, while the Operator Count and Distinct Ops filters are unchanged

#### Scenario: Status cell
- **WHEN** an Alpha row is displayed
- **THEN** the Status cell shows the state badge with the existing state colors and invalid-PnL styling
- **AND** the Alpha type name beneath it

### Requirement: Compact layout preserves list behavior
The compact layout SHALL keep every existing filter, every sortable metric column
except a separate total Ops sort, now merged into the distinct-first Ops column,
row color, action menu and per-row PC refresh, and SHALL NOT change API
requests.

#### Scenario: Sort after layout change
- **WHEN** the user sorts by Sharpe, Fitness, Turn, Margin, Ops, RA Count, PPA Count, Recent Flat, SC, PC Est. or PC
- **THEN** the list is sorted by the same API field as before, with Ops sorted by `distinctOp`
