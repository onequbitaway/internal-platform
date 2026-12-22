import { formatCents, TWO_APPROVER_THRESHOLD_CENTS } from "../policy";
import { NewRefundForm } from "./NewRefundForm";

export function NewRefundPage() {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">New refund request</h2>
      <NewRefundForm thresholdLabel={formatCents(TWO_APPROVER_THRESHOLD_CENTS)} />
    </div>
  );
}
