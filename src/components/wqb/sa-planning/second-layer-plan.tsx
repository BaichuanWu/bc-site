import * as React from "react"
import { DataTable, type Column } from "@/components/common/data-table"
import { planningReason, protectionChecks, type SAPlanCandidate, type SAProtectionCheck, type SASecondLayerPlan, type SASecondRegionPlan } from "@/lib/wqb-sa-planning"
import { CorrelationMatrix } from "./correlation-matrix"
import { metrics, sequenceColumns } from "./plan-columns"

type ImpactRow = SAProtectionCheck & { id: string }
/** Rendering every first-layer x second-layer pair would freeze large plans. */
const PROTECTION_ROW_LIMIT = 500
const impactColumns: Column<ImpactRow>[] = [
  { key: "alphaId", title: "第二层本地 ID" }, { key: "wqbAlphaId", title: "第二层平台 ID" },
  { key: "protectedAlphaId", title: "第一层本地 ID" }, { key: "protectedWqbAlphaId", title: "第一层平台 ID" },
  { key: "platformPc", title: "第一层原平台 PC" },
  { key: "correlation", title: "第一层后于第二层的相关性", render: (_, r) => r.correlation === null ? "未知" : String(r.correlation) },
  { key: "hypotheticalPc", title: "假设先提交该第二层后的第一层 PC", render: (_, r) => r.hypotheticalPc === null ? "未知" : String(r.hypotheticalPc) },
  { key: "status", title: "保护检查", render: (_, r) => ({ unchanged: "不升高", increase: "PC 升高", unknown: "证据未知" })[r.status] },
]
const protectedColumns: Column<SASecondRegionPlan["firstLayerAfterSecond"][number]>[] = [
  { key: "id", title: "第一层本地 ID" }, { key: "wqbAlphaId", title: "第一层平台 ID" },
  { key: "platformPc", title: "原平台 PC" }, { key: "hypotheticalPc", title: "假设第二层推荐集合已提交后的 PC" },
]

export function SecondLayerPlan({ plan }: { plan: SASecondLayerPlan }) {
  return <section aria-label="第二层提前提交方案" className="min-w-0 space-y-4">
    <div className="rounded-lg border bg-muted/30 p-4 space-y-2">
      <h2 className="text-lg font-semibold">第二层 · 可提前提交方案</h2>
      <p>Sharpe &gt; {plan.requirements.sharpeMin} · Fitness &gt; {plan.requirements.fitnessMin} · {plan.requirements.sc != null && <>SC &lt; {plan.requirements.sc} · </>}0 &lt; PC &lt; {plan.requirements.pc}</p>
      <p className="font-medium">保护第一层 {plan.protectedCount} 个 · 第二层达标 {plan.eligibleCount} 个 · 可单独提前提交 {plan.safeCount} 个 · {plan.optimizerStatus === "BOUNDED" ? "当前可共同提前提交" : "最多可共同提前提交"} {plan.selectedCount} 个</p>
      {plan.optimizerStatus === "BOUNDED" && <p>搜索预算已用尽，数量上界 {plan.countUpperBound}，尚未证明最优。</p>}
      <p className="text-sm text-muted-foreground">第二层先、第一层后。可单独提前提交不代表这些 Alpha 可以全部一起提交，请查看推荐集合。第一层 PC 保护值只计入第二层的影响；后续第一层之间的影响仍见第一层顺序推演。只计算方案，不执行提交。</p>
      {plan.protectedCount === 0 && <p role="status" className="text-sm">当前无第一层达标候选，第二层没有需要保护的第一层对象。</p>}
    </div>
    {plan.groups.map(group => <SecondRegionPlan key={group.region} group={group} pcMax={plan.requirements.pc} />)}
  </section>
}

function SecondRegionPlan({ group, pcMax }: { group: SASecondRegionPlan; pcMax: number }) {
  const safe = new Set(group.safeCandidateIds)
  const selected = new Set(group.sequence.map(step => step.id))
  const columns: Column<SAPlanCandidate>[] = [...metrics,
    { key: "safety", title: "可否单独提前提交", render: (_, r) => safe.has(r.id) ? "可以，第一层 PC 不升高" : "不能认定安全" },
    { key: "selection", title: "本次共同集合", render: (_, r) => selected.has(r.id) ? "入选" : "未入选" },
    { key: "reasons", title: "原因", render: (_, r) => r.reasons.length ? r.reasons.map(planningReason).join("；") : "通过" },
  ]
  const impacts = React.useMemo(() => protectionChecks(group).map(check => ({ ...check, id: `${check.alphaId}:${check.protectedAlphaId}` })), [group])
  const blocked = impacts.filter(check => check.status !== "unchanged")
  const shownBlocked = blocked.slice(0, PROTECTION_ROW_LIMIT)
  return <section aria-label={`${group.region} 第二层方案`} className="min-w-0 space-y-4 rounded-lg border p-4">
    <h3 className="text-lg font-semibold">{group.region} 第二层 · 单独安全 {group.safeCount} 个 · {group.optimizerStatus === "BOUNDED" ? "当前共同可行" : "最多共同保留"} {group.selectedCount} 个</h3>
    {group.optimizerStatus === "BOUNDED" && <p className="text-sm">本组尚未证明最优，数量上界 {group.countUpperBound}。</p>}
    {group.protectedIds.length === 0 && <p className="text-sm">本 Region 无第一层达标候选，保护检查为空。</p>}
    <div className="space-y-3"><h4 className="font-semibold">第二层提前提交推荐顺序</h4>
      {group.sequence.length ? <DataTable items={group.sequence} columns={sequenceColumns} /> : <p>没有可共同提前提交的第二层候选。</p>}
    </div>
    <div className="space-y-3"><h4 className="font-semibold">第二层候选与单独安全检查</h4><DataTable items={group.candidates} columns={columns} /></div>
    <div className="space-y-3"><h4 className="font-semibold">第一层 PC 保护推演</h4>
      <DataTable items={group.firstLayerAfterSecond} columns={protectedColumns} />
    </div>
    {blocked.length > 0 && <div className="space-y-3"><h4 className="font-semibold">不能提前提交的跨层影响</h4>
      {blocked.length > shownBlocked.length && <p role="status" className="text-sm">共 {blocked.length} 对跨层影响，仅显示前 {shownBlocked.length} 对；每个候选的阻断原因见上方候选表。</p>}
      <DataTable items={shownBlocked} columns={impactColumns} rowClassName={row => row.status === "increase" ? "bg-red-50 dark:bg-red-950/40" : "bg-amber-50 dark:bg-amber-950/40"} />
    </div>}
    {impacts.length > 0 && impacts.length <= PROTECTION_ROW_LIMIT && <details className="space-y-3"><summary className="cursor-pointer text-sm">全部跨层保护检查（{impacts.length} 对）</summary><DataTable items={impacts} columns={impactColumns} /></details>}
    <div className="space-y-3"><h4 className="font-semibold">{group.region} 第二层两两相关性矩阵</h4>
      <p className="text-xs text-muted-foreground">按第二层 PC 上限标色；跨层保护以第一层为目标、第二层为已提交对象，是否通过见上方检查，不能仅凭本矩阵绿色判断。</p>
      <CorrelationMatrix region={`${group.region} 第二层`} candidates={group.candidates} matrix={group.matrix} sequenceIds={group.sequence.map(step => step.id)} pcMax={pcMax} />
    </div>
    {group.evidenceErrors.length > 0 && <p role="alert" className="text-sm">第二层 PnL 证据不可用：{group.evidenceErrors.map(error => `${error.id} (${error.reason})`).join("；")}</p>}
  </section>
}
