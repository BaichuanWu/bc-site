"use client"

import Link from "next/link"
import useSWR from "swr"

import { DetailPageLayout } from "@/components/common/detail-page-layout"
import { fetcher } from "@/lib/api"
import type { WorkflowInstance } from "@/lib/workflow-instances"

export default function WorkflowInstancesPage() {
  const { data: instances } = useSWR<WorkflowInstance[]>("/workflow-instances", fetcher)

  return <DetailPageLayout title="Workflow runs" subtitle="Review workflow runs step by step.">
    <div className="space-y-2">
      {(instances || []).map((instance) => <Link key={instance.id} href={`/dashboard/workflow-instances/${instance.id}`} className="block rounded-lg border p-4 hover:bg-muted/50">
        <div className="flex justify-between"><span className="font-medium">#{instance.id} · {instance.definitionJson.name}</span><span className="text-sm">{instance.status}</span></div>
        <div className="text-xs text-muted-foreground">Dataset {String(instance.inputJson.datasetId || "-")} · revision {instance.revision}</div>
      </Link>)}
    </div>
  </DetailPageLayout>
}
