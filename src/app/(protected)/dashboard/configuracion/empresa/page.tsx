import { InfoPanel } from "@/app/(protected)/dashboard/components/info-panel";
import { Shell } from "@/components/shell";
import { verifySession } from "@/lib/dal";
import { UpdateCompanyForm } from "@/models/companies/components/update-company-form";
import { CompaniesService } from "@/models/companies/mvc/service";

export default async function Page() {
  const session = await verifySession();
  const company = await CompaniesService.getById(session.companyId);

  return (
    <Shell>
      <div className="col-span-1 space-y-2">
        <h2 className="text-2xl font-semibold">Configuración de Empresa</h2>
        <p className="text-sm text-muted-foreground">
          Administra la información general de tu empresa
        </p>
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
