"use client"

import * as React from "react"
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { COMBINED_METRICS, filterRecentDays, scoreText, type CombinedUpdate, type DailyScore, type ValueFactorUpdate } from "@/lib/wqb-scores"

const TOOLTIP_STYLE = { background: "var(--background)", borderColor: "var(--border)", borderRadius: 8, fontSize: 12 }
const tooltipValue = (value: unknown) => scoreText(typeof value === "number" ? value : null)

const DAILY_SERIES = [
  { key: "dailyOsmosisRank", label: "Daily Osmosis Rank", color: "#38bdf8" },
  { key: "weightFactor", label: "Weight Factor", color: "#f59e0b" },
  { key: "valueFactor", label: "Value Factor", color: "#34d399" },
] as const

const RANGES = [
  { label: "30 天", days: 30 },
  { label: "90 天", days: 90 },
  { label: "180 天", days: 180 },
  { label: "全部", days: null },
] as const

function ChartFrame({ title, note, actions, children }: { title: string; note: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return <section className="min-w-0 rounded-xl border bg-card">
    <div className="flex flex-wrap items-start justify-between gap-3 border-b p-4">
      <div><h2 className="font-semibold">{title}</h2><p className="mt-1 text-xs text-muted-foreground">{note}</p></div>
      {actions}
    </div>
    <div className="h-72 w-full px-2 py-4 sm:px-4">{children}</div>
  </section>
}

export function DailyScoreChart({ rows }: { rows: DailyScore[] }) {
  const [days, setDays] = React.useState<number | null>(90)
  const [hidden, setHidden] = React.useState<Set<string>>(new Set())
  const points = filterRecentDays(rows, days)
  const toggle = (key: string) => setHidden(prev => {
    const next = new Set(prev)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    return next
  })
  const actions = <div className="flex flex-col items-end gap-2">
    <div role="group" aria-label="时间范围" className="flex gap-1">{RANGES.map(r => <Button key={r.label} size="sm" variant={days === r.days ? "secondary" : "ghost"} aria-pressed={days === r.days} onClick={() => setDays(r.days)}>{r.label}</Button>)}</div>
    <div className="flex flex-wrap gap-3 text-xs">{DAILY_SERIES.map(s => <label key={s.key} className="flex cursor-pointer items-center gap-1.5"><Checkbox checked={!hidden.has(s.key)} onCheckedChange={() => toggle(s.key)} /><span className="inline-block size-2 rounded-full" style={{ background: s.color }} />{s.label}</label>)}</div>
  </div>
  return <ChartFrame title="每日分数" note={`${points.length} 天 · BRAIN 日（美东）· 缺失值断线，不插值`} actions={actions}>
    <div className="h-full" data-testid="daily-score-chart"><ResponsiveContainer width="100%" height="100%" minWidth={0}>
      <LineChart data={points} margin={{ right: 12, left: 0, top: 4, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
        <XAxis dataKey="recordDate" minTickGap={40} tickFormatter={v => String(v).slice(5)} tick={{ fontSize: 10 }} />
        <YAxis width={44} tick={{ fontSize: 10 }} domain={["auto", "auto"]} />
        <Tooltip formatter={tooltipValue} contentStyle={TOOLTIP_STYLE} />
        {DAILY_SERIES.filter(s => !hidden.has(s.key)).map(s => <Line key={s.key} type="linear" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={1.8} dot={s.key !== "dailyOsmosisRank" || points.length < 40 ? { r: 2 } : false} connectNulls={false} isAnimationActive={false} />)}
      </LineChart>
    </ResponsiveContainer></div>
  </ChartFrame>
}

export function CombinedChart({ rows }: { rows: CombinedUpdate[] }) {
  return <ChartFrame title="Combined 分数更新" note="每次平台更新后的取值，阶梯保持到下次更新">
    <div className="h-full" data-testid="combined-score-chart"><ResponsiveContainer width="100%" height="100%" minWidth={0}>
      <LineChart data={rows} margin={{ right: 12, left: 0, top: 4, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
        <XAxis dataKey="updateDate" tickFormatter={v => String(v).slice(0, 7)} minTickGap={30} tick={{ fontSize: 10 }} />
        <YAxis width={44} tick={{ fontSize: 10 }} />
        <Tooltip formatter={tooltipValue} contentStyle={TOOLTIP_STYLE} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        {COMBINED_METRICS.map(m => <Line key={m.key} type="stepAfter" dataKey={m.key} name={m.label} stroke={m.color} strokeWidth={1.8} dot={{ r: 2.5 }} connectNulls={false} isAnimationActive={false} />)}
      </LineChart>
    </ResponsiveContainer></div>
  </ChartFrame>
}

export function ValueFactorChart({ rows }: { rows: ValueFactorUpdate[] }) {
  return <ChartFrame title="Value Factor 更新" note="每次更新覆盖 3 个月窗口">
    <div className="h-full" data-testid="value-factor-chart"><ResponsiveContainer width="100%" height="100%" minWidth={0}>
      <LineChart data={rows} margin={{ right: 12, left: 0, top: 4, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
        <XAxis dataKey="updateDate" tickFormatter={v => String(v).slice(0, 7)} minTickGap={30} tick={{ fontSize: 10 }} />
        <YAxis width={44} tick={{ fontSize: 10 }} />
        <Tooltip formatter={tooltipValue} contentStyle={TOOLTIP_STYLE} />
        <Line type="stepAfter" dataKey="valueFactor" name="Value Factor" stroke="#34d399" strokeWidth={2} dot={{ r: 2.5 }} connectNulls={false} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer></div>
  </ChartFrame>
}
