"use client"

import * as React from "react"
import { Calculator, LineChart, RefreshCcw } from "lucide-react"
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { Button } from "@/components/ui/button"
import { apiClient } from "@/lib/api"
import { WorkspaceLink } from "@/components/workspace/workspace-link"
import { CrudLayout } from "@/components/common/crud-layout"
import { type Column } from "@/components/common/data-table"
import { normalizeCrudListResponse } from "@/lib/crud-response"
import { formatDateTime } from "@/lib/date-utils"
import { Badge } from "@/components/ui/badge"
import { resolveInitialFilterState, type SearchFilterItem } from "@/components/common/query-filters"
import { AlphaActionMenu } from "@/components/alpha/alpha-action-menu"
import { ALPHA_COLOR_OPTIONS, getAlphaRowClassName } from "@/lib/wqb-alpha-color"
import { AlphaDiagnoseCell, type AlphaDiagnostics } from "@/components/alpha/alpha-diagnose-cell"
import { useWorkspaceTabTitle } from "@/hooks/use-workspace-tab-title"
import { useTaskAction } from "@/hooks/use-task-action"
import { useCrudListRefresh } from "@/hooks/use-crud"
import { useSWRConfig } from "swr"
import {
    type WqbPnlProfile,
} from "@/lib/wqb-pnl-profile"
import { AnnualSharpes, RecentFlatPeriod } from "@/components/alpha/pnl-profile-cell"
import { PcEstimateRange } from "@/components/alpha/pc-estimate-range"
import { PcManualEdit } from "@/components/alpha/pc-manual-edit"
import { QuarterUnusedOperators } from "@/components/alpha/quarter-unused-operators"
import { DatafieldCountWithUnused } from "@/components/alpha/datafield-count-with-unused"
import { formatNeutralization, WQB_REGION_OPTIONS } from "@/lib/wqb-platform"
import { formatAlphaSettingsSummary, formatOpsPair } from "@/lib/wqb-alpha-display"
import { AlphaClassificationBadges } from "@/components/alpha/alpha-classification-badges"
import { normalizeAlphaFilters, SA_OWNERSHIP_FILTER, scopeAlphaBatchQuery } from "@/lib/wqb-alpha-filters"

const alphaListParams = { includeCategoryActivity: "true", includeOperatorUsage: "true", includeDatafieldUsage: "true" }

type Alpha = {
    quarterUnusedOperators?: string[] | null
    quarterUnusedDatafields?: string[] | null
    categoryActivity?: {
        categories: { id: string, name: string, quarterCount: number | null }[]
        missingFields: string[]
    }
    id: string | number
    wqbAlphaId: string
    wqbUrl?: string
    expression: string
    description?: string
    sharpe: number
    fitness: number
    margin: number
    turnover: number
    datafieldCount?: number | null
    distinctOp?: number | null
    wqbTypName: string
    state: number
    operatorCount?: number | null
    settings?: { simulationMode?: string, neutralization?: string | null }
    wqbData?: { color?: string | null, classifications?: unknown } | null
    isPnlValid?: boolean
    sc: number
    pc: number
    pcEstimateLower?: number | null
    pcEstimateUpper?: number | null
    pcUpdateTime?: string
    raBlockCount: number
    ppaBlockCount: number
    diagnostics: AlphaDiagnostics
    pnlProfile?: WqbPnlProfile
    region: string
    universe: string
    delay: number
    parentId?: string | number
    ancestorId?: string | number
}

type AlphaListResponse = {
    items?: Alpha[]
    total?: number
    [key: string]: unknown
}

const getStateBadge = (state: number, isPnlValid?: boolean) => {
    if (isPnlValid === false) {
        return <Badge variant="destructive">{getStateName(state)}</Badge>
    }

    return <Badge variant={getStateVariant(state)} className={getStateClassName(state)}>{getStateName(state)}</Badge>
}

const getStateName = (state: number) => {
    switch (state) {
        case 0: return "Initialized"
        case 5: return "Simulating"
        case 8: return "Failed"
        case 10: return "Simulated"
        case 20: return "Cancelled"
        case 40: return "Active"
        case 50: return "Decommissioned"
        default: return `Unknown (${state})`
    }
}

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

