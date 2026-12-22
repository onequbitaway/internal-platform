import type { __Pascal__Client } from "./client";

// In-memory mock. INTEGRATIONS_MODE=mock selects it.
export function create__Pascal__Mock(): __Pascal__Client {
  return {
    async ping() {
      return true;
    },
  };
}
