"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import { ArrowDown, ArrowLeft, ArrowUp, ArrowUpDown, CheckSquare, Loader2, Play, BarChart3 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { PageShell } from "@/components/common/page-shell"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { WorkspaceLink } from "@/components/workspace/workspace-link"
import { apiClient } from "@/lib/api"
import { getJsonArray, getJsonObject } from "@/types/json"
import { useWorkspaceTabTitle } from "@/hooks/use-workspace-tab-title"
import { useTaskAction } from "@/hooks/use-task-action"
import { toast } from "sonner"
import {
    type WqbPnlProfile,
} from "@/lib/wqb-pnl-profile"
import { AnnualSharpes, RecentFlatPeriod } from "@/components/alpha/pnl-profile-cell"
import { PcEstimateRange } from "@/components/alpha/pc-estimate-range"
import { QuarterUnusedOperators } from "@/components/alpha/quarter-unused-operators"
import { DatafieldCountWithUnused } from "@/components/alpha/datafield-count-with-unused"
import { type AlphaSort, nextAlphaSort, sortAlphaRows } from "@/lib/wqb-alpha-sort"
import { AlphaDiagnoseCell, type AlphaDiagnostics } from "@/components/alpha/alpha-diagnose-cell"
import { AlphaActionMenu } from "@/components/alpha/alpha-action-menu"
import { getAlphaRowClassName } from "@/lib/wqb-alpha-color"

type Alpha = {
    id: string | number
    wqbAlphaId: string
    wqbUrl?: string
    expression: string
    sharpe: number
    fitness: number
    margin: number
    turnover: number
    pc: number
    sc?: number
    pcEstimateLower?: number | null
    pcEstimateUpper?: number | null
    raBlockCount?: number
    ppaBlockCount?: number
    operatorCount?: number
    distinctOp?: number | null
    quarterUnusedOperators?: string[] | null
    quarterUnusedDatafields?: string[] | null
    datafieldCount?: number | null
    diagnostics: AlphaDiagnostics
    pnlProfile?: WqbPnlProfile
    parentId?: string | number
    ancestorId?: string | number
    description?: string
    region?: string
    universe?: string
    delay?: number
    wqbTypName?: string
    isPnlValid?: boolean
    state: number
    settings?: { simulationMode?: string }
    wqbData?: { color?: string | null } | null
}

function sortRelatedAlphas(alphas: Alpha[], ancestorId: string | number | null) {
    return [...alphas].sort((left, right) => {
        if (ancestorId !== null) {
            const leftIsAncestor = String(left.id) === String(ancestorId)
            const rightIsAncestor = String(right.id) === String(ancestorId)
            if (leftIsAncestor !== rightIsAncestor) return leftIsAncestor ? -1 : 1
        }

        return (
            (Number(right.state) || 0) - (Number(left.state) || 0)
            || (Number(left.raBlockCount) || 0) - (Number(right.raBlockCount) || 0)
            || (Number(left.ppaBlockCount) || 0) - (Number(right.ppaBlockCount) || 0)
            || (Number(right.fitness) || 0) - (Number(left.fitness) || 0)
            || (Number(left.id) || 0) - (Number(right.id) || 0)
        )
    })
}

const getStateName = (state: number) => {
    switch (state) {
        case 0: return "Initialized"
        case 5: return "Simulating"
        case 8: return "Failed"
        case 10: return "Simulated"
        case 20: return "Submitted"
        case 40: return "Active"
        default: return `Unknown (${state})`
    }
}

const getStateVariant = (state: number) => {
    if (state === 0) return "outline"
    if (state === 5) return "secondary"
    if (state === 8) return "destructive"
    return "default"
}

const getStateClassName = (state: number) => {
    if (state === 5) return "bg-yellow-500 hover:bg-yellow-600 text-white"
    if (state === 10) return "bg-blue-500 hover:bg-blue-600"
    if (state === 20) return "bg-green-500 hover:bg-green-600"
    return undefined
}

const getStateBadge = (state: number, isPnlValid?: boolean) => {
    if (isPnlValid === false) {
        return <Badge variant="destructive">{getStateName(state)}</Badge>
    }

    return <Badge variant={getStateVariant(state)} className={getStateClassName(state)}>{getStateName(state)}</Badge>
}

