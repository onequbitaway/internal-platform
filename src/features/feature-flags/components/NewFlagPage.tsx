import { PageHeader } from "@/components/PageHeader";
import { NewFlagForm } from "./NewFlagForm";

export function NewFlagPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={{ href: "/apps/feature-flags", label: "Feature flags" }}
        title="New feature flag"
        description="A new flag is off in all environments."
      />
      <NewFlagForm />
    </div>
  );
}
