import assert from "node:assert/strict"
import fs from "node:fs"
import test from "node:test"
import ts from "typescript"

const source = fs.readFileSync(new URL("../src/lib/task-event-pages.ts", import.meta.url), "utf8")
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
const loaded = { exports: {} }
new Function("exports", "module", compiled)(loaded.exports, loaded)
const {
    TASK_EVENT_PAGE_SIZE,
    buildTaskEventPageUrl,
    getOldestTaskEventId,
    toTaskEventPage,
} = loaded.exports

const parse = (url) => new URL(url, "http://local")

test("newest page requests newest-first events without a cursor", () => {
    const url = parse(buildTaskEventPageUrl(27666))
    assert.equal(url.pathname, "/sys/tasks/27666/events")
    assert.equal(url.searchParams.get("limit"), String(TASK_EVENT_PAGE_SIZE))
    assert.equal(url.searchParams.get("sort"), "-id")
    assert.equal(url.searchParams.get("query"), null)
})

test("older page uses an event id cursor", () => {
    const url = parse(buildTaskEventPageUrl(27666, 710485))
    assert.deepEqual(JSON.parse(url.searchParams.get("query")), { id: { lt: 710485 } })
    assert.equal(url.searchParams.get("sort"), "-id")
})

test("invalid cursor falls back to the newest page", () => {
    for (const cursor of [0, -1, Number.NaN, 1.5]) {
        assert.equal(parse(buildTaskEventPageUrl(1, cursor)).searchParams.get("query"), null)
    }
})

test("page is returned chronologically with the remaining older count", () => {
    const page = toTaskEventPage({ items: [{ eventId: 3 }, { eventId: 2 }], total: 5 })
    assert.deepEqual(page.events.map((e) => e.eventId), [2, 3])
    assert.equal(page.olderRemaining, 3)
})

test("malformed or exhausted responses report no older events", () => {
    assert.deepEqual(toTaskEventPage(null), { events: [], olderRemaining: 0 })
    assert.equal(toTaskEventPage({ items: [{ eventId: 1 }], total: 1 }).olderRemaining, 0)
    assert.equal(toTaskEventPage({ items: [{ eventId: 1 }] }).olderRemaining, 0)
    assert.equal(toTaskEventPage([{ eventId: 1 }]).events.length, 1)
})

test("oldest event id ignores events without ids", () => {
    assert.equal(getOldestTaskEventId([{ eventId: 9 }, {}, { eventId: 4 }, { eventId: null }]), 4)
    assert.equal(getOldestTaskEventId([{}]), undefined)
})
