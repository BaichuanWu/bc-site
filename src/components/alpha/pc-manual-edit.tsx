"use client"

import * as React from "react"
import { Pencil } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { apiClient } from "@/lib/api"

const PC_MIN = -1
const PC_MAX = 1

/** Parse a manual PC entry; null when it is not a finite number in [-1, 1]. */
export function parseManualPc(raw: string): number | null {
    const text = raw.trim()
    if (!text) return null
    const value = Number(text)
    return Number.isFinite(value) && value >= PC_MIN && value <= PC_MAX ? value : null
}

/** Manual PC entry; the backend stamps pcUpdateTime in the same write. */
export function PcManualEdit({
    alphaId,
    currentPc,
    onSaved,
}: {
    alphaId: string | number
    currentPc?: number | string | null
    onSaved: () => Promise<void> | void
}) {
    const [open, setOpen] = React.useState(false)
    const [draft, setDraft] = React.useState("")
    const [saving, setSaving] = React.useState(false)
    const parsed = parseManualPc(draft)

    const handleOpenChange = (next: boolean) => {
        if (next) setDraft(currentPc == null ? "" : String(Number(currentPc)))
        setOpen(next)
    }

    const save = async () => {
        if (parsed === null || saving) return
        setSaving(true)
        try {
            await apiClient.patch(`/quants/wqb/alpha/${alphaId}/pc`, { pc: parsed })
        } catch {
            toast.error("Failed to save PC")
            setSaving(false)
            return
        }
        setOpen(false)
        setSaving(false)
        toast.success("PC saved")
        try {
            await onSaved()
        } catch {
            toast.error("PC saved. Refresh the list to see the update.")
        }
    }

    return (
        <Popover open={open} onOpenChange={handleOpenChange}>
            <PopoverTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 opacity-0 group-hover/pc:opacity-100 transition-opacity"
                    title="Enter PC manually"
                    onClick={(e) => e.stopPropagation()}
                >
                    <Pencil className="h-3.5 w-3.5 text-muted-foreground hover:text-indigo-600 transition-colors" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-56 p-3" onClick={(e) => e.stopPropagation()}>
                <form
                    className="flex flex-col gap-2"
                    onSubmit={(e) => {
                        e.preventDefault()
                        void save()
                    }}
                >
                    <label className="text-xs font-medium" htmlFor={`pc-manual-${alphaId}`}>
                        Production Corr (PC)
                    </label>
                    <Input
                        id={`pc-manual-${alphaId}`}
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min={PC_MIN}
                        max={PC_MAX}
                        autoFocus
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        aria-invalid={draft.trim() !== "" && parsed === null}
                        className="h-8 font-mono text-sm"
                    />
                    {draft.trim() !== "" && parsed === null && (
                        <p className="text-[10px] text-destructive">Enter a number between -1 and 1</p>
                    )}
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" size="sm" disabled={parsed === null || saving}>
                            {saving ? "Saving…" : "Save"}
                        </Button>
                    </div>
                </form>
            </PopoverContent>
        </Popover>
    )
}
