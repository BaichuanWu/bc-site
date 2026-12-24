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

### Requirement: Alpha type and ownership options come from the API
The type and SA ownership filters SHALL offer exactly the values published by
`GET /meta` in `WQB_TYP_NAME_MAPPING` and `SA_OWN_TYP_NAME_MAPPING`.

#### Scenario: The filters open
- **WHEN** the filters render after metadata has loaded
- **THEN** each published value is offered once and submits its numeric value

### Requirement: State colours and actions use published state values
State colours and row actions SHALL be derived from the published `STATE_VALUES`
and `SUBMITTED_STATE_MINIMUM`. Cancelled Alphas SHALL NOT be coloured as submitted.

#### Scenario: A cancelled Alpha is shown
- **WHEN** a row has the published `CANCELLED` state
- **THEN** its badge uses the inactive colour and submission is not offered

#### Scenario: A submitted Alpha is shown
- **WHEN** a row's state is at or above the submitted minimum and not decommissioned
- **THEN** its badge uses the submitted colour and submission is not offered

### Requirement: The row menu simulates one Alpha as saved
The Alpha row menu SHALL offer Simulate, which starts the `alpha_simulate` task
for that Alpha only, and SHALL NOT edit the Alpha or write its state.

#### Scenario: Simulate is chosen
- **WHEN** the user chooses Simulate on a row
- **THEN** one `alpha_simulate` task starts with that row's id as the only id

### Requirement: Simulate is available only for simulatable states
The Alpha row menu SHALL enable Simulate only when the row's state is in the
published `SIMULATABLE_STATES`, and SHALL show it disabled otherwise.

#### Scenario: A simulated Alpha
- **WHEN** the row's state is not in the published list
- **THEN** Simulate is shown disabled and choosing it starts no task

#### Scenario: An Alpha that is not simulated yet
- **WHEN** the row's state is in the published list
- **THEN** Simulate is enabled and starts one task for that Alpha
