## Display ownership

Add an optional generic rowClassName(item) callback to DataTable and forward it through CrudLayout to its items renderer. Shared components do not inspect Alpha colors. A domain palette helper returns light/dark background and hover classes for known saved colors plus direct-cell background inheritance, with enough hover specificity to override default cell hover classes. This makes sticky cells opaque in the same color as the row rather than showing scrolling content underneath them.

Both Alpha tables use the same palette helper. The list supplies rowClassName to CrudLayout; the related table applies the result to TableRow. Missing, empty, cleared or unknown colors return no custom styling and preserve default table behavior. Avoid text-color overrides so links, diagnostic badges and numeric cells retain their own readable styles. Color edit success already refreshes both views, so the saved value drives the entire row after save/clear. Actions editing and existing color filter remain intact.

Verify all cells, including fixed left/right cells, in light/dark mode before and during hover and horizontal scroll; verify set/clear refresh, neutral rows and absence of a separate Color column. Run focused lint, types, frontend standards and build, then strict OpenSpec validation.
