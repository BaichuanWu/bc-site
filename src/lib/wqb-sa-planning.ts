/** Allowed range of one planning parameter, as bc-wqb validates it. */
export type SAParameterBound = { gt?: number; ge?: number; lt?: number; le?: number }
export type SAPlanningBounds = Record<"sharpeMin" | "fitnessMin" | "pc" | "sc" | "delay", SAParameterBound>
export type SAPlanningDefaults = {
  bounds: SAPlanningBounds
  states: number[]; sharpeMin: number; fitnessMin: number; pc: number
  maxCandidates: number | null; searchNodeBudget: number; inventoryLimit: number | null
}
export type SAPlanCandidate = {
  id: number; wqbAlphaId: string | null; region: string; delay: number; universe: string; state: number; sharpe: number | null; fitness: number | null
  platformPc: number | null; sc: number | null; evidenceTime: string | null; reasons: string[]
  conflictingIds: number[]; unknownPairIds: number[]
}
export type SAPlanStep = SAPlanCandidate & { order: number; regionOrder: number; hypotheticalPc: number }
export type SAMatrixStatus = "self" | "compatible" | "conflict" | "unknown"
export type SAProtectionStatus = "unchanged" | "increase" | "unknown"
/** Directed evidence: values[row][column] is row target after column peer; null is unknown. */
export type SAEvidenceMatrix = { ids: number[]; values: (number | null)[][]; statuses: SAMatrixStatus[][] }
export type SAProtectionMatrix = {
  targetIds: number[]; peerIds: number[]; values: (number | null)[][]
  hypotheticalPcs: (number | null)[][]; statuses: SAProtectionStatus[][]
}
export type SARegionPlan = {
  region: string; eligibleCount: number; selectedCount: number; countUpperBound: number
  optimizerStatus: string; sequence: SAPlanStep[]; candidates: SAPlanCandidate[]
  matrix: SAEvidenceMatrix; evidenceErrors: { id: number; reason: string }[]
}
export type SAPlanningThresholds = { sharpeMin: number; fitnessMin: number; pc: number; sc?: number | null }
export type SAProtectionCheck = {
  alphaId: number; wqbAlphaId: string | null; protectedAlphaId: number; protectedWqbAlphaId: string | null
  platformPc: number; correlation: number | null; hypotheticalPc: number | null
  status: SAProtectionStatus
}
export type SASecondRegionPlan = SARegionPlan & {
  safeCount: number; safeCandidateIds: number[]; protectedIds: number[]
  protectionMatrix: SAProtectionMatrix
  firstLayerAfterSecond: { id: number; wqbAlphaId: string | null; platformPc: number; hypotheticalPc: number }[]
}
export type SASecondLayerPlan = {
  requirements: SAPlanningThresholds; protectionMode: "ALL_FIRST_LAYER_NO_PC_INCREASE"
  protectedCount: number; eligibleCount: number; safeCount: number; selectedCount: number
  countUpperBound: number; optimizerStatus: string; groups: SASecondRegionPlan[]; sequence: SAPlanStep[]
}
export type SAPlan = {
  correlationSemanticsVersion: 2
  startedAt: string; completedAt: string
  inventoryCount: number; baselineIds: number[]; eligibleCount: number; selectedCount: number
  countUpperBound: number; optimizerStatus: string; groups: SARegionPlan[]; sequence: SAPlanStep[]
  candidates: SAPlanCandidate[]; evidenceErrors: { id: number; reason: string }[]
  secondLayer?: SASecondLayerPlan
}
const reasons = new Map<string, string>([
  ["simulation_not_successful", "回测未成功"], ["state_not_simulated", "非已回测状态"], ["region_unknown", "Region 缺失或无效"], ["platform_id_missing", "缺少平台 ID"],
  ["duplicate_or_submitted_identity", "重复身份或已提交"], ["sharpe_unknown", "Sharpe 未知"],
  ["fitness_unknown", "Fitness 未知"], ["pc_unknown", "平台 PC 未知"],
  ["sharpe_outside_limit", "Sharpe 未达标"], ["fitness_outside_limit", "Fitness 未达标"],
  ["first_layer_pc_would_increase", "会抬高第一层 PC，不能提前提交"],
  ["first_layer_correlation_unknown", "与第一层相关性未知，不能认定安全"],
  ["pc_outside_limit", "平台 PC 未达标"], ["not_in_selected_set", "未入选兼容集合"],
])
export const planningReason = (reason: string) => reasons.get(reason) ?? reason

export type SAPlanningInput = {
  region: string | string[]; delay: number; universe?: string; batchNo?: string
  sharpeMin: number; fitnessMin: number; pc: number; sc?: number | null; wqbSaOwnTyp?: number[]
  secondLayer?: SAPlanningThresholds
}

