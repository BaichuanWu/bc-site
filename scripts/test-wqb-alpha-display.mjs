import assert from "node:assert/strict"
import fs from "node:fs"
import test from "node:test"
import ts from "typescript"

const source = fs.readFileSync(new URL("../src/lib/wqb-alpha-display.ts", import.meta.url), "utf8")
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
const loaded = { exports: {} }
new Function("exports", "module", compiled)(loaded.exports, loaded)
const {
    parseAlphaClassifications,
    formatClassificationLabel,
    formatAlphaSettingsSummary,
    formatOpsPair,
} = loaded.exports

test("classification labels are derived from names", () => {
    assert.equal(formatClassificationLabel({ id: "SINGLE_DATA_SET", name: "Single Data Set Alpha" }), "SDS")
    assert.equal(formatClassificationLabel({ id: "CLUSTER", name: "Cluster Alpha" }), "Cluster")
    assert.equal(formatClassificationLabel({ id: "POWER_POOL", name: "Power Pool" }), "PP")
    assert.equal(formatClassificationLabel({ id: "NO_NAME" }), "NO_NAME")
    assert.equal(formatClassificationLabel({ id: "X", name: "  " }), "X")
})

test("classifications parse defensively and keep platform order", () => {
    assert.deepEqual(parseAlphaClassifications(undefined), [])
    assert.deepEqual(parseAlphaClassifications("Cluster"), [])
    assert.deepEqual(parseAlphaClassifications([]), [])
    assert.deepEqual(
        parseAlphaClassifications([
            { id: "B", name: "Cluster Alpha" },
            null,
            { id: "", name: "Empty" },
            { id: 3 },
            { id: "A", name: 5 },
            { id: "C" },
        ]),
        [{ id: "B", name: "Cluster Alpha" }, { id: "A" }, { id: "C" }],
    )
})

test("settings summary joins present values with compact neutralization", () => {
    const short = (value) => (value === "SUBINDUSTRY" ? "Subind" : value)
    assert.deepEqual(
        formatAlphaSettingsSummary({ region: "USA", universe: "TOP3000", delay: 1, neutralization: "SUBINDUSTRY" }, short),
        { text: "USA · TOP3000 · D1 · Subind", title: "USA · TOP3000 · Delay 1 · SUBINDUSTRY" },
    )
    assert.deepEqual(
        formatAlphaSettingsSummary({ region: "CHN", delay: 0 }, short),
        { text: "CHN · D0", title: "CHN · Delay 0" },
    )
    assert.deepEqual(formatAlphaSettingsSummary({}, short), { text: "—", title: undefined })
})

test("ops pair shows distinct/total with dashes for missing values", () => {
    assert.equal(formatOpsPair(8, 12), "8/12")
    assert.equal(formatOpsPair(null, 5), "-/5")
    assert.equal(formatOpsPair(0, undefined), "0/-")
})
