import type { TaskEventRecord } from "@/types/task"

/** Events fetched per page on the task detail page. */
export const TASK_EVENT_PAGE_SIZE = 200

export type TaskEventPage = {
    /** Events in chronological order (oldest first). */
    events: TaskEventRecord[]
    /** Events older than this page that are not loaded yet. */
    olderRemaining: number
}

const isValidEventId = (value: unknown): value is number =>
    typeof value === "number" && Number.isInteger(value) && value > 0

/**
 * Build the events URL for the newest page, or for the page just before
 * `beforeEventId`. Cursor paging stays stable while live events keep arriving.
 */
export function buildTaskEventPageUrl(taskId: number, beforeEventId?: number): string {
    const params = new URLSearchParams({
        limit: String(TASK_EVENT_PAGE_SIZE),
        sort: "-id",
    })
    if (isValidEventId(beforeEventId)) {
        params.set("query", JSON.stringify({ id: { lt: beforeEventId } }))
    }
    return `/sys/tasks/${taskId}/events?${params.toString()}`
}

/** Convert a newest-first API response into a chronological page. */
export function toTaskEventPage(response: unknown): TaskEventPage {
    const record = response as { items?: unknown; total?: unknown } | null
    const items = Array.isArray(response)
        ? response
        : Array.isArray(record?.items)
            ? record.items
            : []
    const events = [...(items as TaskEventRecord[])].reverse()
    const total = typeof record?.total === "number" ? record.total : events.length
    return { events, olderRemaining: Math.max(0, total - events.length) }
}

/** Smallest persisted event id among the loaded events. */
export function getOldestTaskEventId(events: readonly TaskEventRecord[]): number | undefined {
    let oldest: number | undefined
    for (const event of events) {
        const id = event.eventId
        if (isValidEventId(id) && (oldest === undefined || id < oldest)) oldest = id
    }
    return oldest
}
