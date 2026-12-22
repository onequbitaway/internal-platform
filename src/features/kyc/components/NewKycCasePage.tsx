import { NewKycCaseForm } from "./NewKycCaseForm";

export function NewKycCasePage() {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">New KYC case</h2>
      <NewKycCaseForm />
    </div>
  );
}
