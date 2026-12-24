import assert from "node:assert/strict"
import fs from "node:fs"
import test from "node:test"
import ts from "typescript"

const source = fs.readFileSync(new URL("../src/lib/wqb-sa-planning.ts", import.meta.url), "utf8")
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
const loaded = { exports: {} }
new Function("exports", "module", compiled)(loaded.exports, loaded)
const { saPlanningInput: planningInput, protectionChecks } = loaded.exports
const rules = {
  bounds: { sharpeMin: {}, fitnessMin: {}, pc: { gt: 0, le: 1 }, sc: { gt: -1, le: 1 }, delay: { ge: 0 } },
  ownershipValues: [0, 1, 2],
}
const saPlanningInput = (values, secondLayer) => planningInput(values, rules, secondLayer)
const filters = () => ({ region: { in: ["ASI"] }, delay: { eq: 1 }, sharpe: { gt: 5 }, fitness: { gt: 5 }, pc: { lt: 0.5 } })

test("Alpha-style required controls map to strict planning requirements", () => {
  assert.deepEqual(saPlanningInput(filters()), { region: "ASI", delay: 1, sharpeMin: 5, fitnessMin: 5, pc: 0.5, universe: undefined, batchNo: undefined })
})
for (const key of ["region", "delay", "sharpe", "fitness", "pc"]) {
  test(`clearing ${key} prevents preview acquisition`, () => { const values = filters(); delete values[key]; assert.throws(() => saPlanningInput(values), /必填/) })
}
test("Region multiselection and explicit zero delay are preserved", () => {
  const values = filters(); values.region.in.push("USA"); values.delay.eq = 0
  assert.deepEqual(saPlanningInput(values).region, ["ASI", "USA"])
  assert.equal(saPlanningInput(values).delay, 0)
})
test("fixed type/state cannot be widened by saved filter clauses", () => {
  const values = { ...filters(), state: { in: [40] }, wqbTyp: { eq: 0 } }
  assert.equal("states" in saPlanningInput(values), false)
  assert.equal("state" in saPlanningInput(values), false)
  assert.equal("wqbTyp" in saPlanningInput(values), false)
})
test("required strict comparison operators cannot be replaced", () => {
  for (const [key, clause] of [["sharpe", { ge: 5 }], ["fitness", { eq: 5 }], ["pc", { le: 0.5 }]]) {
    assert.throws(() => saPlanningInput({ ...filters(), [key]: clause }), /必填/)
  }
})
test("invalid numeric requirements fail validation", () => {
  for (const [key, clause] of [["delay", { eq: -1 }], ["delay", { eq: 1.5 }], ["pc", { lt: 0 }], ["pc", { lt: 1.1 }], ["sharpe", { gt: NaN }]]) {
    assert.throws(() => saPlanningInput({ ...filters(), [key]: clause }))
  }
})
test("optional equality filters stay optional and trim values", () => {
  assert.equal(saPlanningInput({ ...filters(), universe: { eq: " MINVOL1M " } }).universe, "MINVOL1M")
  assert.equal(saPlanningInput({ ...filters(), batchNo: { eq: " " } }).batchNo, undefined)
  assert.throws(() => saPlanningInput({ ...filters(), universe: { like: "TOP" } }), /等于/)
})

test("optional ownership preserves zero and multiselect or is omitted", () => {
  assert.equal("wqbSaOwnTyp" in saPlanningInput(filters()), false)
  for (const values of [[0], [1], [2], [0, 1, 2]]) {
    assert.deepEqual(saPlanningInput({ ...filters(), wqbSaOwnTyp: { in: values } }).wqbSaOwnTyp, values)
  }
})
test("invalid ownership cannot silently broaden candidate queries", () => {
  for (const clause of [{ in: [] }, { in: [3] }, { in: ["1"] }, { in: [true] }, { eq: 1 }]) {
    assert.throws(() => saPlanningInput({ ...filters(), wqbSaOwnTyp: clause }), /SA 归属/)
  }
})

