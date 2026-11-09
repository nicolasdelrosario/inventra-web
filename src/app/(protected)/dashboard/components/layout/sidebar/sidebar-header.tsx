import Image from "next/image";

import {
  SidebarHeader as SidebarHeaderBase,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Routes } from "@/core/routes";
import { MembershipsService } from "@/models/memberships/mvc/service";

type Member = Awaited<ReturnType<typeof MembershipsService.getById>>;

type Props = {
  member: Member;
};

export function SidebarHeader({ member }: Props) {
  return (
    <SidebarHeaderBase className="border-b px-4 py-4">
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton size="lg" asChild>
            <a href={Routes.dashboard.path}>
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg">
                <Image
                  src="/logo.png"
                  alt="Inventra Logo"
                  width={48}
                  height={48}
                />
              </div>
              <div className="grid min-w-0 flex-1 gap-1 text-left leading-tight">
                <span className="text-sm font-semibold">Inventra</span>
                <span className="truncate text-xs text-muted-foreground">{member.companyName}</span>
              </div>
            </a>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeaderBase>
  );
}
