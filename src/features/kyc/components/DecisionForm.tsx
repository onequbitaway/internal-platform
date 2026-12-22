"use client";

import { Check, MessageCircleQuestion, X } from "lucide-react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { type ActionState, decideCaseAction } from "../actions";

export function DecisionForm({
  caseId,
  canApprove,
  canRequestInfo,
}: {
  caseId: string;
  canApprove: boolean;
  canRequestInfo: boolean;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(decideCaseAction, {});
  return (
    <form action={action} className="flex flex-col gap-2 border-t pt-4">
      <input type="hidden" name="caseId" value={caseId} />
      <Textarea
        name="comment"
        placeholder="Comment. To request information, tell the submitter what you need."
        maxLength={2000}
      />
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      {canApprove && (
        <div className="grid grid-cols-2 gap-2">
          <Button type="submit" name="decision" value="approve" disabled={pending}>
            <Check />
            Approve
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
      )}
      {canRequestInfo && (
        <Button
          type="submit"
          name="decision"
          value="request_info"
          variant="outline"
          disabled={pending}
        >
          <MessageCircleQuestion />
          Request information
        </Button>
      )}
    </form>
  );
}
