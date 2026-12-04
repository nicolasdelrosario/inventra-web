import { InfoPanel } from "@/app/(protected)/dashboard/components/info-panel";
import { Shell } from "@/components/shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { verifySession } from "@/lib/dal";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { UpdateCompanyForm } from "@/models/companies/components/update-company-form";
import { CompaniesService } from "@/models/companies/mvc/service";

export default async function Page() {
  const session = await verifySession(Permission.READ_COMPANY_SETTINGS);
  const company = await CompaniesService.getById(session.companyId);
  const canEdit = hasPermission(
    session.role,
    Permission.MANAGE_COMPANY_SETTINGS
  );

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <div className="col-span-1 min-w-0 space-y-6">
        <header className="border-b pb-7">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Configuración de empresa
          </h1>
          <p className="text-muted-foreground">
            {canEdit
              ? "Administra la información general de tu empresa."
              : "Consulta los datos de la empresa activa."}
          </p>
        </header>
      </div>

      {canEdit ? (
        <div className="col-span-1 grid gap-6 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            <UpdateCompanyForm company={company} />
          </div>
          <InfoPanel />
        </div>
      ) : (
        <Card className="max-w-3xl min-w-0">
          <CardHeader>
            <CardTitle>Información de la empresa</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              {[
                ["Nombre", company.name],
                ["País", company.country],
                ["RUC", company.ruc],
                ["Industria", company.industry],
                ["Correo electrónico", company.email],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0 border-t pt-3">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="mt-1 font-medium wrap-anywhere">
                    {value || "Sin registrar"}
                  </dd>
                </div>
              ))}
              <div className="min-w-0 border-t pt-3 sm:col-span-2">
                <dt className="text-muted-foreground">Descripción</dt>
                <dd className="mt-1 wrap-anywhere whitespace-pre-wrap">
                  {company.description || "Sin registrar"}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      )}
    </Shell>
  );
}
