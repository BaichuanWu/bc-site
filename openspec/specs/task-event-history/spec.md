# task-event-history Specification

## Purpose
Keep the system task detail timeline current for long running tasks by
loading the newest events first and older history on demand.

## Requirements

### Requirement: Task detail shows the newest events
The system task detail page SHALL load the most recent page of task events and
display them in chronological order, so a running task's latest activity is
visible regardless of how many events it has.

#### Scenario: Long running task
- **WHEN** a user opens a task with more events than one page
- **THEN** the timeline ends with the task's newest persisted event
- **AND** the progress shown on load comes from that newest event

#### Scenario: Short task
- **WHEN** a task has no more events than one page
- **THEN** all events are shown and no load-older control is offered

### Requirement: Older task events load on demand
The detail page SHALL offer loading older events by event id cursor, merge them
before the loaded events without duplicates, and report how many older events
remain.

#### Scenario: Load older page
- **WHEN** the user requests older events
- **THEN** the page fetches events older than the oldest loaded event id
- **AND** they appear before the loaded events in chronological order
- **AND** the control disappears once no older events remain

#### Scenario: New events arrive while browsing history
- **WHEN** live events arrive after older pages were loaded
- **THEN** the next older page still continues from the oldest loaded event without gaps or duplicates
