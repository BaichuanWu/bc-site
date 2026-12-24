"use client"

import { useState } from "react"
import useSWR from "swr"
import { ChevronLeftIcon, ChevronRightIcon, PlayIcon, RotateCcwIcon, SquareIcon } from "lucide-react"
import { toast } from "sonner"

import { WorkspaceLink } from "@/components/workspace/workspace-link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useTaskAction } from "@/hooks/use-task-action"
import { apiClient, fetcher } from "@/lib/api"
import { TASK_STATE } from "@/lib/constants"
import {
  dbTimeToDate,
  formatDuration,
  formatLocal,
  isFailedState,
  runScheduleKey,
  runSummary,
  scheduleCalendar,
  scheduleTimeText,
  stateDotClass,
  triggerText,
  zoneLabel,
  type BoardSchedule,
  type TaskBoard,
  type TaskListRow,
} from "@/lib/sys-task-boards"
import { getStatusColor } from "@/lib/task-utils"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 20
const CALENDAR_DAYS = 14
const CALENDAR_RUNS = 80
const STATE_FILTERS: { label: string; states: number[] | null }[] = [
  { label: "全部", states: null },
  { label: "失败", states: [TASK_STATE.FAILED, TASK_STATE.ERROR] },
  { label: "运行中", states: [TASK_STATE.RUNNING] },
  { label: "成功", states: [TASK_STATE.SUCCESS] },
]

type ListResponse = { items: TaskListRow[]; total: number }

function listUrl(name: string, states: number[] | null, offset: number, limit: number): string {
  const query: Record<string, unknown> = { name }
  if (states) query.state = states.length === 1 ? states[0] : { in: states }
  return `/sys/tasks?query=${encodeURIComponent(JSON.stringify(query))}&offset=${offset}&limit=${limit}&sort=-id`
}

