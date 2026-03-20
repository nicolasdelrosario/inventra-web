import { AppHeader } from "@/app/(protected)/dashboard/components/layout/app-header";
import { verifySession } from "@/lib/dal";
import { CompanyService } from "@/models/companies/mvc/service";

import { InfoPanel } from "./components/info-panel";
import { UpdateCompanyForm } from "./components/update-company-form";

export default async function Page() {
  const session = await verifySession();

  const { companyId, userId, role } = session;

  if (!companyId || !userId || !role) {
    return null;
  }

  const company = await CompanyService.getCompanyById(companyId, userId);

  return (
    <>
      <AppHeader />

      <div className="px-4 py-6">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold">Configuración de Empresa</h2>

          <p className="text-sm text-muted-foreground">
            Administra la información general de tu empresa
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <UpdateCompanyForm company={company} />
          </div>

          <InfoPanel />
        </div>
      </div>
    </>
  );
}
