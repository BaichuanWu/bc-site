"use client"

import useSWR from "swr"
import { ExternalLink } from "lucide-react"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { fetcher } from "@/lib/api"
import { numberText, type OsmosisMember, type OsmosisReplay } from "@/lib/wqb-osmosis"
import { ReplayPanel } from "./replay-panel"

export function AlphaDetail({ id, onClose }: { id: number | null; onClose: () => void }) {
  const { data, error, isLoading } = useSWR<{ member: OsmosisMember; performance: OsmosisReplay }>(id ? `/quants/wqb/osmosis/alphas/${id}` : null, fetcher, { revalidateOnFocus: false })
  return <Sheet open={id !== null} onOpenChange={open => { if (!open) onClose() }}>
    <SheetContent className="w-full overflow-y-auto sm:max-w-3xl">
      <SheetHeader>
        <SheetTitle>Alpha 详情 {data?.member.wqbAlphaId}</SheetTitle>
        <SheetDescription>已保存的平台回测 PnL 与表达式；不代表实际 Osmosis 分配收益。</SheetDescription>
      </SheetHeader>
      <div className="space-y-4 px-4 pb-6">
        {error && <p role="alert" className="text-sm text-destructive">Alpha 详情读取失败。</p>}
        {isLoading && <p className="text-sm text-muted-foreground">正在读取 Alpha 详情…</p>}
        {data && <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><p>{data.member.region} · D{data.member.delay} · {data.member.universe}</p><a className="inline-flex items-center gap-1 text-sky-500 hover:underline" href={`https://platform.worldquantbrain.com/alpha/${encodeURIComponent(data.member.wqbAlphaId)}`} target="_blank" rel="noreferrer">平台详情<ExternalLink className="size-3" /></a></div>
          <div className="grid grid-cols-3 gap-3 rounded-lg border p-3 text-sm">{[['当前点数', data.member.points.toLocaleString()], ['平台 IS Sharpe', numberText(data.member.sharpe)], ['平台 IS Fitness', numberText(data.member.fitness)]].map(([key, value]) => <div key={key}><p className="text-xs text-muted-foreground">{key}</p><p className="mt-1 font-semibold">{value}</p></div>)}</div>
          <ReplayPanel data={data.performance} individual />
          <section className="rounded-lg border p-4"><h3 className="mb-3 text-sm font-medium">年度回放 Sharpe</h3><div className="flex flex-wrap gap-4 text-xs">{Object.entries(data.performance.weighted?.metrics.annualSharpes ?? {}).map(([year, value]) => <span key={year}>{year} <strong className="ml-1 tabular-nums">{numberText(value)}</strong></span>)}</div></section>
          <section><h3 className="mb-2 text-sm font-medium">完整表达式</h3><pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg border bg-muted/30 p-4 text-xs">{data.member.expression}</pre></section>
          <details className="rounded-lg border p-4 text-sm"><summary className="cursor-pointer font-medium">回测设置</summary><pre className="mt-3 overflow-auto text-xs">{JSON.stringify(data.member.settings, null, 2)}</pre></details>
        </>}
      </div>
    </SheetContent>
  </Sheet>
}
