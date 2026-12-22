import { postgresIdempotencyStore, processWebhook } from "@/platform/integrations";
import { integrations, registry } from "../../../registry";

export async function POST(req: Request, { params }: { params: Promise<{ integration: string }> }) {
  const { integration: id } = await params;
  const integration = integrations.find((i) => i.id === id);
  if (!integration)
    return Response.json({ ok: false, error: "unknown integration" }, { status: 404 });
  const result = await processWebhook(
    integration,
    await req.text(),
    req.headers,
    registry.webhooks(),
    postgresIdempotencyStore,
  );
  return Response.json(result.body, { status: result.status });
}
