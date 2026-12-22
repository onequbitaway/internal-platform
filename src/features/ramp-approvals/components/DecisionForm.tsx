"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { type ActionState, decideCardAction } from "../actions";

export function DecisionForm({ requestId }: { requestId: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(decideCardAction, {});
  return (
    <form action={action} className="flex max-w-lg flex-col gap-2">
      <input type="hidden" name="requestId" value={requestId} />
      <Textarea name="comment" placeholder="Comment (optional)" maxLength={2000} />
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" name="decision" value="approve" disabled={pending}>
          Approve
        </Button>
        <Button
          type="submit"
          name="decision"
          value="reject"
          variant="destructive"
          disabled={pending}
        >
          Reject
        </Button>
      </div>
    </form>
  );
}
