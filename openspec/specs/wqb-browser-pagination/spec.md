# wqb-browser-pagination Specification

## Purpose
Keep numbered page selection for the current WQB Knowledge browser after retired classification and receipt browsers are removed.

## Requirements

### Requirement: Direct page selection
The WQB Knowledge browser SHALL provide numbered page controls that load the selected server-side page.

#### Scenario: Jump to page
- **WHEN** a user selects an available page number
- **THEN** the browser requests that page's offset and displays its records

#### Scenario: Filter resets page
- **WHEN** a user changes a list filter
- **THEN** the list returns to the first page

### Requirement: Cancelled classification browser is absent
The dashboard SHALL NOT publish dataset classification list/detail pages or navigation links. Persisted tabs for those retired paths SHALL be discarded through the normal retired-route filter; unrelated tabs SHALL remain available.

#### Scenario: Stored tabs include a retired classification path
- **WHEN** workspace state is normalized
- **THEN** the retired tab is removed and valid Knowledge/research tabs remain
