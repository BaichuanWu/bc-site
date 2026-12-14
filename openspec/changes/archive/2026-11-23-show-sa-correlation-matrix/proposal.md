## Why
A flat pair list makes it difficult to compare many SA candidates at once. Users need an Alpha-by-Alpha matrix and clear threshold conflict marking.

## What Changes
- Replace each Region's pair list with a full symmetric correlation matrix using the same Alpha order on both axes.
- Show raw signed correlations, highlight values at or above the configured PC limit, and distinguish unknown observations and diagonal self cells.
- Preserve readable axes with a single bounded scroll container and sticky headers/row labels.

## Capabilities
### New Capabilities
- `sa-correlation-matrix`: Regional Alpha correlation matrix display.
### Modified Capabilities
None.

## Impact
bc-site SA planning display and a pure matrix projection helper/tests only. Existing regional pair observations and threshold request are consumed unchanged; no backend/SDK/schema contract change, new acquisition, optimizer changes, simulation or submission.
