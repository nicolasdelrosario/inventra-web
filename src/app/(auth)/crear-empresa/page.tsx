import { redirect } from "next/navigation";

import { AuthLayout } from "@/app/(auth)/auth-layout";
import { Routes } from "@/core/routes";
import { getSession } from "@/lib/dal";
import { AuthService } from "@/models/auth/mvc/service";
import { CreateCompanyForm } from "@/models/companies/components/create-company-form";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect(Routes.login.path);
  if (session.companyId) redirect(Routes.dashboard.path);

  const companies = await AuthService.getMyCompanies(session.userId);
  if (companies.length) redirect(Routes.selectWorkspace.path);

  return (
    <AuthLayout>
      <CreateCompanyForm />
    </AuthLayout>
  );
}
