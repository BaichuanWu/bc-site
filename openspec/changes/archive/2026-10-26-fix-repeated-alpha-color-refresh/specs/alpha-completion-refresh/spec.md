## MODIFIED Requirements

### Requirement: Immediately display successfully saved color
Alpha views SHALL update their rendered color after a successful color PATCH without requiring a manual reload or waiting for the follow-up GET to complete.

#### Scenario: Save or clear while refresh is slow
- **WHEN** a color save succeeds and the subsequent server revalidation is still pending
- **THEN** the matching row and Actions display the confirmed color or cleared state, and server revalidation subsequently reconciles filter membership

#### Scenario: Repeated color edits without searching
- **WHEN** the user successively sets different colors or clears a saved color without searching again
- **THEN** every successful save updates both the full-row tint and Actions color indication
- **AND** cached records remain available throughout revalidation so subsequent confirmed updates can be applied

#### Scenario: Refresh remains pending
- **WHEN** list revalidation after a color save is still pending
- **THEN** the confirmed color stays visible and the color action stays busy until its refresh flow finishes

#### Scenario: Color save fails
- **WHEN** the color PATCH fails
- **THEN** the row retains its previously saved color
