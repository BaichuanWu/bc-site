// Consultant score history transforms (no imports: tested by scripts/test-wqb-scores.mjs).

export type ScoreValue = number | null

export type DailyScore = {
  recordDate: string
  weightFactor: ScoreValue
  valueFactor: ScoreValue
  dailyOsmosisRank: ScoreValue
  combinedAlphaPerformance: ScoreValue
  combinedPowerPoolAlphaPerformance: ScoreValue
  combinedSelectedAlphaPerformance: ScoreValue
  combinedOsmosisPerformance: ScoreValue
  quarter: string | null
  source: string
  fetchedAt: string
}

type UpdateBase = {
  updateDate: string
  previousRecordDate: string | null
  dateRange: string | null
  windowBasis: string
  announcementId: string | null
  source: string
  fetchedAt: string
}

export type CombinedUpdate = UpdateBase & {
  combinedAlphaPerformance: ScoreValue
  combinedPowerPoolAlphaPerformance: ScoreValue
  combinedSelectedAlphaPerformance: ScoreValue
  combinedOsmosisPerformance: ScoreValue
  performanceCutoff: string | null
  osmosisWindowStart: string | null
  osmosisCutoff: string | null
}

export type ValueFactorUpdate = UpdateBase & {
  valueFactor: ScoreValue
  windowStart: string | null
  windowEnd: string | null
}

export type ScoreHistory = {
  userId: string | null
  startDate: string | null
  endDate: string | null
  daily: DailyScore[]
  combined: CombinedUpdate[]
  valueFactor: ValueFactorUpdate[]
}

export const COMBINED_METRICS = [
  { key: "combinedAlphaPerformance", label: "CAP", title: "Combined Alpha Performance", color: "#38bdf8" },
  { key: "combinedPowerPoolAlphaPerformance", label: "PPA", title: "Combined Power Pool Alpha Performance", color: "#a78bfa" },
  { key: "combinedSelectedAlphaPerformance", label: "Selected", title: "Combined Selected Alpha Performance", color: "#f59e0b" },
  { key: "combinedOsmosisPerformance", label: "COP", title: "Combined Osmosis Performance", color: "#34d399" },
] as const

export type CombinedKey = (typeof COMBINED_METRICS)[number]["key"]

export type LatestChange = { value: number; previous: number | null; change: number | null; date: string }

const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value)

/** Latest reported value of `key` and its change from the previous reported value (nulls skipped). */
export function latestChange<T>(rows: T[], key: keyof T, dateKey: keyof T): LatestChange | null {
  const reported = rows.filter(row => isNumber(row[key]))
  const last = reported[reported.length - 1]
  if (!last) return null
  const value = last[key] as unknown as number
  const prior = reported[reported.length - 2]
  const previous = prior ? (prior[key] as unknown as number) : null
  return { value, previous, change: previous == null ? null : value - previous, date: String(last[dateKey]) }
}

const DAY_MS = 86_400_000

/** Rows within `days` of the latest recordDate; null keeps everything. */
export function filterRecentDays<T extends { recordDate: string }>(rows: T[], days: number | null): T[] {
  if (days == null || !rows.length) return rows
  const latest = Date.parse(rows[rows.length - 1].recordDate)
  return rows.filter(row => latest - Date.parse(row.recordDate) < days * DAY_MS)
}

/** Adds `changes[key]` = value minus the last earlier row that reported `key` (null when missing). */
export function withChanges<T, K extends keyof T>(rows: T[], keys: readonly K[]): (T & { changes: Record<K, ScoreValue> })[] {
  return rows.map((row, index) => {
    const changes = Object.fromEntries(keys.map(key => {
      const current = row[key]
      const before = rows.slice(0, index).map(prior => prior[key] as unknown).filter(isNumber).pop()
      return [key, isNumber(current) && before !== undefined ? current - before : null]
    })) as Record<K, ScoreValue>
    return { ...row, changes }
  })
}

export const scoreText = (value: ScoreValue | undefined, digits = 2) =>
  isNumber(value) ? value.toFixed(digits) : "—"

export function signedText(value: ScoreValue | undefined, digits = 2): string {
  if (!isNumber(value)) return ""
  const text = Math.abs(value).toFixed(digits)
  if (Number(text) === 0) return `±${text}`
  return value > 0 ? `+${text}` : `-${text}`
}

const BASIS_LABELS: Record<string, string> = {
  announcement: "平台通知",
  announcement_partial: "通知（部分）",
  wqmanager: "WQ Manager",
  estimated_rule: "按规则估计",
  estimated_sequence: "按顺序估计",
  unknown: "未知",
}

export const basisLabel = (basis: string) => BASIS_LABELS[basis] ?? basis

export const isEstimatedBasis = (basis: string) => basis.startsWith("estimated") || basis === "unknown"

export function errorText(error: unknown): string {
  const detail = (error as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail
  return typeof detail === "string" ? detail : "请求失败，请检查连接后重试。"
}
