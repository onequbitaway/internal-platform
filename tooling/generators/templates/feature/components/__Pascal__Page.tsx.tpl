import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PageContext } from "@/platform/features/types";
import { create__Pascal__ItemAction } from "../actions";
import { list__Pascal__Items } from "../queries";

export async function __Pascal__Page({ actor }: PageContext) {
  const items = await list__Pascal__Items(actor);
  return (
    <div className="flex flex-col gap-4">
      <form action={create__Pascal__ItemAction} className="flex gap-2">
        <Input name="title" placeholder="Title" required className="max-w-sm" />
        <Button type="submit">Create</Button>
      </form>
      <ul className="list-disc pl-6">
        {items.map((i) => (
          <li key={i.id}>{i.title}</li>
        ))}
      </ul>
    </div>
  );
}
