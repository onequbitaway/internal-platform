import { defineMcpTool } from "@/platform/mcp/types";
import { permissions } from "./permissions";
import { list__Pascal__Items } from "./queries";
import { create__Pascal__Input, create__Pascal__Item } from "./service";
import { z } from "zod";

export const mcpTools = [
  defineMcpTool({
    name: "__id__.list_items",
    title: "List __Title__ items",
    description: "List the newest __Title__ items.",
    input: z.object({}),
    permission: permissions.read,
    readOnly: true,
    handler: async (_input, { actor }) => list__Pascal__Items(actor),
  }),
  defineMcpTool({
    name: "__id__.create_item",
    title: "Create a __Title__ item",
    description: "Create a __Title__ item.",
    input: create__Pascal__Input,
    permission: permissions.create,
    readOnly: false,
    handler: async (input, { actor }) => create__Pascal__Item(actor, input),
  }),
];
