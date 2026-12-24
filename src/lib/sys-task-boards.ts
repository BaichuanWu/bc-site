import { TASK_STATE } from "@/lib/constants"

export type BoardSection = "scheduled" | "active" | "history"
export type RunTrigger = "schedule" | "catch_up" | "manual" | "workflow"

export type BoardRun = {
  id: number
  state: number
  stateName: string
  createTime: string | null
  updateTime: string | null
  trigger: RunTrigger | null
  scheduleKey: string | null
  displayName: string | null
}

export type BoardSchedule = {
  key: string
  displayName: string
  timezone: string
  hour: number | string | null
  minute: number | string | null
  dayOfWeek: string | null
  retries: number
  retryDelay: number
  catchUpAt: string | null
  nextRunAt: string | null
  lastRun: BoardRun | null
}

export type TaskBoard = {
  name: string
  displayName: string
  section: BoardSection
  total: number
  lastRunAt: string | null
  running: number
  window: { days: number; succeeded: number; failed: number }
  latest: BoardRun | null
  recent: BoardRun[]
  schedules: BoardSchedule[]
  runnable: boolean
}

export type TaskBoardsResponse = {
  items: TaskBoard[]
  schedulerEnabled: boolean
  generatedAt: string
  dbUtcOffsetMinutes: number
}

/** A row of the existing `/sys/tasks` list, as the drawer reads it. */
export type TaskListRow = {
  id: number | string
  name: string
  state: number | string
  stateName: string
  createTime: string
  updateTime: string
  context?: { meta?: { trigger?: string; scheduleKey?: string; displayName?: string } }
  result?: unknown
  errorLog?: string
}

export const SECTION_TITLES: Record<BoardSection, string> = {
  scheduled: "定时任务",
  active: "近 30 天运行",
  history: "历史任务",
}

const TRIGGER_TEXT: Record<RunTrigger, string> = {
  schedule: "定时",
  catch_up: "补跑",
  manual: "手动",
  workflow: "工作流",
}

const WEEKDAYS: Record<string, string> = { mon: "一", tue: "二", wed: "三", thu: "四", fri: "五", sat: "六", sun: "日" }
const WEEKDAY_INDEX: Record<string, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 }

export function isFailedState(state: number): boolean {
  return state === TASK_STATE.FAILED || state === TASK_STATE.ERROR
}

/** Dot colour for a run state. */
export function stateDotClass(state: number): string {
  if (state === TASK_STATE.SUCCESS) return "bg-green-500"
  if (isFailedState(state)) return "bg-red-500"
  if (state === TASK_STATE.RUNNING) return "bg-blue-500 animate-pulse"
  return "bg-muted-foreground/40"
}

/** Which schedule created a run: recorded key, else the schedule with the run's display name. */
export function runScheduleKey(
  run: { scheduleKey?: string | null; displayName?: string | null },
  schedules: BoardSchedule[],
): string | null {
  if (run.scheduleKey) return run.scheduleKey
  return schedules.find((s) => s.displayName === run.displayName)?.key ?? null
}

export function triggerText(trigger: string | null | undefined, scheduleKey: string | null, schedules: BoardSchedule[]): string {
  const schedule = schedules.find((s) => s.key === scheduleKey)
  if (!trigger) return schedule ? `${schedule.displayName}（旧记录）` : "未记录"
  const label = TRIGGER_TEXT[trigger as RunTrigger] ?? trigger
  return schedule ? `${label} · ${schedule.displayName}` : label
}

function pad(value: number | string | null): string {
  return String(value ?? 0).padStart(2, "0")
}

/** "每日 02:30 纽约" / "每周日 23:30 纽约". */
export function scheduleTimeText(schedule: BoardSchedule): string {
  const time = `${pad(schedule.hour)}:${pad(schedule.minute)}`
  const day = schedule.dayOfWeek ? `每周${WEEKDAYS[schedule.dayOfWeek] ?? schedule.dayOfWeek}` : "每日"
  return `${day} ${time} ${zoneLabel(schedule.timezone)}`
}

/** Short Chinese name of an IANA zone: "America/New_York" → "纽约". */
export function zoneLabel(timeZone: string): string {
  const name = new Intl.DateTimeFormat("zh-CN", { timeZone, timeZoneName: "shortGeneric" })
    .formatToParts(new Date(0))
    .find((part) => part.type === "timeZoneName")?.value
  return (name ?? timeZone).replace(/时间$/, "")
}

