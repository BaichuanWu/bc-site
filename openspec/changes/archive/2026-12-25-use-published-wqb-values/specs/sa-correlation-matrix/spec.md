## ADDED Requirements

### Requirement: Plan judgements are shown as returned
Matrix cell statuses, hypothetical first-layer PCs and protection results SHALL
be shown as returned by the plan, without being recomputed in the dashboard.

#### Scenario: A plan is displayed
- **WHEN** a plan with matrix and protection statuses is displayed
- **THEN** every cell and protection row shows the returned status

#### Scenario: A stored plan has no statuses
- **WHEN** a plan saved before statuses existed is loaded
- **THEN** the page asks the user to calculate again

### Requirement: Planning limits come from the API
The planning form SHALL validate its inputs against the `bounds` returned with
the planning defaults.

#### Scenario: A value is outside its bound
- **WHEN** the user submits a value outside the returned bound
- **THEN** the form names the allowed range and does not start a calculation
