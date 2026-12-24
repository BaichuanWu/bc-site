import assert from "node:assert/strict"
import fs from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { runInThisContext } from "node:vm"
import React from "react"
import ts from "typescript"

const require = createRequire(import.meta.url)
const root = fileURLToPath(new URL("../src/", import.meta.url))
const modules = new Map()
let state = []
let cursor = 0
const hookReact = {
  ...React,
  useState(initial) {
    const index = cursor++
    if (!(index in state)) state[index] = typeof initial === "function" ? initial() : initial
    return [state[index], (next) => { state[index] = typeof next === "function" ? next(state[index]) : next }]
  },
  useEffect(effect) { effect() },
}

function loadSource(relative) {
  const filename = [relative, `${relative}.tsx`, `${relative}.ts`]
    .map((name) => path.join(root, name)).find((name) => fs.existsSync(name) && fs.statSync(name).isFile())
  assert.ok(filename)
  if (modules.has(filename)) return modules.get(filename).exports
  const loadedModule = { exports: {} }
  modules.set(filename, loadedModule)
  const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText
  runInThisContext(`(function(exports, require, module) {\n${compiled}\n})`, { filename })(
    loadedModule.exports,
    (name) => name === "react" ? hookReact : name.startsWith("@/") ? loadSource(name.slice(2)) : require(name),
    loadedModule,
  )
  return loadedModule.exports
}

const { normalizeAlphaFilters, saOwnershipFilter } = loadSource("lib/wqb-alpha-filters")
const { alphaStateActions, alphaStateTone, ownershipOptions, valueOptions } = loadSource("lib/wqb-alpha-meta")
const { platformOptions } = loadSource("lib/wqb-platform")
const SA_OWNERSHIP_FILTER = saOwnershipFilter(ownershipOptions({ SA_OWN_TYP_NAME_MAPPING: { 0: "unspecified", 1: "own", 2: "not-own" } }))
const { SearchFilterGroup, DynamicFilter } = loadSource("components/common/query-filters")

function nodes(node) {
  if (!React.isValidElement(node)) return []
  return [node, ...React.Children.toArray(node.props.children).flatMap(nodes)]
}

function group(saved = {}, templates = {}, normalizeFilters = normalizeAlphaFilters, onDraftChange) {
  state = []
  const storage = new Map([
    ["filters", JSON.stringify(saved)],
    ["filters_templates", JSON.stringify(templates)],
  ])
  globalThis.window = { localStorage: {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  } }
  globalThis.localStorage = window.localStorage
  const searches = []
  const render = () => {
    cursor = 0
    return nodes(SearchFilterGroup({
      items: [{ key: "wqbTyp", label: "Type" }, SA_OWNERSHIP_FILTER],
      storageKey: "filters", ...(normalizeFilters === null ? {} : { normalizeFilters }), onSearch: (filters) => searches.push(filters), onDraftChange,
    }))
  }
  const field = (key) => render().find((node) => node.type === DynamicFilter && node.props.label === (key === "wqbTyp" ? "Type" : SA_OWNERSHIP_FILTER.label))
  const click = (text) => {
    const button = render().find((node) => node.props.onClick && nodes(node).some((child) => child.props.children === text))
    assert.ok(button, `Control exists: ${text}`)
    button.props.onClick()
  }
  render()
  return { render, field, click, searches, storage }
}

// Values deliberately differ from bc-wqb's so a hard-coded number in the page would fail.
const meta = {
  STATE_VALUES: { INIT: 1, SIMULATING: 2, SIMULATED_FAIL: 3, SIMULATED: 4, CHECKED: 5, CANCELLED: 6, ACTIVE: 8, DECOMMISSIONED: 9 },
  SUBMITTED_STATE_MINIMUM: 7,
  SIMULATABLE_STATES: [1, 3, 9],
}

test("filter options are the published values, including numeric zero and unknown names", () => {
  assert.deepEqual(SA_OWNERSHIP_FILTER.options, [{ label: "未区分", value: 0 }, { label: "Own", value: 1 }, { label: "Not-own", value: 2 }])
  assert.deepEqual(ownershipOptions({ SA_OWN_TYP_NAME_MAPPING: { 3: "new" } }), [{ label: "new", value: 3 }])
  assert.deepEqual(valueOptions({ 0: "REGULAR", 10: "SUPER" }), [{ label: "REGULAR (0)", value: 0 }, { label: "SUPER (10)", value: 10 }])
  assert.deepEqual(valueOptions(undefined), [])
})

test("platform options merge regional choices and are empty until loaded", () => {
  const options = platformOptions({ regions: ["USA", "EUR"], neutralizationByRegion: { USA: ["MARKET", "FAST"], EUR: ["MARKET"] }, languages: ["PYTHON"] })
  assert.deepEqual(options.regionOptions.map((option) => option.value), ["USA", "EUR"])
  assert.deepEqual(options.neutralizationOptions.map((option) => option.value), ["MARKET", "FAST"])
  assert.deepEqual(options.languageOptions, [{ label: "PYTHON", value: "PYTHON" }])
  assert.deepEqual(platformOptions(undefined).regionOptions, [])
})

test("state colours follow published names and the submitted minimum", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 8, 9].map((state) => alphaStateTone(state, meta)),
    ["initial", "running", "failed", "simulated", "other", "inactive", "submitted", "inactive"])
  assert.equal(alphaStateTone(4, undefined), "other")
})

