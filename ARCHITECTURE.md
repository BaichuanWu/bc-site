# bc-site Architecture

## 定位

bc-site 是 bc-wqb 业务的 Web 界面（Next.js App Router）。它是 `bc-core` 唯一的 HTTP 调用方，不直接访问 `bc-wqb`、数据库或 WQB 平台。

```
浏览器 ──▶ bc-site ──/api/v1（Next rewrite）──▶ bc-core ──▶ bc-wqb
```

## 页面与接口

接口路径省略 `/api/v1` 前缀。

| 页面 | 路由 | bc-core 接口 |
|---|---|---|
| 总览 | `/dashboard` | `GET /quants/wqb/overview-stats`，任务 `fetch_wqb_alpha_task` |
| Alpha 列表、分析、相关性 | `/dashboard/wqb/alpha`（`/analysis`、`/correlation`） | `GET /quants/wqb/alpha`、`/alpha/{id}/lineage`，`PATCH /alpha/{id}/color`、`/alpha/{id}/pc`，`POST /alpha/pairwise-correlation`，Alpha 任务 |
| Knowledge | `/dashboard/wqb/knowledge` | `GET /quants/wqb/knowledge`、`/knowledge/{reference}` |
| Osmosis | `/dashboard/wqb/osmosis` | `GET /quants/wqb/osmosis`、`/osmosis/replay`、`/osmosis/alphas/{id}`，`POST /osmosis/sync`、`/osmosis/plans/preview`、`/osmosis/plans/apply` |
| SA 规划 | `/dashboard/wqb/sa-planning` | `GET /quants/wqb/sa-planning/defaults`，任务 `sa_planning_preview`，`GET /sa-planning/plans/{taskId}` |
| Score | `/dashboard/wqb/scores` | `GET /quants/wqb/scores` |
| 任务 | `/dashboard/sys-task` | `/sys/tasks`（列表、看板、事件流、运行、停止、恢复） |
| Agent 与 LLM | `/dashboard/agent`（`/llm`） | `/agent/agent`、`/agent/version/save`、`/agent/options`、`/agent/llm`、`/agent/llm/model-option`、`/agent/llm/fetch-models` |
| 会话、Agent 执行 | `/dashboard/conversation`、`/dashboard/agent-execution` | `/agent/conversation`、`/agent/execution` |
| 工作流定义与实例 | `/dashboard/workflow`、`/dashboard/workflow-instances` | `/workflow-definition`（`/options`、`/preview`、`/publish`）、`/workflow-instances` |
| Research | `/dashboard/research` | `/research/runs`、`/research/experiments/{id}` |

所有页面的状态与类型选项取 `GET /meta`。页面触发的 Alpha 任务：`alpha_simulate`、`simulate_batch_task`、`update_alpha_pc_task`、`update_alpha_sc_task`、`calc_pnl_score_by_query`、`generate_alpha_description_task`、`submit_alpha_task`。

## 目录职责

- `src/app/`：路由页面。页面保持薄，只组合壳、内容组件和 hooks。
- `src/components/common/`：列表壳、详情布局、表格、筛选等通用界面；`ui/` 是 shadcn 基础组件；`workspace/` 是标签页工作区；其余按领域分目录（`alpha`、`wqb`、`sys-task`、`task`、`agent`、`workflow`、`research`）。
- `src/hooks/`：数据与交互 hooks（`useCrud`、`useMeta`、`useTaskAction` 等）。
- `src/lib/`：`api.ts`（唯一的 HTTP 客户端）、各领域的纯数据变换与请求载荷、`workspace-tabs.ts`。
- `scripts/`：契约检查（`check-*.mjs`）、Node 单元测试（`test-*.mjs`）、需要运行站点的浏览器验收（`verify-*.mjs`）。
- `docs/`：产品规格、设计决定、页面规范；`openspec/`：行为规格与变更。

## 稳定契约

- 接口字段、本地记录类型、筛选键一律 `camelCase`；大小写转换在 bc-core 边界完成。
- WQB 的判定与取值来自接口，不在前端重算：Alpha 状态名与状态筛选项取 `GET /meta` 的 `QuantsWqbAlpha.STATE_NAME_MAPPING`，类型名取记录的 `wqbTypName`，检查结论取 `diagnostics`，定时任务的日历日与触发时刻按接口返回的 `schedule.timezone` 计算。接口没有给出的值在 bc-wqb／bc-core 补，不在页面里写一份。
- 页面级间距、标题、标签页与关闭行为由外层壳负责，页面根节点不自己写。
- 通用组件的 props 表达通用界面能力，不带具体资源的路由判断。
