"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { type ActionState, addNoteAction } from "../actions";

/** Add a note. With intent "resubmit", the submitter answers a request for information. */
export function NoteForm({
  caseId,
  intent = "note",
}: {
  caseId: string;
  intent?: "note" | "resubmit";
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(addNoteAction, {});
  return (
    <form key={state.done ?? 0} action={action} className="flex max-w-lg flex-col gap-2">
      <input type="hidden" name="caseId" value={caseId} />
      <input type="hidden" name="intent" value={intent} />
      <Textarea
        name="body"
        required
        maxLength={2000}
        defaultValue={state.values?.body}
        placeholder={intent === "resubmit" ? "Give the information that the analyst needs" : "Note"}
      />
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button
        type="submit"
        disabled={pending}
        className="self-start"
        variant={intent === "resubmit" ? "default" : "outline"}
      >
        {intent === "resubmit" ? "Send back to review" : "Add note"}
      </Button>
    </form>
  );
}
