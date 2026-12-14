// Offline browser verification: every API request is intercepted.
import assert from "node:assert/strict"
import fs from "node:fs/promises"
import { chromium } from "playwright"

const base = process.argv[2] || "http://localhost:3018"
const output = process.argv[3] || "/tmp/alpha-correlation-browser"
await fs.mkdir(output, { recursive: true })
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  page.setDefaultTimeout(30000)
  const requests = []
  const errors = []
  page.on("pageerror", error => errors.push(error.message))
  let fail = false
  await page.route("**/api/**", async route => {
    if (!route.request().url().includes("/alpha/pairwise-correlation")) {
      return route.fulfill({ json: { items: [], total: 0 } })
    }
    const payload = route.request().postDataJSON()
    requests.push(payload)
    if (fail) return route.fulfill({ status: 404, json: { detail: "WQB IDs not synchronized locally: missing" } })
    const ids = payload.alphaIds || [7, 3, 9]
    return route.fulfill({ json: {
      semanticsVersion: 2,
      alphaIds: ids,
      alphas: ids.map((alphaId, index) => ({ alphaId, wqbAlphaId: payload.wqbAlphaIds?.[index] || null })),
      pairs: ids.flatMap(left => ids.filter(right => right !== left).map(right => ({
        alphaId: left, peerAlphaId: right,
        correlation: left === 9 || right === 9 ? null : left === 7 ? 0.432156 : -0.125,
        reason: left === 9 || right === 9 ? "alpha_unavailable" : null,
      }))),
      errors: ids.includes(9) ? [{ alphaId: 9, error: "backtest_window_unavailable" }] : [],
    } })
  })
  await page.goto(`${base}/dashboard/wqb/alpha/correlation`, { waitUntil: "domcontentloaded" })
  const input = page.getByLabel("本地 Alpha ID 列表", { exact: true })
  await input.fill("7, 7")
  assert.equal(requests.length, 0)
  await page.getByRole("button", { name: "计算两两相关性", exact: true }).click()
  await page.getByRole("alert").filter({ hasText: "2–32" }).waitFor()
  assert.equal(requests.length, 0)
  await input.fill("7, 3\n9, 7")
  await page.getByRole("button", { name: "计算两两相关性", exact: true }).click()
  await page.getByRole("table", { name: "Alpha 两两相关性矩阵", exact: true }).waitFor()
  assert.deepEqual(requests[0], { alphaIds: [7, 3, 9] })
  assert.equal(await page.getByRole("cell", { name: "#7 → #3：0.432156", exact: true }).textContent(), "0.4322")
  assert.equal(await page.getByRole("cell", { name: "#3 → #7：-0.125", exact: true }).textContent(), "-0.1250")
  assert.equal(await page.getByRole("cell", { name: "#7 → #9：其中一个 Alpha 的数据不可用", exact: true }).textContent(), "未知")
  await page.getByText("#9：缺少回测起止日期", { exact: true }).waitFor()
  await page.screenshot({ path: `${output}/desktop.png`, fullPage: true })
  await page.getByLabel("ID 类型", { exact: true }).selectOption("wqbAlphaIds")
  await page.getByLabel("WQB 平台 ID 列表", { exact: true }).fill("A7 B3 C9 A7")
  await page.getByRole("button", { name: "计算两两相关性", exact: true }).click()
  await page.getByRole("columnheader", { name: "A7 #7", exact: true }).waitFor()
  assert.deepEqual(requests[1], { wqbAlphaIds: ["A7", "B3", "C9"] })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: `${output}/mobile.png`, fullPage: true })
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "mobile page must not overflow horizontally")
  fail = true
  await page.getByRole("button", { name: "计算两两相关性", exact: true }).click()
  await page.getByRole("alert").filter({ hasText: "not synchronized locally" }).waitFor()
  assert.equal(await page.getByRole("table", { name: "Alpha 两两相关性矩阵", exact: true }).count(), 0)
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto(`${base}/dashboard/wqb/alpha`, { waitUntil: "domcontentloaded" })
  const actions = page.getByRole("button", { name: "Actions", exact: true })
  if (await actions.count()) await actions.click()
  await page.getByRole("link", { name: "两两相关性", exact: true }).click()
  await page.getByRole("heading", { name: "Alpha 两两相关性", exact: true }).waitFor()
  assert.deepEqual(errors, [])
  console.log("Browser verification passed: validation, ID modes, directional values, missing evidence, errors and mobile layout.")
} finally {
  await browser.close()
}
