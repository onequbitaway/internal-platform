"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { type ActionState, createRefundAction } from "../actions";

export function NewRefundForm({ thresholdLabel }: { thresholdLabel: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createRefundAction, {});
  return (
    <form action={action} className="flex max-w-lg flex-col gap-3">
      <Label className="flex flex-col items-start gap-1">
        Customer name
        <Input
          name="customerName"
          defaultValue={state.values?.customerName}
          required
          maxLength={200}
        />
      </Label>
      <Label className="flex flex-col items-start gap-1">
        Customer email
        <Input
          name="customerEmail"
          defaultValue={state.values?.customerEmail}
          type="email"
          required
          maxLength={200}
        />
      </Label>
      <Label className="flex flex-col items-start gap-1">
        Payment reference
        <Input
          name="paymentReference"
          defaultValue={state.values?.paymentReference}
          required
          maxLength={100}
          placeholder="pay_..."
        />
      </Label>
      <Label className="flex flex-col items-start gap-1">
        Amount (USD)
        <Input
          name="amount"
          defaultValue={state.values?.amount}
          required
          inputMode="decimal"
          placeholder="125.00"
        />
        <span className="text-xs font-normal text-muted-foreground">
          {thresholdLabel} and above needs 2 approvers.
        </span>
      </Label>
      <Label className="flex flex-col items-start gap-1">
        Reason
        <Textarea name="reason" defaultValue={state.values?.reason} required maxLength={2000} />
      </Label>
      <Label className="flex flex-col items-start gap-1">
        Internal note (optional)
        <Textarea name="internalNote" defaultValue={state.values?.internalNote} maxLength={2000} />
      </Label>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Submit for approval"}
      </Button>
    </form>
  );
}
