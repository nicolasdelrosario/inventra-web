"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { Building2, ChevronRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";

import { useSwitchCompany } from "@/models/auth/queries";
import { useMyCompanies } from "@/models/companies/queries";

import { Routes } from "@/core/routes";

export function SelectCompanyList() {
  const router = useRouter();
  const { data: companies, isLoading, isError } = useMyCompanies();
  const { mutate: switchCompany, isPending } = useSwitchCompany();

  useEffect(() => {
    if (!isLoading && companies && companies.length === 0) {
      router.push(Routes.createCompany.path);
    }
  }, [companies, isLoading, router]);

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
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
    return null;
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
