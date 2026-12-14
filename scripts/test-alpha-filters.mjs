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

const { normalizeAlphaFilters, SA_OWNERSHIP_FILTER, scopeAlphaBatchQuery } = loadSource("lib/wqb-alpha-filters")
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

test("ownership options preserve numeric zero and both explicit classes", () => {
  assert.deepEqual(SA_OWNERSHIP_FILTER.options.map((option) => option.value), [1, 2, 0])
})

test("batch tasks receive explicit SA scope for every ownership selection", () => {
  for (const values of [[0], [1], [2], [0, 1, 2]]) {
    const filters = { wqbSaOwnTyp: { in: values }, batchNo: { eq: "batch" }, sharpe: { gt: 5 }, fitness: { gt: 5 } }
    assert.deepEqual(scopeAlphaBatchQuery(filters), { ...filters, wqbTyp: 10 })
    assert.equal(filters.wqbTyp, undefined)
  }
  assert.deepEqual(scopeAlphaBatchQuery({}), {})
  assert.deepEqual(scopeAlphaBatchQuery({ wqbTyp: { in: [0] } }), { wqbTyp: { in: [0] } })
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
