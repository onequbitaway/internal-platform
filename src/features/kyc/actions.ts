"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireActor } from "@/platform/auth/session";
import type { OpenCaseInput } from "./policy";
import { addCaseNote, decideKycCase, openCase, resubmitCase } from "./service";

export interface ActionState {
  error?: string;
  /** The submitted text. The form shows it again after an error, because React resets the form. */
  values?: Record<string, string>;
  /** Increments after a success, so that the form can reset. */
  done?: number;
}

const CASE_FIELDS = [
  "customerName",
  "customerType",
  "country",
  "riskLevel",
  "checkIdDocument",
  "checkSanctions",
  "checkAddress",
  "note",
];

function message(e: unknown): string {
  if (e && typeof e === "object" && "issues" in e && Array.isArray(e.issues)) {
    return e.issues
      .map((i: { path?: unknown[]; message?: string }) => `${i.path?.join(".")}: ${i.message}`)
      .join(". ");
  }
  return e instanceof Error ? e.message : "The operation failed";
}

function refresh(caseId: string) {
  revalidatePath("/apps/kyc");
  revalidatePath(`/apps/kyc/${caseId}`);
}

export async function openCaseAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActor();
  const values = Object.fromEntries(
    CASE_FIELDS.map((f) => [f, String(formData.get(f) ?? "")]),
  ) as Record<string, string>;
  let id: string;
  try {
    const row = await openCase(actor, {
      ...values,
      note: values.note || undefined,
    } as OpenCaseInput);
    id = row.id;
  } catch (e) {
    return { error: message(e), values };
  }
  revalidatePath("/apps/kyc");
  redirect(`/apps/kyc/${id}`);
}

export async function decideCaseAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor();
  const caseId = String(formData.get("caseId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  try {
    await decideKycCase(actor, {
      caseId,
      decision: decision as "approve" | "reject" | "request_info",
      comment: String(formData.get("comment") ?? ""),
    });
  } catch (e) {
    return { error: message(e) };
  }
  refresh(caseId);
  return {};
}

export async function addNoteAction(prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActor();
  const caseId = String(formData.get("caseId") ?? "");
  const body = String(formData.get("body") ?? "");
  try {
    if (formData.get("intent") === "resubmit") await resubmitCase(actor, { caseId, body });
    else await addCaseNote(actor, { caseId, body });
  } catch (e) {
    return { error: message(e), values: { body } };
  }
  refresh(caseId);
  return { done: (prev.done ?? 0) + 1 };
}
