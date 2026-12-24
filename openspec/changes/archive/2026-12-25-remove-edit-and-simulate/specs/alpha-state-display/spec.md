## ADDED Requirements

### Requirement: The row menu simulates one Alpha as saved
The Alpha row menu SHALL offer Simulate, which starts the `alpha_simulate` task
for that Alpha only, and SHALL NOT edit the Alpha or write its state.

#### Scenario: Simulate is chosen
- **WHEN** the user chooses Simulate on a row
- **THEN** one `alpha_simulate` task starts with that row's id as the only id
