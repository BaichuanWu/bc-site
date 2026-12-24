# bc-site Agent Guide

## 定位与边界

bc-site 是 bc-wqb 业务的 Web 界面，只做页面、交互和前端状态。

- 数据只经 `src/lib/api.ts` 调用 bc-core 的 `/api/v1`；不直接访问 bc-wqb、数据库或 WQB 平台。
- WQB 的状态集合、类型名、检查结论、相关性判定、平台时区都属于 bc-wqb，经 bc-core 接口取得。前端不重写一份；接口缺少某个值时在 bc-wqb／bc-core 补公共入口。
- 永久禁止 Agent 提交 WQB Alpha。页面上的提交按钮由用户自己操作，Agent 不得通过页面、任务接口或脚本触发 `submit_alpha_task`。

先读 [ARCHITECTURE.md](ARCHITECTURE.md)（页面与接口对应、目录职责），再按 [docs/README.md](docs/README.md) 找规格、决定和规范。

## 前端约定

- 接口请求与响应字段、本地记录类型、筛选键用 `camelCase`；页面、hooks、界面模型里不出现后端的 `snake_case`。Workflow DSL JSON 是唯一例外：`run_defaults`、`agent_id` 等字段在 DSL 编辑与模型辅助代码里保持原样。
- 工作流编辑的共用逻辑放在 `src/lib/workflow-studio.ts`；页面和 hooks 不各写一份表单回填、模板套用、任务参数合并或 Agent 选项过滤。
- 可复用的界面行为放 `src/components/common`；`src/lib/*` 只放领域数据变换和请求载荷，不放组件事件处理。
- 改仪表盘结构前读 `docs/standards/dashboard-architecture.md`；列表页与详情页使用共用的壳、布局、表格和标签页，优先用 `useCrud`、`normalizeCrudListResponse` 和通用 API 工具。

## 验证

- `pnpm run lint`、`pnpm exec tsc --noEmit`。
- `pnpm run check:frontend-contracts`（页面规范 + 接口大小写）。
- `node --test scripts/test-*.mjs`；纯数据逻辑的改动先写这里的测试。
- 涉及构建或路由的改动跑 `pnpm build`。

## OpenSpec

行为变化先在本仓库 `openspec/changes/` 建变更（proposal、design、specs、tasks），实现后 `openspec validate --all --strict` 通过再归档。跨仓库的变更由工作区根目录的 OpenSpec 负责；接口契约变化要写明受影响的后端。
