import type { SAPlanPair } from "@/lib/wqb-sa-planning"

export type SACorrelationCell = {
  status: "self" | "conflict" | "compatible" | "unknown"
  value: number | null
}

const pairKey = (left: number, right: number) => `${left}:${right}`

export function buildSACorrelationMatrix(ids: readonly number[], pairs: readonly SAPlanPair[], limit: number): SACorrelationCell[][] {
  const observations = new Map<string, number | null>()
  for (const pair of pairs) {
    const key = pairKey(pair.alphaId, pair.peerAlphaId)
    const value = pair.correlation != null && Number.isFinite(pair.correlation) && Math.abs(pair.correlation) <= 1 ? pair.correlation : null
    observations.set(key, observations.has(key) && observations.get(key) !== value ? null : value)
  }
  return ids.map(left => ids.map(right => {
    if (left === right) return { status: "self", value: null }
    const value = observations.get(pairKey(left, right)) ?? null
    if (value === null) return { status: "unknown", value: null }
    return { status: value >= limit ? "conflict" : "compatible", value }
  }))
}
