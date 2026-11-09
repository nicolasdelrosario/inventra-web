import { AuthLayout } from "@/app/(auth)/auth-layout";
import { CreateCompanyForm } from "@/models/companies/components/create-company-form";

export default function Page() {
  return (
    <AuthLayout>
      <CreateCompanyForm />
    </AuthLayout>
  );
}
