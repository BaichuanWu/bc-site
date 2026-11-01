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
let request
const hookReact = {
  ...React,
  useState(initial) {
    const index = cursor++
    if (!(index in state)) state[index] = typeof initial === "function" ? initial() : initial
    return [state[index], (next) => { state[index] = typeof next === "function" ? next(state[index]) : next }]
  },
}
const empty = () => null
const mocks = {
  "swr": { default: (key) => { request = key; return { data: { items: [], total: 65 } } } },
  "next/link": { default: empty },
  "@/components/common/data-table": { DataTable: empty },
  "@/components/common/numbered-pagination": { NumberedPagination: empty },
  "@/components/common/list-page-shell": { ListPageShell: empty },
  "@/hooks/use-workspace-tab-title": { useWorkspaceTabTitle: empty },
  "@/lib/api": { fetcher: empty },
}
for (const value of Object.values(mocks)) value.__esModule = true

function loadSource(relative) {
  const filename = [relative, `${relative}.tsx`, `${relative}.ts`]
    .map((name) => path.join(root, name)).find((name) => fs.existsSync(name) && fs.statSync(name).isFile())
  assert.ok(filename)
  if (modules.has(filename)) return modules.get(filename).exports
  const loaded = { exports: {} }
  modules.set(filename, loaded)
  const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText
  runInThisContext(`(function(exports, require, module) {\n${compiled}\n})`, { filename })(
    loaded.exports,
    (name) => name === "react" ? hookReact : mocks[name] ?? (name.startsWith("@/") ? loadSource(name.slice(2)) : require(name)),
    loaded,
  )
  return loaded.exports
}

const { knowledgeFilterItems, normalizeKnowledgeFilters, knowledgeSearchParams } = loadSource("lib/wqb-knowledge")
const { DynamicFilter } = loadSource("components/common/query-filters")
const Page = loadSource("app/dashboard/wqb/knowledge/page").default

function nodes(node) {
  if (!React.isValidElement(node)) return []
  return [node, ...React.Children.toArray(node.props.children).flatMap(nodes)]
}

test("title, identity and body filters reach their own API parameters without wildcard rewriting", () => {
  const params = knowledgeSearchParams({
    title: { ilike: " j2eqOd29 " }, identity: { ilike: "note:50%_literal" },
    text: { ilike: "body fragment" }, delay: { eq: 0 }, topic: { eq: "research" },
    documentRole: { eq: "ALPHA_EXPLORATION_REPORT" }, kind: { in: ["DOCUMENT"] },
  }, 2, 20)
  assert.deepEqual(Object.fromEntries(params), {
    offset: "40", limit: "20", title: "j2eqOd29", identity: "note:50%_literal",
    text: "body fragment", kind: "DOCUMENT", documentRole: "ALPHA_EXPLORATION_REPORT", delay: "0", topic: "research",
  })
  assert.equal(knowledgeSearchParams({ kind: { in: ["KNOWLEDGE", "DOCUMENT"] } }, 0, 20).has("kind"), false)
})

test("restored operators are shown and serialized with the supported operation instead of disappearing", () => {
  const filters = normalizeKnowledgeFilters({ title: { regexp: "alpha" }, text: { eq: "body" }, topic: { regexp: "research" }, delay: { ge: 0 } })
  assert.deepEqual(filters, { title: { ilike: "alpha" }, text: { ilike: "body" }, delay: { eq: 0 }, topic: { eq: "research" } })
  assert.equal(knowledgeSearchParams(filters, 0, 20).get("topic"), "research")
})

test("editing preserves a trailing space for typing the next word, while requests trim outer whitespace", () => {
  const partial = normalizeKnowledgeFilters({ title: { ilike: "annual " } })
  assert.equal(partial.title.ilike, "annual ")
  assert.equal(knowledgeSearchParams(partial, 0, 20).get("title"), "annual")
  const phrase = normalizeKnowledgeFilters({ title: { ilike: partial.title.ilike + "report" } })
  assert.equal(knowledgeSearchParams(phrase, 0, 20).get("title"), "annual report")
})

test("Knowledge menus offer only contains or equality; generic consumers keep their old menu", () => {
  for (const item of knowledgeFilterItems.filter((item) => !item.options)) {
    const tree = nodes(DynamicFilter({ ...item, value: undefined, onChange: empty }))
    const values = [...new Set(tree.map((node) => node.props.value).filter((value) => typeof value === "string" && value !== ""))]
    assert.deepEqual(values, item.operators)
    assert.ok(!values.includes("regexp"))
  }
  const generic = nodes(DynamicFilter({ label: "Other page", value: undefined, onChange: empty }))
  assert.ok(generic.some((node) => node.props.value === "regexp"))
  const changes = []
  const title = nodes(DynamicFilter({ label: "Title", operators: ["ilike"], onChange: (value) => changes.push(value) }))
  title.find((node) => node.props["aria-label"] === "Title").props.onChange({ target: { value: "j2eqOd29" } })
  assert.deepEqual(changes, [{ ilike: "j2eqOd29" }])
})

test("actual Knowledge page resets pagination on search and reset and retains named controls", () => {
  state = []
  const render = () => { cursor = 0; return nodes(Page()) }
  let tree = render()
  const filters = () => tree.find((node) => node.props.onSearch)
  assert.deepEqual(filters().props.items.slice(0, 3).map((item) => item.key), ["title", "identity", "text"])
  tree.find((node) => node.props.onPageChange).props.onPageChange(2)
  tree = render()
  assert.equal(new URL(request, "http://test").searchParams.get("offset"), "40")
  filters().props.onSearch({ title: { ilike: "j2eqOd29" } })
  tree = render()
  let params = new URL(request, "http://test").searchParams
  assert.equal(params.get("title"), "j2eqOd29")
  assert.equal(params.get("offset"), "0")
  filters().props.onSearch({})
  render()
  params = new URL(request, "http://test").searchParams
  assert.deepEqual(Object.fromEntries(params), { offset: "0", limit: "20" })
})
