# Integration rules

Each folder here is one external system. The registry is `index.ts`. It has one line for each integration.

- Run `mise run new:integration <id>` to make an integration. Read `.agents/skills/add-integration/SKILL.md`.
- An integration imports only from `@/platform`.
- An integration has a typed client, a mock, a webhook configuration and a contract test.
- `INTEGRATIONS_MODE` selects the mock or the live client. The default is `mock`. Tests and local work use the mock.
- The platform webhook route at `/api/webhooks/<id>` checks the HMAC signature and drops duplicate events. Do not add a different webhook route.
- Each `contract.test.ts` calls `runIntegrationContract`. Do not remove a test from the shared suite.
- Write each call to an external system as an `IntegrationStep`. Use the idempotency key in the call.
- Do not use MCP to connect to a system of record. Use the typed client.
- Do not put secrets in code. Read them from the environment.
