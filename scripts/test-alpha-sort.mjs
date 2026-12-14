import assert from "node:assert/strict"
import fs from "node:fs"
import test from "node:test"
import ts from "typescript"

const source = fs.readFileSync(new URL("../src/lib/wqb-alpha-sort.ts", import.meta.url), "utf8")
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
})
const { nextAlphaSort, sortAlphaRows } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
)

const rows = [
  { id: 1, sharpe: 1.2 },
  { id: 2, sharpe: 2.5 },
  { id: 3, sharpe: null },
  { id: 4, sharpe: "0.8" },
  { id: 5, sharpe: 2.5 },
]
const ids = (items) => items.map((row) => row.id)

test("header click cycles desc, asc, off", () => {
  const desc = nextAlphaSort(null, "sharpe")
  assert.deepEqual(desc, { key: "sharpe", direction: "desc" })
  assert.deepEqual(nextAlphaSort(desc, "sharpe"), { key: "sharpe", direction: "asc" })
  assert.equal(nextAlphaSort({ key: "sharpe", direction: "asc" }, "sharpe"), null)
  assert.deepEqual(nextAlphaSort(desc, "fitness"), { key: "fitness", direction: "desc" })
})

test("no sort keeps incoming order without mutating input", () => {
  const result = sortAlphaRows(rows, null)
  assert.deepEqual(ids(result), [1, 2, 3, 4, 5])
  assert.notEqual(result, rows)
})

test("sorts numerically, stable on ties, missing values last both ways", () => {
  assert.deepEqual(ids(sortAlphaRows(rows, { key: "sharpe", direction: "desc" })), [2, 5, 1, 4, 3])
  assert.deepEqual(ids(sortAlphaRows(rows, { key: "sharpe", direction: "asc" })), [4, 1, 2, 5, 3])
  assert.deepEqual(ids(rows), [1, 2, 3, 4, 5])
})

test("pinned ancestor stays first", () => {
  assert.deepEqual(ids(sortAlphaRows(rows, { key: "sharpe", direction: "desc" }, 3)), [3, 2, 5, 1, 4])
  assert.deepEqual(ids(sortAlphaRows(rows, { key: "sharpe", direction: "asc" }, "1")), [1, 4, 2, 5, 3])
})
