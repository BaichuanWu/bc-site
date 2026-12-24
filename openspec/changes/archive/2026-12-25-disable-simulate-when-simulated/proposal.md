# Disable Simulate for simulated Alphas

## Why
The user wants Simulate available only for Alphas that are not simulated yet
(2026-12-25).

## What Changes
- The row menu's Simulate item is disabled unless the row's state is in the
  published `SIMULATABLE_STATES`.

## Compatibility
Needs bc-wqb and bc-core versions that publish `SIMULATABLE_STATES` in `GET /meta`.
