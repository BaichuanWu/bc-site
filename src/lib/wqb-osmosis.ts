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

export type SyncReceipt = {
  status: string
  startedAt: string
  completedAt: string
  platformUpdates: number
  receiptSaved?: boolean
  localSync: { matchedAlphas: number; updatedRecords: number; missingAllocatedAlphaIds: string[] }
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
