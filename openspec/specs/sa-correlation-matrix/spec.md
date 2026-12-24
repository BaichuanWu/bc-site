# sa-correlation-matrix Specification

## Purpose
Provide a readable regional Alpha-by-Alpha correlation matrix so users can identify candidate conflicts under their configured PC limit without confusing local correlation evidence with platform PC.

## Requirements

### Requirement: Directional Alpha matrix
Each Region's correlation view SHALL display the same candidate Alpha identities in the same order on horizontal and vertical axes. Each ordered pair SHALL appear only in its own row-target/column-earlier-peer cell. Values SHALL NOT be mirrored or averaged; absent reverse evidence SHALL be unknown. Optimization-excluded but otherwise eligible candidates SHALL remain visible. Self cells SHALL be distinct and excluded from conflict marking.

#### Scenario: Independent pair directions and self cells
- **WHEN** the two ordered directions have different values or one direction is unavailable
- **THEN** each cell preserves its own target-after-peer observation, missing directions remain unknown, and diagonal cells remain explicitly self

### Requirement: Threshold and unknown marking
Values greater than or equal to the applied PC upper limit SHALL be marked as conflicts. Classification SHALL use unrounded signed values, preserving numeric zero and negative values. Missing or nonfinite evidence SHALL appear as unknown. The view SHALL provide a legend and textual/accessibility information in addition to color.

#### Scenario: Equality and signed values
- **WHEN** the limit is 0.5 and correlations include 0.5, 0 and -0.8
- **THEN** 0.5 is marked conflict while 0 and -0.8 remain compatible numeric observations

#### Scenario: Missing evidence
- **WHEN** an ordered comparison has no usable correlation
- **THEN** its directional cell shows unknown instead of zero or an inferred compatible result, and the reverse cell retains its independent evidence

### Requirement: Readable scoped comparison
Matrix axes SHALL remain identifiable while scrolling large matrices. Matrices SHALL remain within their Region, use the threshold of the computed plan and consume only existing pair evidence, without additional acquisition, optimization or submission actions.

#### Scenario: Large matrix
- **WHEN** a matrix exceeds its visible area
- **THEN** it can scroll in both directions while the top and left Alpha labels remain visible

This behavior follows the workspace directional-alpha-correlation contract and supersedes the original symmetric display.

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