test("enabled second layer maps independent strict thresholds in nested camelCase", () => {
  const values = { ...filters(), secondSharpe: { gt: 4 }, secondFitness: { gt: 4 }, secondPc: { lt: .7 } }
  assert.deepEqual(saPlanningInput(values, true).secondLayer, { sharpeMin: 4, fitnessMin: 4, pc: .7 })
  assert.equal("secondLayer" in saPlanningInput(values, false), false)
})
test("all second-layer requirements are mandatory only when enabled", () => {
  const values = { ...filters(), secondSharpe: { gt: 4 }, secondFitness: { gt: 4 }, secondPc: { lt: .7 } }
  for (const key of ["secondSharpe", "secondFitness", "secondPc"]) {
    const partial = { ...values }; delete partial[key]
    assert.throws(() => saPlanningInput(partial, true), /第二层.*必填/)
    assert.doesNotThrow(() => saPlanningInput(partial))
  }
})
test("second-layer strict operators and positive finite PC cannot be bypassed", () => {
  const values = { ...filters(), secondSharpe: { gt: 4 }, secondFitness: { gt: 4 }, secondPc: { lt: .7 } }
  for (const [key, clause] of [["secondSharpe", { ge: 4 }], ["secondFitness", { gt: NaN }], ["secondPc", { lt: 0 }], ["secondPc", { lt: 1.1 }]]) {
    assert.throws(() => saPlanningInput({ ...values, [key]: clause }, true))
  }
})

test("optional SC bound per layer is omitted when empty and mapped when set", () => {
  assert.equal("sc" in saPlanningInput(filters()), false)
  assert.equal(saPlanningInput({ ...filters(), sc: { lt: 0.7 } }).sc, 0.7)
  assert.equal(saPlanningInput({ ...filters(), sc: { lt: -0.2 } }).sc, -0.2)
  const values = { ...filters(), secondSharpe: { gt: 4 }, secondFitness: { gt: 4 }, secondPc: { lt: .7 } }
  assert.equal("sc" in saPlanningInput(values, true).secondLayer, false)
  assert.deepEqual(saPlanningInput({ ...values, sc: { lt: .6 }, secondSc: { lt: .4 } }, true),
    { ...saPlanningInput(values, true), sc: .6, secondLayer: { sharpeMin: 4, fitnessMin: 4, pc: .7, sc: .4 } })
})
test("invalid SC bounds or operators fail validation", () => {
  for (const clause of [{ lt: -1 }, { lt: 1.1 }, { lt: NaN }, { le: 0.5 }]) {
    assert.throws(() => saPlanningInput({ ...filters(), sc: clause }), /SC/)
  }
  const values = { ...filters(), secondSharpe: { gt: 4 }, secondFitness: { gt: 4 }, secondPc: { lt: .7 }, secondSc: { lt: 2 } }
  assert.throws(() => saPlanningInput(values, true), /第二层 SC/)
})

test("bounds and ownership values come from the published rules", () => {
  const custom = { bounds: { ...rules.bounds, pc: { gt: 0, le: .4 }, sharpeMin: { ge: 6 } }, ownershipValues: [7] }
  assert.throws(() => planningInput(filters(), { ...custom, bounds: { ...custom.bounds, sharpeMin: {} } }), /PC 上限必须大于 0 且不超过 0.4/)
  assert.throws(() => planningInput(filters(), custom), /Sharpe 下限必须不小于 6/)
  const owned = { ...filters(), wqbSaOwnTyp: { in: [7] } }
  assert.deepEqual(planningInput(owned, { ...rules, ownershipValues: [7] }).wqbSaOwnTyp, [7])
})

test("protection rows show the planner's PCs and statuses without recomputing them", () => {
  const group = {
    candidates: [{ id: 2, wqbAlphaId: "W2" }, { id: 3, wqbAlphaId: "W3" }],
    firstLayerAfterSecond: [{ id: 1, wqbAlphaId: "W1", platformPc: .3, hypotheticalPc: .3 }],
    protectionMatrix: { targetIds: [1], peerIds: [2, 3], values: [[.45, null]], hypotheticalPcs: [[.46, null]], statuses: [["unchanged", "unknown"]] },
  }
  assert.deepEqual(protectionChecks(group), [
    { alphaId: 2, wqbAlphaId: "W2", protectedAlphaId: 1, protectedWqbAlphaId: "W1", platformPc: .3, correlation: .45, hypotheticalPc: .46, status: "unchanged" },
    { alphaId: 3, wqbAlphaId: "W3", protectedAlphaId: 1, protectedWqbAlphaId: "W1", platformPc: .3, correlation: null, hypotheticalPc: null, status: "unknown" },
  ])
})