export default function AlphaPage() {
    const [currentFilters, setCurrentFilters] = React.useState<Record<string, unknown>>(() => {
        const initial = resolveInitialFilterState("alpha-page-filters")
        const profileFilters = { ...initial }
        delete profileFilters.trendScore
        delete profileFilters.intergrityScore
        return scopeAlphaBatchQuery(normalizeAlphaFilters(profileFilters))
    })
    useWorkspaceTabTitle("/dashboard/wqb/alpha", "WQB Alphas")
    const { runNamedTask } = useTaskAction()
    const { mutate } = useSWRConfig()
    const hasActiveQuery = React.useMemo(
        () => Object.keys(currentFilters).length > 0,
        [currentFilters]
    )

    const refreshAlphaList = useCrudListRefresh("/quants/wqb/alpha")

    const updateCachedAlpha = React.useCallback(async (
        alphaId: string | number,
        update: (current: Alpha) => Alpha,
    ) => {
        await mutate(
            (key: unknown) =>
                typeof key === "string" && key.startsWith("/quants/wqb/alpha?"),
            (current: AlphaListResponse | undefined) => {
                if (!current || !Array.isArray(current.items)) return current

                let changed = false
                const nextItems = current.items.map((alpha) => {
                    if (String(alpha.id) !== String(alphaId)) return alpha

                    changed = true
                    return update(alpha)
                })

                if (!changed) return current
                return {
                    ...current,
                    items: nextItems,
                }
            },
            { revalidate: false }
        )
    }, [mutate])

    const refreshAlphaRow = React.useCallback(async (alphaId: string | number) => {
        const response = await apiClient.get("/quants/wqb/alpha", {
            params: {
                ...alphaListParams,
                query: JSON.stringify({ id: alphaId }),
                offset: 0,
                limit: 1,
            },
        })
        const [updatedAlpha] = normalizeCrudListResponse<Alpha>(response)
        if (updatedAlpha) {
            await updateCachedAlpha(alphaId, (current) => ({ ...current, ...updatedAlpha }))
        }
    }, [updateCachedAlpha])

    const handleBatchSimulate = async () => {
        await runNamedTask(
            "simulate_batch_task",
            { kwargs: { query: currentFilters } },
            {
                fallbackSuccessMessage: "Batch simulation started",
                errorMessage: "Failed to start batch simulation",
                onTaskCompleted: refreshAlphaList,
            }
        )
    }

    const handleBatchUpdatePc = async () => {
        await runNamedTask(
            "update_alpha_pc_task",
            { kwargs: { query: currentFilters } },
            {
                fallbackSuccessMessage: "PC update task started",
                errorMessage: "Failed to start PC update",
                onTaskCompleted: refreshAlphaList,
            }
        )
    }

    const handleBatchUpdateSc = async () => {
        await runNamedTask(
            "update_alpha_sc_task",
            { kwargs: { query: currentFilters } },
            {
                fallbackSuccessMessage: "SC update task started",
                errorMessage: "Failed to start SC update",
                onTaskCompleted: refreshAlphaList,
            }
        )
    }

    const handleBatchCalcPnl = async () => {
        await runNamedTask(
            "calc_pnl_score_by_query",
            { kwargs: { query: currentFilters } },
            {
                fallbackSuccessMessage: "PnL profile refresh started",
                errorMessage: "Failed to refresh PnL profiles",
                onTaskCompleted: refreshAlphaList,
            }
        )
    }

    const filterItems: SearchFilterItem[] = React.useMemo(() => [
        {
            key: "wqbTyp",
            label: "WQB Typ",
            type: "number",
            options: [
                { label: "Regular (0)", value: 0 },
                { label: "Super (10)", value: 10 }
            ]
        },
        {
            key: "state",
            label: "State",
            type: "number",
            options: [
                { label: "Initialized (0)", value: 0 },
                { label: "Simulating (5)", value: 5 },
                { label: "Failed (8)", value: 8 },
                { label: "Simulated (10)", value: 10 },
                { label: "Cancelled (20)", value: 20 },
                { label: "Active (40)", value: 40 },
                { label: "Decommissioned (50)", value: 50 },
            ]
        },
        SA_OWNERSHIP_FILTER,
        { key: "batchNo", label: "Batch No", type: "text" },
        { key: "sharpe", label: "Sharpe Constraints", type: "number" },
        { key: "fitness", label: "Fitness Score", type: "number" },
        { key: "margin", label: "Margin Filter", type: "number" },
        { key: "wqbAlphaId", label: "WQB ID", type: "text" },
        { key: "id", label: "ID", type: "number" },
        { key: "wqbData.color", label: "Color", type: "text", options: ALPHA_COLOR_OPTIONS },
        {
            key: "region",
            label: "Region",
            type: "text",
            options: WQB_REGION_OPTIONS,
        },
        { key: "operatorCount", label: "Operator Count", type: "number" },
        {
            key: "distinctOp",
            label: "Distinct Ops",
            type: "number",
            operators: ["eq", "neq", "gt", "ge", "lt", "le", "between", "in", "not_in"],
        },
        {
            key: "pnlProfile.status",
            label: "PnL Analysis",
            type: "text",
            options: [
                { label: "Analyzed", value: "ready" },
                { label: "Unavailable", value: "unavailable" },
            ],
        },
        { key: "pnlProfile.recentLongestFlatRun", label: "Recent Max Flat Obs.", type: "number" },
        { key: "pnlProfile.recentMinimumAnnualSharpe", label: "Min 3Y Annual Sharpe", type: "number" },
        { key: "sc", label: "Self Corr (SC)", type: "number" },
        { key: "pcEstimateLower", label: "PC Estimate Lower", type: "number" },
        { key: "pcEstimateUpper", label: "PC Estimate Upper", type: "number" },
        { key: "pc", label: "Production Corr (PC)", type: "number" },
        { key: "raBlockCount", label: "RA Block Count", type: "number" },
        { key: "ppaBlockCount", label: "PPA Block Count", type: "number" },
        {
            key: "settings.neutralization",
            label: "Neutralization",
            type: "text",
            options: [
                { label: "MARKET", value: "MARKET" },
                { label: "INDUSTRY", value: "INDUSTRY" },
                { label: "SECTOR", value: "SECTOR" },
                { label: "SUBINDUSTRY", value: "SUBINDUSTRY" },
                { label: "FAST", value: "FAST" },
            ]
        },
        {
            key: "settings.language",
            label: "Language",
            type: "text",
            options: [
                { label: "PYTHON", value: "PYTHON" },
                { label: "FASTEXPR", value: "FASTEXPR" },
            ]
        },
    ], [])

    const columns: Column<Alpha>[] = React.useMemo(() => [
        {
            key: "wqbAlphaId",
            title: "Alpha",
            width: 168,
            fixed: 'left',
            render: (val, item) => {
                const isQuick = item.settings?.simulationMode === "QUICK"
                const quickTitle = isQuick ? "QUICK backtest" : undefined
                return (
                    <div className="flex flex-col gap-0.5">
                        {item.wqbUrl ? (
                            <a
                                href={item.wqbUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={isQuick
                                    ? "font-semibold text-yellow-600 hover:text-yellow-700 hover:underline dark:text-yellow-400 dark:hover:text-yellow-300"
                                    : "font-semibold text-blue-500 hover:text-blue-600 hover:underline dark:text-blue-400 dark:hover:text-blue-300"}
                                title={quickTitle}
                            >
                                {val as string}
                            </a>
                        ) : (
                            <span className={isQuick ? "font-semibold text-yellow-600 dark:text-yellow-400" : "font-semibold"} title={quickTitle}>
                                {val as string}
                            </span>
                        )}
                        <div className="flex flex-wrap items-center gap-1">
                            <span className="text-[10px] text-slate-500" title="Internal ID">#{item.id}</span>
                            <AlphaClassificationBadges classifications={item.wqbData?.classifications} />
                        </div>
                    </div>
                )
            }
        },
        {
            key: "expression",
            title: "Expression",
            width: 300,
            truncate: true,
            className: "font-mono text-[10px] sm:text-xs",
        },
        {
            key: "categoryActivity",
            title: "Category · this quarter",
            width: 200,
            render: (_, { categoryActivity }) => {
                if (!categoryActivity || !(categoryActivity.categories.length || categoryActivity.missingFields.length)) {
                    return <span className="text-muted-foreground">—</span>
                }
                return (
                    <div className="flex flex-wrap gap-1">
                        {categoryActivity.categories.map(({ id, name, quarterCount }) => (
                            <Badge key={id} variant="secondary" title={`${name} · current-quarter Alpha count`}>
                                {name} · {quarterCount ?? "Unknown"}
                            </Badge>
                        ))}
                        {categoryActivity.missingFields.map(field => (
                            <Badge key={field} variant="outline" className="whitespace-normal break-all">
                                Missing · {field}
                            </Badge>
                        ))}
                    </div>
                )
            },
        },
        {
            key: "description",
            title: "Description",
            width: 200,
            truncate: true,
            className: "text-xs text-muted-foreground",
        },
        {
            key: "region",
            title: "Settings",
            width: 172,
            render: (_, item) => {
                const { text, title } = formatAlphaSettingsSummary({
                    region: item.region,
                    universe: item.universe,
                    delay: item.delay,
                    neutralization: item.settings?.neutralization,
                }, formatNeutralization)
                return <span className="block w-full truncate cursor-help text-xs" title={title}>{text}</span>
            },
        },
        { key: "sharpe", title: "Sharpe", width: 72, align: 'right', sortable: true, render: (val) => (Number(val) || 0).toFixed(2) },
        { key: "fitness", title: "Fitness", width: 72, align: 'right', sortable: true, render: (val) => (Number(val) || 0).toFixed(2) },
        { key: "turnover", title: "Turn", width: 80, align: 'right', sortable: true, render: (val) => (Number(val) || 0).toFixed(4) },
        { key: "margin", title: "Margin", width: 76, align: 'right', sortable: true, render: (val) => (Number(val) * 10000 || 0).toFixed(2) },
        { key: "wqbData.is.returns", title: "Returns", width: 80, align: 'right', render: (val) => val == null ? "-" : (Number(val) * 100).toFixed(2) },
        { key: "wqbData.is.drawdown", title: "Drawdown", width: 84, align: 'right', render: (val) => val == null ? "-" : (Number(val) * 100).toFixed(2) },
        {
            key: "distinctOp",
            title: "Ops",
            width: 76,
            align: 'right',
            sortable: true,
            render: (val, item) => (
                <span className="cursor-help tabular-nums" title="Distinct operations (incl. arithmetic and negation; Python is 0) / total operators. Sorted by distinct.">
                    {formatOpsPair(val as number | null | undefined, item.operatorCount)}
                </span>
            ),
        },
        {
            key: "quarterUnusedOperators",
            title: "Unused ops · this quarter",
            width: 200,
            render: (_, { quarterUnusedOperators: names }) => <QuarterUnusedOperators names={names} />,
        },
        {
            key: "datafieldCount",
            title: "Datafield Count",
            width: 120,
            align: 'right',
            render: (val, { quarterUnusedDatafields: unused }) => <DatafieldCountWithUnused count={val as number | null | undefined} unused={unused} />,
        },
        { key: "raBlockCount", title: "RA Count", width: 88, align: 'right', sortable: true, render: (val) => val == null ? "-" : String(val) },
        { key: "ppaBlockCount", title: "PPA Count", width: 92, align: 'right', sortable: true, render: (val) => val == null ? "-" : String(val) },
        {
            key: "diagnostics",
            title: "Diagnose",
            width: 180,
            render: (_, item) => <AlphaDiagnoseCell alphaId={item.id} wqbAlphaId={item.wqbAlphaId} diagnostics={item.diagnostics} />,
        },
        {
            key: "pnlProfile.recentLongestFlatRun",
            title: "Recent Flat",
            width: 120,
            align: "right",
            sortable: true,
            render: (_, item) => <RecentFlatPeriod profile={item.pnlProfile} />,
        },
        {
            key: "pnlProfile.recentAnnualSharpes",
            title: "Annual Sharpe",
            width: 150,
            render: (_, item) => <AnnualSharpes profile={item.pnlProfile} />,
        },
        { key: "sc", title: "SC", width: 80, align: 'right', sortable: true, render: (val) => (Number(val) || 0).toFixed(4) },
        {
            key: "pcEstimateLower",
            title: "PC Est.",
            width: 120,
            align: 'right',
            sortable: true,
            render: (_, item) => <PcEstimateRange lower={item.pcEstimateLower} upper={item.pcEstimateUpper} />,
        },
        { 
            key: "pc", 
            title: "PC", 
            width: 128,
            align: 'right', 
            sortable: true, 
            render: (val, item) => (
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <div className="flex items-center gap-2 group/pc">
                                <span className="cursor-help border-b border-dotted border-muted-foreground/30">
                                    {(Number(val) || 0).toFixed(4)}
                                </span>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6 opacity-0 group-hover/pc:opacity-100 transition-opacity"
                                    onClick={async (e) => {
                                        e.stopPropagation();
                                        await runNamedTask(
                                            "update_alpha_pc_task",
                                            { kwargs: { query: { id: item.id } } },
                                            {
                                                fallbackSuccessMessage: "PC update task started",
                                                errorMessage: "Failed to start PC update",
                                                onTaskCompleted: async () => {
                                                    await refreshAlphaRow(item.id)
                                                },
                                            }
                                        )
                                    }}
                                >
                                    <RefreshCcw className="h-3.5 w-3.5 text-muted-foreground hover:text-indigo-600 transition-colors" />
                                </Button>
                                <PcManualEdit alphaId={item.id} currentPc={item.pc} onSaved={() => refreshAlphaRow(item.id)} />
                            </div>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p className="text-[10px] font-mono">
                                Last Updated: {formatDateTime(item.pcUpdateTime, "Never")}
                            </p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            ) 
        },
        {
            key: "state",
            title: "Status",
            width: 124,
            render: (val, item) => (
                <div className="flex flex-col items-start gap-0.5">
                    {getStateBadge(val as number, item.isPnlValid)}
                    <span className="text-[10px] text-muted-foreground">{item.wqbTypName || "Regular (0)"}</span>
                </div>
            ),
        },
        {
            key: "actions",
            title: "Actions",
            width: 80,
            fixed: 'right',
            render: (_, item) => <AlphaActionMenu
                alpha={item}
                onColorChange={(color) => updateCachedAlpha(item.id, (current) => ({ ...current, wqbData: { ...current.wqbData, color } }))}
                onSuccess={() => refreshAlphaRow(item.id)}
            />
        }
    ], [updateCachedAlpha, refreshAlphaRow, runNamedTask])

    return (
        <CrudLayout<Alpha>
            icon={LineChart}
            title="WQB Alpha"
            endpoint="/quants/wqb/alpha"
            listParams={alphaListParams}
            idKey="wqbAlphaId"
            headerActions={
                <>
                    <Button variant="outline" asChild>
                        <WorkspaceLink href="/dashboard/wqb/alpha/correlation">
                            <Calculator className="mr-2 h-4 w-4" /> 两两相关性
                        </WorkspaceLink>
                    </Button>
                    <Button variant="outline" onClick={handleBatchCalcPnl} disabled={!hasActiveQuery}>
                        <Calculator className="mr-2 h-4 w-4" /> Calc PnL by Query
                    </Button>
                    <Button variant="outline" onClick={handleBatchUpdatePc} disabled={!hasActiveQuery}>
                        <RefreshCcw className="mr-2 h-4 w-4" /> Update PC by Query
                    </Button>
                    <Button variant="outline" onClick={handleBatchUpdateSc} disabled={!hasActiveQuery}>
                        <RefreshCcw className="mr-2 h-4 w-4" /> Update SC by Query
                    </Button>
                </>
            }
            filterItems={filterItems}
            storageKey="alpha-page-filters"
            normalizeFilters={normalizeAlphaFilters}
            columns={columns}
            rowClassName={(item) => getAlphaRowClassName(item.wqbData?.color)}
            onFilterChange={(filters) => setCurrentFilters(scopeAlphaBatchQuery(filters))}
            addButtonLabel="Simulate by Query"
            onAdd={handleBatchSimulate}
            pageSizeOptions={[20, 50, 100, 200]}
            defaultPageSize={50}
        />
    )
}
