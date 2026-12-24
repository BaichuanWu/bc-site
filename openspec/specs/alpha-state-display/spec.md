# alpha-state-display Specification

## Purpose
Show Alpha states and types with the names the backend publishes, so the dashboard never carries its own copy.

## Requirements

### Requirement: Alpha state names come from the API
The Alpha list and Alpha analysis pages SHALL display each Alpha's state with the
name published by `GET /meta` under `QuantsWqbAlpha.STATE_NAME_MAPPING`, and the
Alpha list state filter SHALL offer exactly the states in that mapping. The
dashboard SHALL NOT keep its own table of Alpha state names.

#### Scenario: A state defined by the backend is shown
- **WHEN** an Alpha row has a state present in the published mapping
- **THEN** both pages show the published name for that state

#### Scenario: The state filter opens
- **WHEN** the Alpha list state filter renders after metadata has loaded
- **THEN** it lists every published state as "name (value)" and submits the numeric value

### Requirement: Alpha type label comes from the record
The Alpha list and Alpha analysis pages SHALL display the Alpha type using the
record's `wqbTypName` without a locally invented default.

#### Scenario: A row is rendered
- **WHEN** an Alpha record is shown
- **THEN** its type label is the record's `wqbTypName`
