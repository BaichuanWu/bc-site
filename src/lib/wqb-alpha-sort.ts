export type SortDirection = "asc" | "desc"

export type AlphaSort<K extends string = string> = { key: K; direction: SortDirection } | null

type Row = { id: string | number }

const toNumber = (value: unknown): number | null => {
    if (value === null || value === undefined || value === "") return null
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
}

/** Cycle a column header: off → desc → asc → off. */
export function nextAlphaSort<K extends string>(current: AlphaSort<K>, key: K): AlphaSort<K> {
    if (!current || current.key !== key) return { key, direction: "desc" }
    if (current.direction === "desc") return { key, direction: "asc" }
    return null
}

/**
 * Return a sorted copy. The pinned row (lineage ancestor) stays first; missing
 * values sink to the bottom in both directions; ties keep the incoming order.
 */
export function sortAlphaRows<T extends Row>(
    rows: readonly T[],
    sort: AlphaSort,
    pinnedId: string | number | null = null,
): T[] {
    if (!sort) return [...rows]
    const sign = sort.direction === "asc" ? 1 : -1
    const isPinned = (row: T) => pinnedId !== null && String(row.id) === String(pinnedId)
    return rows
        .map((row, index) => ({ row, index, value: toNumber((row as Record<string, unknown>)[sort.key]) }))
        .sort((left, right) => {
            const leftPinned = isPinned(left.row)
            if (leftPinned !== isPinned(right.row)) return leftPinned ? -1 : 1
            if (left.value === null || right.value === null) {
                if (left.value === right.value) return left.index - right.index
                return left.value === null ? 1 : -1
            }
            return (left.value - right.value) * sign || left.index - right.index
        })
        .map(({ row }) => row)
}
