import { runIntegrationContract } from "@/platform/integrations/contract";
import { __camel__Integration } from ".";

runIntegrationContract(() => __camel__Integration, {
  webhookBody: JSON.stringify({ id: "evt_1", type: "test.event", data: {} }),
});
