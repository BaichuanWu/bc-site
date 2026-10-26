import assert from "node:assert/strict"
import fs from "node:fs"
import { createRequire } from "node:module"
import test from "node:test"
import { runInThisContext } from "node:vm"
import ts from "typescript"

const require = createRequire(import.meta.url)
const { initCache, SWRGlobalState } = require("swr/_internal")
let currentMutate

const filename = new URL("../src/hooks/use-crud.ts", import.meta.url)
const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
}).outputText
const loadedModule = { exports: {} }
const mocks = {
  react: { __esModule: true, useCallback: (callback) => callback },
  swr: { __esModule: true, useSWRConfig: () => ({ mutate: currentMutate }) },
  "@/lib/api": {},
  sonner: {},
}
runInThisContext(`(function(exports, require, module) {\n${compiled}\n})`, { filename: filename.pathname })(
  loadedModule.exports, (specifier) => mocks[specifier] ?? require(specifier), loadedModule,
)
const createRefresh = loadedModule.exports.useCrudListRefresh
const endpoint = "/quants/wqb/alpha"
const key = `${endpoint}?offset=0&limit=50`
const rows = (color) => ({ items: [{ id: 7, wqbData: { color } }], total: 1 })
const matches = (key) => typeof key === "string" && key.startsWith(`${endpoint}?`)

function fixture(entries = [[key, rows(null)]]) {
  const cache = new Map(entries.map(([key, data]) => [key, { _k: key, data }]))
  const [, mutate] = initCache(cache)
  currentMutate = mutate
  const [revalidators] = SWRGlobalState.get(cache)
  return { cache, mutate, revalidators, refresh: createRefresh(endpoint) }
}

test("refresh retains cached rows and waits for active revalidation", async () => {
  const { cache, revalidators, refresh } = fixture()
  const previous = cache.get(key).data
  let finish
  let completed = false
  const gate = new Promise((resolve) => { finish = resolve })
  revalidators[key] = [async () => {
    await gate
    cache.set(key, { ...cache.get(key), data: rows("RED") })
  }]
  const pending = refresh().then(() => { completed = true })
  try {
    await new Promise(setImmediate)
    assert.equal(cache.get(key).data, previous, "pending refresh must preserve current rows")
    assert.equal(completed, false, "refresh must not finish before its fetch")
  } finally {
    finish()
    await pending
  }
  assert.equal(cache.get(key).data.items[0].wqbData.color, "RED")
})

test("repeated confirmed colors and clear remain updateable during refresh", async () => {
  const { cache, mutate, revalidators, refresh } = fixture()
  for (const color of ["RED", "GREEN", "BLUE", null, "PURPLE"]) {
    await mutate(matches, (current) => ({
      ...current,
      items: current.items.map((item) => ({ ...item, wqbData: { ...item.wqbData, color } })),
    }), { revalidate: false })
    let finish
    const gate = new Promise((resolve) => { finish = resolve })
    revalidators[key] = [() => gate]
    const pending = refresh()
    try {
      assert.equal(cache.get(key).data?.items[0].wqbData.color, color)
    } finally {
      finish()
      await pending
    }
  }
})

test("refresh targets all endpoint queries without erasing inactive or unrelated caches", async () => {
  const filteredKey = `${endpoint}?query=color&offset=50&limit=50`
  const inactiveKey = `${endpoint}?offset=100&limit=50`
  const unrelatedKeys = ["/agent/agent?offset=0", `${endpoint}/7`, `${endpoint}-other?offset=0`]
  const { cache, revalidators, refresh } = fixture(
    [key, filteredKey, inactiveKey, ...unrelatedKeys].map((key) => [key, rows("GREEN")]),
  )
  const previous = new Map([...cache].map(([key, value]) => [key, value.data]))
  const called = []
  for (const activeKey of [key, filteredKey, ...unrelatedKeys]) {
    revalidators[activeKey] = [async () => { called.push(activeKey) }]
  }
  await refresh()
  assert.deepEqual(called.sort(), [key, filteredKey].sort())
  for (const [cachedKey, data] of previous) assert.equal(cache.get(cachedKey).data, data)
})
