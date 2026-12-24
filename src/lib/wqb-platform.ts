export type PlatformSettings = {
    regions: string[]
    neutralizationByRegion: Record<string, string[]>
    languages: string[]
}

const toOptions = (values: Iterable<string>) => [...new Set(values)].map((value) => ({ label: value, value }))

export function platformOptions(settings: PlatformSettings | undefined) {
    return {
        regionOptions: toOptions(settings?.regions ?? []),
        neutralizationOptions: toOptions(Object.values(settings?.neutralizationByRegion ?? {}).flat()),
        languageOptions: toOptions(settings?.languages ?? []),
    }
}

const NEUTRALIZATION_LABELS = new Map([
    ["REVERSION_AND_MOMENTUM", "Rev+Mom"],
    ["SLOW_AND_FAST", "Slow+Fast"],
    ["STATISTICAL", "Stat"],
    ["SUBINDUSTRY", "Subind"],
    ["CROWDING", "Crowd"],
])

export function formatNeutralization(value: string) {
    return NEUTRALIZATION_LABELS.get(value) ?? (value || "—")
}
