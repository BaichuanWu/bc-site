import assert from "node:assert/strict"
import { chromium } from "playwright"

// Run against a local frontend; every API call is intercepted.
const browser = await chromium.launch({ headless: true, channel: "chrome" })
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message))
  let models = [
    { id: 11, modelName: "working-model", isAvailable: true },
    { id: 12, modelName: "recovering-model", isAvailable: false },
    { id: 13, modelName: "delete-model", isAvailable: true },
  ].map((item, priority) => ({ llmId: 1, priority, successCount: 0, failCount: 0, lastError: "", ...item }))
  let deleteRequests = 0
  const testedIds = []
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    const json = (body, status = 200) => route.fulfill({ status, json: body })
    if (path === "/api/v1/agent/llm") return json({ items: [{ id: 1, name: "Test Provider", provider: "openai", defaultModel: "working-model", apiKey: "saved-test-key", baseUrl: "https://example.invalid/v1" }], total: 1 })
    if (path === "/api/v1/agent/llm/1/models") return json({ items: models, total: models.length })
    if (path.endsWith("/test")) {
      const id = Number(path.split("/").at(-2))
      testedIds.push(id)
      assert.equal(request.postData(), null)
      await new Promise((resolve) => setTimeout(resolve, 250))
      return json({ modelName: id === 11 ? "working-model" : "recovering-model", ok: id === 11, reply: id === 11 ? "OK" : "", error: id === 12 ? "Authentication or access denied (HTTP 401)." : "", elapsedMs: 123 })
    }
    if (request.method() === "DELETE") {
      assert.equal(path, "/api/v1/agent/llm/model-option/13")
      deleteRequests += 1
      if (deleteRequests === 1) return json({ detail: "delete failed" }, 500)
      models = models.filter((model) => model.id !== 13)
      return json({ ok: true })
    }
    return json({ items: [], total: 0 })
  })
  await page.goto(`${process.env.LLM_TEST_BASE_URL || "http://localhost:3017"}/dashboard/agent/llm/1`)
  const working = page.getByRole("row").filter({ hasText: "working-model" })
  await working.getByRole("button", { name: "Test Response" }).click()
  await working.getByRole("button", { name: "Testing..." }).waitFor()
  assert.equal(await working.getByRole("button", { name: "Delete", exact: true }).isDisabled(), true)
  await working.getByText("OK", { exact: true }).waitFor()
  assert.match(await working.innerText(), /Responded · 123 ms/)
  const recovering = page.getByRole("row").filter({ hasText: "recovering-model" })
  await recovering.getByRole("button", { name: "Test Response" }).click()
  await recovering.getByText("Authentication or access denied (HTTP 401).", { exact: true }).waitFor()
  assert.deepEqual(testedIds, [11, 12])
  const target = page.getByRole("row").filter({ hasText: "delete-model" })
  await target.getByRole("button", { name: "Delete", exact: true }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click()
  assert.equal(deleteRequests, 0)
  await target.getByRole("button", { name: "Delete", exact: true }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click()
  await target.getByText("Failed to delete or refresh this model option. Please try again.", { exact: true }).waitFor({ state: "attached" })
  assert.equal(await target.count(), 1)
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click()
  await target.waitFor({ state: "detached" })
  assert.equal(deleteRequests, 2)
  assert.equal(await working.count(), 1)
  assert.equal(await recovering.count(), 1)
  await page.getByText(/Lower priority numbers are preferred/).waitFor()
  await page.screenshot({ path: "/tmp/llm-model-management.png", fullPage: true })
  assert.deepEqual(errors, [])
  console.log("LLM model response and confirmed deletion browser checks passed.")
} finally {
  await browser.close()
}
