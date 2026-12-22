'use client'

import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { Activity, ChevronDownIcon, ChevronRightIcon, Loader2Icon, RefreshCcwIcon, SearchIcon } from 'lucide-react'

import { PageShell } from '@/components/common/page-shell'
import { TaskBoardCard } from '@/components/sys-task/task-board-card'
import { TaskRunsDrawer } from '@/components/sys-task/task-runs-drawer'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useWorkspaceTabTitle } from '@/hooks/use-workspace-tab-title'
import { fetcher } from '@/lib/api'
import { SECTION_TITLES, type BoardSection, type TaskBoard, type TaskBoardsResponse } from '@/lib/sys-task-boards'

const SECTIONS: BoardSection[] = ['scheduled', 'active', 'history']

function matches(board: TaskBoard, search: string): boolean {
    const needle = search.trim().toLowerCase()
    if (!needle) return true
    return board.name.toLowerCase().includes(needle) || board.displayName.toLowerCase().includes(needle)
}

export default function SystemTaskPage() {
    useWorkspaceTabTitle('/dashboard/sys-task', 'System Tasks')
    const { data, isLoading, mutate } = useSWR<TaskBoardsResponse>('/sys/tasks/boards', fetcher, { refreshInterval: 10_000 })
    const [search, setSearch] = useState('')
    const [showHistory, setShowHistory] = useState(false)
    const [openName, setOpenName] = useState<string | null>(null)

    const grouped = useMemo(() => {
        const result: Record<BoardSection, TaskBoard[]> = { scheduled: [], active: [], history: [] }
        for (const board of data?.items ?? []) {
            if (matches(board, search)) result[board.section].push(board)
        }
        return result
    }, [data, search])

    // Follow refreshed data so the drawer header stays current.
    const openBoard = data?.items.find((board) => board.name === openName) ?? null
    const offset = data?.dbUtcOffsetMinutes ?? 0
    const historyOpen = showHistory || search.trim() !== ''

    return (
        <PageShell>
            <div className="flex flex-wrap items-center gap-3">
                <Activity className="h-5 w-5" />
                <h1 className="text-xl font-semibold">System Tasks</h1>
                {data && (
                    <Badge variant="outline" className={data.schedulerEnabled ? 'text-green-600' : 'text-muted-foreground'}>
                        {data.schedulerEnabled ? '定时调度已开启' : '定时调度未开启'}
                    </Badge>
                )}
                <div className="relative ml-auto w-64">
                    <SearchIcon className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="任务名称" className="h-9 pl-8" />
                </div>
                <Button variant="outline" size="sm" className="h-9 gap-1" onClick={() => mutate()}>
                    <RefreshCcwIcon className="h-4 w-4" />
                    刷新
                </Button>
            </div>

            {isLoading && (
                <div className="flex h-[40vh] items-center justify-center">
                    <Loader2Icon className="h-8 w-8 animate-spin opacity-20" />
                </div>
            )}

            {SECTIONS.map((section) => {
                const boards = grouped[section]
                if (boards.length === 0) return null
                const collapsible = section === 'history'
                const open = !collapsible || historyOpen
                return (
                    <section key={section} className="flex flex-col gap-3">
                        <button
                            type="button"
                            disabled={!collapsible}
                            onClick={() => setShowHistory(!showHistory)}
                            className="flex items-center gap-1 text-left text-sm font-medium text-muted-foreground disabled:cursor-default"
                        >
                            {collapsible && (open ? <ChevronDownIcon className="h-4 w-4" /> : <ChevronRightIcon className="h-4 w-4" />)}
                            {SECTION_TITLES[section]}
                            <span className="font-normal">（{boards.length}）</span>
                        </button>
                        {open && (
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                                {boards.map((board) => (
                                    <TaskBoardCard key={board.name} board={board} offsetMinutes={offset} onOpen={(b) => setOpenName(b.name)} />
                                ))}
                            </div>
                        )}
                    </section>
                )
            })}

            <TaskRunsDrawer board={openBoard} offsetMinutes={offset} onClose={() => setOpenName(null)} onChanged={() => mutate()} />
        </PageShell>
    )
}
