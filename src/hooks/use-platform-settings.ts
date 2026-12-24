import * as React from "react"
import useSWRImmutable from "swr/immutable"
import { fetcher } from "@/lib/api"
import { platformOptions, type PlatformSettings } from "@/lib/wqb-platform"

/** Filter options from the WQB platform settings; empty until loaded. */
export function usePlatformOptions() {
  const { data, error, mutate } = useSWRImmutable<PlatformSettings>("/quants/wqb/platform-settings", fetcher)
  const options = React.useMemo(() => platformOptions(data), [data])
  return { ...options, error, retry: mutate }
}
