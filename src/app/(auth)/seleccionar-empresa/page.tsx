import { redirect } from "next/navigation";

import { AuthLayout } from "@/app/(auth)/auth-layout";
import { TypographyH1, TypographyMuted } from "@/components/typography";
import { Routes } from "@/core/routes";
import { getSession } from "@/lib/dal";
import { AuthService } from "@/models/auth/mvc/service";
import { SelectCompanyList } from "@/models/companies/components/select-company-list";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect(Routes.login.path);
  if (session.isDemo) redirect(Routes.dashboard.path);

  const companies = await AuthService.getMyCompanies(session.userId);
  if (companies.length === 0) redirect(Routes.createCompany.path);
  if (session.companyId && companies.length === 1)
    redirect(Routes.dashboard.path);

  return (
    <AuthLayout>
      <div className="space-y-3">
        <TypographyH1 className="text-left text-3xl font-semibold tracking-tight sm:text-4xl">
          {session.companyId ? "Cambiar de empresa" : "Selecciona tu empresa"}
        </TypographyH1>
        <TypographyMuted className="leading-7">
          Al elegir una empresa, se abrirá su Resumen.
        </TypographyMuted>
      </div>
      <div className="mt-8">
        <SelectCompanyList
          companies={companies}
          activeCompanyId={session.companyId}
        />
      </div>
    </AuthLayout>
  );
}
