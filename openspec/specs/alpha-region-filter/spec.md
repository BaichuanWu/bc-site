# alpha-region-filter Specification

## Purpose
Let the Alpha list be filtered by every region the WQB platform supports.

## Requirements

### Requirement: Alpha filtering covers supported WQB regions

The Alpha list and SA planning region filters SHALL offer exactly the regions
returned by the platform settings API. The dashboard SHALL NOT keep its own list.

#### Scenario: User opens the Region filter

- **WHEN** the filter options render after the platform settings have loaded
- **THEN** they are the regions in the response
- **AND** each option submits the unchanged uppercase platform value