test("submission is offered only for simulated, not cancelled and not submitted states", () => {
  const submittable = Object.values(meta.STATE_VALUES).filter((state) => alphaStateActions(state, meta).canSubmit)
  assert.deepEqual(submittable, [4, 5])
  assert.deepEqual(alphaStateActions(4, undefined), { running: false, canSimulate: false, hasResult: false, canUpgrade: false, canSubmit: false })
  assert.deepEqual(alphaStateActions(2, meta), { running: true, canSimulate: false, hasResult: false, canUpgrade: false, canSubmit: false })
})

test("simulation follows the published list, not the order of the states", () => {
  const simulatable = Object.values(meta.STATE_VALUES).filter((state) => alphaStateActions(state, meta).canSimulate)
  assert.deepEqual(simulatable, [1, 3, 9])
})

test("restored unclassified ownership removes conflicting type before the first query", () => {
  const saved = { wqbSaOwnTyp: { in: [0] }, wqbTyp: { in: [0] }, batchNo: { eq: "sa-run" } }
  assert.deepEqual(normalizeAlphaFilters(saved), { wqbSaOwnTyp: { in: [0] }, batchNo: { eq: "sa-run" } })
  assert.deepEqual(saved.wqbTyp, { in: [0] })
  const ui = group(saved)
  assert.equal(ui.field("wqbTyp").props.value, undefined)
  ui.click("Search")
  assert.deepEqual(ui.searches[0], normalizeAlphaFilters(saved))
  assert.deepEqual(JSON.parse(ui.storage.get("filters")), ui.searches[0])
})

test("selecting ownership clears type and preserves batch and dual-five predicates", () => {
  const other = { batchNo: { eq: "server-batch" }, sharpe: { gt: 5 }, fitness: { gt: 5 } }
  const ui = group({ wqbTyp: { in: [0] }, ...other })
  ui.field("wqbSaOwnTyp").props.onChange({ in: [1, 2] })
  assert.equal(ui.field("wqbTyp").props.value, undefined)
  ui.click("Search")
  assert.deepEqual(ui.searches[0], { ...other, wqbSaOwnTyp: { in: [1, 2] } })
})

test("editing type after ownership clears ownership", () => {
  const ui = group({ wqbSaOwnTyp: { in: [0] } })
  ui.field("wqbTyp").props.onChange({ in: [0] })
  assert.equal(ui.field("wqbSaOwnTyp").props.value, undefined)
  ui.click("Search")
  assert.deepEqual(ui.searches[0], { wqbTyp: { in: [0] } })
})

test("deselecting ownership does not retain an implicit SA filter", () => {
  const ui = group({ wqbSaOwnTyp: { in: [1] } })
  ui.field("wqbSaOwnTyp").props.onChange(undefined)
  ui.click("Search")
  assert.deepEqual(ui.searches[0], {})
})

test("loading a conflicting template normalizes UI, persistence and query", () => {
  const ui = group({}, { "SA template": { wqbSaOwnTyp: { in: [0, 2] }, wqbTyp: { in: [0, 10] } } })
  ui.click("SA template")
  assert.deepEqual(ui.searches[0], { wqbSaOwnTyp: { in: [0, 2] } })
  assert.deepEqual(JSON.parse(ui.storage.get("filters")), ui.searches[0])
  assert.equal(ui.field("wqbTyp").props.value, undefined)
})

test("reset clears ownership and persisted filters", () => {
  const ui = group({ wqbSaOwnTyp: { in: [0] }, batchNo: { eq: "run" } })
  ui.click("Reset")
  assert.deepEqual(ui.searches[0], {})
  assert.equal(ui.storage.has("filters"), false)
  assert.equal(ui.field("wqbSaOwnTyp").props.value, undefined)
})

test("shared filter group remains unchanged without a normalizer", () => {
  const saved = { state: { in: [0] }, wqbTyp: { in: [10] } }
  const ui = group(saved, {}, null)
  ui.click("Search")
  assert.deepEqual(ui.searches[0], saved)
})


test("draft notifications expose normalized edits, template loads and reset", () => {
  const drafts = []
  const ui = group({ wqbTyp: { in: [0] } }, { example: { wqbSaOwnTyp: { in: [1] } } }, normalizeAlphaFilters, filters => drafts.push(filters))
  ui.field("wqbSaOwnTyp").props.onChange({ in: [2] })
  assert.deepEqual(drafts.at(-1), { wqbSaOwnTyp: { in: [2] } })
  assert.equal(ui.searches.length, 0)
  ui.click("example")
  assert.deepEqual(drafts.at(-1), { wqbSaOwnTyp: { in: [1] } })
  ui.click("Reset")
  assert.deepEqual(drafts.at(-1), {})
})


test("retired bc filters from saved state and templates are dropped", () => {
  const ui = group({ bc: { le: 0.75 }, warnCount: { eq: 0 }, failCount: { eq: 0 }, sc: { lt: 0.7 } }, { old: { bc: { le: 0.75 }, pc: { lt: 0.7 } } })
  ui.click("Search")
  assert.deepEqual(ui.searches.at(-1), { sc: { lt: 0.7 } })
  assert.deepEqual(JSON.parse(ui.storage.get("filters")), { sc: { lt: 0.7 } })
  ui.click("old")
  assert.deepEqual(ui.searches.at(-1), { pc: { lt: 0.7 } })
})