function ScheduleCalendar({ board, offsetMinutes }: { board: TaskBoard; offsetMinutes: number }) {
  const { data } = useSWR<ListResponse>(listUrl(board.name, null, 0, CALENDAR_RUNS), fetcher, { refreshInterval: 30_000 })
  const runs = data?.items ?? []
  const now = new Date()
  const days = scheduleCalendar(board.schedules[0], runs, board.schedules, offsetMinutes, now, CALENDAR_DAYS)
    .map((cell) => cell.day)
    .reverse()
  return (
    <div className="flex flex-col gap-2">
      <div className="text-xs font-medium">近 {CALENDAR_DAYS} 天定时运行（{zoneLabel(board.schedules[0].timezone)}日期）</div>
      <div className="overflow-x-auto">
        <table className="text-[11px]">
          <thead>
            <tr>
              <th className="pr-2 text-left font-normal text-muted-foreground" />
              {days.map((day) => (
                <th key={day} className="w-6 text-center font-normal text-muted-foreground">{day.slice(8)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {board.schedules.map((schedule) => (
              <CalendarRow key={schedule.key} schedule={schedule} board={board} runs={runs} offsetMinutes={offsetMinutes} now={now} />
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex gap-3 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-green-500" />成功</span>
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-red-500" />失败</span>
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full border border-red-500" />应运行未运行</span>
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full border border-muted-foreground/40" />未到时间</span>
      </div>
    </div>
  )
}

function CalendarRow({ schedule, board, runs, offsetMinutes, now }: {
  schedule: BoardSchedule
  board: TaskBoard
  runs: TaskListRow[]
  offsetMinutes: number
  now: Date
}) {
  const cells = scheduleCalendar(schedule, runs, board.schedules, offsetMinutes, now, CALENDAR_DAYS).reverse()
  return (
    <tr>
      <td className="whitespace-nowrap pr-2 text-muted-foreground" title={scheduleTimeText(schedule)}>{schedule.displayName}</td>
      {cells.map((cell) => (
        <td key={cell.day} className="h-6 text-center">
          {cell.run ? (
            <WorkspaceLink href={`/dashboard/sys-task/${cell.run.id}`}>
              <span
                title={`${cell.day} #${cell.run.id} ${cell.run.stateName}`}
                className={cn("inline-block h-3 w-3 rounded-full", stateDotClass(Number(cell.run.state)))}
              />
            </WorkspaceLink>
          ) : cell.status === "missed" ? (
            <span title={`${cell.day} 应运行未运行`} className="inline-block h-3 w-3 rounded-full border border-red-500" />
          ) : cell.status === "upcoming" ? (
            <span title={`${cell.day} 未到时间`} className="inline-block h-3 w-3 rounded-full border border-muted-foreground/40" />
          ) : (
            <span className="inline-block h-3 w-3" />
          )}
        </td>
      ))}
    </tr>
  )
}

function RunActions({ row, onChanged }: { row: TaskListRow; onChanged: () => void }) {
  const { runTask } = useTaskAction()
  const state = Number(row.state)
  if (isFailedState(state)) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="h-6 px-1.5 text-[11px]"
        onClick={() => runTask(() => apiClient.post(`/sys/tasks/recover/${row.id}`), { onTaskStarted: onChanged })}
      >
        <RotateCcwIcon className="h-3 w-3" />
        恢复
      </Button>
    )
  }
  if (state === TASK_STATE.RUNNING) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="h-6 px-1.5 text-[11px]"
        onClick={async () => {
          try {
            await apiClient.post(`/sys/tasks/stop/${row.id}`)
            toast.success(`已发送停止信号 #${row.id}`)
            onChanged()
          } catch {
            toast.error(`停止失败 #${row.id}`)
          }
        }}
      >
        <SquareIcon className="h-3 w-3" />
        停止
      </Button>
    )
  }
  return null
}

function RunsTable({ board, offsetMinutes }: { board: TaskBoard; offsetMinutes: number }) {
  const [filter, setFilter] = useState(0)
  const [page, setPage] = useState(0)
  const { data, isLoading, mutate } = useSWR<ListResponse>(
    listUrl(board.name, STATE_FILTERS[filter].states, page * PAGE_SIZE, PAGE_SIZE),
    fetcher,
    { refreshInterval: 10_000 },
  )
  const rows = data?.items ?? []
  const total = data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1">
        {STATE_FILTERS.map((option, index) => (
          <Button
            key={option.label}
            variant={index === filter ? "secondary" : "ghost"}
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => {
              setFilter(index)
              setPage(0)
            }}
          >
            {option.label}
          </Button>
        ))}
        <span className="ml-auto text-xs text-muted-foreground">{data ? `共 ${total} 次` : "加载中…"}</span>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16">ID</TableHead>
            <TableHead>触发</TableHead>
            <TableHead>开始（本地）</TableHead>
            <TableHead>耗时</TableHead>
            <TableHead>状态</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => {
            const meta = row.context?.meta
            const key = runScheduleKey({ scheduleKey: meta?.scheduleKey, displayName: meta?.displayName }, board.schedules)
            const state = Number(row.state)
            const started = dbTimeToDate(row.createTime, offsetMinutes)
            const ended = state === TASK_STATE.RUNNING ? new Date() : dbTimeToDate(row.updateTime, offsetMinutes)
            const summary = runSummary(row)
            return (
              <TableRow key={row.id} className="align-top">
                <TableCell className="font-mono text-xs">
                  <WorkspaceLink href={`/dashboard/sys-task/${row.id}`} className="text-primary underline underline-offset-2">
                    {row.id}
                  </WorkspaceLink>
                </TableCell>
                <TableCell className="text-xs">{triggerText(meta?.trigger, key, board.schedules)}</TableCell>
                <TableCell className="whitespace-nowrap text-xs">{formatLocal(started)}</TableCell>
                <TableCell className="text-xs">{formatDuration(started, ended)}</TableCell>
                <TableCell className="max-w-[220px] text-xs">
                  <Badge variant="outline" className={cn("text-[10px]", getStatusColor(state))}>{row.stateName}</Badge>
                  {summary && (
                    <p className={cn("mt-1 truncate", isFailedState(state) ? "text-red-600" : "text-muted-foreground")} title={summary}>
                      {summary}
                    </p>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <RunActions row={row} onChanged={() => mutate()} />
                    <Button asChild variant="ghost" size="sm" className="h-6 px-1.5 text-[11px]">
                      <WorkspaceLink href={`/dashboard/sys-task/${row.id}`}>
                        详情
                        <ChevronRightIcon className="h-3 w-3" />
                      </WorkspaceLink>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
          {!isLoading && data && rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-xs text-muted-foreground">没有运行记录</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      <div className="flex items-center justify-end gap-2 text-xs">
        <Button variant="ghost" size="sm" className="h-7 px-2" disabled={page === 0} onClick={() => setPage(page - 1)}>
          <ChevronLeftIcon className="h-3.5 w-3.5" />
        </Button>
        <span>{page + 1} / {pages}</span>
        <Button variant="ghost" size="sm" className="h-7 px-2" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>
          <ChevronRightIcon className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  )
}

type TaskRunsDrawerProps = {
  board: TaskBoard | null
  offsetMinutes: number
  onClose: () => void
  onChanged: () => void
}

export function TaskRunsDrawer({ board, offsetMinutes, onClose, onChanged }: TaskRunsDrawerProps) {
  const { runNamedTask, isLoading } = useTaskAction()
  return (
    <Sheet open={board !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-2xl">
        {board && (
          <>
            <SheetHeader className="gap-1">
              <SheetTitle>{board.displayName}</SheetTitle>
              <SheetDescription className="font-mono text-xs">{board.name}</SheetDescription>
              {board.schedules.length > 0 && (
                <div className="flex flex-col gap-1 pt-2 text-xs text-muted-foreground">
                  {board.schedules.map((schedule) => (
                    <div key={schedule.key} className="flex flex-wrap items-center gap-x-2">
                      <Badge variant="secondary" className="h-4 px-1 text-[10px]">定时</Badge>
                      <span className="text-foreground">{schedule.displayName}</span>
                      <span>{scheduleTimeText(schedule)}</span>
                      <span>· 下次 {formatLocal(schedule.nextRunAt ? new Date(schedule.nextRunAt) : null)}（本地）</span>
                      <span>· 失败重试 {schedule.retries} 次</span>
                      {schedule.catchUpAt && <span>· 启动补跑（{zoneLabel(schedule.timezone)} {schedule.catchUpAt} 后）</span>}
                    </div>
                  ))}
                </div>
              )}
              {board.schedules.length > 0 && board.runnable && (
                <div className="pt-2">
                  <Button
                    size="sm"
                    className="h-7 gap-1 text-xs"
                    disabled={isLoading}
                    onClick={() => runNamedTask(board.name, { displayName: board.displayName }, { onTaskStarted: onChanged })}
                  >
                    <PlayIcon className="h-3.5 w-3.5" />
                    立即运行
                  </Button>
                </div>
              )}
            </SheetHeader>
            <div className="flex flex-col gap-6 px-4 pb-6">
              {board.schedules.length > 0 && <ScheduleCalendar board={board} offsetMinutes={offsetMinutes} />}
              <RunsTable key={board.name} board={board} offsetMinutes={offsetMinutes} />
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
