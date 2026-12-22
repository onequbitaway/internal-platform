"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireActor } from "@/platform/auth/session";
import { parseDollars } from "./policy";
import { createRefundRequest, decideRefundRequest } from "./service";

export interface ActionState {
  error?: string;
}

function message(e: unknown): string {
  if (e && typeof e === "object" && "issues" in e && Array.isArray(e.issues)) {
    return e.issues
      .map((i: { path?: unknown[]; message?: string }) => `${i.path?.join(".")}: ${i.message}`)
      .join(". ");
  }
  return e instanceof Error ? e.message : "The operation failed";
}

export async function createRefundAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor();
  let id: string;
  try {
    const row = await createRefundRequest(actor, {
      customerName: String(formData.get("customerName") ?? ""),
      customerEmail: String(formData.get("customerEmail") ?? ""),
      paymentReference: String(formData.get("paymentReference") ?? ""),
      amountCents: parseDollars(String(formData.get("amount") ?? "")),
      reason: String(formData.get("reason") ?? ""),
    });
    id = row.id;
  } catch (e) {
    return { error: message(e) };
  }
  revalidatePath("/apps/refunds");
  redirect(`/apps/refunds/${id}`);
}

export async function decideRefundAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor();
  const refundId = String(formData.get("refundId") ?? "");
  try {
    await decideRefundRequest(actor, {
      refundId,
      decision: formData.get("decision") === "reject" ? "reject" : "approve",
      comment: String(formData.get("comment") ?? ""),
    });
  } catch (e) {
    return { error: message(e) };
  }
  revalidatePath("/apps/refunds");
  revalidatePath(`/apps/refunds/${refundId}`);
  return {};
}
