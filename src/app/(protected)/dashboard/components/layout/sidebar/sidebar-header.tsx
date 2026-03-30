import { GalleryVerticalEnd } from "lucide-react";

import {
  SidebarHeader as SidebarHeaderBase,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Routes } from "@/core/routes";
import { CompanyService } from "@/models/companies/mvc/service";

type Company = Awaited<ReturnType<typeof CompanyService.getCompanyById>>;

type Props = {
  company: Company;
};

export function SidebarHeader({ company }: Props) {
  return (
    <SidebarHeaderBase>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton size="lg" asChild>
            <a href={Routes.dashboard.path}>
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <GalleryVerticalEnd className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{company.name}</span>
              </div>
            </a>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeaderBase>
  );
}
