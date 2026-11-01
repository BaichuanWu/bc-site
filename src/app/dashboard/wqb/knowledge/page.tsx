"use client"

import * as React from "react"
import Link from "next/link"
import useSWR from "swr"
import { BookOpen } from "lucide-react"

import { DataTable, type Column } from "@/components/common/data-table"
import { NumberedPagination } from "@/components/common/numbered-pagination"
import { ListPageShell } from "@/components/common/list-page-shell"
import { SearchFilterGroup, type FilterClause } from "@/components/common/query-filters"
import { useWorkspaceTabTitle } from "@/hooks/use-workspace-tab-title"
import { fetcher } from "@/lib/api"
import { knowledgeHref, knowledgeKindLabel, knowledgeDocumentRoleLabel, knowledgeScope, knowledgeFilterItems, normalizeKnowledgeFilters, knowledgeSearchParams, type WqbKnowledgeHit, type WqbKnowledgePage } from "@/lib/wqb-knowledge"

const PAGE_SIZE = 20

const columns: Column<WqbKnowledgeHit & { id: string }>[] = [
  { key: "title", title: "Title", width: 220, truncate: true, render: (_, item) => <Link className="font-medium text-primary hover:underline" href={knowledgeHref(item.reference)}>{item.title}</Link> },
  { key: "identity", title: "Identity", width: 220, truncate: true },
  { key: "kind", title: "内容类型", width: 110, render: (_, item) => knowledgeKindLabel(item.metadata.kind) },
  { key: "topic", title: "主题", width: 170, truncate: true, render: (_, item) => String(item.metadata.topic || "—") },
  { key: "documentRole", title: "文档用途", width: 190, truncate: true, render: (_, item) => knowledgeDocumentRoleLabel(item.metadata.documentRole) },
  { key: "scope", title: "适用范围", width: 220, truncate: true, render: (_, item) => knowledgeScope(item.metadata) },
  { key: "excerpt", title: "Preview", width: 420, truncate: true, render: (_, item) => <Link href={knowledgeHref(item.reference)}>{item.excerpt}</Link> },
]

export default function WqbKnowledgePage() {
  useWorkspaceTabTitle("/dashboard/wqb/knowledge", "WQB Knowledge")
  const [filters, setFilters] = React.useState<Record<string, FilterClause>>({})
  const [page, setPage] = React.useState(0)
  const params = knowledgeSearchParams(filters, page, PAGE_SIZE)
  const { data, error, isLoading } = useSWR<WqbKnowledgePage>(`/quants/wqb/knowledge?${params}`, fetcher)
  const total = data?.total ?? 0

  return <ListPageShell title="WQB Knowledge" icon={BookOpen}>
    <SearchFilterGroup title="Filter" items={knowledgeFilterItems} normalizeFilters={normalizeKnowledgeFilters} onSearch={(next) => { setFilters(next); setPage(0) }} />
    <p className="text-xs text-muted-foreground">Title、Identity、Content 为不区分大小写的包含匹配；其他字段精确匹配。填写后点击 Search。</p>
    {error ? <p role="alert" className="text-sm text-destructive">Could not load WQB knowledge.</p> : null}
    {isLoading ? <p className="text-sm text-muted-foreground">Loading knowledge…</p> : <DataTable items={(data?.items ?? []).map((item) => ({ ...item, id: item.reference }))} columns={columns} />}
    <NumberedPagination page={page} total={total} pageSize={PAGE_SIZE} onPageChange={setPage} />
  </ListPageShell>
}
