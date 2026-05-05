import Image from "next/image";

import { TypographySmall } from "@/components/typography";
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
    <SidebarHeaderBase>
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
              <div className="grid flex-1 text-left text-sm leading-tight">
                <TypographySmall className="truncate font-semibold">
                  {member.companyName}
                </TypographySmall>
              </div>
            </a>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeaderBase>
  );
}
