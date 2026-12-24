export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

export function getJsonSizeKb(value: unknown): string {
  try {
    return (JSON.stringify(value ?? {}).length / 1024).toFixed(1)
  } catch {
    return "0.0"
  }
}
