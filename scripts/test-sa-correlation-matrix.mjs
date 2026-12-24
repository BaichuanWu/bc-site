import assert from "node:assert/strict"
import fs from "node:fs"
import test from "node:test"
import ts from "typescript"

const source = fs.readFileSync(new URL("../src/lib/wqb-sa-correlation.ts", import.meta.url), "utf8")
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
const loaded = { exports: {} }
new Function("exports", "module", compiled)(loaded.exports, loaded)
const { buildSACorrelationMatrix: matrix, displayAxes, SA_MATRIX_DISPLAY_LIMIT } = loaded.exports
const evidence = {
  ids: [3, 1, 2],
  values: [[null, .7, null], [.2, null, -.8], [null, 0, null]],
  statuses: [["self", "compatible", "unknown"], ["conflict", "self", "compatible"], ["unknown", "compatible", "self"]],
}

test("cells keep the planner's status and value for each direction in display order", () => {
  const cells = matrix([1, 3, 2], evidence)
  assert.deepEqual(cells[0], [{ status: "self", value: null }, { status: "conflict", value: .2 }, { status: "compatible", value: -.8 }])
  assert.deepEqual(cells[1][0], { status: "compatible", value: .7 })
  assert.deepEqual(cells[2], [{ status: "compatible", value: 0 }, { status: "unknown", value: null }, { status: "self", value: null }])
})
test("an axis absent from the matrix is unknown", () => {
  assert.deepEqual(matrix([1, 9], evidence)[0][1], { status: "unknown", value: null })
})
test("large cohorts render only the recommended sequence", () => {
  const all = Array.from({ length: SA_MATRIX_DISPLAY_LIMIT + 1 }, (_, i) => i + 1)
  assert.deepEqual(displayAxes(all.slice(0, 3), [2]), { ids: [1, 2, 3], truncated: false })
  assert.deepEqual(displayAxes(all, [5, 2]), { ids: [5, 2], truncated: true })
  assert.equal(displayAxes(all, all).ids.length, SA_MATRIX_DISPLAY_LIMIT)
})
