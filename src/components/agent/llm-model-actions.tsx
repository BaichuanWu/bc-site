"use client"

import * as React from "react"

import { DeleteConfirmDialog } from "@/components/common/delete-confirm-dialog"
import { Button } from "@/components/ui/button"
import { useAsyncAction } from "@/hooks/use-async-action"
import { apiClient } from "@/lib/api"
import type { LlmModelOption, LlmModelTestResult } from "@/lib/llm"

export function LlmModelActions({ option, disabled, onDeleted }: {
  option: LlmModelOption
  disabled: boolean
  onDeleted: () => Promise<unknown>
}) {
  const action = useAsyncAction()
  const [isConfirmOpen, setIsConfirmOpen] = React.useState(false)
  const [pending, setPending] = React.useState<"test" | "delete" | null>(null)
  const [result, setResult] = React.useState<LlmModelTestResult | null>(null)
  const [error, setError] = React.useState("")
  const isBusy = disabled || action.isLoading

  async function handleTest() {
    setPending("test")
    setResult(null)
    setError("")
    try {
      await action.run(
        async () => (await apiClient.post(
          `/agent/llm/model-option/${option.id}/test`,
        )) as LlmModelTestResult,
        { onSuccess: setResult },
      )
    } catch {
      setError("Could not test this model. Check that the saved configuration still exists and try again.")
    } finally {
      setPending(null)
    }
  }

  async function handleDelete() {
    setPending("delete")
    setError("")
    try {
      await action.run(
        () => apiClient.delete(`/agent/llm/model-option/${option.id}`),
        {
          successMessage: "Model option deleted",
          onSuccess: async () => {
            setIsConfirmOpen(false)
            await onDeleted()
          },
        },
      )
    } catch {
      setError("Failed to delete or refresh this model option. Please try again.")
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="min-w-60 max-w-sm space-y-2">
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" disabled={isBusy} onClick={handleTest}>
          {pending === "test" ? "Testing..." : "Test Response"}
        </Button>
        <Button type="button" variant="destructive" size="sm" disabled={isBusy} onClick={() => setIsConfirmOpen(true)}>
          Delete
        </Button>
      </div>
      <div role="status" aria-live="polite" className="whitespace-normal break-words text-xs">
        {result ? (
          <>
            <p className={result.ok ? "text-green-600 dark:text-green-400" : "text-destructive"}>
              {result.ok ? "Responded" : "Test failed"} · {result.elapsedMs} ms
            </p>
            <p className="mt-1 whitespace-pre-wrap">{result.ok ? result.reply : result.error}</p>
          </>
        ) : null}
        {error ? <p className="text-destructive">{error}</p> : null}
      </div>
      <DeleteConfirmDialog
        isOpen={isConfirmOpen}
        onClose={() => { if (!action.isLoading) setIsConfirmOpen(false) }}
        onConfirm={handleDelete}
        title="Delete model option?"
        description={`Remove ${option.modelName} from this configuration? Agents will no longer select this option. You can add it again from Remote Models.`}
        isDeleting={action.isLoading}
      />
    </div>
  )
}
