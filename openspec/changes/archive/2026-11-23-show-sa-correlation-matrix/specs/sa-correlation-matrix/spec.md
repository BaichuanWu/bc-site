## Purpose
Provide a readable regional Alpha-by-Alpha correlation matrix so users can identify candidate conflicts under their configured PC limit without confusing local correlation evidence with platform PC.

## ADDED Requirements

### Requirement: Symmetric Alpha matrix
Each Region's correlation view SHALL display the same candidate Alpha identities in the same order on horizontal and vertical axes. Each observed unordered pair SHALL appear symmetrically in both corresponding cells. Optimization-excluded but otherwise eligible candidates SHALL remain visible. Self cells SHALL be distinct and excluded from conflict marking.

#### Scenario: Pair orientation and self cells
- **WHEN** an unordered pair is returned in either ID order
- **THEN** both off-diagonal cells show the same correlation and diagonal cells remain explicitly self

### Requirement: Threshold and unknown marking
Values greater than or equal to the applied PC upper limit SHALL be marked as conflicts. Classification SHALL use unrounded signed values, preserving numeric zero and negative values. Missing or nonfinite evidence SHALL appear as unknown. The view SHALL provide a legend and textual/accessibility information in addition to color.

#### Scenario: Equality and signed values
- **WHEN** the limit is 0.5 and correlations include 0.5, 0 and -0.8
- **THEN** 0.5 is marked conflict while 0 and -0.8 remain compatible numeric observations

#### Scenario: Missing evidence
- **WHEN** a pair has no usable correlation
- **THEN** its two cells show unknown instead of zero or an inferred compatible result

### Requirement: Readable scoped comparison
Matrix axes SHALL remain identifiable while scrolling large matrices. Matrices SHALL remain within their Region, use the threshold of the computed plan and consume only existing pair evidence, without additional acquisition, optimization or submission actions.

#### Scenario: Large matrix
- **WHEN** a matrix exceeds its visible area
- **THEN** it can scroll in both directions while the top and left Alpha labels remain visible
