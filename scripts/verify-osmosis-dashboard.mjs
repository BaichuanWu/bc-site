// Browser verification uses real reads/sync/preview, with application intercepted.
import assert from "node:assert/strict"
import fs from "node:fs/promises"
import path from "node:path"
import { chromium } from "playwright"

const base = process.argv[2]
const output = process.argv[3]
assert(base && output, "Usage: node scripts/verify-osmosis-dashboard.mjs URL PRIVATE_OUTPUT_DIRECTORY")
await fs.mkdir(output, { recursive: true, mode: 0o700 })
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" })
const context = await browser.newContext({ viewport: { width: 1440, height: 1100 } })
const page = await context.newPage()
page.setDefaultTimeout(120000)
context.setDefaultTimeout(120000)
const errors = []
page.on("pageerror", e => errors.push(e.message))
let mockedApplications = 0
let unexpectedApplications = 0
await page.route("**/osmosis/plans/apply", async route => { unexpectedApplications++; await route.abort() })
const apiBase = new URL("/api/v1/quants/wqb/osmosis", base).href
const initial = await (await context.request.get(apiBase, { timeout: 120000 })).json()
const initialPoints = Object.fromEntries(initial.scopes.flatMap(s => s.members.map(m => [m.wqbAlphaId, m.points])))
await page.goto(base, { waitUntil: "domcontentloaded" })
await page.getByRole("group", { name: "Region 和 Delay 组合" }).getByRole("button").first().waitFor({ timeout: 120000 })
const visited = []
for (const scope of initial.scopes) {
  const card = page.getByRole("group", { name: "Region 和 Delay 组合" }).getByRole("button", { name: new RegExp(scope.region) })
  await card.click()
  await page.locator('[data-testid="portfolio-pnl-chart"] .recharts-line-curve').first().waitFor({ timeout: 120000 })
  assert.equal(await card.getAttribute("aria-pressed"), "true")
  visited.push(`${scope.region}:D${scope.delay}`)
}
await page.getByText("实际分配表现：尚不可用。", { exact: false }).waitFor()
const last = initial.scopes.at(-1)
await page.getByRole("button", { name: last.members[0].wqbAlphaId }).click()
const detail = page.getByRole("dialog")
await detail.locator("pre").first().waitFor({ timeout: 120000 })
assert.equal(await detail.locator("pre").first().textContent(), last.members[0].expression)
await page.screenshot({ path: path.join(output, "alpha-detail-desktop.png"), fullPage: false })
await detail.getByRole("button", { name: "Close", exact: true }).click()

const refreshResponse = page.waitForResponse(r => new URL(r.url()).pathname === "/api/v1/quants/wqb/osmosis" && r.request().method() === "GET")
await page.getByRole("button", { name: "刷新显示", exact: true }).click()
await refreshResponse
const syncResponse = page.waitForResponse(r => r.url().endsWith("/osmosis/sync"))
await page.getByRole("button", { name: "同步平台点数", exact: true }).click()
const sync = await (await syncResponse).json()
assert.equal(sync.status, "verified")
assert.equal(sync.platformUpdates, 0)
await page.getByRole("status").filter({ hasText: "同步已验证" }).waitFor()
await page.getByRole("button", { name: "同步平台点数", exact: true }).waitFor()
await page.screenshot({ path: path.join(output, "dashboard-desktop.png"), fullPage: true })

await page.getByRole("button", { name: "预览 / 应用方案", exact: true }).click()
const dialog = page.getByRole("dialog")
const localPreviewResponse = page.waitForResponse(r => r.url().endsWith("/osmosis/plans/preview"))
await dialog.getByRole("button", { name: "检查并预览方案" }).click()
assert.equal((await (await localPreviewResponse).json()).source, "local-cache")
await dialog.getByText("与当前分配相同，无需应用。", { exact: false }).waitFor({ timeout: 120000 })
assert.equal(await dialog.getByRole("button", { name: "应用方案", exact: true }).count(), 0)
const editor = dialog.getByRole("textbox", { name: "完整点数方案 JSON" })
const plan = JSON.parse(await editor.inputValue())
const members = initial.scopes[0].members
plan.targetPoints[members[0].wqbAlphaId] += 1
plan.targetPoints[members[1].wqbAlphaId] -= 1
await editor.fill(JSON.stringify(plan, null, 2))
await dialog.getByRole("button", { name: "检查并预览方案" }).click()
await dialog.getByText("预览通过 · 2 项变更", { exact: false }).waitFor({ timeout: 120000 })
const apply = dialog.getByRole("button", { name: "应用方案", exact: true })
assert.equal(await apply.isDisabled(), true)
await page.screenshot({ path: path.join(output, "plan-preview.png"), fullPage: false })
// The actual server writer is never invoked, even though the browser flow is tested.
await page.route("**/osmosis/plans/apply", async route => {
  mockedApplications++
  const body = route.request().postDataJSON()
  assert.equal(body.execute, true)
  assert.deepEqual(body.targetPoints, plan.targetPoints)
  await route.fulfill({ json: { status: "verified", completedAt: new Date().toISOString(), updates: [{}, {}], localSync: { updatedRecords: 2 } } })
})
await dialog.getByRole("checkbox").check()
await apply.click()
await dialog.getByText("平台及本地点数已回读验证", { exact: true }).waitFor()
await dialog.getByRole("button", { name: "检查并预览方案", exact: true }).waitFor()
await dialog.getByRole("button", { name: "Close", exact: true }).click()
await dialog.waitFor({ state: "hidden" })
await page.setViewportSize({ width: 390, height: 844 })
await page.waitForTimeout(300)
assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), "Page overflows mobile viewport")
await page.getByRole("heading", { name: "Osmosis", exact: true }).scrollIntoViewIfNeeded()
await page.screenshot({ path: path.join(output, "dashboard-mobile.png"), fullPage: true })
await page.locator('[data-testid="portfolio-pnl-chart"]').scrollIntoViewIfNeeded()
await page.screenshot({ path: path.join(output, "dashboard-mobile-chart.png"), fullPage: false })
const final = await (await context.request.get(apiBase)).json()
const finalPoints = Object.fromEntries(final.scopes.flatMap(s => s.members.map(m => [m.wqbAlphaId, m.points])))
assert.deepEqual(finalPoints, initialPoints)
assert.equal(unexpectedApplications, 0)
assert.equal(mockedApplications, 1)
assert.deepEqual(errors, [])
const evidence = { scopesVisited: visited, alphaDetail: "verified", refresh: "verified", sync, currentPlanPreview: "zero changes", changedPlanPreview: "two changes", applicationInteraction: "intercepted synthetic receipt only", actualApplications: 0, allocationUnchanged: true, desktop: "1440x1100", mobile: "390x844", pageErrors: errors }
await fs.writeFile(path.join(output, "browser-verification.json"), JSON.stringify(evidence, null, 2), { mode: 0o600 })
for (const name of await fs.readdir(output)) await fs.chmod(path.join(output, name), 0o600)
console.log(JSON.stringify({ scopes: visited, actualApplications: 0, allocationUnchanged: true, pageErrors: errors.length }))
await browser.close()
