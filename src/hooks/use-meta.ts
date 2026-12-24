import useSWRImmutable from "swr/immutable"
import { fetcher } from "@/lib/api"
import type { AlphaMeta } from "@/lib/wqb-alpha-meta"

type SystemMeta = { models: { QuantsWqbAlpha: AlphaMeta } }

/** Alpha names and values published by bc-wqb; undefined until loaded. */
export function useAlphaMeta(): AlphaMeta | undefined {
  return useSWRImmutable<SystemMeta>("/meta", fetcher).data?.models.QuantsWqbAlpha
}
