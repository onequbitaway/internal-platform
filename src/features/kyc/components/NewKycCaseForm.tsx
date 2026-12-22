"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { type ActionState, openCaseAction } from "../actions";
import { CHECK_RESULTS, CHECKS, COUNTRIES, CUSTOMER_TYPES, RISK_LEVELS } from "../policy";

const SELECT = "h-8 w-full rounded-md border bg-background px-2 text-sm font-normal";

function Choice({
  name,
  label,
  options,
  value,
}: {
  name: string;
  label: string;
  options: readonly { value: string; label: string }[];
  value?: string;
}) {
  return (
    <Label className="flex flex-col items-start gap-1">
      {label}
      <select key={value} name={name} defaultValue={value} className={SELECT}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Label>
  );
}

const opts = (xs: readonly string[]) => xs.map((x) => ({ value: x, label: x }));

export function NewKycCaseForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(openCaseAction, {});
  const v = state.values ?? {};
  return (
    <form action={action} className="flex max-w-lg flex-col gap-3">
      <Label className="flex flex-col items-start gap-1">
        Customer name
        <Input name="customerName" defaultValue={v.customerName} required maxLength={200} />
      </Label>
      <div className="grid grid-cols-2 gap-3">
        <Choice
          name="customerType"
          label="Customer type"
          options={opts(CUSTOMER_TYPES)}
          value={v.customerType}
        />
        <Choice
          name="country"
          label="Country"
          value={v.country}
          options={Object.entries(COUNTRIES).map(([value, name]) => ({
            value,
            label: `${name} (${value})`,
          }))}
        />
      </div>
      <Choice name="riskLevel" label="Risk level" options={opts(RISK_LEVELS)} value={v.riskLevel} />
      <span className="-mt-2 text-xs text-muted-foreground">High risk needs 2 approvers.</span>
      <fieldset className="grid grid-cols-3 gap-3">
        {CHECKS.map((c) => (
          <Choice
            key={c.key}
            name={c.key}
            label={c.label}
            options={opts(CHECK_RESULTS)}
            value={v[c.key]}
          />
        ))}
      </fieldset>
      <Label className="flex flex-col items-start gap-1">
        Note (optional)
        <Textarea name="note" defaultValue={v.note} maxLength={2000} />
      </Label>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Submit for review"}
      </Button>
    </form>
  );
}
