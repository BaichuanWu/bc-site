"use client"

import * as React from "react"
import { Badge } from "@/components/ui/badge"
import { useAlphaMeta } from "@/hooks/use-meta"
import { alphaStateTone, type AlphaStateTone } from "@/lib/wqb-alpha-meta"

// State names and values come from bc-wqb through GET /meta; this file only owns colours.
const TONE_STYLES: Record<AlphaStateTone, { variant: React.ComponentProps<typeof Badge>["variant"]; className?: string }> = {
    initial: { variant: "outline" },
    running: { variant: "secondary", className: "bg-yellow-500 hover:bg-yellow-600 text-white" },
    failed: { variant: "destructive" },
    simulated: { variant: "default", className: "bg-blue-500 hover:bg-blue-600" },
    submitted: { variant: "default", className: "bg-green-500 hover:bg-green-600" },
    inactive: { variant: "secondary" },
    other: { variant: "default" },
}

export function AlphaStateBadge({ state, isPnlValid }: { state: number, isPnlValid?: boolean }) {
    const meta = useAlphaMeta()
    const name = meta?.STATE_NAME_MAPPING[state] ?? String(state)
    if (isPnlValid === false) {
        return <Badge variant="destructive">{name}</Badge>
    }

    return <Badge {...TONE_STYLES[alphaStateTone(state, meta)]}>{name}</Badge>
}
