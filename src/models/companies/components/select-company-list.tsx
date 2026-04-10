"use client";

import { Building2, ChevronRight } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Routes } from "@/core/routes";
import { cn } from "@/lib/utils";
import { useSwitchCompany } from "@/models/auth/queries";
import { useMyCompanies } from "@/models/companies/queries";

export function SelectCompanyList() {
  const router = useRouter();
  const { data: companies, isLoading, isError } = useMyCompanies();
  const { mutate: switchCompany, isPending } = useSwitchCompany();

  if (isLoading) {
    return (
      <span className="flex items-center gap-2 py-4 text-center">
        <Spinner />
        Cargando...
      </span>
    );
  }

  if (isError) {
    return (
      <p className="py-4 text-center text-sm">
        Error al cargar tus empresas. Intenta de nuevo.
      </p>
    );
  }

  if (!companies?.length) {
    router.push(Routes.createCompany.path);
    return;
  }

  return (
    <div className="flex flex-col gap-2">
      {companies.map((company) => (
        <Button
          key={company.companyId}
          onClick={() =>
            switchCompany(company.companyId, {
              onError: (err) => toast.error(err.message),
            })
          }
          disabled={isPending}
          variant="outline"
          className={cn(
            "h-auto justify-start gap-3 p-4 text-left",
            "hover:bg-accent hover:text-accent-foreground"
          )}
        >
          <div className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted">
            {company.logoUrl ? (
              <Image
                src={company.logoUrl}
                alt={company.companyName}
                fill
                className="object-cover"
              />
            ) : (
              <Building2 className="size-5 text-muted-foreground" />
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium">
              {company.companyName}
            </span>
            <span className="text-xs text-muted-foreground capitalize">
              {company.role.replace("_", " ")}
            </span>
          </div>

          <ChevronRight className="ml-auto size-4 shrink-0 text-muted-foreground" />
        </Button>
      ))}
    </div>
  );
}
