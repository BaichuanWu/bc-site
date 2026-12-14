export type AlphaIdentityMode = "alphaIds" | "wqbAlphaIds"
export type AlphaCorrelationInput = { alphaIds: number[] } | { wqbAlphaIds: string[] }

export type AlphaPairwiseResult = {
  semanticsVersion: 2
  alphaIds: number[]
  alphas: { alphaId: number; wqbAlphaId: string | null }[]
  pairs: { alphaId: number; peerAlphaId: number; correlation: number | null; reason: string | null }[]
  errors: { alphaId: number; error: string }[]
}

export function parseAlphaCorrelationInput(text: string, mode: AlphaIdentityMode): AlphaCorrelationInput {
  const tokens = [...new Set(text.trim().split(/[\s,;，；]+/u).filter(Boolean))]
  if (tokens.length < 2 || tokens.length > 32) throw new Error("请输入 2–32 个不同的 Alpha ID。")
  if (mode === "wqbAlphaIds") {
    if (tokens.some(token => token.length > 128)) throw new Error("WQB ID 长度不能超过 128 个字符。")
    return { wqbAlphaIds: tokens }
  }
  const ids = tokens.map(token => {
    const value = Number(token)
    if (!/^\d+$/.test(token) || !Number.isSafeInteger(value) || value <= 0) {
      throw new Error(`本地 Alpha ID 必须是正整数：${token}`)
    }
    return value
  })
  const alphaIds = [...new Set(ids)]
  if (alphaIds.length < 2) throw new Error("请输入至少两个不同的 Alpha ID。")
  return { alphaIds }
}

export const correlationReasons: Record<string, string> = {
  alpha_not_found: "本地 Alpha 不存在",
  platform_id_missing: "Alpha 未绑定 WQB ID",
  pnl_unavailable: "PnL 不可用",
  backtest_window_unavailable: "缺少回测起止日期",
  alpha_read_or_pnl_fetch_failed: "读取 Alpha 或补取 PnL 失败",
  alpha_unavailable: "其中一个 Alpha 的数据不可用",
  insufficient_or_constant_pnl: "有效重叠 PnL 不足或序列无变化",
}
