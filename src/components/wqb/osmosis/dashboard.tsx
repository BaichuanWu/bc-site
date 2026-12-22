"use client"

import * as React from "react"
import useSWR from "swr"
import { ArrowDownUp, ArrowUpRight, Database, Droplets, RefreshCcw } from "lucide-react"
import { DataTable, type Column } from "@/components/common/data-table"
import { ListPageShell } from "@/components/common/list-page-shell"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { apiClient, fetcher } from "@/lib/api"
import { formatDateTime } from "@/lib/date-utils"
import { useWorkspaceTabTitle } from "@/hooks/use-workspace-tab-title"
import { AnnualSharpes, RecentFlatPeriod } from "@/components/alpha/pnl-profile-cell"
import { allocationHistoryText, errorText, numberText, percentText, scopeKey, type OsmosisMember, type OsmosisOverview, type OsmosisReplay, type SyncReceipt } from "@/lib/wqb-osmosis"
import { AlphaDetail } from "./alpha-detail"
import { PlanDialog } from "./plan-dialog"
import { ReplayPanel } from "./replay-panel"

export function OsmosisDashboard() {
  useWorkspaceTabTitle("/dashboard/wqb/osmosis", "Osmosis")
  const { data, error, isLoading, isValidating, mutate } = useSWR<OsmosisOverview>("/quants/wqb/osmosis", fetcher, { revalidateOnFocus: false })
  const [selection, setSelection] = React.useState("")
  const [alphaId, setAlphaId] = React.useState<number | null>(null)
  const [showPlan, setShowPlan] = React.useState(false)
  const [syncing, setSyncing] = React.useState(false)
  const [syncResult, setSyncResult] = React.useState<SyncReceipt | null>(null)
  const [syncError, setSyncError] = React.useState("")
  const scopes = data?.scopes ?? []
  const selected = scopes.find(s => scopeKey(s) === selection) ?? scopes[0]
  const replayUrl = selected ? `/quants/wqb/osmosis/replay?region=${encodeURIComponent(selected.region)}&delay=${selected.delay}` : null
  const replay = useSWR<OsmosisReplay>(replayUrl, fetcher, { revalidateOnFocus: false })

  const refresh = async () => { await Promise.all([mutate(), replay.mutate()]) }
  async function sync() {
    if (!scopes.length) return
    setSyncing(true); setSyncError(""); setSyncResult(null)
    try {
      const result = await apiClient.post("/quants/wqb/osmosis/sync", { scopes: scopes.map(({ region, delay }) => ({ region, delay })) }) as unknown as SyncReceipt
      setSyncResult(result)
      await refresh()
    } catch (e) { setSyncError(errorText(e)) }
    finally { setSyncing(false) }
  }

  const columns = React.useMemo<Column<OsmosisMember>[]>(() => [
    { key: "wqbAlphaId", title: "Alpha", width: 140, fixed: "left", render: (_, m) => <button className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-sky-600 hover:underline dark:text-sky-400" onClick={() => setAlphaId(m.id)}>{m.wqbAlphaId}<ArrowUpRight className="size-3" /></button> },
    { key: "points", title: "点数 / 权重", width: 180, sortable: true, render: (_, m) => <div><div className="flex justify-between gap-4 text-xs tabular-nums"><strong>{m.points.toLocaleString()}</strong><span className="text-muted-foreground">{percentText(m.weight)}</span></div><div className="mt-1.5 h-1 rounded-full bg-muted"><div className="h-1 rounded-full bg-sky-500" style={{ width: `${(m.weight ?? 0) * 100}%` }} /></div></div> },
    { key: "universe", title: "Universe", width: 116 },
    { key: "sharpe", title: "IS Sharpe", width: 100, align: "right", sortable: true, render: (_, m) => numberText(m.sharpe) },
    { key: "fitness", title: "IS Fitness", width: 100, align: "right", render: (_, m) => numberText(m.fitness) },
    { key: "margin", title: "Margin (bp)", width: 112, align: "right", render: (_, m) => numberText(m.margin == null ? null : m.margin * 10000) },
    { key: "turnover", title: "Turnover", width: 100, align: "right", render: (_, m) => percentText(m.turnover) },
    { key: "pnlProfile.recentLongestFlatRun", title: "近期平坦期", width: 140, render: (_, m) => <RecentFlatPeriod profile={m.pnlProfile} /> },
    { key: "pnlProfile.recentAnnualSharpes", title: "年度 Sharpe", width: 155, render: (_, m) => <AnnualSharpes profile={m.pnlProfile} /> },
  ], [])

  return <ListPageShell title="Osmosis" icon={Droplets} actions={<>
    <Button variant="outline" disabled={isValidating || syncing} onClick={() => void refresh()}><RefreshCcw className={`mr-2 size-4 ${isValidating ? "animate-spin" : ""}`} />刷新显示</Button>
    <Button variant="outline" disabled={!scopes.length || syncing} onClick={() => void sync()}><ArrowDownUp className="mr-2 size-4" />{syncing ? "同步中…" : "同步平台点数"}</Button>
  </>}>
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <div><p className="text-muted-foreground">按 Region × Delay 查看当前组合与历史回放</p><p className="mt-1 text-xs text-muted-foreground">{scopes.length} 个范围 · {data?.memberCount ?? "—"} 个成员 · {scopes.reduce((v, s) => v + s.points, 0).toLocaleString()} 点</p></div>
      <Button variant="secondary" disabled={!scopes.length || syncing} onClick={() => setShowPlan(true)}>预览 / 应用方案</Button>
    </div>
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border bg-muted/20 px-3 py-2 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1.5"><Database className="size-3.5" />本地缓存</span><span>读取于 {data ? formatDateTime(data.readAt) : "—"}</span><span>刷新仅重读缓存；同步读取平台并校正本地，不更改分配。</span></div>
    {error && <p role="alert" className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive">组合读取失败，请刷新重试。</p>}
    {syncError && <p role="alert" className="text-sm text-destructive">同步失败：{syncError}</p>}
    {syncResult && <div role="status" className="rounded-lg border border-sky-500/30 bg-sky-500/5 p-3 text-sm">{syncResult.status === "verified" ? "同步已验证" : "同步覆盖不完整"} · 匹配 {syncResult.localSync.matchedAlphas} 个 Alpha · 更新 {syncResult.localSync.updatedRecords} 条本地记录 · 平台点数写入 {syncResult.platformUpdates} 次。{syncResult.receiptSaved === false && " 同步时间回执未保存。"}{syncResult.allocationHistory && <span className={syncResult.allocationHistory.status === "failed" ? "block text-destructive" : "block text-muted-foreground"}>{allocationHistoryText(syncResult.allocationHistory)}</span>}</div>}
    {isLoading && <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{[0, 1, 2, 3].map(i => <div key={i} className="h-32 animate-pulse rounded-xl border bg-muted/20" />)}</div>}
    <div role="group" aria-label="Region 和 Delay 组合" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">{scopes.map(s => <button key={scopeKey(s)} aria-pressed={selected === s} onClick={() => setSelection(scopeKey(s))} className={`rounded-xl border p-4 text-left transition-colors hover:border-sky-500/60 ${selected === s ? "border-sky-500 bg-sky-500/5 ring-1 ring-sky-500/20" : "bg-card"}`}>
      <div className="flex items-center justify-between"><span className="font-semibold tracking-wide">{s.region}</span><Badge variant="secondary">Delay {s.delay}</Badge></div>
      <div className="mt-3 flex items-baseline justify-between"><strong className="text-2xl font-semibold tabular-nums">{s.points.toLocaleString()}</strong><span className="text-xs text-muted-foreground">{s.memberCount} 个成员</span></div>
      <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-muted">{s.members.map((m, i) => <div key={m.wqbAlphaId} style={{ width: `${(m.weight ?? 0) * 100}%`, background: `hsl(${195 + i * 7} 70% ${50 + (i % 3) * 8}%)` }} />)}</div>
      <p className="mt-3 text-[11px] text-muted-foreground">{s.lastSync ? `${s.lastSync.status === "verified" ? "同步验证" : "同步不完整"} ${formatDateTime(s.lastSync.completedAt)}` : "尚无本页面同步回执"}</p>
    </button>)}</div>
    {!isLoading && !error && !scopes.length && <p className="rounded-xl border p-8 text-center text-sm text-muted-foreground">本地没有已分配成员。</p>}
    {selected && <>
      <div className="flex items-center gap-2"><h2 className="text-lg font-semibold">{selected.region} <span className="text-muted-foreground">/ Delay {selected.delay}</span></h2><Badge variant="outline">{selected.memberCount} Alpha</Badge></div>
      <ReplayPanel data={replay.data} loading={replay.isLoading} error={replay.error} />
      <div className="rounded-lg border border-dashed px-4 py-3 text-xs text-muted-foreground"><span className="font-medium text-foreground">实际分配表现：尚不可用。</span> 目前没有历次锁定权重与生效日期，不能将当前权重历史回放当成实际收益。</div>
      <section className="min-w-0 rounded-xl border bg-card"><div className="border-b p-4"><h2 className="font-semibold">成员与权重</h2><p className="mt-1 text-xs text-muted-foreground">权重 = 成员点数 / 本范围点数。点击 Alpha 查看完整表达式、设置与单独 PnL。</p></div><DataTable items={selected.members} columns={columns} /></section>
    </>}
    <AlphaDetail id={alphaId} onClose={() => setAlphaId(null)} />
    <PlanDialog scopes={scopes} open={showPlan} onClose={() => setShowPlan(false)} onApplied={refresh} />
  </ListPageShell>
}
