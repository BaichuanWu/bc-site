"use client"

import * as React from "react"
import useSWR from "swr"
import { Network } from "lucide-react"
import { ListPageShell } from "@/components/common/list-page-shell"
import { DataTable } from "@/components/common/data-table"
import { Button } from "@/components/ui/button"
import { SearchFilterGroup, type SearchFilterItem, type FilterClause } from "@/components/common/query-filters"
import { SA_OWNERSHIP_FILTER } from "@/lib/wqb-alpha-filters"
import { WQB_REGION_OPTIONS } from "@/lib/wqb-platform"
import { apiClient, fetcher } from "@/lib/api"
import { errorText } from "@/lib/wqb-osmosis"
import { saPlanningInput, type SAPlanningDefaults, type SAPlan, type SARegionPlan } from "@/lib/wqb-sa-planning"
import { candidateColumns, sequenceColumns } from "./plan-columns"
import { SecondLayerPlan } from "./second-layer-plan"
import { Checkbox } from "@/components/ui/checkbox"
import { CorrelationMatrix } from "./correlation-matrix"
import { useWorkspaceTabTitle } from "@/hooks/use-workspace-tab-title"

export function SAPlanningDashboard() {
  useWorkspaceTabTitle("/dashboard/wqb/sa-planning", "SA 提交规划")
  const { data, error, mutate } = useSWR<SAPlanningDefaults>("/quants/wqb/sa-planning/defaults", fetcher, { revalidateOnFocus: false })
  return <ListPageShell title="SA 提交规划" icon={Network}>
    {error ? <div role="alert">{errorText(error)} <Button variant="outline" onClick={() => void mutate()}>重试</Button></div>
      : data ? <PlanningForm defaults={data} /> : <p>加载规划配置…</p>}
  </ListPageShell>
}

