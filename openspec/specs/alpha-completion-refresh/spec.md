# alpha-completion-refresh Specification

## Purpose
Update Alpha row colors through successful-save and task-completion callbacks without manual reloads, preserving current local records while server revalidation reconciles them.

## Requirements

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

### Requirement: Refresh Alpha after query-based task completion
Batch simulation, PC and PnL completion SHALL automatically refresh the Alpha list using existing task subscriptions.

#### Scenario: Batch simulation completes
- **WHEN** a batch simulation started from the Alpha list completes
- **THEN** a new list request updates the saved row color and other Alpha fields without a manual refresh

### Requirement: Deliver task completion callbacks once
Task completion subscriptions SHALL safely handle cached synchronous terminal state and repeated terminal events without invoking completion callbacks more than once.

#### Scenario: Completion is already cached when subscribing
- **WHEN** a task is completed before the task-start response is processed
- **THEN** the completion callback runs once without an uninitialized-unsubscribe error

#### Scenario: Duplicate completion or component cleanup
- **WHEN** terminal events repeat or the subscribing component has unmounted
- **THEN** duplicate callbacks are suppressed and cleaned-up subscriptions do not invoke callbacks
