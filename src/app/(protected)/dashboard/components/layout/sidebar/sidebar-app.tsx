import { SidebarHeader } from "@/app/(protected)/dashboard/components/layout/sidebar/sidebar-header";
import { SidebarMain } from "@/app/(protected)/dashboard/components/layout/sidebar/sidebar-main";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { MembershipsService } from "@/models/memberships/mvc/service";

import { SidebarUser } from "./sidebar-user";

type Member = Awaited<ReturnType<typeof MembershipsService.getById>>;

type SidebarAppProps = React.ComponentProps<typeof Sidebar> & {
  member: Member;
  canSwitchCompany: boolean;
};

export function SidebarApp({
  member,
  canSwitchCompany,
  ...props
}: SidebarAppProps) {
  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader member={member} />
      <SidebarContent>
        <SidebarMain member={member} />
      </SidebarContent>
      <SidebarFooter className="border-t p-3">
        <SidebarUser member={member} canSwitchCompany={canSwitchCompany} />
      </SidebarFooter>
    </Sidebar>
  );
}
