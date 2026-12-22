# Contributing

## Set up

1. Install [mise](https://mise.jdx.dev) and Docker.
2. Run `mise install`.
3. Run `mise run dev`.

`mise run dev` also installs the Git hooks. To install the hooks only, run `hk install --mise`.

## Make a change

1. Make a branch from `main`.
2. Make one small change: one feature, one integration or one MCP tool.
3. Use the generator for a new feature or integration. Do not copy a feature by hand.
4. Run the checks.
5. Open a PR. Fill in the PR template.

The agent skills in `.agents/skills/` give the steps for each type of change. People can use them too.

## Checks

| Task                 | Checks                                                            |
| -------------------- | ----------------------------------------------------------------- |
| `mise run lint`      | Biome, Vale on Markdown, Vale on code comments, import boundaries |
| `mise run typecheck` | TypeScript in strict mode                                         |
| `mise run test`      | Unit tests and integration contract tests                         |
| `mise run build`     | The production build                                              |

The Git hooks run some checks for you:

| Hook       | Checks                                                     |
| ---------- | ---------------------------------------------------------- |
| pre-commit | Biome, Vale on staged Markdown and on staged code comments |
| commit-msg | Conventional Commits format and Vale on the message        |
| pre-push   | Typecheck, unit tests and import boundaries                |

CI runs all the checks. CI also runs Vale on the PR description and checks the Terraform. All changes to `main` go through a PR with green CI.

## Rules

- A feature imports only from `@/platform`, `@/components` and `@/integrations`.
- A feature never imports from a different feature. Move shared code to `src/components/` or `src/platform/`.
- An integration imports only from `@/platform`.
- Each action, query and MCP tool calls `requirePermission`.
- Each change writes its audit row with `withAudit`, in the same transaction.
- Each approve or reject permission is `humanOnly`. An agent can never approve.
- Do not commit secrets. Local values are in `mise.toml` and `.env.example`.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org). Write the summary in lowercase. Example:

```text
feat(refunds): add the amount filter to the queue
```

Write the body in ASD-STE100 style. Use short sentences and no semicolons. Vale checks the message.

## Writing

Write Markdown, code comments, commit messages and PR descriptions in ASD-STE100 style. Read `.agents/skills/ste100-writing/SKILL.md`.
