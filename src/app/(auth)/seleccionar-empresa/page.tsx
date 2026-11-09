import { redirect } from "next/navigation";

import { AuthLayout } from "@/app/(auth)/auth-layout";
import { TypographyH1, TypographyMuted } from "@/components/typography";
import { Routes } from "@/core/routes";
import { getSession } from "@/lib/dal";
import { SelectCompanyList } from "@/models/companies/components/select-company-list";

export default async function Page() {
  if (!(await getSession())) redirect(Routes.login.path);

  return (
    <AuthLayout>
      <div className="space-y-3">
        <TypographyH1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Selecciona tu empresa
        </TypographyH1>
        <TypographyMuted className="leading-7">
          Elige el espacio de trabajo al que quieres acceder
        </TypographyMuted>
      </div>
      <div className="mt-8">
        <SelectCompanyList />
      </div>
    </AuthLayout>
  );
}
