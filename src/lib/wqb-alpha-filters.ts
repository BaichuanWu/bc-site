import type { FilterNormalizer, SearchFilterItem } from "@/components/common/query-filters"
import type { NumberOption } from "@/lib/wqb-alpha-meta"

export const saOwnershipFilter = (options: NumberOption[]): SearchFilterItem => ({
    key: "wqbSaOwnTyp",
    label: "SA 归属（仅 SA）",
    type: "number",
    options,
})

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
