import type { SAEvidenceMatrix, SAMatrixStatus } from "@/lib/wqb-sa-planning"

export type SACorrelationCell = { status: SAMatrixStatus; value: number | null }

/** Full matrices above this many axes are not rendered; the recommended sequence is shown instead. */
export const SA_MATRIX_DISPLAY_LIMIT = 60

/** Cells for the shown axes: rows are later targets, columns earlier peers. The planner decides each status. */
export function buildSACorrelationMatrix(ids: readonly number[], matrix: SAEvidenceMatrix): SACorrelationCell[][] {
  const index = new Map(matrix.ids.map((id, position) => [id, position]))
  return ids.map(left => ids.map(right => {
    const row = index.get(left), column = index.get(right)
    if (row === undefined || column === undefined) return { status: "unknown", value: null }
    return { status: matrix.statuses[row][column], value: matrix.values[row][column] }
  }))
}

/** Axes to render: all when small, otherwise only the recommended sequence. */
export function displayAxes(allIds: readonly number[], sequenceIds: readonly number[], limit = SA_MATRIX_DISPLAY_LIMIT) {
  if (allIds.length <= limit) return { ids: [...allIds], truncated: false }
  return { ids: sequenceIds.slice(0, limit), truncated: true }
}