function PlanningForm({ defaults }: { defaults: SAPlanningDefaults }) {
  const [result, setResult] = React.useState<SAPlan | null>(null)
  const [secondLayerEnabled, setSecondLayerEnabled] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState("")
  const initialFilters = React.useMemo<Record<string, FilterClause>>(() => ({
    sharpe: { gt: defaults.sharpeMin }, fitness: { gt: defaults.fitnessMin }, pc: { lt: defaults.pc },
    secondSharpe: { gt: defaults.sharpeMin }, secondFitness: { gt: defaults.fitnessMin }, secondPc: { lt: defaults.pc },
  }), [defaults])
  const [appliedPcMax, setAppliedPcMax] = React.useState(defaults.pc)
  const clearResult = () => { setResult(null); setError("") }
  const calculate = async (filters: Record<string, FilterClause>) => {
    if (busy) return
    clearResult()
    try {
      const request = saPlanningInput(filters, secondLayerEnabled)
      setBusy(true)
      const response = await apiClient.post("/quants/wqb/sa-planning/preview", request, { timeout: 0 }) as unknown as SAPlan
      if (response.correlationSemanticsVersion !== 2) throw new Error("当前服务未返回有方向相关性方案，请更新服务后重新计算。")
      setAppliedPcMax(request.pc)
      setResult(response)
    } catch (cause) { setError(cause instanceof Error && !('response' in cause) ? cause.message : errorText(cause)) }
    finally { setBusy(false) }
  }
  const fields: SearchFilterItem[] = [
    { key: "region", label: "Region", type: "text", options: WQB_REGION_OPTIONS },
    { key: "delay", label: "Delay", type: "number", operators: ["eq"] },
    { key: "sharpe", label: "Sharpe Constraints", type: "number", operators: ["gt"] },
    { key: "fitness", label: "Fitness Score", type: "number", operators: ["gt"] },
    { key: "sc", label: "Self Corr (SC)", type: "number", operators: ["lt"] },
    { key: "pc", label: "Production Corr (PC)", type: "number", operators: ["lt"] },
    SA_OWNERSHIP_FILTER,
    { key: "universe", label: "Universe", type: "text", operators: ["eq"] },
    { key: "batchNo", label: "Batch No", type: "text", operators: ["eq"] },
  ]
  if (secondLayerEnabled) fields.push(
    { key: "secondSharpe", label: "第二层 Sharpe Constraints", type: "number", operators: ["gt"] },
    { key: "secondFitness", label: "第二层 Fitness Score", type: "number", operators: ["gt"] },
    { key: "secondSc", label: "第二层 Self Corr (SC)", type: "number", operators: ["lt"] },
    { key: "secondPc", label: "第二层 Production Corr (PC)", type: "number", operators: ["lt"] },
  )
  return <>
    <div className="rounded-lg border bg-muted/30 p-4 text-sm space-y-2">
      <p className="font-medium">固定查询 SA（Super）且 state=10（已回测）。Region、Delay、Sharpe 下限、Fitness 下限、PC 上限均为必填；SC 上限、SA 归属、Universe 和 Batch No 可选；填写 SC 上限时排除 SC 未知的候选；归属不选时不限制。</p>
      <p>同一 Region 内，假设提交后的后续 PC 推演值 = max（平台 PC，当前 Alpha 为目标、此前同 Region 候选为对比对象的有方向相关性）。按必填 Region、Delay 与指标筛选候选后，以 Region 分组；Universe 可选，不拆分同 Region 的对比池。</p>
      <p>平台 PC 来自本地保存的平台记录，其基线与新鲜度未经本次验证。两两相关性按目标 IS 与对比方完整 PnL 的每日变化、在批次窗口内计算，本地推演严格只代表假设提交后的后续 PC，不能作为平台提供的 PC。每手工提交一个 Alpha 后，请重新计算并在平台核验。</p>
    </div>
    <div className="flex flex-wrap gap-3 text-sm font-medium"><span>WQB Typ = Super (10)</span><span>State = Simulated (10)</span></div>
    <fieldset disabled={busy} className="space-y-3">
      <label className="flex items-center gap-2 text-sm font-medium">
        <Checkbox checked={secondLayerEnabled} onCheckedChange={checked => { setSecondLayerEnabled(checked === true); clearResult() }} />
        启用第二层提前提交规划
      </label>
      {secondLayerEnabled && <p className="text-sm text-muted-foreground">原三项指标作为第一层，新增三项为第二层，两层共用范围筛选。保护全部第一层候选（包括未入选兼容集合者），要求第二层先提交后第一层假设 PC 完全不升高；同时达标者归第一层。两层均排除 PC=0。</p>}
      <SearchFilterGroup items={fields} initialFilters={initialFilters} storageKey="sa-planning-filters"
        onDraftChange={clearResult} onSearch={filters => void calculate(filters)} />
    </fieldset>
    {busy && <p role="status">正在补全组内相关性并计算方案…</p>}
    <p className="text-xs text-muted-foreground">仅查询已回测 SA。PC=0 或未知指标不达标；未知相关性不能共同入选。每个 Region 两层合计最多规划 {defaults.maxCandidates} 个达标候选。只计算方案，不提交。</p>
    {error && <p role="alert" className="text-destructive">{error}</p>}
    {result && <>
      {result.secondLayer && <SecondLayerPlan plan={result.secondLayer} />}
      {result.secondLayer && <h2 className="text-lg font-semibold">第一层 · 保留待后续使用</h2>}
      <div className="rounded-lg border p-4 space-y-2">
        <p className="text-lg font-semibold">{result.optimizerStatus === "BOUNDED" ? "各 Region 当前合计可行" : "各 Region 当前证据下合计最多"} {result.selectedCount} 个 / 达标候选 {result.eligibleCount} 个</p>
        <p className="text-sm">{result.optimizerStatus === "BOUNDED" ? `部分 Region 搜索预算已用尽，合计数量上界 ${result.countUpperBound}，尚未证明最优。` : "各 Region 均已完成有方向顺序优化；数量相同时优先总 Sharpe，再优先总 Fitness。"}</p>
        <p className="text-sm text-muted-foreground">本地范围 {result.inventoryCount} 条 · 已提交基线 {result.baselineIds.length} 条 · 计算时间 {new Date(result.completedAt).toLocaleString()} · 策略 v{result.policyVersion}</p>
        {result.baselineIds.length > 0 && <details><summary className="text-sm cursor-pointer">已提交基线 ID</summary><p className="text-sm break-all">{result.baselineIds.join(", ")}</p></details>}
      </div>
      {result.groups.length === 0 && <p>当前没有符合条件且 Region 有效的{result.secondLayer ? "第一层" : ""}候选。</p>}
      {result.groups.map(group => <RegionPlan key={group.region} group={group} pcMax={appliedPcMax} />)}
      {result.candidates.some(candidate => candidate.reasons.includes("region_unknown")) && <section className="space-y-3">
        <h2 className="font-semibold">无法分组的候选</h2>
        <DataTable items={result.candidates.filter(candidate => candidate.reasons.includes("region_unknown"))} columns={candidateColumns} />
      </section>}
    </>}
  </>
}

function RegionPlan({ group, pcMax }: { group: SARegionPlan; pcMax: number }) {
  return <section className="space-y-4 rounded-lg border p-4">
    <h2 className="text-lg font-semibold">{group.region} · {group.optimizerStatus === "BOUNDED" ? "当前可行" : "最多保留"} {group.selectedCount} 个 / 达标候选 {group.eligibleCount} 个</h2>
    {group.optimizerStatus === "BOUNDED" && <p className="text-sm">本 Region 搜索尚未证明最优，数量上界 {group.countUpperBound}。</p>}
    <p className="text-sm text-muted-foreground">请保留计算得到的可行顺序；调整顺序可能导致 PC 推演值超限。每一步仅假设本 Region 的前序候选已提交；不同 Region 之间不计算两两相关性，也不传播假设 PC。</p>
    <div className="space-y-3"><h3 className="font-semibold">{group.region} 推荐顺序</h3>
      {group.sequence.length ? <DataTable items={group.sequence} columns={sequenceColumns} /> : <p>本组没有可保留的候选。</p>}
    </div>
    <div className="space-y-3"><h3 className="font-semibold">{group.region} 候选与未入选原因</h3>
      <DataTable items={group.candidates} columns={candidateColumns} />
    </div>
    <div className="space-y-3"><h3 className="font-semibold">{group.region} 两两相关性矩阵</h3>
      <CorrelationMatrix region={group.region} candidates={group.candidates} pairs={group.pairs} pcMax={pcMax} />
      {group.evidenceErrors.length > 0 && <p role="alert" className="text-sm">PnL 证据不可用：{group.evidenceErrors.map(error => `${error.id} (${error.reason})`).join("；")}</p>}
    </div>
  </section>
}
