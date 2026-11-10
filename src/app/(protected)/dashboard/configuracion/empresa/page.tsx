import { InfoPanel } from "@/app/(protected)/dashboard/components/info-panel";
import { Shell } from "@/components/shell";
import { verifySession } from "@/lib/dal";
import { Permission } from "@/lib/rbac/permissions";
import { UpdateCompanyForm } from "@/models/companies/components/update-company-form";
import { CompaniesService } from "@/models/companies/mvc/service";

export default async function Page() {
  const session = await verifySession(Permission.READ_COMPANY_SETTINGS);
  const company = await CompaniesService.getById(session.companyId);

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <div className="col-span-1 min-w-0 space-y-6">
        <header className="border-b pb-7">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Configuración de Empresa
          </h1>
          <p className="text-muted-foreground">
            Administra la información general de tu empresa
          </p>
        </header>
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
