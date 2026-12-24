import assert from "node:assert/strict"
import fs from "node:fs"
import test from "node:test"
import ts from "typescript"

const source = fs.readFileSync(new URL("../src/lib/wqb-alpha-correlation.ts", import.meta.url), "utf8")
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
const loaded = { exports: {} }
new Function("exports", "module", compiled)(loaded.exports, loaded)
const { parseAlphaCorrelationInput: parse } = loaded.exports

test("mixed separators and duplicates preserve local ID order", () => {
  assert.deepEqual(parse("7, 3\n7；9，3  4;9", "alphaIds"), { alphaIds: [7, 3, 9, 4] })
})
test("numeric platform IDs keep platform identity and case", () => {
  assert.deepEqual(parse(" 123 A7\n123 b9 ", "wqbAlphaIds"), { wqbAlphaIds: ["123", "A7", "b9"] })
})
test("bounds apply to unique identities", () => {
  assert.deepEqual(parse("7 3 7 3", "alphaIds"), { alphaIds: [7, 3] })
  assert.equal(parse(Array.from({ length: 32 }, (_, index) => index + 1).join(","), "alphaIds").alphaIds.length, 32)
  for (const input of ["", "7", "7 7", "01 1", Array.from({ length: 33 }, (_, index) => index + 1).join(",")]) {
    assert.throws(() => parse(input, "alphaIds"))
  }
})
test("invalid local identities are rejected rather than coerced", () => {
  for (const input of ["0 7", "-1 7", "3.5 7", "1e2 7", "A7 3", "9007199254740993 3", "true 3"]) {
    assert.throws(() => parse(input, "alphaIds"))
  }
})