/** Database-local naive "YYYY-MM-DD HH:MM:SS" → Date (UTC instant). */
export function dbTimeToDate(value: string | null | undefined, offsetMinutes: number): Date | null {
  if (!value) return null
  const [day, clock = "00:00:00"] = value.split(" ")
  const instant = Date.parse(`${day}T${clock}Z`)
  if (Number.isNaN(instant)) return null
  return new Date(instant - offsetMinutes * 60_000)
}

export function formatLocal(date: Date | null, fallback = "-"): string {
  if (!date) return fallback
  return date.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })
}

/** Calendar day "YYYY-MM-DD" of an instant in the given zone. */
export function zoneDate(date: Date, timeZone: string): string {
  return date.toLocaleDateString("en-CA", { timeZone })
}

export function formatDuration(start: Date | null, end: Date | null): string {
  if (!start || !end) return "-"
  const seconds = Math.max(0, Math.round((end.getTime() - start.getTime()) / 1000))
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

/** One line from a run's error log or result. */
export function runSummary(row: TaskListRow): string {
  const error = (row.errorLog ?? "").trim()
  if (error) {
    // The last meaningful line is usually the exception; skip SQLAlchemy's link footer.
    const lines = error.split("\n").map((line) => line.trim()).filter((line) => line && !line.startsWith("(Background on this error"))
    return lines.pop() ?? error
  }
  if (row.result && typeof row.result === "object" && Object.keys(row.result).length > 0) {
    return JSON.stringify(row.result).slice(0, 160)
  }
  return ""
}

export type CalendarCell = { day: string; run: TaskListRow | null; status: "ran" | "missed" | "upcoming" | "off" }

function zoneParts(now: Date, timeZone: string): { day: string; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hour12: false }).format(now)
  const [h, m] = parts.split(":").map(Number)
  return { day: zoneDate(now, timeZone), minutes: h * 60 + m }
}

/** The last ``days`` calendar days in the given zone, newest first. */
function recentZoneDays(now: Date, days: number, timeZone: string): string[] {
  const result: string[] = []
  const [y, m, d] = zoneDate(now, timeZone).split("-").map(Number)
  for (let i = 0; i < days; i += 1) {
    result.push(new Date(Date.UTC(y, m - 1, d - i)).toISOString().slice(0, 10))
  }
  return result
}

/** Per day in the schedule's own time zone: the schedule's run, a missed firing, or a day it does not run. */
export function scheduleCalendar(
  schedule: BoardSchedule,
  runs: TaskListRow[],
  schedules: BoardSchedule[],
  offsetMinutes: number,
  now: Date,
  days = 14,
): CalendarCell[] {
  const timeZone = schedule.timezone
  const byDay = new Map<string, TaskListRow>()
  // Days before the task's earliest listed run were not tracked, so they are not "missed".
  let firstDay: string | null = null
  for (const run of runs) {
    const created = dbTimeToDate(run.createTime, offsetMinutes)
    const createdDay = created ? zoneDate(created, timeZone) : null
    if (createdDay && (firstDay === null || createdDay < firstDay)) firstDay = createdDay
  }
  for (const run of runs) {
    const meta = run.context?.meta
    const key = runScheduleKey({ scheduleKey: meta?.scheduleKey, displayName: meta?.displayName }, schedules)
    const created = dbTimeToDate(run.createTime, offsetMinutes)
    if (key !== schedule.key || !created) continue
    const day = zoneDate(created, timeZone)
    if (!byDay.has(day)) byDay.set(day, run)
  }
  const today = zoneParts(now, timeZone)
  const fireMinutes = Number(schedule.hour ?? 0) * 60 + Number(schedule.minute ?? 0)
  return recentZoneDays(now, days, timeZone).map((day) => {
    const run = byDay.get(day) ?? null
    if (run) return { day, run, status: "ran" }
    const weekday = new Date(`${day}T12:00:00Z`).getUTCDay()
    if (schedule.dayOfWeek && WEEKDAY_INDEX[schedule.dayOfWeek] !== weekday) return { day, run: null, status: "off" }
    if (firstDay === null || day < firstDay) return { day, run: null, status: "off" }
    const due = day < today.day || (day === today.day && today.minutes >= fireMinutes)
    return { day, run: null, status: due ? "missed" : "upcoming" }
  })
}
