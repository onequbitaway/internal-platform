"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireActor } from "@/platform/auth/session";
import { parseDollars } from "./policy";
import { createRefundRequest, decideRefundRequest } from "./service";

export interface ActionState {
  error?: string;
  /** The submitted text. The form shows it again after an error, because React resets the form. */
  values?: Record<string, string>;
}

const REFUND_FIELDS = [
  "customerName",
  "customerEmail",
  "paymentReference",
  "amount",
  "reason",
  "internalNote",
];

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
  const values = Object.fromEntries(
    REFUND_FIELDS.map((f) => [f, String(formData.get(f) ?? "")]),
  ) as Record<string, string>;
  const amountCents = parseDollars(values.amount ?? "");
  if (Number.isNaN(amountCents)) {
    return { error: "Enter the amount in dollars, for example 1,250.00.", values };
  }
  let id: string;
  try {
    const row = await createRefundRequest(actor, {
      customerName: values.customerName ?? "",
      customerEmail: values.customerEmail ?? "",
      paymentReference: values.paymentReference ?? "",
      amountCents,
      reason: values.reason ?? "",
      internalNote: values.internalNote || undefined,
    });
    id = row.id;
  } catch (e) {
    return { error: message(e), values };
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
