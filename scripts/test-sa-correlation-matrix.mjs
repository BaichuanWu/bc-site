import assert from "node:assert/strict"
import fs from "node:fs"
import test from "node:test"
import ts from "typescript"

const source = fs.readFileSync(new URL("../src/lib/wqb-sa-correlation.ts", import.meta.url), "utf8")
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
const module = { exports: {} }
new Function("exports", "module", compiled)(module.exports, module)
const { buildSACorrelationMatrix: matrix, displayAxes, SA_MATRIX_DISPLAY_LIMIT } = module.exports
const pair = (alphaId, peerAlphaId, correlation) => ({ alphaId, peerAlphaId, correlation })

test("axes preserve order and independent target-after-peer directions", () => {
  const cells = matrix([3, 1, 2], [pair(3, 1, .7), pair(1, 3, .2), pair(1, 2, .3)], .5)
  assert.deepEqual(cells[0][1], { status: "conflict", value: .7 })
  assert.deepEqual(cells[1][0], { status: "compatible", value: .2 })
  assert.deepEqual(cells[1][2], { status: "compatible", value: .3 })
  assert.deepEqual(cells[2][1], { status: "unknown", value: null })
})
test("equality conflicts while signed negative and zero correlations remain compatible", () => {
  const cells = matrix([1, 2, 3], [pair(1, 2, .5), pair(1, 3, -.8), pair(2, 3, 0)], .5)
  assert.equal(cells[0][1].status, "conflict")
  assert.deepEqual(cells[0][2], { status: "compatible", value: -.8 })
  assert.deepEqual(cells[1][2], { status: "compatible", value: 0 })
})
test("classification uses raw precision and updates for the applied threshold", () => {
  const evidence = [pair(1, 2, .499999)]
  assert.equal(matrix([1, 2], evidence, .5)[0][1].status, "compatible")
  assert.equal(matrix([1, 2], evidence, .49)[0][1].status, "conflict")
})
test("missing, nonfinite and out-of-range evidence stays unknown rather than zero", () => {
  for (const evidence of [[], ...[null, NaN, Infinity, 1.1, -1.1].map(value => [pair(1, 2, value)])]) {
    assert.deepEqual(matrix([1, 2], evidence, .5)[0][1], { status: "unknown", value: null })
  }
})
test("diagonal is distinct and inconsistent duplicate observations remain unknown", () => {
  const cells = matrix([1, 2], [pair(1, 1, 1), pair(1, 2, .2), pair(2, 1, .7), pair(1, 2, .3)], .5)
  assert.deepEqual(cells[0][0], { status: "self", value: null })
  assert.deepEqual(cells[0][1], { status: "unknown", value: null })
})

test("directed matrix evidence keeps row-target/column-peer and unknown cells", () => {
  const evidence = { ids: [3, 1, 2], values: [[null, .7, null], [.2, null, .3], [null, 1.5, null]] }
  const cells = matrix([1, 3, 2], evidence, .5)
  assert.deepEqual(cells[0][1], { status: "compatible", value: .2 })
  assert.deepEqual(cells[1][0], { status: "conflict", value: .7 })
  assert.deepEqual(cells[2][0], { status: "unknown", value: null })
  assert.deepEqual(matrix([1, 9], evidence, .5)[0][1], { status: "unknown", value: null })
})
test("large cohorts render only the recommended sequence", () => {
  const all = Array.from({ length: SA_MATRIX_DISPLAY_LIMIT + 1 }, (_, i) => i + 1)
  assert.deepEqual(displayAxes(all.slice(0, 3), [2]), { ids: [1, 2, 3], truncated: false })
  assert.deepEqual(displayAxes(all, [5, 2]), { ids: [5, 2], truncated: true })
  assert.equal(displayAxes(all, all).ids.length, SA_MATRIX_DISPLAY_LIMIT)
})
