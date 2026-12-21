"use client"

import * as React from "react"
import { FileText, MoreHorizontal, Play, Send, Edit, Search, TreePine, Palette, Loader2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
    DropdownMenuPortal,
    DropdownMenuSub,
    DropdownMenuSubTrigger,
    DropdownMenuSubContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { apiClient } from "@/lib/api"
import { useWorkspaceNavigate } from "@/hooks/use-workspace-navigate"
import { useCrudListRefresh } from "@/hooks/use-crud"
import { ALPHA_COLORS } from "@/lib/wqb-alpha-color"
import { cn } from "@/lib/utils"

type Alpha = {
    id: string | number
    wqbAlphaId: string
    expression: string
    description?: string
    state: number
    settings?: { simulationMode?: string }
    wqbData?: { color?: string | null } | null
    parentId?: string | number
    ancestorId?: string | number
}

interface AlphaActionMenuProps {
    alpha: Alpha
    onSuccess?: () => void | Promise<void>
    onColorChange?: (color: string | null) => void | Promise<void>
}

import { useTaskAction } from "@/hooks/use-task-action"

export function AlphaActionMenu({ alpha, onSuccess, onColorChange }: AlphaActionMenuProps) {
    const navigate = useWorkspaceNavigate()
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false)
    const [editedExpression, setEditedExpression] = React.useState(alpha.expression)
    const { runTask, runNamedTask, isLoading } = useTaskAction()
    const [isColorSaving, setIsColorSaving] = React.useState(false)
    const refreshAlphaLists = useCrudListRefresh("/quants/wqb/alpha")
    const color = alpha.wqbData?.color || ""
    const selectedColor = ALPHA_COLORS.find((option) => option.value === color)

    const saveColor = async (nextColor: string | null) => {
        if (isColorSaving || nextColor === (color || null)) return
        setIsColorSaving(true)
        try {
            await apiClient.patch(`/quants/wqb/alpha/${alpha.id}/color`, { color: nextColor })
        } catch {
            toast.error("Failed to sync color to WQB")
            setIsColorSaving(false)
            return
        }
        try {
            await onColorChange?.(nextColor)
            toast.success("Color synced to WQB")
            await refreshAlphaLists()
            await onSuccess?.()
        } catch {
            toast.error("Color saved. Refresh the list to see the update.")
        } finally {
            setIsColorSaving(false)
        }
    }

    const handleAction = async (
        action: string,
        taskName: string,
        kwargs: Record<string, unknown>,
        options?: {
            onTaskCompleted?: () => void | Promise<void>
        },
    ) => {
        const handleTaskCompleted = options?.onTaskCompleted ?? onSuccess

        await runNamedTask(
            taskName,
            { kwargs },
            {
                fallbackSuccessMessage: `${action} task created`,
                errorMessage: `Failed to ${action.toLowerCase()}`,
                onTaskCompleted: handleTaskCompleted
            }
        )
    }

    const handleEditAndSimulate = async () => {
        await runTask(
            async () => {
                await apiClient.put(`/quants/wqb/alpha`, {
                    id: alpha.id,
                    expression: editedExpression,
                    state: 1
                })
                return await apiClient.post(`/sys/tasks/run/alpha_simulate`, {
                    kwargs: { alphaIds: [alpha.id] }
                })
            },
            {
                fallbackSuccessMessage: "Alpha updated and simulation started",
                errorMessage: "Failed to update and simulate",
                onSuccess: () => {
                    setIsEditDialogOpen(false)
                    onSuccess?.()
                },
                onTaskCompleted: onSuccess,
            }
        )
    }

    // State conditions (assuming state 10 is Simulated, 20+ is Submitted/Active)
    const isSimulated = alpha.state >= 10
    const isSubmitted = alpha.state >= 20
    const isPending = alpha.state === 5
    const canUpgradeQuick = alpha.state === 10
        && Boolean(alpha.wqbAlphaId)
        && alpha.settings?.simulationMode === "QUICK"

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className={cn("h-8 w-8 p-0", selectedColor?.className)} disabled={isLoading || isPending || isColorSaving}>
                        <span className="sr-only">Open menu (Color: {selectedColor?.label ?? (color || "None")})</span>
                        {isColorSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[200px]">
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>

                    <DropdownMenuSub>
                        <DropdownMenuSubTrigger disabled={!alpha.wqbAlphaId || isColorSaving}>
                            <Palette className="mr-2 h-4 w-4" /> Color
                            <span className={cn("ml-auto rounded px-1.5 text-xs", selectedColor?.className)}>{selectedColor?.label ?? (color || "None")}</span>
                        </DropdownMenuSubTrigger>
                        <DropdownMenuPortal>
                            <DropdownMenuSubContent>
                                <DropdownMenuRadioGroup value={color} onValueChange={(value) => void saveColor(value)}>
                                    {ALPHA_COLORS.map((option) => (
                                        <DropdownMenuRadioItem key={option.value} value={option.value} disabled={isColorSaving}>
                                            <span className={cn("rounded px-2 py-0.5 text-xs", option.className)}>{option.label}</span>
                                        </DropdownMenuRadioItem>
                                    ))}
                                </DropdownMenuRadioGroup>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem disabled={isColorSaving || !color} onClick={() => void saveColor(null)}>Clear color</DropdownMenuItem>
                            </DropdownMenuSubContent>
                        </DropdownMenuPortal>
                    </DropdownMenuSub>

                    <DropdownMenuSeparator />

                    <DropdownMenuItem onClick={() => handleAction("Simulate", "alpha_simulate", { alphaIds: [alpha.id] })}>
                        <Play className="mr-2 h-4 w-4" /> Simulate
                    </DropdownMenuItem>

                    {canUpgradeQuick && (
                        <DropdownMenuItem onClick={() => handleAction(
                            "Upgrade to FULL", "alpha_simulate",
                            { alphaIds: [alpha.id], simulationMode: "FULL" },
                        )}>
                            <Play className="mr-2 h-4 w-4" /> Upgrade to FULL
                        </DropdownMenuItem>
                    )}

                    <DropdownMenuItem onClick={() => setIsEditDialogOpen(true)}>
                        <Edit className="mr-2 h-4 w-4" /> Edit & Simulate
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />

                    {isSimulated && (
                        <DropdownMenuItem
                            onClick={() => handleAction(
                                "Generate Description",
                                "generate_alpha_description_task",
                                { alphaId: alpha.id },
                            )}
                        >
                            <FileText className="mr-2 h-4 w-4" /> Generate Description
                        </DropdownMenuItem>
                    )}

                    {isSimulated && (
                        <DropdownMenuItem
                            onClick={async () => {
                                await runNamedTask(
                                    "update_alpha_pc_task",
                                    { kwargs: { query: { id: alpha.id } } },
                                    {
                                        fallbackSuccessMessage: "Query PC task created",
                                        errorMessage: "Failed to query pc",
                                        onTaskCompleted: async () => {
                                            await onSuccess?.()
                                        },
                                    }
                                )
                            }}
                        >
                            <Search className="mr-2 h-4 w-4" /> Query PC
                        </DropdownMenuItem>
                    )}

                    {isSimulated && (
                        <DropdownMenuItem
                            onClick={async () => {
                                await runNamedTask(
                                    "update_alpha_sc_task",
                                    { kwargs: { query: { id: alpha.id } } },
                                    {
                                        fallbackSuccessMessage: "Query SC task created",
                                        errorMessage: "Failed to query sc",
                                        onTaskCompleted: async () => {
                                            await onSuccess?.()
                                        },
                                    }
                                )
                            }}
                        >
                            <Search className="mr-2 h-4 w-4" /> Query SC
                        </DropdownMenuItem>
                    )}

                    {!isSubmitted && isSimulated && (
                        <DropdownMenuItem
                            onClick={() => handleAction(
                                "Submit",
                                "submit_alpha_task",
                                { alphaId: alpha.id },
                                {
                                    onTaskCompleted: async () => {
                                        await onSuccess?.()
                                    },
                                },
                            )}
                        >
                            <Send className="mr-2 h-4 w-4" /> Submit to WQB
                        </DropdownMenuItem>
                    )}

                    <DropdownMenuSeparator />

                    <DropdownMenuItem onClick={() => {
                        const params = new URLSearchParams()
                        if (alpha.id) params.set("lineageOf", String(alpha.id))
                        navigate("/dashboard/wqb/alpha/analysis", params.toString())
                    }}>
                        <TreePine className="mr-2 h-4 w-4" /> Related Alphas
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                <DialogContent className="sm:max-w-[625px]">
                    <DialogHeader>
                        <DialogTitle>Edit & Simulate Alpha</DialogTitle>
                        <DialogDescription>
                            Modify the expression below and trigger a new simulation.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <Textarea
                            value={editedExpression}
                            onChange={(e) => setEditedExpression(e.target.value)}
                            className="min-h-[200px] font-mono text-xs"
                            placeholder="Enter alpha expression..."
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleEditAndSimulate} disabled={isLoading}>
                            {isLoading && <Play className="mr-2 h-4 w-4 animate-spin" />}
                            Update & Simulate
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}
