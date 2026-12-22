export type AlphaClassification = {
    id: string
    name?: string
}

export type AlphaSettingsParts = {
    region?: string | null
    universe?: string | null
    delay?: number | null
    neutralization?: string | null
}

const SEPARATOR = " · "
const EMPTY = "—"
const MISSING_COUNT = "-"
const TRAILING_ALPHA_WORD = /\s+alpha$/i

/** Saved platform classifications; malformed items are skipped, non-arrays yield none. */
export function parseAlphaClassifications(raw: unknown): AlphaClassification[] {
    if (!Array.isArray(raw)) return []
    return raw.flatMap((item): AlphaClassification[] => {
        if (item === null || typeof item !== "object") return []
        const { id, name } = item as Record<string, unknown>
        if (typeof id !== "string" || !id.trim()) return []
        return typeof name === "string" ? [{ id, name }] : [{ id }]
    })
}

/** Compact label: initials for multi-word names, the word itself otherwise, the id as fallback. */
export function formatClassificationLabel({ id, name }: AlphaClassification): string {
    const words = (name ?? "").trim().replace(TRAILING_ALPHA_WORD, "").split(/\s+/).filter(Boolean)
    if (words.length === 0) return id
    if (words.length === 1) return words[0]
    return words.map((word) => word[0].toUpperCase()).join("")
}

export function formatAlphaSettingsSummary(
    { region, universe, delay, neutralization }: AlphaSettingsParts,
    formatNeutralization: (value: string) => string,
): { text: string, title: string | undefined } {
    const hasDelay = typeof delay === "number"
    const short = [region, universe, hasDelay ? `D${delay}` : null, neutralization ? formatNeutralization(neutralization) : null]
    const full = [region, universe, hasDelay ? `Delay ${delay}` : null, neutralization]
    const text = short.filter(Boolean).join(SEPARATOR)
    return text
        ? { text, title: full.filter(Boolean).join(SEPARATOR) }
        : { text: EMPTY, title: undefined }
}

/** Distinct operations first, then total operators. */
export function formatOpsPair(distinct: number | null | undefined, total: number | null | undefined): string {
    const show = (value: number | null | undefined) => (value == null ? MISSING_COUNT : String(value))
    return `${show(distinct)}/${show(total)}`
}
