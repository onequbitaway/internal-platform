# Agent guide

This repository is an internal-tools platform. It is one Next.js app. Each internal app is a feature. Each external system is an integration.

## Rules

- Use Bun. Do not use npm, pnpm or yarn.
- Run tasks with mise: `mise run dev`, `mise run lint`, `mise run typecheck`, `mise run test`.
- Put a new app in `src/features/<id>/`. Run `mise run new:feature <id>` to make it.
- Put a new external system in `src/integrations/<id>/`. Run `mise run new:integration <id>` to make it.
- A feature can import from `@/platform`, `@/components` and `@/integrations`. A feature must not import from a different feature.
- An integration can import only from `@/platform`.
- Keep routes in `src/app/` thin. Pages come from the feature manifest.
- Write each change and its audit row in one transaction. Use `withAudit`.
- Check permissions with `requirePermission`. Mark each approve or reject permission `humanOnly`.
- An agent (MCP client) can create and read. An agent must never approve.
- Do not use MCP to connect to systems of record. Use a typed integration client.
- Write prose, comments and commit messages in ASD-STE100 style. Vale checks them.
- Use Conventional Commits.
- Make one small PR for each feature, integration or MCP tool. CI must pass.
- When a PR changes the frontend (`.tsx` or `.css` in `src/`), put screenshots in the PR description. Use a 1440x900 window.
- When a PR changes routing (route handlers, `src/proxy.ts`, registries, manifests, webhook or MCP dispatch, ALB or Compose networking), put a Mermaid diagram of the request path in the PR description.
- The `pr-evidence` CI check makes sure that the screenshots and the diagram are there (`tooling/checks/pr-evidence.ts`).

## Layout

| Path                     | Contents                                           |
| ------------------------ | -------------------------------------------------- |
| `src/app/`               | Routes only                                        |
| `src/components/ui/`     | shadcn/ui primitives                               |
| `src/components/`        | Shared composites                                  |
| `src/features/<id>/`     | One internal app                                   |
| `src/integrations/<id>/` | One external system                                |
| `src/platform/`          | Auth, RBAC, audit, approvals, database, registries |
| `tooling/`               | Generators, checks, Vale styles, local mocks       |
| `infra/terraform/`       | AWS infrastructure                                 |
| `.agents/skills/`        | Agent skills                                       |

<!-- vale off -->
<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
<!-- vale on -->
