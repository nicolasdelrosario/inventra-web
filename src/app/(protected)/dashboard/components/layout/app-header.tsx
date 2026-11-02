"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { NAVIGATION_CONFIG } from "@/lib/rbac/navigation/navigation-config";
import { getBreadcrumbs } from "@/lib/rbac/navigation/navigation-utils";

export function AppHeader() {
  const pathname = usePathname();

  const breadcrumbs = getBreadcrumbs(NAVIGATION_CONFIG, pathname);

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-2 pr-4">
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 px-4">
          <SidebarTrigger className="-ml-1" />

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
      <Button asChild size="icon" variant="ghost">
        <Link
          href="/dashboard/configuracion/notificaciones"
          aria-label="Notificaciones"
        >
          <Bell aria-hidden="true" />
        </Link>
      </Button>
    </header>
  );
}
