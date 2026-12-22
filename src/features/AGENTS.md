# Feature rules

Each folder here is one internal app. The registry is `index.ts`. It has one line for each feature.

- Run `mise run new:feature <id>` to make a feature. Do not copy a feature by hand. Read `.agents/skills/add-feature/SKILL.md`.
- Keep all code of a feature in its folder. Do not make shared `hooks/`, `actions/` or `services/` folders.
- A feature imports only from `@/platform`, `@/components` and `@/integrations`. It never imports from a different feature.
- `manifest.tsx` is the one export of the feature. The shell reads nav, pages, permissions, MCP tools and webhook subscriptions from it.
- Prefix each table name with the feature ID.
- Put the business logic in `service.ts`. The server action and the MCP tool call the same function. Then the UI and agents get the same permission check and the same audit row.
- Each write calls `requirePermission`, then `withAudit`.
- Mark each approve or reject permission `humanOnly`.
- Put feature UI in `components/`. Do not change `src/components/ui/` for one feature.
