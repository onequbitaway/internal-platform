"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireActor } from "@/platform/auth/session";
import { parseRollout } from "./policy";
import { createFlag, decideChangeRequest, requestProductionChange, setFlagValue } from "./service";

export interface ActionState {
  error?: string;
  ok?: string;
  /** The submitted text. The form shows it again after an error, because React resets the form. */
  values?: Record<string, string>;
}

const BASE = "/apps/feature-flags";

function message(e: unknown): string {
  if (e && typeof e === "object" && "issues" in e && Array.isArray(e.issues)) {
    return e.issues
      .map((i: { path?: unknown[]; message?: string }) => `${i.path?.join(".")}: ${i.message}`)
      .join(". ");
  }
  return e instanceof Error ? e.message : "The operation failed";
}

function field(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "");
}

function readValue(formData: FormData) {
  const enabled = formData.get("enabled") === "on";
  const rolloutPercent = parseRollout(field(formData, "rollout"));
  return { enabled, rolloutPercent };
}

const ROLLOUT_ERROR = "Enter the rollout as a whole number from 0 to 100, or leave it empty.";

export async function createFlagAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor();
  const values = {
    key: field(formData, "key"),
    description: field(formData, "description"),
    owner: field(formData, "owner"),
  };
  let key: string;
  try {
    key = (await createFlag(actor, values)).key;
  } catch (e) {
    return { error: message(e), values };
  }
  revalidatePath(BASE);
  redirect(`${BASE}/${encodeURIComponent(key)}`);
}

export async function setValueAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActor();
  const flagKey = field(formData, "flagKey");
  const value = readValue(formData);
  const values = { enabled: value.enabled ? "on" : "", rollout: field(formData, "rollout") };
  if (Number.isNaN(value.rolloutPercent)) return { error: ROLLOUT_ERROR, values };
  try {
    await setFlagValue(actor, {
      flagKey,
      environment: field(formData, "environment") === "staging" ? "staging" : "development",
      ...value,
    });
  } catch (e) {
    return { error: message(e), values };
  }
  revalidatePath(BASE);
  revalidatePath(`${BASE}/${flagKey}`);
  return { ok: "Saved." };
}

export async function requestChangeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor();
  const flagKey = field(formData, "flagKey");
  const value = readValue(formData);
  const values = {
    enabled: value.enabled ? "on" : "",
    reason: field(formData, "reason"),
    rollout: field(formData, "rollout"),
  };
  if (Number.isNaN(value.rolloutPercent)) return { error: ROLLOUT_ERROR, values };
  try {
    await requestProductionChange(actor, { flagKey, ...value, reason: values.reason });
  } catch (e) {
    return { error: message(e), values };
  }
  revalidatePath(BASE);
  revalidatePath(`${BASE}/${flagKey}`);
  return { ok: "Change request sent for approval." };
}

export async function decideChangeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor();
  const flagKey = field(formData, "flagKey");
  try {
    await decideChangeRequest(actor, {
      requestId: field(formData, "requestId"),
      decision: formData.get("decision") === "reject" ? "reject" : "approve",
      comment: field(formData, "comment"),
    });
  } catch (e) {
    return { error: message(e) };
  }
  revalidatePath(BASE);
  revalidatePath(`${BASE}/${flagKey}`);
  return {};
}
