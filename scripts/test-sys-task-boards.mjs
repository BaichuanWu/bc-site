import assert from "node:assert/strict"
import fs from "node:fs"
import test from "node:test"
import ts from "typescript"

function load(relative, requireShim = () => ({})) {
  const source = fs.readFileSync(new URL(`../src/${relative}`, import.meta.url), "utf8")
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const loaded = { exports: {} }
  new Function("exports", "module", "require", compiled)(loaded.exports, loaded, requireShim)
  return loaded.exports
}

const constants = load("lib/constants.ts")
const { scheduleCalendar, scheduleTimeText, zoneLabel } = load("lib/sys-task-boards.ts", (name) => {
  assert.equal(name, "@/lib/constants")
  return constants
})

const schedule = (timezone) => ({
  key: "daily", displayName: "Daily", timezone, hour: 9, minute: 0, dayOfWeek: null,
  retries: 0, retryDelay: 0, catchUpAt: null, nextRunAt: null, lastRun: null,
})
const run = (createTime) => ({
  id: 1, name: "task", state: 20, stateName: "Success", createTime, updateTime: createTime,
  context: { meta: { trigger: "schedule", scheduleKey: "daily" } },
})
// 21:00 on Dec 24 in New York, 10:00 on Dec 25 in Shanghai.
const now = new Date("2026-12-25T02:00:00Z")

test("calendar days follow the schedule's own time zone", () => {
  const runs = [run("2026-12-24 20:00:00")]
  const newYork = schedule("America/New_York")
  const shanghai = schedule("Asia/Shanghai")
  const inNewYork = scheduleCalendar(newYork, runs, [newYork], 0, now, 2)
  const inShanghai = scheduleCalendar(shanghai, runs, [shanghai], 0, now, 2)
  assert.deepEqual(inNewYork.map((cell) => [cell.day, cell.status]), [["2026-12-24", "ran"], ["2026-12-23", "off"]])
  assert.deepEqual(inShanghai.map((cell) => [cell.day, cell.status]), [["2026-12-25", "ran"], ["2026-12-24", "off"]])
})

test("a firing is missed only after its time has passed in the schedule's zone", () => {
  const newYork = schedule("America/New_York")
  const shanghai = schedule("Asia/Shanghai")
  const earlier = [run("2026-12-20 00:00:00")].map((row) => ({ ...row, context: { meta: { scheduleKey: "other" } } }))
  // 09:00 has passed in both zones' "today" (21:00 and 10:00).
  assert.equal(scheduleCalendar(newYork, earlier, [newYork], 0, now, 1)[0].status, "missed")
  assert.equal(scheduleCalendar(shanghai, earlier, [shanghai], 0, now, 1)[0].status, "missed")
  // 00:30 UTC is 08:30 in Shanghai: the 09:00 firing is still ahead.
  assert.equal(scheduleCalendar(shanghai, earlier, [shanghai], 0, new Date("2026-12-25T00:30:00Z"), 1)[0].status, "upcoming")
})

test("schedule text names the schedule's zone", () => {
  assert.equal(zoneLabel("America/New_York"), "纽约")
  assert.equal(scheduleTimeText(schedule("America/New_York")), "每日 09:00 纽约")
  assert.equal(scheduleTimeText({ ...schedule("Australia/Sydney"), dayOfWeek: "sun", hour: 23, minute: 30 }), "每周日 23:30 悉尼")
})
