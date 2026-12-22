"use client"

import useSWR from "swr"
import { Gauge, RefreshCcw } from "lucide-react"
import { ListPageShell } from "@/components/common/list-page-shell"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { fetcher } from "@/lib/api"
import { useWorkspaceTabTitle } from "@/hooks/use-workspace-tab-title"
import { COMBINED_METRICS, errorText, latestChange, scoreText, signedText, type LatestChange, type ScoreHistory } from "@/lib/wqb-scores"
import { CombinedChart, DailyScoreChart, ValueFactorChart } from "./score-charts"
import { CombinedTable, ValueFactorTable } from "./score-tables"

function ScoreCard({ label, title, latest, note }: { label: string; title?: string; latest: LatestChange | null; note: string }) {
  const change = latest?.change ?? null
  const tone = change == null || change === 0 ? "text-muted-foreground" : change > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
  return <div className="rounded-xl border bg-card p-4" title={title}>
    <p className="text-xs text-muted-foreground">{label}</p>
    <div className="mt-2 flex items-baseline gap-2"><strong className="text-2xl font-semibold tabular-nums">{scoreText(latest?.value ?? null)}</strong><span className={`text-xs tabular-nums ${tone}`}>{signedText(change)}</span></div>
    <p className="mt-2 truncate text-[11px] text-muted-foreground">{latest ? `${note} ${latest.date}` : "暂无数据"}</p>
  </div>
}

export function ScoreDashboard() {
  useWorkspaceTabTitle("/dashboard/wqb/scores", "Score")
  const { data, error, isLoading, isValidating, mutate } = useSWR<ScoreHistory>("/quants/wqb/scores", fetcher, { revalidateOnFocus: false })
  const daily = data?.daily ?? []
  const combined = data?.combined ?? []
  const valueFactor = data?.valueFactor ?? []
  const latestDay = daily[daily.length - 1]
  const empty = !isLoading && !error && data && !daily.length && !combined.length && !valueFactor.length

  return <ListPageShell title="Score" icon={Gauge} actions={<Button variant="outline" disabled={isValidating} onClick={() => void mutate()}><RefreshCcw className={`mr-2 size-4 ${isValidating ? "animate-spin" : ""}`} />刷新</Button>}>
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
      <span>{data?.userId ?? "—"}</span>
      {latestDay?.quarter && <Badge variant="secondary">{latestDay.quarter}</Badge>}
      <span>最新记录 {latestDay?.recordDate ?? "—"}</span>
      <span>数据由服务器每日采集（07:30 UTC），页面只读数据库。</span>
    </div>
    {error && <p role="alert" className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive">分数读取失败：{errorText(error)}</p>}
    {isLoading && <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{[0, 1, 2, 3].map(i => <div key={i} className="h-28 animate-pulse rounded-xl border bg-muted/20" />)}</div>}
    {empty && <p className="rounded-xl border p-8 text-center text-sm text-muted-foreground">还没有分数记录。先在服务器运行 bc-wqb scores collect。</p>}
    {data && !empty && <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <ScoreCard label="Daily Osmosis Rank" latest={latestChange(daily, "dailyOsmosisRank", "recordDate")} note="较前一日 ·" />
        <ScoreCard label="Weight Factor" latest={latestChange(daily, "weightFactor", "recordDate")} note="较前次记录 ·" />
        <ScoreCard label="Value Factor" latest={latestChange(valueFactor, "valueFactor", "updateDate")} note="较上次更新 ·" />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {COMBINED_METRICS.map(m => <ScoreCard key={m.key} label={m.label} title={m.title} latest={latestChange(combined, m.key, "updateDate")} note="较上次更新 ·" />)}
      </div>
      <DailyScoreChart rows={daily} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <CombinedChart rows={combined} />
        <ValueFactorChart rows={valueFactor} />
      </div>
      <CombinedTable rows={combined} />
      <ValueFactorTable rows={valueFactor} />
    </>}
  </ListPageShell>
}
