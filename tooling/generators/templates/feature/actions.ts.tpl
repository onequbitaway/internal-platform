"use server";

import { revalidatePath } from "next/cache";
import { requireActor } from "@/platform/auth/session";
import { create__Pascal__Item } from "./service";

export async function create__Pascal__ItemAction(formData: FormData) {
  const actor = await requireActor();
  await create__Pascal__Item(actor, { title: String(formData.get("title") ?? "") });
  revalidatePath("/apps/__id__");
}
