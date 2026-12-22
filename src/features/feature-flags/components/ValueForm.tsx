"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { type ActionState, requestChangeAction, setValueAction } from "../actions";
import type { Environment, FlagState } from "../policy";

/** Development and staging save at once. Production sends a change request. */
export function ValueForm({
  flagKey,
  environment,
  value,
}: {
  flagKey: string;
  environment: Environment;
  value: FlagState;
}) {
  const production = environment === "production";
  const [state, action, pending] = useActionState<ActionState, FormData>(
    production ? requestChangeAction : setValueAction,
    {},
  );
  return (
    <form action={action} className="flex flex-col gap-2" data-testid={`value-form-${environment}`}>
      <input type="hidden" name="flagKey" value={flagKey} />
      <input type="hidden" name="environment" value={environment} />
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            name="enabled"
            defaultChecked={state.values ? state.values.enabled === "on" : value.enabled}
            className="size-4 accent-primary"
          />
          Enabled
        </label>
        <label htmlFor={`rollout-${environment}`} className="flex items-center gap-1">
          Rollout %
          <Input
            id={`rollout-${environment}`}
            name="rollout"
            inputMode="numeric"
            defaultValue={state.values?.rollout ?? value.rolloutPercent?.toString() ?? ""}
            placeholder="100"
            className="w-20"
          />
        </label>
        {!production && (
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
        )}
      </div>
      {production && (
        <>
          <Textarea
            name="reason"
            required
            maxLength={2000}
            defaultValue={state.values?.reason}
            placeholder="Reason for the production change"
          />
          <Button type="submit" size="sm" disabled={pending} className="self-start">
            {pending ? "Sending…" : "Request approval"}
          </Button>
        </>
      )}
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state.ok && !state.error && (
        <output className="text-sm text-muted-foreground">{state.ok}</output>
      )}
    </form>
  );
}
