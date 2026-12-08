const EMPTY = "—"
const DIGITS = 4

function toBound(value: number | string | null | undefined): number | null {
    if (value === null || value === undefined || value === "") return null
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
}

/** PC estimate interval from measured sibling PCs; an estimate, never observed PC. */
export function PcEstimateRange({
    lower,
    upper,
}: {
    lower?: number | string | null
    upper?: number | string | null
}) {
    const low = toBound(lower)
    const high = toBound(upper)
    // Storage writes 0/0 when there is no estimate; a real upper bound is positive.
    if (low === null || high === null || high <= 0) {
        return <span className="text-muted-foreground">{EMPTY}</span>
    }
    return (
        <span title="PC estimate interval (not observed PC)">
            {low.toFixed(DIGITS)}–{high.toFixed(DIGITS)}
        </span>
    )
}
