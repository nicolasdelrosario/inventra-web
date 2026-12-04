"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";

import { ThemeToggle } from "@/components/providers/theme-toggle";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { NAVIGATION_CONFIG } from "@/lib/rbac/navigation/navigation-config";
import { getBreadcrumbs } from "@/lib/rbac/navigation/navigation-utils";
import { NotificationLink } from "@/models/inventory-alerts/components/notification-link";

export function AppHeader() {
  const pathname = usePathname();

  const breadcrumbs = getBreadcrumbs(NAVIGATION_CONFIG, pathname);

  return (
    <header className="flex min-h-16 shrink-0 items-center justify-between gap-2 border-b px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <SidebarTrigger
            className="-ml-1 size-10"
            aria-label="Abrir o cerrar navegación"
          />

          <Separator
            orientation="vertical"
            className="mr-2 data-vertical:h-4 data-vertical:self-auto"
          />

          <Breadcrumb>
            <BreadcrumbList>
              {breadcrumbs.map((item, i) => {
                const isLast = i === breadcrumbs.length - 1;

                return (
                  <React.Fragment key={item.id}>
                    <BreadcrumbItem>
                      {isLast ? (
                        <BreadcrumbPage>{item.label}</BreadcrumbPage>
                      ) : (
                        <BreadcrumbLink asChild>
                          <Link href={item.href}>{item.label}</Link>
                        </BreadcrumbLink>
                      )}
                    </BreadcrumbItem>
                    {!isLast && <BreadcrumbSeparator />}
                  </React.Fragment>
                );
              })}
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <ThemeToggle />
        <NotificationLink />
      </div>
    </header>
  );
}
