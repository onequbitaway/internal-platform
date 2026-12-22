// Send a signed Ramp external approval request to the local webhook route.
// Usage: bun src/integrations/ramp/send-mock-webhook.ts [url]
import { signHmac } from "@/platform/integrations";
import { EXTERNAL_APPROVAL_REQUESTED, RAMP_SIGNATURE_HEADER, rampWebhookSecret } from "./webhook";

const url = process.argv[2] ?? "http://localhost:3000/api/webhooks/ramp";
const id = `evt_${crypto.randomUUID()}`;
const body = JSON.stringify({
  id,
  type: EXTERNAL_APPROVAL_REQUESTED,
  data: {
    request_id: `req_${id.slice(4, 12)}`,
    title: "Team offsite venue deposit",
    amount_cents: 450_000,
    currency: "USD",
    requester_email: "requester@example.com",
  },
});
const res = await fetch(url, {
  method: "POST",
  headers: {
    "content-type": "application/json",
    [RAMP_SIGNATURE_HEADER]: signHmac(rampWebhookSecret(), body),
  },
  body,
});
console.log(res.status, await res.text());
