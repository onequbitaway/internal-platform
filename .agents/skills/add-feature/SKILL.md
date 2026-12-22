---

name: add-feature
description: Add a new internal app (feature) to the platform with the generator. Use it for a new page, queue, form or workflow in src/features.
---

# Add a feature

A feature is one internal app in `src/features/<id>/`. The generator makes all the files and adds one line to the registry.

## Steps

1. Select a lowercase ID, for example `vendor-risk`. Use only `a-z`, `0-9` and `-`.
2. Run `mise run new:feature <id>`.
3. Make sure that the `features` list in `src/features/index.ts` has the new manifest. If it does not, add it.
4. Run `mise run format`.
5. In `manifest.tsx`, write the description. If necessary, change the nav entries and the pages.
6. In `permissions.ts`, set the roles for each permission.
7. If a permission approves or rejects, add `humanOnly: true` to it.
8. In `schema.ts`, change the tables. Start each table name with the feature ID.
9. Make the migration. Read `.agents/skills/db-migration/SKILL.md`.
10. In `service.ts`, write the business logic. Call `requirePermission` first.
11. Write each change in `withAudit`. Write one audit row for each change.
12. In `actions.ts`, call the service. Keep the action thin.
13. In `queries.ts`, call `requirePermission` before each read.
14. Put the UI in `components/`. Use `PageShell` and `DataTable` from `@/components`.
15. Change or remove the MCP tools in `mcp.ts`. Read `.agents/skills/add-mcp-tool/SKILL.md`.
16. Add tests in `<id>.test.ts` for the rules of the feature.
17. Run `mise run lint`, `mise run typecheck`, `mise run test` and `mise run build`.
18. Take screenshots of each new page at 1440x900. Embed them in the PR description.
19. Add a Mermaid diagram of the routes of the feature to the PR description.
20. Open one PR for the feature. Use the PR template.

## Diagram example

```mermaid
flowchart LR
  Browser --> Shell["/apps/vendor-risk"] --> Manifest["vendor-risk manifest"] --> Page
  Page --> Action["Server action"] --> Service["service.ts"] --> DB[(Postgres)]
```

## Files

| File             | Contents                                       |
| ---------------- | ---------------------------------------------- |
| `manifest.tsx`   | The one export: nav, pages, permissions, tools |
| `permissions.ts` | Permissions and their roles                    |
| `schema.ts`      | Drizzle tables                                 |
| `service.ts`     | Business logic for the UI and for agents       |
| `actions.ts`     | Server actions                                 |
| `queries.ts`     | Reads                                          |
| `mcp.ts`         | MCP tools                                      |
| `components/`    | Feature UI                                     |
| `<id>.test.ts`   | Unit tests                                     |

## Rules

- Do not import from a different feature. Move shared code to `src/components/` or `src/platform/`.
- Do not change `src/platform/`. If the feature needs a contract change, stop and ask the platform owner.

## Remove a feature

1. Remove the folder `src/features/<id>/`.
2. Remove the line for the feature from `src/features/index.ts`.
3. Remove the SQL files and the snapshots of the feature from `drizzle/`. They are not on `main`.
4. Remove the entries of these files from `drizzle/meta/_journal.json`.
5. If you applied the migration locally, run `docker compose down -v`. This removes all local data.