const boundText = ({ gt, ge, lt, le }: SAParameterBound) => [
  gt !== undefined && `大于 ${gt}`, ge !== undefined && `不小于 ${ge}`,
  lt !== undefined && `小于 ${lt}`, le !== undefined && `不超过 ${le}`,
].filter(Boolean).join(" 且")

function requireWithin(value: number, bound: SAParameterBound, label: string) {
  const { gt = -Infinity, ge = -Infinity, lt = Infinity, le = Infinity } = bound
  if (!(value > gt && value >= ge && value < lt && value <= le)) throw new Error(`${label}必须${boundText(bound)}。`)
  return value
}

/** `rules` come from the API: parameter bounds and the published ownership values. */
export type SAPlanningRules = { bounds: SAPlanningBounds; ownershipValues: readonly number[] }

export function saPlanningInput(filters: Record<string, import("@/components/common/query-filters").FilterClause>, { bounds, ownershipValues }: SAPlanningRules, secondLayerEnabled = false): SAPlanningInput {
  const regions = filters.region?.in
  if (!Array.isArray(regions) || !regions.length || regions.some(region => typeof region !== "string" || !/^[A-Z][A-Z0-9_]*$/.test(region))) {
    throw new Error("Region 为必填项，请选择至少一个地区。")
  }
  const numberValue = (key: string, operator: string, label: string) => {
    const clause = filters[key]
    const value = clause?.[operator]
    if (!clause || Object.keys(clause).length !== 1 || typeof value !== "number" || !Number.isFinite(value)) {
      throw new Error(`${label} 为必填项，请输入有效数值。`)
    }
    return value
  }
  const delay = requireWithin(numberValue("delay", "eq", "Delay"), bounds.delay, "Delay ")
  if (!Number.isInteger(delay)) throw new Error("Delay 必须是整数。")
  const requirements = (second = false): SAPlanningThresholds => {
    const prefix = second ? "第二层 " : ""
    const bounded = (key: string, operator: string, name: string, bound: SAParameterBound) =>
      requireWithin(numberValue(key, operator, `${prefix}${name}`), bound, `${prefix}${name}`)
    const sharpeMin = bounded(second ? "secondSharpe" : "sharpe", "gt", "Sharpe 下限", bounds.sharpeMin)
    const fitnessMin = bounded(second ? "secondFitness" : "fitness", "gt", "Fitness 下限", bounds.fitnessMin)
    const pc = bounded(second ? "secondPc" : "pc", "lt", "PC 上限", bounds.pc)
    const scKey = second ? "secondSc" : "sc"
    if (!filters[scKey]) return { sharpeMin, fitnessMin, pc }
    return { sharpeMin, fitnessMin, pc, sc: bounded(scKey, "lt", "SC 上限", bounds.sc) }
  }
  const first = requirements()
  const secondLayer = secondLayerEnabled ? requirements(true) : undefined
  const optionalText = (key: string) => {
    const clause = filters[key]
    if (!clause) return undefined
    if (Object.keys(clause).length !== 1 || typeof clause.eq !== "string") throw new Error(`${key} 只支持等于条件。`)
    return clause.eq.trim() || undefined
  }
  const ownershipClause = filters.wqbSaOwnTyp
  const ownership = ownershipClause?.in
  if (ownershipClause && (Object.keys(ownershipClause).length !== 1 || !Array.isArray(ownership) || !ownership.length || ownership.some(value => typeof value !== "number" || !ownershipValues.includes(value)))) {
    throw new Error("SA 归属请从列出的选项中选择。")
  }
  const selected = regions as string[]
  return { region: selected.length === 1 ? selected[0] : selected, delay, ...first,
    universe: optionalText("universe"), batchNo: optionalText("batchNo"),
    ...(secondLayer ? { secondLayer } : {}),
    ...(ownershipClause ? { wqbSaOwnTyp: ownership as number[] } : {}) }
}

/** Per-pair rows of the protection matrix (peer-major order); values and statuses are the planner's. */
export function protectionChecks(group: SASecondRegionPlan): SAProtectionCheck[] {
  const first = new Map(group.firstLayerAfterSecond.map(row => [row.id, row]))
  const early = new Map(group.candidates.map(candidate => [candidate.id, candidate]))
  const { targetIds, peerIds, values, hypotheticalPcs, statuses } = group.protectionMatrix
  return peerIds.flatMap((peer, column) => targetIds.map((target, row) => {
    const protectedRow = first.get(target)
    return { alphaId: peer, wqbAlphaId: early.get(peer)?.wqbAlphaId ?? null, protectedAlphaId: target,
      protectedWqbAlphaId: protectedRow?.wqbAlphaId ?? null, platformPc: protectedRow?.platformPc ?? 0,
      correlation: values[row][column], hypotheticalPc: hypotheticalPcs[row][column], status: statuses[row][column] }
  }))
}
