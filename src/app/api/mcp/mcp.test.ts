import { describe, expect, test } from "bun:test";
import { z } from "zod";
import type { Actor } from "@/platform/auth/actor";
import { defineMcpTool } from "@/platform/mcp/types";
import { definePermission } from "@/platform/rbac";
import { createDevTokenVerifier, type DevUser } from "./dev-auth";
import { createPlatformMcpHandler } from "./server";

// Stub tools. The real refunds tools come from the feature registry.
const read = definePermission({ id: "stub.read", description: "Read", roles: ["requester"] });
const manage = definePermission({ id: "stub.manage", description: "Manage", roles: ["admin"] });

let lastActor: Actor | undefined;
const echo = defineMcpTool({
  name: "stub.echo",
  title: "Echo",
  description: "Return the input and the actor.",
  input: z.object({ text: z.string() }),
  permission: read,
  readOnly: true,
  handler: async ({ text }, { actor }) => {
    lastActor = actor;
    return { text, actorType: actor.type };
  },
});
const adminOnly = defineMcpTool({
  name: "stub.admin_only",
  title: "Admin only",
  description: "Only admins can call this tool.",
  input: z.object({}),
  permission: manage,
  readOnly: false,
  handler: async () => "ok",
});

const users: Record<string, DevUser> = {
  "requester@contoso.example": { id: "usr_requester", name: "Riley", roles: ["requester"] },
};
const find = async (email: string) => users[email];

const handler = createPlatformMcpHandler([echo, adminOnly], createDevTokenVerifier(find, true));

async function rpc(method: string, params: unknown, token?: string, h = handler) {
  const res = await h(
    new Request("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        "mcp-protocol-version": "2025-06-18",
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    }),
  );
  const text = await res.text();
  const data = text.startsWith("{") ? text : (text.match(/^data: (.*)$/m)?.[1] ?? "null");
  return { status: res.status, headers: res.headers, body: JSON.parse(data) };
}

const TOKEN = "dev:requester@contoso.example";

describe("/api/mcp", () => {
  test("rejects a request with no token", async () => {
    const res = await rpc("tools/list", {});
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toContain("Bearer");
  });

  test("rejects an unknown user", async () => {
    expect((await rpc("tools/list", {}, "dev:nobody@contoso.example")).status).toBe(401);
  });

  test("lists the registry tools", async () => {
    const res = await rpc("tools/list", {}, TOKEN);
    expect(res.status).toBe(200);
    const names = res.body.result.tools.map((t: { name: string }) => t.name);
    expect(names).toEqual(["stub.echo", "stub.admin_only"]);
  });

  test("lists no tools when the registry is empty", async () => {
    const empty = createPlatformMcpHandler([], createDevTokenVerifier(find, true));
    const res = await rpc("tools/list", {}, TOKEN, empty);
    expect(res.body.result.tools).toEqual([]);
  });

  test("calls a tool as an agent actor", async () => {
    const res = await rpc("tools/call", { name: "stub.echo", arguments: { text: "hi" } }, TOKEN);
    expect(res.body.result.isError).toBe(false);
    expect(JSON.parse(res.body.result.content[0].text)).toEqual({ text: "hi", actorType: "agent" });
    expect(lastActor).toMatchObject({ type: "agent", id: "usr_requester", roles: ["requester"] });
  });

  test("returns a tool error when the permission check fails", async () => {
    const res = await rpc("tools/call", { name: "stub.admin_only", arguments: {} }, TOKEN);
    expect(res.body.result.isError).toBe(true);
    expect(res.body.result.content[0].text).toContain("stub.manage");
  });
});

describe("dev token verifier", () => {
  test("is off in production", async () => {
    const verify = createDevTokenVerifier(find, false);
    expect(await verify(new Request("http://x"), TOKEN)).toBeUndefined();
  });
});
