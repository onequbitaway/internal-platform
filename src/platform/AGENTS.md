# Platform rules

This folder holds the shared contracts: auth, RBAC, audit, approvals, the database client, the feature registry, integrations and MCP.

- A change here is a contract change. Make it in its own PR. Tell the owners of each feature and integration.
- Code here imports only from `@/platform` and `@/lib`. It never imports from a feature, an integration or `@/components`.
- Keep the approvals engine pure. It has no database access.
- The audit table is append-only. The app role has no UPDATE or DELETE on it. Do not add a function that changes or removes audit rows.
- `withAudit` rolls back a change that writes no audit row. Do not remove this check.
- `defineMcpTool` refuses a `humanOnly` permission. Do not remove this check.
- Add a test for each rule in the same folder (`*.test.ts`).
