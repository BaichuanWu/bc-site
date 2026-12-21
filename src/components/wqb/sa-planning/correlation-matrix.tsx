"use client"

import * as React from "react"
import type { SAEvidenceMatrix, SAPlanCandidate } from "@/lib/wqb-sa-planning"
import { buildSACorrelationMatrix, displayAxes, SA_MATRIX_DISPLAY_LIMIT, type SACorrelationCell } from "@/lib/wqb-sa-correlation"

const styles: Record<SACorrelationCell["status"], string> = {
  conflict: "bg-red-100 font-semibold text-red-800 dark:bg-red-950/70 dark:text-red-200",
  compatible: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200",
  unknown: "bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200",
  self: "bg-muted/60 text-muted-foreground",
}
const labels: Record<SACorrelationCell["status"], string> = {
  conflict: "超限", compatible: "低于上限", unknown: "未知", self: "自身",
}
const alphaName = (candidate: SAPlanCandidate) => candidate.wqbAlphaId || `#${candidate.id}`

export function CorrelationMatrix({ region, candidates, matrix, sequenceIds, pcMax }: {
  region: string; candidates: SAPlanCandidate[]; matrix: SAEvidenceMatrix; sequenceIds: number[]; pcMax: number
}) {
  // Include compatibility-excluded candidates, but not invalid metric/identity rows.
  const comparable = React.useMemo(() => candidates.filter(candidate => candidate.reasons.every(reason => ["not_in_selected_set", "first_layer_pc_would_increase", "first_layer_correlation_unknown"].includes(reason))), [candidates])
  // Large cohorts would render one cell per pair; show the recommended sequence instead.
  const { axes, truncated } = React.useMemo(() => {
    const byId = new Map(comparable.map(candidate => [candidate.id, candidate]))
    const shown = displayAxes(comparable.map(candidate => candidate.id), sequenceIds.filter(id => byId.has(id)))
    return { axes: shown.ids.map(id => byId.get(id)!), truncated: shown.truncated }
  }, [comparable, sequenceIds])
  const cells = React.useMemo(() => buildSACorrelationMatrix(axes.map(candidate => candidate.id), matrix, pcMax), [axes, matrix, pcMax])
  if (!comparable.length) return <p className="text-sm text-muted-foreground">暂无可比较的候选。</p>

  return <div className="min-w-0 space-y-3">
    {truncated && <p role="status" className="text-sm">可比较候选 {comparable.length} 个，超过 {SA_MATRIX_DISPLAY_LIMIT} 个，完整矩阵不在页面展开；下方仅显示推荐顺序中的 {axes.length} 个。未入选原因见候选表。</p>}
    {!axes.length && <p className="text-sm text-muted-foreground">推荐顺序为空，没有可展示的矩阵。</p>}
    <div className="flex flex-wrap gap-3 text-xs" aria-label="相关性矩阵图例">
      <span className="rounded border bg-red-100 px-2 py-1 text-red-800 dark:bg-red-950/70 dark:text-red-200">超限：≥ {pcMax}</span>
      <span className="rounded border bg-emerald-50 px-2 py-1 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">低于上限：&lt; {pcMax}</span>
      <span className="rounded border bg-amber-50 px-2 py-1 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">未知：缺少证据</span>
      <span className="rounded border bg-muted/60 px-2 py-1 text-muted-foreground">自身：不参与判断</span>
    </div>
    <p className="text-xs text-muted-foreground">纵轴是后提交的目标 Alpha，横轴是假设已提交的对比 Alpha。两条轴身份顺序一致，但不同方向的数值可能不同。颜色按未四舍五入的有符号相关性判断；悬停查看 Alpha 对及原始数值。这是按目标自身 IS、对比方完整 PnL 及批次窗口计算的相关性，不是平台 PC。</p>
    <div role="region" aria-label={`${region} 相关性矩阵滚动区域`} tabIndex={0}
      className="relative isolate max-h-[min(65vh,36rem)] max-w-full overflow-auto rounded-md border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <table aria-label={`${region} 两两相关性矩阵`} className="w-max min-w-full border-separate border-spacing-0 text-center text-xs">
        <caption className="sr-only">纵轴目标假设在横轴对比对象之后提交；超限、未知和自身分别标记。</caption>
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 top-0 z-30 min-w-32 border-b border-r bg-muted px-3 py-3 text-left">后提交 ↓ / 已提交 →</th>
            {axes.map(candidate => <th scope="col" key={candidate.id} title={`${alphaName(candidate)} · 本地 ${candidate.id}`}
              className="sticky top-0 z-20 min-w-28 border-b border-r bg-muted px-3 py-3">
              <span className="block whitespace-nowrap font-mono">{alphaName(candidate)}</span>
              <span className="block font-normal text-muted-foreground">#{candidate.id}</span>
            </th>)}
          </tr>
        </thead>
        <tbody>
          {axes.map((left, row) => <tr key={left.id}>
            <th scope="row" title={`${alphaName(left)} · 本地 ${left.id}`}
              className="sticky left-0 z-10 min-w-32 border-b border-r bg-background px-3 py-3 text-left">
              <span className="block whitespace-nowrap font-mono">{alphaName(left)}</span>
              <span className="block font-normal text-muted-foreground">#{left.id}</span>
            </th>
            {axes.map((right, column) => {
              const cell = cells[row][column]
              const description = cell.status === "self"
                ? `${alphaName(left)} 自身，不参与冲突判断`
                : `${alphaName(left)} 后提交，${alphaName(right)} 已提交：${cell.value === null ? "未知" : `原始值 ${cell.value}`}，${labels[cell.status]}；要求相关性 < ${pcMax}`
              return <td key={right.id} data-state={cell.status} title={description} aria-label={description}
                className={`min-w-28 border-b border-r px-3 py-3 tabular-nums ${styles[cell.status]}`}>
                {cell.value === null ? labels[cell.status] : <>
                  <span className="block font-mono">{cell.value.toFixed(4)}</span>
                  {cell.status === "conflict" && <span className="block text-[10px]">超限</span>}
                </>}
              </td>
            })}
          </tr>)}
        </tbody>
      </table>
    </div>
  </div>
}
