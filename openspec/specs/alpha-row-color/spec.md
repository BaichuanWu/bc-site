# alpha-row-color Specification

## Purpose
Display saved Alpha colors across complete table rows, including sticky cells and hover states, while preserving generic table defaults and Actions-based editing.

## Requirements

### Requirement: Display saved Alpha color across the row
The Alpha list and related Alpha table SHALL tint each full row according to its saved platform color while retaining Actions-based editing.

#### Scenario: Render a known saved color
- **WHEN** an Alpha has a supported saved color
- **THEN** every data cell, including fixed cells and hover states, reflects that row color in light and dark themes

#### Scenario: Missing or cleared color
- **WHEN** an Alpha has missing, cleared or unsupported color
- **THEN** its row uses default table styling

#### Scenario: Update the color from Actions
- **WHEN** setting or clearing a color succeeds
- **THEN** refreshed rows gain or remove the full-row tint without introducing a separate Color column

### Requirement: Keep generic table styling optional
Shared table components SHALL accept optional per-record row classes without introducing Alpha-specific logic or changing unrelated tables.

#### Scenario: Render a table without custom row classes
- **WHEN** a table consumer does not provide row styling
- **THEN** its existing background, fixed-column and hover styling remain unchanged
