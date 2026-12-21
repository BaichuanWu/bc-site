"use client"

import * as React from "react"
import { apiClient } from "@/lib/api"
import { errorText } from "@/lib/wqb-osmosis"
import type { SAPlan, SAPlanningInput } from "@/lib/wqb-sa-planning"

export const SA_PLANNING_TASK = "sa_planning_preview"
const STORAGE_KEY = "sa-planning-task"
const POLL_MS = 2000
const STATE_DONE = 20
const FAILED_STATES = new Set([15, 30])

export type SAPlanningProgress = { taskId: number; percent: number; message: string }
type StoredTask = { taskId: number; request: SAPlanningInput }
type TaskRow = { state: number; progress?: number | null; errorLog?: string | null }
type TaskEvent = { message?: string | null; progress?: number | null }

function readStored(): StoredTask | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    const value = raw ? JSON.parse(raw) as StoredTask : null
    return value && Number.isInteger(value.taskId) && value.request ? value : null
  } catch {
    return null
  }
}

/** Run SA planning as a background task, poll its progress and load the stored plan. */
export function useSAPlanningTask(onPlan: (plan: SAPlan, request: SAPlanningInput) => void, onError: (message: string) => void) {
  const [progress, setProgress] = React.useState<SAPlanningProgress | null>(null)
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const handlers = React.useRef({ onPlan, onError })
  React.useEffect(() => { handlers.current = { onPlan, onError } }, [onPlan, onError])

  const stop = React.useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    sessionStorage.removeItem(STORAGE_KEY)
    setProgress(null)
  }, [])

  const poll = React.useCallback((stored: StoredTask) => {
    const tick = async () => {
      try {
        const task = await apiClient.get(`/sys/tasks/${stored.taskId}`) as unknown as TaskRow
        if (task.state === STATE_DONE) {
          const plan = await apiClient.get(`/quants/wqb/sa-planning/plans/${stored.taskId}`, { timeout: 0 }) as unknown as SAPlan
          stop()
          handlers.current.onPlan(plan, stored.request)
          return
        }
        if (FAILED_STATES.has(task.state)) {
          stop()
          handlers.current.onError(task.errorLog || "规划任务失败，请重新计算。")
          return
        }
        // Stage text ("EUR 读取 PnL x/N") lives only on task events, not the task row.
        const events = await apiClient.get(`/sys/tasks/${stored.taskId}/events`, { params: { limit: 1, sort: "-id" } }) as unknown as { items?: TaskEvent[] }
        const latest = events.items?.[0]
        setProgress({
          taskId: stored.taskId,
          percent: latest?.progress ?? task.progress ?? 0,
          message: latest?.message || (task.state === 10 ? "计算中…" : "排队中…"),
        })
      } catch (cause) {
        stop()
        handlers.current.onError(errorText(cause))
        return
      }
      timer.current = setTimeout(() => void tick(), POLL_MS)
    }
    setProgress({ taskId: stored.taskId, percent: 0, message: "已提交后台任务…" })
    void tick()
  }, [stop])

  // Resume a task started before a reload; unmount only stops polling, not the task.
  React.useEffect(() => {
    const stored = readStored()
    if (stored) poll(stored)
    return () => { if (timer.current) clearTimeout(timer.current) }
  }, [poll])

  const start = React.useCallback(async (request: SAPlanningInput) => {
    const response = await apiClient.post(`/sys/tasks/run/${SA_PLANNING_TASK}`, {
      kwargs: request, displayName: "SA 提交规划",
    }) as unknown as { taskId: number }
    const stored = { taskId: response.taskId, request }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(stored))
    poll(stored)
  }, [poll])

  return { progress, start, cancel: stop }
}
