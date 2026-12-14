"use client"

import * as React from "react"
import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { numberText, percentText, type OsmosisReplay } from "@/lib/wqb-osmosis"

export function ReplayPanel({ data, loading, error, individual = false }: { data?: OsmosisReplay; loading?: boolean; error?: unknown; individual?: boolean }) {
  const [showEqual, setShowEqual] = React.useState(true)
  const chartId = React.useId().replaceAll(":", "")
  if (loading) return <div className="flex h-64 animate-pulse items-center justify-center rounded-xl border bg-muted/20 text-sm text-muted-foreground">正在读取已保存的 PnL…</div>
  if (error) return <div role="alert" className="rounded-xl border border-destructive/30 p-6 text-sm text-destructive">组合曲线读取失败，可刷新显示重试。</div>
  if (!data) return null
  if (!data.weighted) return <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-6 text-sm">
    <p className="font-medium">历史回放暂不可用</p>
    <p className="mt-1 text-muted-foreground">{data.missingMembers.length ? "成员缺少有效 PnL 或 bookSize；保留全部成员，不省略后重新分配权重。" : "没有足够的共同观测区间。"}</p>
    {data.missingMembers.map(m => <p key={m.wqbAlphaId} className="mt-2 font-mono text-xs">{m.wqbAlphaId} · {m.reason}</p>)}
  </div>
  const metrics = data.weighted.metrics
  const equal = new Map(data.equalWeight?.points.map(p => [p.date, p.pnl]))
  const points = data.weighted.points.map(p => ({ ...p, equal: equal.get(p.date) }))
  const tick = (v: number) => percentText(v)
  const tooltip = (v: unknown) => percentText(typeof v === "number" ? v : null)
  return <section className="rounded-xl border bg-card" aria-label="历史回放">
    <div className="flex flex-wrap items-start justify-between gap-3 border-b p-4">
      <div><div className="flex items-center gap-2"><h2 className="font-semibold">{individual ? "Alpha PnL" : "组合 PnL"}</h2><Badge variant="secondary">{individual ? "平台历史 PnL" : "当前权重历史回放"}</Badge></div>
        <p className="mt-1 text-xs text-muted-foreground">{metrics.firstDate} — {metrics.lastDate} · {metrics.observations.toLocaleString()} 个共同区间 · ALL 已有记录</p></div>
      {!individual && <label className="flex cursor-pointer items-center gap-2 text-xs"><Checkbox checked={showEqual} onCheckedChange={v => setShowEqual(v === true)} />同成员等权对照</label>}
    </div>
    <div className="grid grid-cols-2 gap-4 border-b px-4 py-3 sm:grid-cols-4">
      {[['累计归一化 PnL', percentText(metrics.totalChange)], ['回放 Sharpe', numberText(metrics.sharpe)], ['最大回撤', percentText(metrics.maxDrawdownProxy)], ['观测路径', metrics.coverage.continuousObservedPath ? '连续' : '存在缺口']].map(([label, value]) => <div key={label}><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 font-semibold tabular-nums">{value}</p></div>)}
    </div>
    <div className="px-2 pt-5 sm:px-4">
      <div className="h-64 w-full" data-testid="portfolio-pnl-chart"><ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart data={points} margin={{ right: 12, left: 0, top: 4, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
          <XAxis dataKey="date" minTickGap={65} tickFormatter={v => String(v).slice(0, 7)} tick={{ fontSize: 10 }} />
          <YAxis tickFormatter={tick} width={56} tick={{ fontSize: 10 }} />
          <Tooltip formatter={tooltip} contentStyle={{ background: "var(--background)", borderColor: "var(--border)", borderRadius: 8 }} />
          <Line type="linear" dataKey="pnl" name="当前权重回放" stroke="#38bdf8" strokeWidth={2} dot={false} connectNulls={false} isAnimationActive={false} />
          {!individual && showEqual && <Line type="linear" dataKey="equal" name="同成员等权" stroke="#a78bfa" strokeWidth={1.5} strokeDasharray="5 4" dot={false} connectNulls={false} isAnimationActive={false} />}
        </LineChart>
      </ResponsiveContainer></div>
      <p className="mb-2 ml-3 mt-3 text-xs font-medium text-muted-foreground">回撤 · 非复利、相对历史高点</p>
      <div className="h-28 w-full" data-testid="portfolio-drawdown-chart"><ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <AreaChart data={points} margin={{ right: 12, left: 0, top: 0, bottom: 0 }}>
          <defs><linearGradient id={chartId} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fb7185" stopOpacity={0.05} /><stop offset="100%" stopColor="#fb7185" stopOpacity={0.35} /></linearGradient></defs>
          <XAxis dataKey="date" hide /><YAxis tickFormatter={tick} width={56} tick={{ fontSize: 10 }} />
          <Tooltip formatter={tooltip} contentStyle={{ background: "var(--background)", borderColor: "var(--border)", borderRadius: 8 }} />
          <Area type="linear" dataKey="drawdown" name="回撤" stroke="#fb7185" fill={`url(#${chartId})`} connectNulls={false} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer></div>
    </div>
    <div className="border-t px-4 py-3 text-xs leading-relaxed text-muted-foreground">
      {individual ? "平台累计 PnL 先差分、再除以保存的 bookSize；未估算实际费用。不代表实际 Osmosis 分配收益。" : "各成员累计 PnL 先差分、再除以各自 bookSize，按当前点数权重加总；未估算实际费用或持仓净额。历史权重固定，不能代表过去实际分配表现。"}
      {!metrics.coverage.continuousObservedPath && <p className="mt-1 text-amber-600 dark:text-amber-400">观测存在缺口，曲线断开；回撤指标不可用。累计值仅包含保留区间。</p>}
    </div>
  </section>
}
