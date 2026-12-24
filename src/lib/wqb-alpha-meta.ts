/** `models.QuantsWqbAlpha` of GET /meta. bc-wqb defines every value; nothing here restates one. */
export type AlphaMeta = {
  STATE_NAME_MAPPING: Record<string, string>
  WQB_TYP_NAME_MAPPING: Record<string, string>
  SA_OWN_TYP_NAME_MAPPING: Record<string, string>
  STATE_VALUES: Record<string, number>
  SUBMITTED_STATE_MINIMUM: number
  SIMULATABLE_STATES: number[]
}
export type NumberOption = { label: string; value: number }

const entries = (mapping: Record<string, string> | undefined) =>
  Object.entries(mapping ?? {}).map(([value, name]) => ({ name, value: Number(value) }))

export const valueOptions = (mapping: Record<string, string> | undefined): NumberOption[] =>
  entries(mapping).map(({ name, value }) => ({ label: `${name} (${value})`, value }))

const OWNERSHIP_LABELS = new Map([["own", "Own"], ["not-own", "Not-own"], ["unspecified", "未区分"]])

export const ownershipOptions = (meta: AlphaMeta | undefined): NumberOption[] =>
  entries(meta?.SA_OWN_TYP_NAME_MAPPING).map(({ name, value }) => ({ label: OWNERSHIP_LABELS.get(name) ?? name, value }))

export type AlphaStateTone = "initial" | "running" | "failed" | "simulated" | "submitted" | "inactive" | "other"

const TONES = new Map<string, AlphaStateTone>([
  ["INIT", "initial"], ["SIMULATING", "running"], ["SIMULATED_FAIL", "failed"],
  ["SIMULATED", "simulated"], ["CANCELLED", "inactive"], ["DECOMMISSIONED", "inactive"],
])

export function alphaStateTone(state: number, meta: AlphaMeta | undefined): AlphaStateTone {
  if (!meta) return "other"
  const name = Object.keys(meta.STATE_VALUES).find(key => meta.STATE_VALUES[key] === state)
  return TONES.get(name ?? "") ?? (state >= meta.SUBMITTED_STATE_MINIMUM ? "submitted" : "other")
}

/** Which row actions a state allows. Without metadata only state-independent actions are offered. */
export function alphaStateActions(state: number, meta: AlphaMeta | undefined) {
  if (!meta) return { running: false, canSimulate: false, hasResult: false, canUpgrade: false, canSubmit: false }
  const { SIMULATING, SIMULATED, CANCELLED } = meta.STATE_VALUES
  const hasResult = state >= SIMULATED
  return {
    running: state === SIMULATING,
    canSimulate: meta.SIMULATABLE_STATES.includes(state),
    hasResult,
    canUpgrade: state === SIMULATED,
    canSubmit: hasResult && state !== CANCELLED && state < meta.SUBMITTED_STATE_MINIMUM,
  }
}
