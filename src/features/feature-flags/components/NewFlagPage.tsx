import Link from "next/link";
import { NewFlagForm } from "./NewFlagForm";

export function NewFlagPage() {
  return (
    <div className="flex flex-col gap-4">
      <Link href="/apps/feature-flags" className="text-sm underline">
        Back to the flags
      </Link>
      <h2 className="text-xl font-semibold">New feature flag</h2>
      <NewFlagForm />
    </div>
  );
}
