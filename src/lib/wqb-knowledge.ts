import type { FilterClause, SearchFilterItem } from "@/components/common/query-filters"

export const knowledgeFilterItems: SearchFilterItem[] = [
  { key: "title", label: "Title", operators: ["ilike"] },
  { key: "identity", label: "Identity", operators: ["ilike"] },
  { key: "text", label: "Content", operators: ["ilike"] },
  { key: "kind", label: "内容类型", options: [{ label: "可复用知识", value: "KNOWLEDGE" }, { label: "文档", value: "DOCUMENT" }] },
  { key: "documentRole", label: "文档用途", operators: ["eq"] },
  { key: "region", label: "Region", operators: ["eq"] },
  { key: "delay", label: "Delay", type: "number", operators: ["eq"] },
  { key: "universe", label: "Universe", operators: ["eq"] },
  { key: "category", label: "Category", operators: ["eq"] },
  { key: "dataset", label: "Dataset", operators: ["eq"] },
  { key: "datafield", label: "Field", operators: ["eq"] },
  { key: "topic", label: "Topic", operators: ["eq"] },
]

export function normalizeKnowledgeFilters(filters: Record<string, FilterClause>) {
  const normalized: Record<string, FilterClause> = {}
  for (const item of knowledgeFilterItems) {
    const clause = filters[item.key]
    if (!clause) continue
    const raw = Object.values(clause)[0]
    if (item.options) {
      const values = (Array.isArray(raw) ? raw : [raw])
        .filter((value): value is string | number => typeof value === "string" || typeof value === "number")
      if (values.length) normalized[item.key] = { in: values }
      continue
    }
    const value = Array.isArray(raw) ? raw[0] : raw
    if (typeof value === "string" && value.trim()) {
      normalized[item.key] = { [item.operators?.[0] ?? "eq"]: value }
    } else if (typeof value === "number" && Number.isFinite(value)) {
      normalized[item.key] = { [item.operators?.[0] ?? "eq"]: value }
    }
  }
  return normalized
}

export function knowledgeSearchParams(filters: Record<string, FilterClause>, page: number, pageSize: number) {
  const params = new URLSearchParams({ offset: String(page * pageSize), limit: String(pageSize) })
  for (const [key, clause] of Object.entries(normalizeKnowledgeFilters(filters))) {
    const raw = Object.values(clause)[0]
    if (key === "kind" && Array.isArray(raw) && raw.length > 1) continue
    const value = Array.isArray(raw) ? raw[0] : raw
    if (typeof value === "string" && value.trim()) params.set(key, value.trim())
    if (typeof value === "number") params.set(key, String(value))
  }
  return params
}

export type WqbKnowledgeHit = {
  reference: string
  identity: string
  title: string
  origin: "DATABASE" | "FILE" | "NOTE"
  excerpt: string
  contentOffset: number
  metadata: Record<string, unknown>
  indexStatus: string
  sourceStatus: string
}

export type WqbKnowledge = {
  reference: string
  identity: string
  title: string
  fingerprint: string
  predecessor: string | null
  content: string
  contentLength: number
  contentOffset: number
  contentTruncated: boolean
  metadata: Record<string, unknown>
  revisions: { reference: string; fingerprint: string; title: string }[]
  revisionCount: number
  indexStatus: string
  sourceStatus: string
}

export type WqbKnowledgePage = {
  items: WqbKnowledgeHit[]
  total: number
  offset: number
  limit: number
}

export function knowledgeHref(reference: string) {
  return `/dashboard/wqb/knowledge/${encodeURIComponent(reference)}`
}

export function knowledgeKindLabel(kind: unknown) {
  if (kind === "KNOWLEDGE") return "可复用知识"
  if (kind === "DOCUMENT") return "文档"
  return typeof kind === "string" ? kind : "—"
}

export function knowledgeDocumentRoleLabel(role: unknown) {
  if (role === "ALPHA_EXPLORATION_REPORT") return "Alpha 探索报告"
  if (role === "USER_REQUESTED_DOCUMENT") return "用户指定文档"
  return typeof role === "string" && role ? role : "—"
}

export function knowledgeScope(metadata: Record<string, unknown>) {
  const scope = ["region", "delay", "universe", "category", "dataset", "datafield"]
    .filter((key) => metadata[key] !== undefined && metadata[key] !== null && metadata[key] !== "")
    .map((key) => `${key}: ${String(metadata[key])}`)
  return scope.length ? scope.join(" · ") : "未声明"
}

export function decodeKnowledgeRouteSegment(segment: string) {
  // App Router keeps this segment encoded; decode once to preserve literal escapes.
  try {
    return decodeURIComponent(segment)
  } catch {
    return segment
  }
}
