## What changed

<!-- Tell what this PR changes and why. Use short sentences. Vale checks this text. -->

## How it was verified

<!-- List the commands that you ran. Example: mise run lint, mise run typecheck, mise run test, mise run build. -->

## Evidence

### Screenshots

<!-- Required for frontend changes (.tsx or .css files in src/). Embed each image at 1440x900. Example: ![Refunds queue](path/to/image.png) -->

### Diagram

<!-- Required for routing changes: route handlers, src/proxy.ts, registries, feature manifests, webhook or MCP dispatch, ALB or network Terraform, docker-compose.yml. Add a Mermaid code block that shows the request path. -->

## Type of change

- [ ] Feature
- [ ] Integration
- [ ] MCP tool
- [ ] Platform contract
- [ ] Infrastructure
- [ ] Documents or skills

## Checklist

- [ ] I used the generator for a new feature or integration.
- [ ] Each action, query and MCP tool calls `requirePermission`.
- [ ] Each change writes an audit row with `withAudit`.
- [ ] Approve and reject permissions are `humanOnly`.
- [ ] I read the SQL of each new migration.
- [ ] A bug fix has a test that fails before the fix and passes after it.
- [ ] Frontend changes have screenshots at 1440x900. Routing changes have a Mermaid diagram.
- [ ] No line in README.md, CONTRIBUTING.md or an AGENTS.md is untrue after this change, or I fixed it in this PR.
- [ ] The PR has no secrets.
- [ ] `mise run lint`, `mise run typecheck`, `mise run test` and `mise run build` pass.
