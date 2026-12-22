"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { type ActionState, createFlagAction } from "../actions";

export function NewFlagForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(createFlagAction, {});
  return (
    <form action={action} className="flex max-w-lg flex-col gap-3">
      <Label className="flex flex-col items-start gap-1">
        Key
        <Input
          name="key"
          defaultValue={state.values?.key}
          required
          maxLength={100}
          placeholder="payments.instant-payouts"
          className="font-mono"
        />
        <span className="text-xs font-normal text-muted-foreground">
          Lowercase letters, digits, dots and hyphens. You cannot change the key later.
        </span>
      </Label>
      <Label className="flex flex-col items-start gap-1">
        Description
        <Textarea
          name="description"
          defaultValue={state.values?.description}
          required
          maxLength={500}
        />
      </Label>
      <Label className="flex flex-col items-start gap-1">
        Owner
        <Input
          name="owner"
          defaultValue={state.values?.owner}
          required
          maxLength={100}
          placeholder="Payments team"
        />
      </Label>
      <p className="text-sm text-muted-foreground">
        The flag starts as off in development, staging and production.
      </p>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Create flag"}
      </Button>
    </form>
  );
}
