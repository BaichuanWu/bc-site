## ADDED Requirements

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
