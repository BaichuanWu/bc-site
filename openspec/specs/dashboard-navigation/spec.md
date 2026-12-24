# dashboard-navigation Specification

## Purpose
Keep the dashboard navigation limited to the pages in use.

## Requirements

### Requirement: Navigation lists only the supported pages
The dashboard navigation SHALL contain Overview, the WQB pages (Alpha, Osmosis,
Score, SA planning, Knowledge) and System Task, and the dashboard SHALL NOT
publish Agent, LLM, conversation, workflow or research pages.

#### Scenario: The sidebar renders
- **WHEN** a user opens the dashboard
- **THEN** the sidebar offers only Overview, the WQB pages and System Task

#### Scenario: A removed page is opened
- **WHEN** a user opens a path of a removed page
- **THEN** the dashboard shows the not-found page
