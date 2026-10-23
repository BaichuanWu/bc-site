## UI and ownership

The shared AlphaActionMenu owns color saving state and the existing sync/refresh flow so it survives dropdown closure. Its Color submenu uses background-color labels and identifies the current selection; the Actions trigger uses the saved color background with a readable accessible name. Missing colors use the default trigger appearance. Unlinked Alphas cannot edit color. Pending saves disable duplicate actions; failed saves retain the saved color.

Remove the standalone AlphaColorCell and keep the reusable palette/filter options in a small domain data module. The main list retains its existing Actions column. The related Alpha table replaces its Color column with the same shared Actions menu at the end, with its existing refresh callback. Color filters and backend requests remain unchanged. No new shared table abstractions, API changes or persistence migrations.

Validation covers both tables without Color headers, menu set/clear, saved background rendering, failure retention and filtered-list revalidation. Run focused lint, types, frontend contracts and production build, then strict OpenSpec validation.
