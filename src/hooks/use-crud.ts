import * as React from "react"
import useSWR, { useSWRConfig } from "swr"
import { fetcher } from "@/lib/api"

export type SortEntry = { key: string; dir: 'asc' | 'desc' }
type CrudListResponse<T> = {
    items?: T[]
    total?: number
}

export function useCrudListRefresh(endpoint: string) {
    const { mutate } = useSWRConfig()

    return React.useCallback(
        async () => {
            // Revalidate without a data payload: retain rows and await the fetches.
            await mutate(
                (key: unknown) =>
                    typeof key === "string" && key.startsWith(`${endpoint}?`)
            )
        },
        [endpoint, mutate]
    )
}

export function useCrud<T extends { id: string | number }>(
    endpoint: string,
    additionalQueries: Record<string, unknown> = {},
    defaultPageSize: number = 20,
    listParams?: Record<string, string>
) {
    const [page, setPage] = React.useState(1)
    const [pageSize, setPageSize] = React.useState(defaultPageSize)
    const [sorts, setSorts] = React.useState<SortEntry[]>([])

    const queryParamsString = React.useMemo(() => {
        const params = new URLSearchParams(listParams)
        const qPayload: Record<string, unknown> = {}

        // Attach all hard filters preserving objects like { ge: 10 }
        Object.entries(additionalQueries).forEach(([key, val]) => {
            if (val !== "" && val !== "all" && val != null) {
                // Remove empty sub-objects if present like {}
                if (typeof val === 'object' && Object.keys(val).length === 0) return;
                qPayload[key] = val
            }
        })

        if (Object.keys(qPayload).length > 0) {
            params.set("query", JSON.stringify(qPayload))
        }

        const offset = (page - 1) * pageSize
        params.set("offset", String(offset))
        params.set("limit", String(pageSize))

        // Sorting params (comma-separated string for backend)
        if (sorts.length > 0) {
            params.set("sort", sorts.map(s => s.dir === 'desc' ? `-${s.key}` : s.key).join(','))
        }

        return params.toString()
    }, [page, pageSize, sorts, additionalQueries, listParams])

    const swrKey = endpoint ? `${endpoint}?${queryParamsString}` : null


    const { data: resultData, mutate, isLoading, isValidating } = useSWR<CrudListResponse<T>>(
        swrKey,
        fetcher,
        {
            keepPreviousData: true,
            dedupingInterval: 200,
            revalidateOnFocus: false,
            revalidateOnReconnect: false,
            revalidateIfStale: false
        }
    )

    const { data, total } = React.useMemo(() => {
        const listResult = resultData ?? null
        const resolvedData: T[] = Array.isArray(listResult?.items)
            ? listResult.items
            : []
        const resolvedTotal = listResult?.total || 0
        return { data: resolvedData, total: resolvedTotal }
    }, [resultData])

    // Sort helper that also resets page to avoid double requests
    const updateSorts = React.useCallback((updater: SortEntry[] | ((prev: SortEntry[]) => SortEntry[])) => {
        setSorts(updater)
        setPage(1)
    }, [])

    const result = React.useMemo(() => ({
        data,
        isLoading,
        isValidating,
        page,
        setPage,
        pageSize,
        setPageSize,
        total,
        sorts,
        updateSorts,
        mutate
    }), [
        data, isLoading, isValidating,
        page, pageSize, total, sorts, updateSorts,
        mutate
    ])

    return result
}
