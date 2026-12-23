import { PageHeader } from "@/components/PageHeader";
import { formatCents, TWO_APPROVER_THRESHOLD_CENTS } from "../policy";
import { NewRefundForm } from "./NewRefundForm";

export function NewRefundPage() {
  const threshold = formatCents(TWO_APPROVER_THRESHOLD_CENTS);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={{ href: "/apps/refunds", label: "Refunds" }}
        title="New refund request"
        description={`An approver must approve each refund. ${threshold} and above needs 2 approvers.`}
      />
      <NewRefundForm thresholdLabel={threshold} />
    </div>
  );
}
