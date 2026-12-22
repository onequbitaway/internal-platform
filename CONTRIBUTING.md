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

## What a PR needs

- Keep the change small and on one subject.
- A bug fix has a test that fails before the fix and passes after it.
- In the PR description, tell what changed and list the commands that you ran.
- A frontend change (`.tsx` or `.css` files in `src/`) needs screenshots at 1440x900. Embed the images in the PR description.
- A routing change needs a Mermaid diagram of the request path in the PR description.
- If the change makes a line in `README.md`, `CONTRIBUTING.md` or an `AGENTS.md` untrue, fix that line in the same PR.

Routing changes include route handlers, `src/proxy.ts`, the registries, feature manifests, webhook and MCP dispatch, the ALB and network Terraform, and `docker-compose.yml`. The CI check `pr-evidence` (`tooling/checks/pr-evidence.ts`) checks the screenshots and the diagram. It fails when a frontend change has no image or a routing change has no Mermaid block. `.github/CODEOWNERS` sets the reviewers.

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
