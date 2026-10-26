# bc-site Architecture

## Overview
`bc-site` is the frontend dashboard application. It owns browser routes, dashboard layout, frontend API integration, UI state, shared components, and visual interaction patterns.

## Main Areas
- `src/app/`: Next.js route pages.
- `src/components/`: shared UI, dashboard shells, table/list/detail components.
- `src/hooks/`: reusable client data and interaction hooks.
- `src/lib/`: API clients, contract helpers, workspace tabs, and frontend utilities.
- `docs/standards/`: dashboard architecture, UI, TDD, and review standards.
- `docs/product-specs/`: frontend product and behavior specs.
- `docs/design-docs/`: frontend decisions and long-lived engineering rules.

## Stable Contracts
- API request and response fields are `camelCase` in frontend code.
- Page components should stay thin and compose shared shells/content components.
- Dashboard page spacing, headers, tabs, and close behavior are platform concerns.
- Public component props should express generic UI capability, not resource-specific routing hacks.
- Knowledge browsing uses `/dashboard/wqb/knowledge` and WQB APIs. The generic
  `/dashboard/knowledge` governance workspace is retired; Research knowledge
  artifacts remain part of the Research result display.

## Documentation Map
- Specs: `docs/product-specs/`
- Decisions: `docs/design-docs/`
- Standards: `docs/standards/`
- Active work and trackers: `docs/exec-plans/`
- Generated/reference material: `docs/generated/`, `docs/references/`

The cancelled WQB dataset/datafield classification feature has no browser routes or navigation. Classification runtime ownership is removed from bc-wqb; normal WQB Knowledge and catalog operations remain. Historical SQL storage and migration files are untouched by this source cleanup.
