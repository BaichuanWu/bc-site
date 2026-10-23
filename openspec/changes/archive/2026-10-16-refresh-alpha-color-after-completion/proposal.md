## Why

Alpha color changes must appear without a manual reload after a successful color save or task completion. Reproduction confirmed batch simulation starts without a completion subscription, leaving the original list and row color unchanged.

## What Changes

- Apply a successfully saved color to the current Alpha list/related rows immediately, then reconcile the server list and filtering.
- Refresh Alpha lists after batch simulation completion using the existing completion system.
- Make completion callbacks handle synchronously cached terminal task state and duplicate terminal events reliably.

## Impact

bc-site only; existing color PATCH and task APIs remain unchanged. Do not recolor on a failed color save or alter backend tasks, filters or persistence.
