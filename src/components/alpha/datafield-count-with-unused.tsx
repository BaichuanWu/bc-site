/**
 * Datafield Count shown as "unused this quarter / total".
 * unused: undefined = not evaluated (e.g. Super Alpha), null = usage unknown.
 */
export function DatafieldCountWithUnused({ count, unused }: { count?: number | null, unused?: string[] | null }) {
    if (count == null) return <span className="text-muted-foreground">-</span>
    if (unused == null) {
        const title = unused === null
            ? "Distinct input fields parsed from the expression; quarterly usage unknown"
            : "Distinct input fields parsed from the expression"
        return <span className="font-mono" title={title}>{count}</span>
    }
    const title = unused.length
        ? `Unused by this quarter’s submitted Alphas / total fields. Unused: ${unused.join(", ")}`
        : "Unused by this quarter’s submitted Alphas / total fields. Every field is already used"
    return (
        <span className="font-mono" title={title}>
            <span className={unused.length ? "font-semibold text-emerald-600" : "text-muted-foreground"}>{unused.length}</span>
            <span className="text-muted-foreground">/</span>
            {count}
        </span>
    )
}
