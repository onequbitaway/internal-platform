# Internal platform

This repository is a template for internal tools. One Next.js app holds many small internal apps (features) and connections to external systems (integrations). Each new feature, integration or MCP tool is one small PR that follows a fixed pattern.

The first feature is `refunds`. It replaces the refunds dashboard in Power Apps.

## Start

You need [mise](https://mise.jdx.dev) and Docker.

```sh
mise install
mise run dev
```

`mise run dev` installs the packages and the Git hooks. It starts Postgres 16 and the mock Entra server in Docker Compose. Then it applies the migrations, loads the seed data and starts `next dev`.

Open http://localhost:3000. Select a mock user on the sign-in page.

The default values for local work are in `mise.toml`. To change a value, copy `.env.example` to `.env` and edit it. Do not commit `.env`.

## Mock users

| User            | Roles                      |
| --------------- | -------------------------- |
| Riley Requester | requester                  |
| Avery Approver  | requester, approver        |
| Blake Approver  | requester, approver        |
| Ari Admin       | requester, approver, admin |

The users and their Entra claims are in `tooling/mock-oauth2/users.json`. Blake Approver is the second approver for refunds above the threshold.

## What is in the template

| Area         | Contents                                                                                     |
| ------------ | -------------------------------------------------------------------------------------------- |
| Auth         | Better Auth with OIDC. Microsoft Entra ID in production. A mock Entra server for local work. |
| Roles        | Entra app roles map to the platform roles `requester`, `approver` and `admin`.               |
| Audit log    | Append-only. Each change and its audit row go in one transaction.                            |
| Approvals    | A state machine. Nobody approves their own request. Large amounts need two approvers.        |
| Features     | `refunds`: a queue with filters, a detail view and a request form.                           |
| Integrations | `ramp`: a typed client, a mock and a signed webhook.                                         |
| MCP          | An MCP endpoint at `/api/mcp`. It has tools to read and create refunds.                      |
| Deploy       | A Dockerfile with the Bun runtime and Terraform for AWS. CI validates the Terraform.         |

An agent (MCP client) can read and create. An agent can never approve. MCP tools use the same permission checks and audit log as the UI.

## Layout

| Path                     | Contents                                              |
| ------------------------ | ----------------------------------------------------- |
| `src/app/`               | Routes only                                           |
| `src/components/`        | Shared UI and shadcn/ui primitives                    |
| `src/features/<id>/`     | One internal app                                      |
| `src/integrations/<id>/` | One external system                                   |
| `src/platform/`          | Auth, RBAC, audit, approvals, database, registries    |
| `tooling/`               | Generators, checks, Vale styles, local mocks          |
| `infra/terraform/`       | AWS infrastructure: ECS Fargate, ALB, RDS and secrets |
| `.agents/skills/`        | Agent skills                                          |

## Tasks

| Task                            | Result                                    |
| ------------------------------- | ----------------------------------------- |
| `mise run dev`                  | Start the services and the app            |
| `mise run lint`                 | Biome, Vale and the import-boundary check |
| `mise run typecheck`            | TypeScript                                |
| `mise run test`                 | Unit tests with `bun test`                |
| `mise run build`                | Production build                          |
| `mise run new:feature <id>`     | Make a feature from the template          |
| `mise run new:integration <id>` | Make an integration from the template     |
| `mise run db:generate`          | Make a migration from schema changes      |
| `mise run db:migrate`           | Apply the migrations                      |

## Contribute

Read `CONTRIBUTING.md` and `AGENTS.md`. The agent skills in `.agents/skills/` give the steps to add a feature, an integration, an MCP tool or a migration.

## Next steps

These items are out of scope for the prototype:

- Apply the Terraform. CI only validates it.
- Use real Entra ID credentials and app roles.
- Call the real Ramp API. The prototype uses the Ramp mock.
- Run long integration workflows with DBOS. Integration steps use an interface that DBOS can run.
- Add row-level security in Postgres.
- Add production observability: logs, metrics, traces and alerts.
- Add production auth for MCP clients if the endpoint still uses local-only auth.
