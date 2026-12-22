import { eq } from "drizzle-orm";
import { registry } from "@/app/registry";
import { getDb } from "@/platform/db/client";
import { user } from "@/platform/db/schema/auth";
import { createDevTokenVerifier } from "./dev-auth";
import { createPlatformMcpHandler } from "./server";

async function findUserByEmail(email: string) {
  const [row] = await getDb()
    .select({ id: user.id, name: user.name, roles: user.roles })
    .from(user)
    .where(eq(user.email, email))
    .limit(1);
  return row;
}

const handler = createPlatformMcpHandler(
  registry.mcpTools(),
  createDevTokenVerifier(findUserByEmail),
);

export { handler as DELETE, handler as GET, handler as POST };
