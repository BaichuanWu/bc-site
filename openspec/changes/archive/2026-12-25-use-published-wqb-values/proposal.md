# Use the values bc-wqb publishes

## Why
The dashboard restated WQB values that bc-wqb defines, and some disagreed with
the definition: state 20 (cancelled) was coloured and treated as submitted.

## What Changes
- Region, neutralization and language options come from
  `GET /quants/wqb/platform-settings`; type and ownership options from `GET /meta`.
- State colours and row actions use the published state names and the submitted
  minimum. Cancelled is grey, submitted states are green.
- Matrix cell statuses and protection results are read from the plan, and
  planning limits from the defaults' `bounds`.
- The SA type is no longer added to batch queries here; bc-core does it.

## Compatibility
Needs the bc-core change `publish-wqb-option-values`. A plan stored before this
change has no statuses and asks the user to calculate again.
