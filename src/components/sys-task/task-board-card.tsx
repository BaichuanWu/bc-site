"use client"

import { CalendarClockIcon, ChevronRightIcon, Loader2Icon } from "lucide-react"

import { WorkspaceLink } from "@/components/workspace/workspace-link"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TASK_STATE } from "@/lib/constants"
import {
  dbTimeToDate,
  formatDuration,
  formatLocal,
  isFailedState,
  runScheduleKey,
  scheduleTimeText,
  stateDotClass,
  triggerText,
  type TaskBoard,
} from "@/lib/sys-task-boards"
import { getStatusColor } from "@/lib/task-utils"
import { cn } from "@/lib/utils"

type TaskBoardCardProps = {
  board: TaskBoard
  offsetMinutes: number
  onOpen: (board: TaskBoard) => void
}

function RecentStrip({ board }: { board: TaskBoard }) {
  // Oldest on the left so the strip reads like a timeline.
  const runs = [...board.recent].reverse()
  return (
    <div className="flex items-center gap-1" aria-label="最近运行">
      {runs.map((run) => (
        <span
          key={run.id}
          title={`#${run.id} ${run.stateName} · ${run.createTime ?? ""}`}
          className={cn("h-2.5 w-2.5 rounded-full", stateDotClass(run.state))}
        />
      ))}
      {runs.length === 0 && <span className="text-xs text-muted-foreground">尚未运行</span>}
    </div>
  )
}

export function TaskBoardCard({ board, offsetMinutes, onOpen }: TaskBoardCardProps) {
  const latest = board.latest
  const failed = latest !== null && isFailedState(latest.state)
  const running = board.running > 0
  const started = dbTimeToDate(latest?.createTime, offsetMinutes)
  const ended = latest && latest.state !== TASK_STATE.RUNNING ? dbTimeToDate(latest.updateTime, offsetMinutes) : new Date()
  const latestKey = latest ? runScheduleKey(latest, board.schedules) : null

  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={() => onOpen(board)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          onOpen(board)
        }
      }}
      className={cn(
        "min-w-0 cursor-pointer gap-3 border-l-4 py-4 transition-shadow hover:shadow-md",
        failed ? "border-l-red-500" : running ? "border-l-blue-500" : "border-l-transparent",
      )}
    >
      <CardHeader className="gap-1 px-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="truncate text-sm font-semibold">{board.displayName}</CardTitle>
            <p className="truncate font-mono text-[11px] text-muted-foreground">{board.name}</p>
          </div>
          {latest && (
            <Badge variant="outline" className={cn("shrink-0 text-[10px]", getStatusColor(latest.state))}>
              {latest.state === TASK_STATE.RUNNING && <Loader2Icon className="mr-1 h-3 w-3 animate-spin" />}
              {latest.stateName}
            </Badge>
          )}
        </div>
        {board.schedules.length > 0 && (
          <div className="flex flex-col gap-0.5">
            {board.schedules.map((schedule) => (
              <div key={schedule.key} className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
                <Badge variant="secondary" className="h-4 shrink-0 px-1 text-[10px]">
                  <CalendarClockIcon className="mr-0.5 h-3 w-3" />
                  定时
                </Badge>
                <span className="min-w-0 truncate" title={schedule.displayName}>
                  {scheduleTimeText(schedule)}
                </span>
                <span className="ml-auto shrink-0">下次 {formatLocal(schedule.nextRunAt ? new Date(schedule.nextRunAt) : null)}</span>
              </div>
            ))}
          </div>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-2 px-4">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="min-w-0 text-muted-foreground">
            {latest
              ? `最近 ${formatLocal(started)} · ${formatDuration(started, ended)} · ${triggerText(latest.trigger, latestKey, board.schedules)}`
              : "尚未运行"}
          </span>
          {latest && (
            <WorkspaceLink
              href={`/dashboard/sys-task/${latest.id}`}
              onClick={(event) => event.stopPropagation()}
              onKeyDown={(event) => event.stopPropagation()}
              className="flex shrink-0 items-center text-[11px] text-primary underline-offset-2 hover:underline"
            >
              #{latest.id} 详情
              <ChevronRightIcon className="h-3 w-3" />
            </WorkspaceLink>
          )}
        </div>
        <RecentStrip board={board} />
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
          <span>近 {board.window.days} 天</span>
          <span className="text-green-600">成功 {board.window.succeeded}</span>
          <span className={board.window.failed > 0 ? "text-red-600" : undefined}>失败 {board.window.failed}</span>
          {running && <span className="text-blue-600">运行中 {board.running}</span>}
          <span className="ml-auto">共 {board.total}</span>
        </div>
      </CardContent>
    </Card>
  )
}
