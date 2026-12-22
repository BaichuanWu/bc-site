"use client"

import * as React from "react"
import { DataTable, type Column } from "@/components/common/data-table"
import { Badge } from "@/components/ui/badge"
import { basisLabel, COMBINED_METRICS, isEstimatedBasis, scoreText, signedText, withChanges, type CombinedKey, type CombinedUpdate, type ScoreValue, type ValueFactorUpdate } from "@/lib/wqb-scores"

const COMBINED_KEYS = COMBINED_METRICS.map(m => m.key)

function ValueWithChange({ value, change }: { value: ScoreValue; change: ScoreValue }) {
  const tone = change == null || change === 0 ? "text-muted-foreground" : change > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
  return <div className="flex items-baseline justify-end gap-1.5 tabular-nums"><span className="font-medium">{scoreText(value)}</span><span className={`text-[11px] ${tone}`}>{signedText(change)}</span></div>
}

function BasisBadge({ basis }: { basis: string }) {
  return <Badge variant={isEstimatedBasis(basis) ? "outline" : "secondary"} className={isEstimatedBasis(basis) ? "border-amber-500/50 text-amber-700 dark:text-amber-400" : ""}>{basisLabel(basis)}</Badge>
}

const windowText = (start: string | null, end: string | null) => start && end ? `${start} ~ ${end}` : end ?? "—"

function TableFrame({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return <section className="min-w-0 rounded-xl border bg-card"><div className="border-b p-4"><h2 className="font-semibold">{title}</h2><p className="mt-1 text-xs text-muted-foreground">{note}</p></div>{children}</section>
}

type CombinedRow = CombinedUpdate & { id: string; changes: Record<CombinedKey, ScoreValue> }

export function CombinedTable({ rows }: { rows: CombinedUpdate[] }) {
  const items = React.useMemo(() => withChanges(rows, COMBINED_KEYS).map(r => ({ ...r, id: r.updateDate })).reverse(), [rows]) as CombinedRow[]
  const columns = React.useMemo<Column<CombinedRow>[]>(() => [
    { key: "updateDate", title: "更新日", width: 110, fixed: "left", render: (_, r) => <span className="font-mono text-xs">{r.updateDate}</span> },
    ...COMBINED_METRICS.map(m => ({ key: m.key, title: <span title={m.title}>{m.label}</span>, width: 112, align: "right" as const, render: (_: unknown, r: CombinedRow) => <ValueWithChange value={r[m.key]} change={r.changes[m.key]} /> })),
    { key: "performanceCutoff", title: "CAP/PPA/Selected 截止", width: 150, render: (_, r) => <span className="font-mono text-xs">{r.performanceCutoff ?? "—"}</span> },
    { key: "osmosisCutoff", title: "COP 窗口", width: 200, render: (_, r) => <span className="font-mono text-xs">{windowText(r.osmosisWindowStart, r.osmosisCutoff)}</span> },
    { key: "windowBasis", title: "依据", width: 110, render: (_, r) => <BasisBadge basis={r.windowBasis} /> },
  ], [])
  return <TableFrame title="Combined 更新记录" note="CAP / PPA / Selected 覆盖 OS 期至截止日；COP 覆盖截止日前 3 个月。变化为与上次更新之差。"><DataTable items={items} columns={columns} /></TableFrame>
}

type ValueFactorRow = ValueFactorUpdate & { id: string; changes: Record<"valueFactor", ScoreValue> }

export function ValueFactorTable({ rows }: { rows: ValueFactorUpdate[] }) {
  const items = React.useMemo(() => withChanges(rows, ["valueFactor"] as const).map(r => ({ ...r, id: r.updateDate })).reverse(), [rows]) as ValueFactorRow[]
  const columns = React.useMemo<Column<ValueFactorRow>[]>(() => [
    { key: "updateDate", title: "更新日", width: 110, fixed: "left", render: (_, r) => <span className="font-mono text-xs">{r.updateDate}</span> },
    { key: "valueFactor", title: "Value Factor", width: 130, align: "right", render: (_, r) => <ValueWithChange value={r.valueFactor} change={r.changes.valueFactor} /> },
    { key: "windowEnd", title: "统计窗口", width: 200, render: (_, r) => <span className="font-mono text-xs">{windowText(r.windowStart, r.windowEnd)}</span> },
    { key: "windowBasis", title: "依据", width: 110, render: (_, r) => <BasisBadge basis={r.windowBasis} /> },
  ], [])
  return <TableFrame title="Value Factor 更新记录" note="窗口为平台通知给出的 3 个月统计区间。"><DataTable items={items} columns={columns} /></TableFrame>
}
