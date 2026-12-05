"use client";

import { Building2, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useId } from "react";

import { TypographySmall } from "@/components/typography";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { USER_ROLE_LABEL } from "@/core/constants";
import { Routes } from "@/core/routes";
import type { AuthService } from "@/models/auth/mvc/service";
import { useSwitchCompany } from "@/models/auth/queries";

type Props = {
  companies: Awaited<ReturnType<typeof AuthService.getMyCompanies>>;
  activeCompanyId?: string;
};

export function SelectCompanyList({ companies, activeCompanyId }: Props) {
  const {
    mutate: switchCompany,
    isPending,
    isSuccess,
    error,
    variables: switchingCompanyId,
  } = useSwitchCompany();
  const switching = isPending || isSuccess;
  const errorId = useId();

  return (
    <div className="flex flex-col gap-2">
      {error && (
        <p id={errorId} className="mb-1 text-sm text-destructive" role="alert">
          {error.message}
        </p>
      )}
      {companies.map((company) => {
        const isActive = company.companyId === activeCompanyId;
        const isSwitching =
          switching && switchingCompanyId === company.companyId;
        return (
          <Button
            key={company.companyId}
            onClick={() => {
              if (!switching && !isActive) switchCompany(company.companyId);
            }}
            disabled={isActive || (switching && !isSwitching)}
            aria-current={isActive ? "true" : undefined}
            aria-busy={isSwitching}
            aria-disabled={isSwitching || undefined}
            aria-describedby={error && switchingCompanyId === company.companyId ? errorId : undefined}
            variant="outline"
            className="h-auto justify-start gap-3 p-4 text-left whitespace-normal aria-current:bg-muted aria-current:opacity-100 aria-disabled:opacity-50"
          >
            <Avatar size="lg" className="rounded-md after:rounded-md">
              <AvatarImage
                src={company.logoUrl ?? undefined}
                alt=""
                className="rounded-md"
              />
              <AvatarFallback className="rounded-md">
                <Building2 className="size-5" aria-hidden="true" />
              </AvatarFallback>
            </Avatar>
            <span className="flex min-w-0 flex-1 flex-col gap-1 wrap-anywhere">
              <TypographySmall className="leading-snug">
                {company.companyName}
              </TypographySmall>
              <span className="text-xs text-muted-foreground">
                {isSwitching ? "Cambiando…" : USER_ROLE_LABEL[company.role]}
                {isActive && " · Empresa actual"}
              </span>
            </span>
            {isSwitching && <Spinner aria-hidden="true" />}
            {!isActive && !isSwitching && (
              <ChevronRight
                aria-hidden="true"
                className="text-muted-foreground"
              />
            )}
          </Button>
        );
      })}
      {activeCompanyId && !switching && (
        <Link
          href={Routes.dashboard.path}
          className="mt-3 w-fit rounded-sm text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-action-text"
        >
          Volver al Resumen
        </Link>
      )}
    </div>
  );
}
