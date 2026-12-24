import type { FilterNormalizer, SearchFilterItem } from "@/components/common/query-filters"

export const SA_OWNERSHIP_FILTER: SearchFilterItem = {
    key: "wqbSaOwnTyp",
    label: "SA 归属（仅 SA）",
    type: "number",
    options: [
        { label: "Own", value: 1 },
        { label: "Not-own", value: 2 },
        { label: "未区分", value: 0 },
    ],
}

// Retired columns may linger in saved filters and templates; they are never sent.
const RETIRED_ALPHA_FILTER_KEYS = ["bc", "warnCount", "failCount", "trendScore", "intergrityScore"]

export const normalizeAlphaFilters: FilterNormalizer = (filters, changedKey) => {
    const next = { ...filters }
    for (const key of RETIRED_ALPHA_FILTER_KEYS) delete next[key]
    if (changedKey === "wqbTyp") {
        delete next.wqbSaOwnTyp
    } else if (next.wqbSaOwnTyp !== undefined) {
        // The backend scopes ownership predicates to SA. An explicit type
        // clause would conflict with that scope, even when it selects SA.
        delete next.wqbTyp
    }
    return next
}

export function scopeAlphaBatchQuery(filters: Record<string, unknown>): Record<string, unknown> {
    // Batch tasks can use CRUD directly instead of the list API's SA scope.
    return filters.wqbSaOwnTyp !== undefined ? { ...filters, wqbTyp: 10 } : filters
}
