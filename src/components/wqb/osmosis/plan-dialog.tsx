"use client"

import * as React from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import { apiClient } from "@/lib/api"
import { currentPlan, errorText, type ApplyReceipt, type OsmosisScope, type PlanPreview, type PointPlan } from "@/lib/wqb-osmosis"

export function PlanDialog({ scopes, open, onClose, onApplied }: { scopes: OsmosisScope[]; open: boolean; onClose: () => void; onApplied: () => Promise<unknown> }) {
  const [text, setText] = React.useState("")
  const [preview, setPreview] = React.useState<PlanPreview | null>(null)
  const [reviewed, setReviewed] = React.useState<PointPlan | null>(null)
  const [confirmed, setConfirmed] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState("")
  const [receipt, setReceipt] = React.useState<ApplyReceipt | null>(null)
  const wasOpen = React.useRef(false)
  React.useEffect(() => {
    if (open && !wasOpen.current) { setText(JSON.stringify(currentPlan(scopes), null, 2)); setPreview(null); setReviewed(null); setConfirmed(false); setError(""); setReceipt(null) }
    wasOpen.current = open
  }, [open, scopes])

  async function inspect() {
    setBusy(true); setError(""); setPreview(null); setReviewed(null); setConfirmed(false); setReceipt(null)
    try {
      const plan = JSON.parse(text) as PointPlan
      const result = await apiClient.post("/quants/wqb/osmosis/plans/preview", plan) as unknown as PlanPreview
      setPreview(result); setReviewed(plan)
    } catch (e) { setError(e instanceof SyntaxError ? "方案必须是有效 JSON。" : errorText(e)) }
    finally { setBusy(false) }
  }
  async function apply() {
    if (!confirmed || !reviewed || !preview || !preview.changes.length) return
    setBusy(true); setError("")
    // Disarm before sending: transport failure must never leave a one-click retry.
    setConfirmed(false); setPreview(null)
    try {
      const result = await apiClient.post("/quants/wqb/osmosis/plans/apply", { ...reviewed, execute: true }) as unknown as ApplyReceipt
      setReceipt(result)
      await onApplied()
    } catch (e) { setError(`${errorText(e)} 应用结果未确认；请先同步并核对平台，不要直接重放。`) }
    finally { setBusy(false) }
  }
  return <Dialog open={open} onOpenChange={value => { if (!value && !busy) onClose() }}>
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
      <DialogHeader><DialogTitle>预览与应用点数方案</DialogTitle><DialogDescription>编辑完整目标点数。预览只读取并检查；只有确认后的“应用方案”会更改平台点数。未列入 targetPoints 的当前成员将被清零。</DialogDescription></DialogHeader>
      <p className="text-xs text-muted-foreground">默认载入当前分配，不生成替代方案。baselinePoints 用于检测并发变化；scopes 明确本次影响范围。</p>
      <Textarea aria-label="完整点数方案 JSON" className="h-56 font-mono text-xs" value={text} disabled={busy} onChange={e => { setText(e.target.value); setPreview(null); setReviewed(null); setConfirmed(false); setReceipt(null) }} />
      <Button variant="outline" disabled={busy} onClick={() => void inspect()}>{busy ? "正在处理…" : "检查并预览方案"}</Button>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {preview && <div className="space-y-3 rounded-lg border p-3 text-sm">
        <p className="font-medium">预览通过 · {preview.changes.length} 项变更 · 平台写入 0 次</p>
        <p className="text-xs text-muted-foreground">预览依据本地数据；应用时将再次核验平台当前状态。</p>
        <p className="text-xs text-muted-foreground">当前官方规则：至少 {preview.rules.minimumScopes} 个范围，每范围至少 {preview.rules.minimumAlphas} 个成员及 {preview.rules.pointsPerScope.toLocaleString()} 点。</p>
        <div className="max-h-48 overflow-y-auto">{preview.changes.map(c => <div key={c.wqbAlphaId} className="flex justify-between border-b py-2 font-mono text-xs"><span>{c.wqbAlphaId}</span><span>{c.before.toLocaleString()} → {c.after.toLocaleString()}</span></div>)}</div>
        {preview.changes.length > 0 ? <><label className="flex items-start gap-2 text-xs"><Checkbox checked={confirmed} onCheckedChange={v => setConfirmed(v === true)} /><span>我已核对全部变更，确认应用到平台。保存成功不代表计分已即时生效。</span></label><Button disabled={!confirmed || busy} onClick={() => void apply()}>应用方案</Button></> : <p className="text-xs text-muted-foreground">与当前分配相同，无需应用。更新本地缓存请使用“同步平台点数”。</p>}
      </div>}
      {receipt && <div role="status" className="space-y-2 rounded-lg border p-3 text-sm"><p className="font-medium">{receipt.status === "verified" ? "平台及本地点数已回读验证" : "应用未完成，请核对回执"}</p><p>已确认更新 {receipt.updates.length} 项，本地更新 {receipt.localSync?.updatedRecords ?? "未知"} 条。</p>{receipt.error && <p className="text-destructive">{receipt.error}</p>}{receipt.localSyncError && <p className="text-destructive">{receipt.localSyncError}</p>}</div>}
    </DialogContent>
  </Dialog>
}
