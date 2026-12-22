import type { WqbPnlProfile } from "@/lib/wqb-pnl-profile"

export type OsmosisMember = {
  id: number
  wqbAlphaId: string
  region: string
  delay: number
  universe: string
  points: number
  weight?: number
  status?: string | null
  submittedAt?: string | null
  expression: string
  settings: Record<string, unknown>
  sharpe: number | null
  fitness: number | null
  turnover: number | null
  margin: number | null
  pnlProfile?: WqbPnlProfile
}

export type AllocationHistoryReceipt =
  | {
      status: "recorded"
      source: "page_read" | "full_read"
      observation: "created" | "updated" | "refreshed" | "kept_newer" | "kept_before_lock"
      recordDate: string
      changedFromPreviousDay: boolean
    }
  | { status: "failed"; error: string }

const KEPT_TEXT: Record<string, string> = {
  kept_newer: "当日已有更新的读取，未覆盖",
  kept_before_lock: "周日锁定前的读取已保留，未覆盖",
}

/** One-line Chinese summary of where the sync's allocation read went in the per-day history. */
export function allocationHistoryText(receipt: AllocationHistoryReceipt | undefined): string {
  if (!receipt) return ""
  if (receipt.status === "failed") return `分配历史未保存：${receipt.error}`
  const read = receipt.source === "full_read" ? "（已补读全部区域）" : ""
  const kept = KEPT_TEXT[receipt.observation]
  if (kept) return `分配历史 ${receipt.recordDate} · ${kept}${read}`
  const change = receipt.changedFromPreviousDay ? "较前一日有变化" : "与前一日相同"
  return `分配历史 ${receipt.recordDate} 已保存 · ${change}${read}`
}

export type SyncReceipt = {
  status: string
  startedAt: string
  completedAt: string
  platformUpdates: number
  receiptSaved?: boolean
  localSync: { matchedAlphas: number; updatedRecords: number; missingAllocatedAlphaIds: string[] }
  allocationHistory?: AllocationHistoryReceipt
}
export type OsmosisScope = {
  region: string; delay: number; points: number; memberCount: number
  members: OsmosisMember[]; lastSync: SyncReceipt | null
}
export type OsmosisOverview = {
  readAt: string; source: string; scopes: OsmosisScope[]; memberCount: number
  duplicateBindings: number
  actualPerformance: { status: string; reason: string }
}
export type CurvePoint = { date: string; pnl: number | null; drawdown: number | null; change: number | null }
export type ReplayMetrics = {
  sharpe: number | null; totalChange: number; maxDrawdownProxy: number | null
  observations: number; firstDate: string; lastDate: string
  annualSharpes: Record<string, number | null>
  coverage: { continuousObservedPath: boolean; excludedAlignmentIntervals: number; knownMissingIntervals: number }
}
export type OsmosisReplay = {
  readAt: string; kind: string; sample: string; scale: string; fees: string
  weighted: { points: CurvePoint[]; metrics: ReplayMetrics } | null
  equalWeight: { points: CurvePoint[]; metrics: ReplayMetrics } | null
  missingMembers: { wqbAlphaId: string; reason: string }[]
  unavailable?: string; limitations: string[]
}
export type PointPlan = {
  scopes: { region: string; delay: number }[]
  baselinePoints: Record<string, number>
  targetPoints: Record<string, number>
}
export type PlanPreview = {
  status: string; observedAt: string; platformUpdates: number
  rules: { minimumScopes: number; minimumAlphas: number; pointsPerScope: number }
  changes: { wqbAlphaId: string; before: number; after: number }[]
}
export type ApplyReceipt = {
  status: string; completedAt: string; updates: unknown[]; error?: string
  localSync?: SyncReceipt["localSync"]; localSyncError?: string
}

export const scopeKey = (scope: { region: string; delay: number }) => `${scope.region}:D${scope.delay}`
export const numberText = (value: number | null | undefined, digits = 2) =>
  value == null || !Number.isFinite(value) ? "—" : value.toFixed(digits)
export const percentText = (value: number | null | undefined) =>
  value == null ? "—" : `${numberText(value * 100)}%`

export function currentPlan(scopes: OsmosisScope[]): PointPlan {
  const points = Object.fromEntries(scopes.flatMap(s => s.members.map(m => [m.wqbAlphaId, m.points])))
  return { scopes: scopes.map(({ region, delay }) => ({ region, delay })), baselinePoints: points, targetPoints: { ...points } }
}

export function errorText(error: unknown): string {
  const detail = (error as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail
  return typeof detail === "string" ? detail : "请求失败，请检查连接后重试。"
}
