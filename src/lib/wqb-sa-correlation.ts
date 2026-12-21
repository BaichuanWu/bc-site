import type { SAEvidenceMatrix, SAPlanPair } from "@/lib/wqb-sa-planning"

export type SACorrelationCell = {
  status: "self" | "conflict" | "compatible" | "unknown"
  value: number | null
}

/** Full matrices above this many axes are not rendered; the recommended sequence is shown instead. */
export const SA_MATRIX_DISPLAY_LIMIT = 60

const pairKey = (left: number, right: number) => `${left}:${right}`
const usable = (value: number | null | undefined) =>
  value != null && Number.isFinite(value) && Math.abs(value) <= 1 ? value : null

function lookupFromPairs(pairs: readonly SAPlanPair[]) {
  const observations = new Map<string, number | null>()
  for (const pair of pairs) {
    const key = pairKey(pair.alphaId, pair.peerAlphaId)
    const value = usable(pair.correlation)
    observations.set(key, observations.has(key) && observations.get(key) !== value ? null : value)
  }
  return (left: number, right: number) => observations.get(pairKey(left, right)) ?? null
}

function lookupFromMatrix(matrix: SAEvidenceMatrix) {
  const index = new Map(matrix.ids.map((id, position) => [id, position]))
  return (left: number, right: number) => {
    const row = index.get(left), column = index.get(right)
    return row === undefined || column === undefined ? null : usable(matrix.values[row]?.[column])
  }
}

/** Rows are later targets, columns earlier peers; evidence is a pair list or a directed matrix. */
export function buildSACorrelationMatrix(ids: readonly number[], evidence: readonly SAPlanPair[] | SAEvidenceMatrix, limit: number): SACorrelationCell[][] {
  const lookup = Array.isArray(evidence) ? lookupFromPairs(evidence) : lookupFromMatrix(evidence as SAEvidenceMatrix)
  return ids.map(left => ids.map(right => {
    if (left === right) return { status: "self", value: null }
    const value = lookup(left, right)
    if (value === null) return { status: "unknown", value: null }
    return { status: value >= limit ? "conflict" : "compatible", value }
  }))
}

/** Axes to render: all when small, otherwise only the recommended sequence. */
export function displayAxes(allIds: readonly number[], sequenceIds: readonly number[], limit = SA_MATRIX_DISPLAY_LIMIT) {
  if (allIds.length <= limit) return { ids: [...allIds], truncated: false }
  return { ids: sequenceIds.slice(0, limit), truncated: true }
}
