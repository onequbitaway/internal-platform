import type { Integration } from "@/platform/integrations/types";
import { integrationMode } from "@/platform/integrations";
import { create__Pascal__Client, type __Pascal__Client } from "./client";
import { create__Pascal__Mock } from "./mock";
import { __camel__Webhook } from "./webhook";

const mode = integrationMode();

export const __camel__Integration: Integration<__Pascal__Client> = {
  id: "__id__",
  name: "__Title__",
  mode,
  client: mode === "live" ? create__Pascal__Client() : create__Pascal__Mock(),
  webhook: __camel__Webhook,
  healthCheck: async () => (mode === "mock" ? true : create__Pascal__Client().ping()),
};
