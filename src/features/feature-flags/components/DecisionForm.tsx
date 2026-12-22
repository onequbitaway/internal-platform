"use client";

import { Check, X } from "lucide-react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { type ActionState, decideChangeAction } from "../actions";

export function DecisionForm({ requestId, flagKey }: { requestId: string; flagKey: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(decideChangeAction, {});
  return (
    <form action={action} className="flex flex-col gap-2 border-t pt-4">
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="flagKey" value={flagKey} />
      <Textarea name="comment" placeholder="Comment (optional)" maxLength={2000} />
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button type="submit" name="decision" value="approve" disabled={pending}>
          <Check />
          Approve and apply
        </Button>
        <Button
          type="submit"
          name="decision"
          value="reject"
          variant="destructive"
          disabled={pending}
        >
          <X />
          Reject
        </Button>
      </div>
    </form>
  );
}
