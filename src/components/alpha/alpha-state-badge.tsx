"use client"

import * as React from "react"
import { Badge } from "@/components/ui/badge"
import { useMeta } from "@/hooks/use-meta"

// State names come from bc-wqb through GET /meta; this file only owns colours.
const ALPHA_META_MODEL = "QuantsWqbAlpha"
const ALPHA_STATE_MAPPING = "STATE_NAME_MAPPING"

const getStateVariant = (state: number) => {
    if (state === 0) return "outline"
    if (state === 5 || state === 50) return "secondary"
    if (state === 8) return "destructive"
    return "default"
}

const getStateClassName = (state: number) => {
    if (state === 5) return "bg-yellow-500 hover:bg-yellow-600 text-white"
    if (state === 10) return "bg-blue-500 hover:bg-blue-600"
    if (state === 20) return "bg-green-500 hover:bg-green-600"
    return undefined
}

export function useAlphaStateOptions() {
    const { getOptions } = useMeta()
    return React.useMemo(
        () => getOptions(ALPHA_META_MODEL, ALPHA_STATE_MAPPING).map((option) => ({
            label: `${option.label} (${option.value})`,
            value: option.value,
        })),
        [getOptions],
    )
}

export function AlphaStateBadge({ state, isPnlValid }: { state: number, isPnlValid?: boolean }) {
    const { getLabel } = useMeta()
    const name = getLabel(ALPHA_META_MODEL, ALPHA_STATE_MAPPING, state)
    if (isPnlValid === false) {
        return <Badge variant="destructive">{name}</Badge>
    }

    return <Badge variant={getStateVariant(state)} className={getStateClassName(state)}>{name}</Badge>
}
