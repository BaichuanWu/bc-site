# alpha-color-actions Specification

## Purpose
Provide Alpha color display and editing through the shared Actions menu while preserving color filters and platform synchronization without a separate table column.

## Requirements

### Requirement: Edit Alpha color inside Actions
The Alpha list and related Alpha table SHALL expose color editing in their shared Actions menu and SHALL NOT display a separate Color column.

#### Scenario: Open Actions
- **WHEN** a user opens a linked Alpha's Actions menu
- **THEN** a Color submenu exposes the existing five color options, current color indication and clear action with background-color labels

#### Scenario: View saved color
- **WHEN** either table displays a saved color
- **THEN** its Actions trigger reflects that color through its background and accessible name without adding a Color column

### Requirement: Preserve synchronization and filtering
Moving color controls SHALL preserve existing WQB synchronization, failure behavior and color-list filtering.

#### Scenario: Set or clear color
- **WHEN** the user sets or clears color from Actions
- **THEN** the existing endpoint receives the color or explicit null and lists and related rows refresh after success

#### Scenario: Failed or unavailable edit
- **WHEN** a save fails or the Alpha lacks a WQB ID
- **THEN** a failed save retains the saved color with feedback, and unlinked Alphas cannot initiate a color edit
