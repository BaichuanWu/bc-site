import assert from "node:assert/strict"
import fs from "node:fs"
import test from "node:test"
import ts from "typescript"

const source = fs.readFileSync(new URL("../src/lib/wqb-scores.ts", import.meta.url), "utf8")
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
const loaded = { exports: {} }
new Function("exports", "module", compiled)(loaded.exports, loaded)
const { latestChange, filterRecentDays, withChanges, signedText, scoreText, basisLabel } = loaded.exports

const daily = [
  { recordDate: "2026-09-01", valueFactor: 0.4, weightFactor: null },
  { recordDate: "2026-12-20", valueFactor: null, weightFactor: 0.7 },
  { recordDate: "2026-12-21", valueFactor: 0.93, weightFactor: null },
  { recordDate: "2026-12-22", valueFactor: 0.93, weightFactor: 0.77 },
]

test("latest change skips nulls and compares with the previous reported value", () => {
  assert.deepEqual(latestChange(daily, "weightFactor", "recordDate"), { value: 0.77, previous: 0.7, change: 0.77 - 0.7, date: "2026-12-22" })
  assert.deepEqual(latestChange(daily, "valueFactor", "recordDate"), { value: 0.93, previous: 0.93, change: 0, date: "2026-12-22" })
  assert.deepEqual(latestChange([{ d: "x", v: 1 }], "v", "d"), { value: 1, previous: null, change: null, date: "x" })
  assert.equal(latestChange([{ d: "x", v: null }], "v", "d"), null)
})

test("recent range is measured from the latest record", () => {
  assert.deepEqual(filterRecentDays(daily, 30).map(r => r.recordDate), ["2026-12-20", "2026-12-21", "2026-12-22"])
  assert.equal(filterRecentDays(daily, null).length, 4)
  assert.deepEqual(filterRecentDays([], 30), [])
})

test("update changes are relative to the previous update and null-safe", () => {
  const rows = withChanges([{ v: 1 }, { v: 1.5 }, { v: null }, { v: 2 }], ["v"])
  assert.deepEqual(rows.map(r => r.changes.v), [null, 0.5, null, 0.5])
  assert.equal(rows[0].v, 1)
})

test("formatting", () => {
  assert.equal(scoreText(null), "—")
  assert.equal(scoreText(0.5), "0.50")
  assert.equal(signedText(0.25), "+0.25")
  assert.equal(signedText(-0.1), "-0.10")
  assert.equal(signedText(0), "±0.00")
  assert.equal(signedText(null), "")
  assert.equal(basisLabel("announcement"), "平台通知")
  assert.equal(basisLabel("whatever"), "whatever")
})