type SortKey =
    | "id" | "sharpe" | "fitness" | "turnover" | "margin" | "operatorCount" | "distinctOp"
    | "datafieldCount" | "raBlockCount" | "ppaBlockCount" | "sc" | "pc" | "state"

function SortableHead({ label, sortKey, sort, onSort, className }: {
    label: string
    sortKey: SortKey
    sort: AlphaSort<SortKey>
    onSort: (key: SortKey) => void
    className?: string
}) {
    const direction = sort?.key === sortKey ? sort.direction : null
    const Icon = direction === "asc" ? ArrowUp : direction === "desc" ? ArrowDown : ArrowUpDown
    const ariaSort = direction === "asc" ? "ascending" : direction === "desc" ? "descending" : "none"
    return (
        <TableHead className={className} aria-sort={ariaSort}>
            <button
                type="button"
                onClick={() => onSort(sortKey)}
                className={`inline-flex items-center gap-1 hover:text-foreground ${direction ? "text-foreground" : ""}`}
                title="Sort: descending → ascending → default"
            >
                {label}
                <Icon className={`h-3 w-3 ${direction ? "" : "opacity-40"}`} />
            </button>
        </TableHead>
    )
}

export default function AlphaAnalysisPage() {
    return (
        <React.Suspense fallback={<div className="flex h-[400px] items-center justify-center pt-20"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}>
            <AnalysisContent />
        </React.Suspense>
    )
}

