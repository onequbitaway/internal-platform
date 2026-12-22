import { PageHeader } from "@/components/PageHeader";
import { NewKycCaseForm } from "./NewKycCaseForm";

export function NewKycCasePage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={{ href: "/apps/kyc", label: "KYC review" }}
        title="New KYC case"
        description="An analyst must approve each case. A high-risk case needs 2 approvers."
      />
      <NewKycCaseForm />
    </div>
  );
}
