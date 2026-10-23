## Why

The Alpha list cannot filter the persisted SA ownership classification. Users need to compare own, not-own and unclassified SA results without including regular Alphas in the unclassified group.

## What Changes

- Add an SA-only ownership filter with Own, Not-own and 未区分 options, including multi-selection.
- Keep ownership filtering compatible with type filters, saved filters/templates, reset and batch actions.
- Add batch number filtering for locating server research runs.

## Capabilities

### New Capabilities
- `alpha-sa-ownership-filter`: SA ownership selection and consistent list/batch query consumption.

### Modified Capabilities
None.

## Impact

Frontend Alpha list, shared filter normalization and a domain filter helper. Consumes existing `/quants/wqb/alpha` query fields `wqbSaOwnTyp` and `batchNo`; backend classification and schema are unchanged. Backend automatically scopes ownership queries to SA. Schema synchronization and historical backfill remain deployment prerequisites.
