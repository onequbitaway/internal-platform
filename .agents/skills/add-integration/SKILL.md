---

name: add-integration
description: Add a connection to an external system (integration) with the generator. Use it for a typed API client, a mock and a signed webhook in src/integrations.
---

# Add an integration

An integration is one external system in `src/integrations/<id>/`. The generator makes all the files and adds one line to the registry.

## Steps

1. Select a lowercase ID, for example `workday`. Use only `a-z`, `0-9` and `-`.
2. Run `mise run new:integration <id>`.
3. Run `mise run format`.
4. In `client.ts`, add a typed method for each API call. Validate each response with Zod.
5. In `mock.ts`, give each client method a mock. The mock keeps data in memory.
6. In `webhook.ts`, set the signature header and the event schema.
7. Read the webhook secret from the environment. Add the variable to `.env.example` with a local value only.
8. In `contract.test.ts`, give a valid webhook body.
9. Write each call that changes data as an `IntegrationStep`. Send the step idempotency key to the external system.
10. If a feature must get webhook events, add a subscription to the `webhooks` list in the manifest of that feature.
11. Run `mise run test`. The shared contract suite must pass.
12. Run `mise run lint`, `mise run typecheck` and `mise run build`.
13. Open one PR for the integration.

## Diagram example

```mermaid
flowchart LR
  Workday -->|signed webhook| Route["/api/webhooks/workday"] --> Check["HMAC and idempotency"] --> Sub["Feature subscription"]
  Sub --> Client["Workday client or mock"] --> Workday
```

## What the platform does

- `/api/webhooks/<id>` receives the events.
- The route checks the HMAC-SHA256 signature of the raw body.
- The route records each event ID one time and drops duplicates.
- `INTEGRATIONS_MODE=mock` selects the mock. This is the default.

## Rules

- Import only from `@/platform`.
- Do not call the external API from a feature. Call the typed client.
- Do not use MCP to connect to a system of record.
- Do not commit secrets.

## Remove an integration

1. Remove the folder `src/integrations/<id>/`.
2. Remove the line for the integration from `src/integrations/index.ts`.
