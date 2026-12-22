import { runIntegrationContract } from "@/platform/integrations/contract";
import { rampIntegration } from ".";
import { EXTERNAL_APPROVAL_REQUESTED } from "./webhook";

runIntegrationContract(() => rampIntegration, {
  webhookBody: JSON.stringify({
    id: "evt_contract_1",
    type: EXTERNAL_APPROVAL_REQUESTED,
    data: {
      request_id: "req_1",
      title: "Laptop for a new hire",
      amount_cents: 250_000,
      currency: "USD",
      requester_email: "requester@example.com",
    },
  }),
});
