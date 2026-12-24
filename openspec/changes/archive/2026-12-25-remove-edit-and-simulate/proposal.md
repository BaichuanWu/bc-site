# Remove "Edit & Simulate" from the Alpha row menu

## Why
The action called `PUT /quants/wqb/alpha`, which bc-core does not provide, and
wrote a state bc-wqb does not define. The user has no use for editing here and
wants to keep simulating (2026-12-25).

## What Changes
- Remove the edit dialog and its request. "Simulate" stays and simulates the
  one Alpha of the row through the `alpha_simulate` task.

## Compatibility
The removed action always failed. No backend change.
