"use client"

import * as React from "react"
import { isAxiosError } from "axios"
import { Calculator, Loader2 } from "lucide-react"
import { ListPageShell } from "@/components/common/list-page-shell"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { apiClient } from "@/lib/api"
import { correlationReasons, parseAlphaCorrelationInput, type AlphaIdentityMode, type AlphaPairwiseResult } from "@/lib/wqb-alpha-correlation"
import { useWorkspaceTabTitle } from "@/hooks/use-workspace-tab-title"

function errorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const detail = error.response?.data?.detail
    if (typeof detail === "string") return detail
    if (Array.isArray(detail)) return detail.map(item => item.msg).join("；")
  }
  return error instanceof Error ? error.message : "计算失败，请稍后重试。"
}

export function AlphaCorrelationDashboard() {
  useWorkspaceTabTitle("/dashboard/wqb/alpha/correlation", "两两相关性")
  const [mode, setMode] = React.useState<AlphaIdentityMode>("alphaIds")
  const [text, setText] = React.useState("")
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [result, setResult] = React.useState<AlphaPairwiseResult | null>(null)
  const activeRequest = React.useRef<AbortController | null>(null)
  React.useEffect(() => () => activeRequest.current?.abort(), [])

  async function calculate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setError(null)
    setResult(null)
    let payload
    try {
      payload = parseAlphaCorrelationInput(text, mode)
    } catch (failure) {
      setError(errorMessage(failure))
      return
    }
    const controller = new AbortController()
    activeRequest.current = controller
    setPending(true)
    try {
      const response = await apiClient.post<unknown, AlphaPairwiseResult>(
        "/quants/wqb/alpha/pairwise-correlation", payload, { signal: controller.signal },
      )
      if (!controller.signal.aborted) setResult(response)
    } catch (failure) {
      if (!controller.signal.aborted) setError(errorMessage(failure))
    } finally {
      if (!controller.signal.aborted) setPending(false)
      if (activeRequest.current === controller) activeRequest.current = null
    }
  }

  return <ListPageShell icon={Calculator} title="Alpha 两两相关性">
    <Card>
      <CardHeader>
        <CardTitle>输入 Alpha ID</CardTitle>
        <CardDescription>一次比较 2–32 个 Alpha，支持逗号、空格或换行分隔，重复 ID 自动合并。优先复用本地有效 PnL，缺失或过期时补取。</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={calculate} className="space-y-4" aria-busy={pending}>
          <div className="max-w-sm space-y-2">
            <Label htmlFor="correlation-id-type">ID 类型</Label>
            <select id="correlation-id-type" value={mode} disabled={pending}
              onChange={event => setMode(event.target.value as AlphaIdentityMode)}
              className="h-10 w-full rounded-md border bg-background px-3 text-sm">
              <option value="alphaIds">本地 Alpha ID</option>
              <option value="wqbAlphaIds">WQB 平台 ID</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="correlation-ids">{mode === "alphaIds" ? "本地 Alpha ID 列表" : "WQB 平台 ID 列表"}</Label>
            <Textarea id="correlation-ids" value={text} onChange={event => setText(event.target.value)} disabled={pending}
              placeholder={mode === "alphaIds" ? "1164374, 1164373, 1164366" : "QPWXML6W\npwWOmgZj\n1YGE95OQ"}
              className="min-h-32 font-mono" aria-describedby="correlation-input-help" />
            <p id="correlation-input-help" className="text-xs text-muted-foreground">平台 ID 需已同步到本地；本地 ID 可直接粘贴 Alpha 列表中的 ID。</p>
          </div>
          <Button type="submit" disabled={pending}>
            {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Calculator className="mr-2 h-4 w-4" />}
            {pending ? "正在计算…" : "计算两两相关性"}
          </Button>
          {pending && <p role="status" className="text-sm text-muted-foreground">正在准备 PnL 并计算相关性，请等待结果。</p>}
          {error && <p role="alert" className="break-words text-sm text-destructive">{error}</p>}
        </form>
      </CardContent>
    </Card>
    {result && <CorrelationResults result={result} />}
  </ListPageShell>
}

function CorrelationResults({ result }: { result: AlphaPairwiseResult }) {
  const labels = new Map(result.alphas.map(alpha => [alpha.alphaId, alpha.wqbAlphaId]))
  const pairs = new Map(result.pairs.map(pair => [`${pair.alphaId}:${pair.peerAlphaId}`, pair]))
  const name = (id: number) => labels.get(id) || `#${id}`
  return <Card>
    <CardHeader>
      <CardTitle>相关性矩阵 · {result.alphaIds.length} 个 Alpha</CardTitle>
      <CardDescription>纵轴是后提交的目标 Alpha，横轴是假设已提交的对比 Alpha。按目标自身 IS、对比方完整 PnL 计算，两个方向可能不同；保留正负号，悬停查看完整数值。</CardDescription>
    </CardHeader>
    <CardContent className="min-w-0 space-y-4">
      {result.errors.length > 0 && <div role="status" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
        <p className="font-medium">部分 Alpha 的相关性无法计算</p>
        <ul className="mt-2 list-inside list-disc">
          {result.errors.map(item => <li key={item.alphaId}>{name(item.alphaId)}：{correlationReasons[item.error] || item.error}</li>)}
        </ul>
      </div>}
      <div role="region" aria-label="两两相关性矩阵滚动区域" tabIndex={0} className="max-h-[65vh] max-w-full overflow-auto rounded-md border">
        <table aria-label="Alpha 两两相关性矩阵" className="w-max min-w-full border-separate border-spacing-0 text-center text-sm">
          <caption className="sr-only">行是目标 Alpha，列是对比 Alpha；未知值不作为零或另一方向的值。</caption>
          <thead><tr>
            <th scope="col" className="sticky left-0 top-0 z-30 border-b border-r bg-muted px-4 py-3 text-left">目标 ↓ / 对比 →</th>
            {result.alphaIds.map(id => <th scope="col" key={id} className="sticky top-0 z-20 min-w-32 border-b border-r bg-muted px-4 py-3">
              <span className="block font-mono">{name(id)}</span>
              {labels.get(id) && <span className="block font-normal text-muted-foreground">#{id}</span>}
            </th>)}
          </tr></thead>
          <tbody>{result.alphaIds.map(left => <tr key={left}>
            <th scope="row" className="sticky left-0 z-10 border-b border-r bg-background px-4 py-3 text-left">
              <span className="block font-mono">{name(left)}</span>
              {labels.get(left) && <span className="block font-normal text-muted-foreground">#{left}</span>}
            </th>
            {result.alphaIds.map(right => {
              const pair = pairs.get(`${left}:${right}`)
              const value = pair?.correlation ?? null
              const self = left === right
              const description = self ? "自身不参与计算" : `${name(left)} → ${name(right)}：${value === null ? correlationReasons[pair?.reason || ""] || "暂无结果" : value}`
              return <td key={right} title={description} aria-label={description}
                style={!self && value !== null ? { backgroundColor: `rgba(${value < 0 ? "59, 130, 246" : "16, 185, 129"}, ${0.06 + Math.abs(value) * 0.22})` } : undefined}
                className={`min-w-32 border-b border-r px-4 py-3 font-mono tabular-nums ${self ? "bg-muted/60 text-muted-foreground" : value === null ? "bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" : ""}`}>
                {self ? "—" : value === null ? "未知" : value.toFixed(4)}
              </td>
            })}
          </tr>)}</tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">蓝色为负相关，绿色为零或正相关，颜色越深绝对值越大。未知单元格可悬停查看原因。</p>
    </CardContent>
  </Card>
}
