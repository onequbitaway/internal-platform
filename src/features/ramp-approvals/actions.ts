"use server";

import { revalidatePath } from "next/cache";
import { requireActor } from "@/platform/auth/session";
import { decideCardRequest } from "./service";

export interface ActionState {
  error?: string;
}

function message(e: unknown): string {
  return e instanceof Error ? e.message : "The operation failed";
}

export async function decideCardAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor();
  const requestId = String(formData.get("requestId") ?? "");
  try {
    await decideCardRequest(actor, {
      requestId,
      decision: formData.get("decision") === "reject" ? "reject" : "approve",
      comment: String(formData.get("comment") ?? ""),
    });
  } catch (e) {
    return { error: message(e) };
  } finally {
    revalidatePath("/apps/ramp-approvals");
    revalidatePath(`/apps/ramp-approvals/${requestId}`);
  }
  return {};
}
