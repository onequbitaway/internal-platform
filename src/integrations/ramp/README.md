# Ramp integration

This integration connects the platform to Ramp. It has a typed client, an in-memory mock, a webhook handler and contract tests.

## Mode

Set `INTEGRATIONS_MODE` to select the client.

| Value  | Client                                   |
| ------ | ---------------------------------------- |
| `mock` | `mock.ts`. It does not call the network. |
| `live` | `client.ts`. It calls the Ramp API.      |

## Environment

| Variable              | Use                                                           |
| --------------------- | ------------------------------------------------------------- |
| `RAMP_WEBHOOK_SECRET` | HMAC key for webhooks. Production and live mode must have it. |
| `RAMP_API_TOKEN`      | Bearer token for the Ramp API. Only live mode uses it.        |
| `RAMP_API_URL`        | Base URL of the Ramp API. Optional.                           |

## Webhook

Ramp sends events to `/api/webhooks/ramp`. The `x-ramp-signature` header holds the HMAC-SHA256 of the raw body. The platform drops an event with an ID that it received before.

To send a signed test event to the local app, run this command:

```sh
bun src/integrations/ramp/send-mock-webhook.ts
```

## External approvals

The `blank_canvas.external_approval.requested` event holds an approval request. A feature subscribes to this event and makes a review item. When a human makes a decision, the feature runs `sendApprovalDecisionStep`. This step sends the decision back to Ramp. The mock records the decision.
