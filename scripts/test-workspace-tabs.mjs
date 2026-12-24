import assert from "node:assert/strict"
import fs from "node:fs"
import test from "node:test"
import ts from "typescript"

const source = fs.readFileSync(new URL("../src/lib/workspace-tabs.ts", import.meta.url), "utf8")
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText
const { ensureWorkspaceDefaults } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`
)

function tab(pathname, title) {
  return { key: pathname, pathname, title, closable: true, lastVisitedAt: 1 }
}

test("stored tabs are kept and Overview is restored when absent", () => {
  const state = ensureWorkspaceDefaults({
    tabs: [tab("/dashboard/sys-task", "System Tasks"), tab("/dashboard/wqb/knowledge", "WQB Knowledge")],
    activeTabKey: "/dashboard/wqb/knowledge",
  })
  assert.equal(state.activeTabKey, "/dashboard/wqb/knowledge")
  assert.deepEqual(state.tabs.map(({ pathname }) => pathname), [
    "/dashboard", "/dashboard/sys-task", "/dashboard/wqb/knowledge",
  ])
  assert.equal(state.tabs[0].closable, false)
})

