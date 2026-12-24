# bc-site

bc-wqb 业务的 Web 界面：Next.js 仪表盘，只通过 `bc-core` 的 `/api/v1` 读写数据。

- 定位、页面与接口对应、边界见 [ARCHITECTURE.md](ARCHITECTURE.md)。
- 开发要求与验证流程见 [AGENTS.md](AGENTS.md)。
- 规格、决定与页面规范见 [docs/README.md](docs/README.md)。

## 本地运行

```bash
pnpm install --frozen-lockfile
```

```bash
pnpm dev
```

开发模式把 `/api/*` 转发到 `http://localhost:8000`（本机的 bc-core），生产镜像转发到 `http://backend:8000`。

## 验证

```bash
pnpm run lint
```

```bash
pnpm exec tsc --noEmit
```

```bash
pnpm run check:frontend-contracts
```

```bash
node --test scripts/test-*.mjs
```

```bash
pnpm build
```

`scripts/test-llm-model-management.mjs` 与 `scripts/verify-*.mjs` 用 Playwright 打开正在运行的站点，需要先启动前后端。

## 部署

镜像由 `docker/Dockerfile` 构建（Next.js standalone 输出），随 bc-core 的 `fab deploy` 和 `docker/docker-compose.yml` 一起发布。
