import { InfoPanel } from "@/app/(protected)/dashboard/components/info-panel";
import { Shell } from "@/components/shell";
import { TypographyH1, TypographyMuted } from "@/components/typography";
import { verifySession } from "@/lib/dal";
import { Permission } from "@/lib/rbac/permissions";
import { UpdateCompanyForm } from "@/models/companies/components/update-company-form";
import { CompaniesService } from "@/models/companies/mvc/service";

export default async function Page() {
  const session = await verifySession(Permission.READ_COMPANY_SETTINGS);
  const company = await CompaniesService.getById(session.companyId);

  return (
    <Shell>
      <div className="col-span-1 space-y-2">
        <TypographyH1 className="border-none pb-0 text-left text-2xl font-semibold">
          Configuración de Empresa
        </TypographyH1>
        <TypographyMuted>
          Administra la información general de tu empresa
        </TypographyMuted>
      </div>

      <div className="col-span-1 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <UpdateCompanyForm company={company} />
        </div>
        <InfoPanel />
      </div>
    </Shell>
  );
}
