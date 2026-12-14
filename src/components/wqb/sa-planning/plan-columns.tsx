import type { Column } from "@/components/common/data-table"
import { numberText } from "@/lib/wqb-osmosis"
import { planningReason, type SAPlanCandidate, type SAPlanStep } from "@/lib/wqb-sa-planning"

export const metrics: Column<SAPlanCandidate>[] = [
  { key: "id", title: "本地 ID" },
  { key: "wqbAlphaId", title: "平台 ID" },
  { key: "region", title: "Region" },
  { key: "delay", title: "Delay" },
  { key: "universe", title: "Universe" },
  { key: "state", title: "state" },
  { key: "sharpe", title: "Sharpe", render: (_, r) => numberText(r.sharpe, 3) },
  { key: "fitness", title: "Fitness", render: (_, r) => numberText(r.fitness, 3) },
  { key: "sc", title: "SC", render: (_, r) => numberText(r.sc, 4) },
  { key: "platformPc", title: "平台 PC", render: (_, r) => numberText(r.platformPc, 4) },
]
export const sequenceColumns: Column<SAPlanStep>[] = [
  { key: "order", title: "组内顺序" }, ...metrics,
  { key: "hypotheticalPc", title: "假设前序已提交后的 PC 推演值", render: (_, r) => numberText(r.hypotheticalPc, 4) },
]
export const candidateColumns: Column<SAPlanCandidate>[] = [
  ...metrics,
  { key: "reasons", title: "结果", render: (_, r) => r.reasons.length ? r.reasons.map(planningReason).join("；") : "入选" },
  { key: "conflictingIds", title: "不能排在此前的 ID", render: (_, r) => r.conflictingIds.join(", ") || "—" },
  { key: "unknownPairIds", title: "此前方向未知的 ID", render: (_, r) => r.unknownPairIds.join(", ") || "—" },
]