function AnalysisContent() {
    const { runNamedTask, isLoading: isTaskLoading } = useTaskAction()
    const searchParams = useSearchParams()
    const rawIds = searchParams.getAll("ids")
    const rawIdsKey = rawIds.join(",")
    const lineageOf = searchParams.get("lineageOf")

    // Handle both ?ids=1&ids=2 and ?ids=1,2
    const ids = React.useMemo(() => {
        const flattened = rawIdsKey.split(",")
        return Array.from(new Set(flattened)).filter(id => id && !isNaN(Number(id)))
    }, [rawIdsKey])
    const idNumbers = React.useMemo(() => ids.map(Number), [ids])

    const [alphas, setAlphas] = React.useState<Alpha[]>([])
    const [isLoading, setIsLoading] = React.useState(true)
    const [ancestorId, setAncestorId] = React.useState<string | number | null>(null)
    const [selectedAlphaIds, setSelectedAlphaIds] = React.useState<Array<string | number>>([])
    const [refreshKey, setRefreshKey] = React.useState(0)
    const [sort, setSort] = React.useState<AlphaSort<SortKey>>(null)
    const handleSort = React.useCallback((key: SortKey) => setSort((current) => nextAlphaSort(current, key)), [])
    const pinnedId = ancestorId ?? (alphas[0] && !alphas[0].ancestorId ? alphas[0].id : null)
    const displayedAlphas = React.useMemo(() => sortAlphaRows(alphas, sort, pinnedId), [alphas, sort, pinnedId])
    const selectedAlphaIdSet = React.useMemo(
        () => new Set(selectedAlphaIds.map((id) => String(id))),
        [selectedAlphaIds],
    )
    const untestedAlphaIds = React.useMemo(
        () => alphas.filter((alpha) => Number(alpha.state) < 10).map((alpha) => alpha.id),
        [alphas],
    )
    const toggleAlphaSelection = React.useCallback((alphaId: string | number) => {
        setSelectedAlphaIds((current) => {
            const key = String(alphaId)
            if (current.some((id) => String(id) === key)) {
                return current.filter((id) => String(id) !== key)
            }
            return [...current, alphaId]
        })
    }, [])
    const selectUntestedAlphas = React.useCallback(() => {
        setSelectedAlphaIds(untestedAlphaIds)
    }, [untestedAlphaIds])
    const simulateAlphaIds = React.useCallback(async (alphaIds: Array<string | number>) => {
        if (alphaIds.length === 0) {
            toast.info("No alpha selected for simulation.")
            return
        }
        await runNamedTask(
            "alpha_simulate",
            { kwargs: { alphaIds } },
            {
                fallbackSuccessMessage: "Alpha simulation started",
                errorMessage: "Failed to start alpha simulation",
                onTaskCompleted: async () => {
                    setRefreshKey((value) => value + 1)
                },
            },
        )
    }, [runNamedTask])
    useWorkspaceTabTitle(
        "/dashboard/wqb/alpha/analysis",
        lineageOf ? "Related WQB Alphas" : ids.length > 0 ? `WQB Alpha Analysis (${ids.length})` : "WQB Alpha Analysis",
        { cachedSearch: searchParams.toString() },
    )

    React.useEffect(() => {
        async function fetchAlphas() {
            if (!lineageOf && idNumbers.length === 0) {
                setIsLoading(false)
                return
            }

            try {
                setIsLoading(true)

                const res = lineageOf
                    ? await apiClient.get(`/quants/wqb/alpha/${lineageOf}/lineage`, {
                        params: { includeOperatorUsage: "true", includeDatafieldUsage: "true" }
                    })
                    : await apiClient.get(`/quants/wqb/alpha`, {
                        params: { query: JSON.stringify({ id: { in_: idNumbers } }), includeOperatorUsage: "true", includeDatafieldUsage: "true" }
                    })

                const responseObject = getJsonObject(res)
                const fetchedAlphas = (getJsonArray(responseObject?.items) ?? []) as Alpha[]
                const resolvedAncestorId =
                    typeof responseObject?.ancestorId === "string" || typeof responseObject?.ancestorId === "number"
                        ? responseObject.ancestorId
                        : null
                const sortedAlphas = sortRelatedAlphas(fetchedAlphas || [], resolvedAncestorId)
                setAlphas(sortedAlphas)
                setAncestorId(resolvedAncestorId)

            } catch (error) {
                console.error("Failed to fetch alphas for analysis", error)
            } finally {
                setIsLoading(false)
            }
        }

        fetchAlphas()
    }, [idNumbers, lineageOf, refreshKey])

    if (isLoading && alphas.length === 0) {
        return (
            <div className="flex h-[400px] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        )
    }

    if (alphas.length === 0) {
        return (
            <PageShell>
                <div className="pt-20 text-center">
                    <h3 className="text-xl font-bold">No Alphas Found</h3>
                    <p className="mt-2 text-muted-foreground">
                        {lineageOf ? `Could not retrieve related alphas for #${lineageOf}.` : `Could not retrieve data for IDs: ${ids.join(", ")}`}
                    </p>
                    <Button asChild className="mt-6" variant="outline">
                        <WorkspaceLink href="/dashboard/wqb/alpha">
                            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Search Table
                        </WorkspaceLink>
                    </Button>
                </div>
            </PageShell>
        )
    }

    return (
        <PageShell contentClassName="space-y-6 pb-12 transition-colors duration-300">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button asChild variant="ghost" size="icon" className="rounded-full">
                        <WorkspaceLink href="/dashboard/wqb/alpha">
                            <ArrowLeft className="h-5 w-5" />
                        </WorkspaceLink>
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent dark:from-blue-400 dark:to-indigo-400">
                            {lineageOf ? "Related WQB Alphas" : "WQB Alpha Intelligence Analysis"}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {lineageOf
                                ? `Ancestor family with ${alphas.length} related alpha${alphas.length === 1 ? "" : "s"}.`
                                : `Deep performance comparison of ${alphas.length} selected variants.`}
                        </p>
                    </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button variant="outline" onClick={selectUntestedAlphas} disabled={untestedAlphaIds.length === 0}>
                        <CheckSquare className="mr-2 h-4 w-4" /> Select Untested
                    </Button>
                    <Button variant="outline" onClick={() => void simulateAlphaIds(selectedAlphaIds)} disabled={isTaskLoading || selectedAlphaIds.length === 0}>
                        <Play className="mr-2 h-4 w-4" /> Simulate Selected
                    </Button>
                    <Button onClick={() => void simulateAlphaIds(untestedAlphaIds)} disabled={isTaskLoading || untestedAlphaIds.length === 0}>
                        <Play className="mr-2 h-4 w-4" /> Simulate Untested
                    </Button>
                </div>
            </div>

            <Card className="min-w-0 max-w-full border-none shadow-xl bg-white/50 dark:bg-slate-900/50 backdrop-blur-md">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <BarChart3 className="h-5 w-5 text-blue-500" />
                        Related Alpha Entries
                    </CardTitle>
                    <CardDescription>{lineageOf ? "Ancestor alpha is pinned as the first row. Click a column header to sort." : "Selected alpha entries. Click a column header to sort."}</CardDescription>
                </CardHeader>
                <CardContent className="min-w-0 max-w-full p-0">
                    <Table className="min-w-[2720px]">
                        <TableHeader>
                            <TableRow className="bg-slate-50/50 dark:bg-slate-800/50">
                                <TableHead className="w-[52px]"></TableHead>
                                <TableHead className="w-[96px]">Role</TableHead>
                                <SortableHead label="ID" sortKey="id" sort={sort} onSort={handleSort} className="w-[80px]" />
                                <TableHead className="w-[120px]">WQB ID</TableHead>
                                <TableHead className="w-[300px]">Expression</TableHead>
                                <TableHead className="w-[280px]">Description</TableHead>
                                <TableHead className="w-[80px] text-center">Region</TableHead>
                                <TableHead className="w-[100px]">Universe</TableHead>
                                <TableHead className="w-[70px] text-center">Delay</TableHead>
                                <SortableHead label="Sharpe" sortKey="sharpe" sort={sort} onSort={handleSort} className="text-right" />
                                <SortableHead label="Fitness" sortKey="fitness" sort={sort} onSort={handleSort} className="text-right" />
                                <SortableHead label="Turn" sortKey="turnover" sort={sort} onSort={handleSort} className="text-right" />
                                <SortableHead label="Margin" sortKey="margin" sort={sort} onSort={handleSort} className="text-right" />
                                <SortableHead label="Ops" sortKey="operatorCount" sort={sort} onSort={handleSort} className="text-right" />
                                <SortableHead label="Distinct Ops" sortKey="distinctOp" sort={sort} onSort={handleSort} className="w-[112px] text-right" />
                                <TableHead className="w-[210px]">Unused ops · this quarter</TableHead>
                                <SortableHead label="Datafield Count" sortKey="datafieldCount" sort={sort} onSort={handleSort} className="w-[140px] text-right" />
                                <SortableHead label="RA Count" sortKey="raBlockCount" sort={sort} onSort={handleSort} className="w-[96px] text-right" />
                                <SortableHead label="PPA Count" sortKey="ppaBlockCount" sort={sort} onSort={handleSort} className="w-[96px] text-right" />
                                <TableHead className="w-[180px]">Diagnose</TableHead>
                                <TableHead className="w-[142px] text-right">Recent Flat</TableHead>
                                <TableHead className="w-[150px]">Annual Sharpe</TableHead>
                                <SortableHead label="SC" sortKey="sc" sort={sort} onSort={handleSort} className="text-right" />
                                <TableHead className="text-right">PC Est.</TableHead>
                                <SortableHead label="PC" sortKey="pc" sort={sort} onSort={handleSort} className="text-right" />
                                <TableHead className="w-[110px]">Type</TableHead>
                                <SortableHead label="State" sortKey="state" sort={sort} onSort={handleSort} className="w-[120px]" />
                                <TableHead className="w-[80px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {displayedAlphas.map((alpha) => {
                                const isAncestor = pinnedId !== null && String(alpha.id) === String(pinnedId)
                                const isQuick = alpha.settings?.simulationMode === "QUICK"

                                return (
                                    <TableRow
                                        key={alpha.id}
                                        className={getAlphaRowClassName(alpha.wqbData?.color) ?? "hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors"}
                                    >
                                        <TableCell>
                                            <Checkbox
                                                checked={selectedAlphaIdSet.has(String(alpha.id))}
                                                onCheckedChange={() => toggleAlphaSelection(alpha.id)}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={isAncestor ? "default" : "outline"}>
                                                {isAncestor ? "Ancestor" : "Related"}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="font-mono text-sm">#{alpha.id}</TableCell>
                                        <TableCell className="font-mono text-xs font-semibold">
                                            {alpha.wqbUrl ? (
                                                <a
                                                    href={alpha.wqbUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className={isQuick
                                                        ? "text-yellow-600 hover:text-yellow-700 hover:underline dark:text-yellow-400 dark:hover:text-yellow-300"
                                                        : "text-blue-500 hover:text-blue-600 hover:underline dark:text-blue-400 dark:hover:text-blue-300"}
                                                    title={isQuick ? "QUICK backtest" : undefined}
                                                    onClick={(event) => event.stopPropagation()}
                                                >
                                                    {alpha.wqbAlphaId || "-"}
                                                </a>
                                            ) : (
                                                <span className={isQuick ? "text-yellow-600 dark:text-yellow-400" : undefined} title={isQuick ? "QUICK backtest" : undefined}>
                                                    {alpha.wqbAlphaId || "-"}
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell className="max-w-[300px] truncate font-mono text-[10px] sm:text-xs">{alpha.expression}</TableCell>
                                        <TableCell className="max-w-[280px] truncate text-xs text-muted-foreground">{alpha.description || "-"}</TableCell>
                                        <TableCell className="text-center font-bold text-blue-500/80">{alpha.region || "-"}</TableCell>
                                        <TableCell className="max-w-[100px] truncate">{alpha.universe || "-"}</TableCell>
                                        <TableCell className="text-center">{alpha.delay ?? "-"}</TableCell>
                                        <TableCell className="text-right font-mono text-sm">{(Number(alpha.sharpe) || 0).toFixed(2)}</TableCell>
                                        <TableCell className="text-right font-mono text-sm">{(Number(alpha.fitness) || 0).toFixed(2)}</TableCell>
                                        <TableCell className="text-right font-mono text-sm">{(Number(alpha.turnover) || 0).toFixed(4)}</TableCell>
                                        <TableCell className="text-right font-mono text-sm">{(Number(alpha.margin) * 10000 || 0).toFixed(2)}</TableCell>
                                        <TableCell className="text-right font-mono text-sm">{Number(alpha.operatorCount) || 0}</TableCell>
                                        <TableCell className="text-right font-mono text-sm" title="Distinct operations parsed from the expression, including arithmetic and negation; Python is 0">{alpha.distinctOp ?? "-"}</TableCell>
                                        <TableCell><QuarterUnusedOperators names={alpha.quarterUnusedOperators} /></TableCell>
                                        <TableCell className="text-right text-sm"><DatafieldCountWithUnused count={alpha.datafieldCount} unused={alpha.quarterUnusedDatafields} /></TableCell>
                                        <TableCell className="text-right font-mono text-sm">{alpha.raBlockCount ?? "-"}</TableCell>
                                        <TableCell className="text-right font-mono text-sm">{alpha.ppaBlockCount ?? "-"}</TableCell>
                                        <TableCell>
                                            <AlphaDiagnoseCell alphaId={alpha.id} wqbAlphaId={alpha.wqbAlphaId} diagnostics={alpha.diagnostics} />
                                        </TableCell>
                                        <TableCell className="text-right"><RecentFlatPeriod profile={alpha.pnlProfile} /></TableCell>
                                        <TableCell><AnnualSharpes profile={alpha.pnlProfile} /></TableCell>
                                        <TableCell className="text-right font-mono text-sm">{(Number(alpha.sc) || 0).toFixed(4)}</TableCell>
                                        <TableCell className="text-right font-mono text-sm"><PcEstimateRange lower={alpha.pcEstimateLower} upper={alpha.pcEstimateUpper} /></TableCell>
                                        <TableCell className="text-right font-mono text-sm">{(Number(alpha.pc) || 0).toFixed(4)}</TableCell>
                                        <TableCell><Badge variant="outline">{alpha.wqbTypName || "Regular (0)"}</Badge></TableCell>
                                        <TableCell>{getStateBadge(alpha.state, alpha.isPnlValid)}</TableCell>
                                        <TableCell><AlphaActionMenu
                                            alpha={alpha}
                                            onColorChange={(color) => setAlphas((current) => current.map((item) =>
                                                String(item.id) === String(alpha.id)
                                                    ? { ...item, wqbData: { ...item.wqbData, color } }
                                                    : item
                                            ))}
                                            onSuccess={() => setRefreshKey((value) => value + 1)}
                                        /></TableCell>
                                    </TableRow>
                                )
                            })}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

        </PageShell>
    )
}
