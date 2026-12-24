## ADDED Requirements

### Requirement: Simulate is available only for simulatable states
The Alpha row menu SHALL enable Simulate only when the row's state is in the
published `SIMULATABLE_STATES`, and SHALL show it disabled otherwise.

#### Scenario: A simulated Alpha
- **WHEN** the row's state is not in the published list
- **THEN** Simulate is shown disabled and choosing it starts no task

#### Scenario: An Alpha that is not simulated yet
- **WHEN** the row's state is in the published list
- **THEN** Simulate is enabled and starts one task for that Alpha
