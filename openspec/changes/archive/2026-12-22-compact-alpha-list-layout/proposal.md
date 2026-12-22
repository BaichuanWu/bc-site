# Compact Alpha list layout with classifications

## Why
The WQB Alpha list does not show the platform Alpha classifications (for
example Single Data Set Alpha, Cluster Alpha) that are already saved in each
Alpha's `wqbData`. The list also spreads 31 columns over roughly 4,500px:
identity, settings and status facts each occupy separate wide columns, so
reviewing a row needs a lot of horizontal scrolling.

## What Changes
- Show saved platform classifications as compact labels in the Alpha identity
  cell, with the full name on hover.
- Merge internal ID, WQB ID and classifications into one fixed-left Alpha cell.
- Merge Region, Universe, Delay and Neutral into one Settings cell, keeping the
  compact neutralization labels.
- Merge Type into the State cell as a Status column.
- Merge Ops and Distinct Ops into one `x/y` Ops column sorted by operator
  count; the Distinct Ops filter stays.
- Narrow numeric metric columns; existing sorting and filters are unchanged.

## Compatibility
Frontend only. Reads `wqbData.classifications` (`[{id, name}]`) already
returned by `GET /quants/wqb/alpha`; no backend or API contract change and no
backend consumer is affected. The Alpha analysis table is unchanged.
