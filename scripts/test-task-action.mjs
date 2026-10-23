import assert from "node:assert/strict"
import fs from "node:fs"
import test from "node:test"
import { runInNewContext } from "node:vm"
import ts from "typescript"

const compiled = ts.transpileModule(
    fs.readFileSync(new URL("../src/hooks/use-task-action.ts", import.meta.url), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText

function harness(cachedState) {
    const listeners = new Set()
    const cleanups = []
    const errors = []
    let unsubscribeCount = 0
    const mocks = {
        react: {
            useCallback: (callback) => callback,
            useRef: (current) => ({ current }),
            useEffect: (effect) => cleanups.push(effect()),
        },
        "@/components/task/task-started-toast": { showTaskStartedToast() {} },
        "@/hooks/use-workspace-navigate": { useWorkspaceNavigate: () => () => {} },
        "@/hooks/use-async-action": {
            useAsyncAction: () => ({
                isLoading: false,
                run: async (action, options) => {
                    const result = await action()
                    await options.onSuccess(result)
                    return result
                },
            }),
        },
        "@/lib/api": { apiClient: { post: async () => ({ taskId: 42 }) } },
        "@/types/json": { getJsonObject: (value) => value },
        sonner: { toast: { success() {}, error: (message) => errors.push(message) } },
        "@/components/providers/task-provider": {
            useTaskSystem: () => ({
                subscribe: (_, listener) => {
                    listeners.add(listener)
                    if (cachedState) listener(cachedState)
                    return () => {
                        unsubscribeCount += 1
                        listeners.delete(listener)
                    }
                },
            }),
        },
    }
    const loaded = { exports: {} }
    runInNewContext(compiled, {
        module: loaded,
        exports: loaded.exports,
        queueMicrotask,
        require: (name) => {
            assert.ok(mocks[name], `Unexpected dependency: ${name}`)
            return mocks[name]
        },
    })
    return {
        action: loaded.exports.useTaskAction(),
        emit: (state) => [...listeners].forEach((listener) => listener(state)),
        unmount: () => cleanups.forEach((cleanup) => cleanup?.()),
        errors,
        get unsubscribeCount() { return unsubscribeCount },
    }
}

const flush = () => new Promise((resolve) => setImmediate(resolve))

test("cached completion invokes callbacks once without an unsubscribe initialization race", async () => {
    const state = { status: "completed" }
    const app = harness(state)
    const calls = []
    await app.action.runNamedTask("example", {}, {
        onTaskCompleted: (result, id) => calls.push([result.status, id]),
        onTaskSettled: () => calls.push("settled"),
    })
    await flush()
    assert.deepEqual(calls, [["completed", 42], "settled"])
    assert.equal(app.unsubscribeCount, 1)
    assert.deepEqual(app.errors, [])
})

test("running updates are ignored and repeated terminal events invoke completion only once", async () => {
    const app = harness()
    let calls = 0
    await app.action.runNamedTask("example", {}, { onTaskCompleted: () => { calls += 1 } })
    app.emit({ status: "running" })
    assert.equal(calls, 0)
    app.emit({ status: "completed" })
    app.emit({ status: "completed" })
    await flush()
    assert.equal(calls, 1)
    assert.equal(app.unsubscribeCount, 1)
})

test("cached failure runs failure and settled callbacks without running success", async () => {
    const app = harness({ status: "failed" })
    const calls = []
    await app.action.runNamedTask("example", {}, {
        onTaskCompleted: () => calls.push("completed"),
        onTaskFailed: () => calls.push("failed"),
        onTaskSettled: () => calls.push("settled"),
    })
    await flush()
    assert.deepEqual(calls, ["failed", "settled"])
})

test("unmount cancels a queued completion and unsubscribes only once", async () => {
    const app = harness()
    let calls = 0
    await app.action.runNamedTask("example", {}, { onTaskCompleted: () => { calls += 1 } })
    app.emit({ status: "completed" })
    app.unmount()
    await flush()
    assert.equal(calls, 0)
    assert.equal(app.unsubscribeCount, 1)
})

test("callback rejection gives feedback without an unhandled rejection", async () => {
    const app = harness({ status: "completed" })
    await app.action.runNamedTask("example", {}, {
        onTaskCompleted: async () => { throw new Error("refresh offline") },
    })
    await flush()
    assert.deepEqual(app.errors, ["Task finished, but the page update failed"])
})
