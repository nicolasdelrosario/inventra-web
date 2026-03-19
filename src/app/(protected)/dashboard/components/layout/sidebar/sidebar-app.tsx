import { SidebarHeader } from "@/app/(protected)/dashboard/components/layout/sidebar/sidebar-header";
import { SidebarMain } from "@/app/(protected)/dashboard/components/layout/sidebar/sidebar-main";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { UserRoleType } from "@/core/constants";
import { AuthService } from "@/models/auth/mvc/service";
import { CompanyService } from "@/models/companies/mvc/service";

import { SidebarUser } from "./sidebar-user";

type Company = Awaited<ReturnType<typeof CompanyService.getCompanyById>>;
type User = Awaited<ReturnType<typeof AuthService.getUserById>>;

type SidebarAppProps = React.ComponentProps<typeof Sidebar> & {
  company: Company;
  user: User;
  role: UserRoleType;
};

export function SidebarApp({ company, user, role, ...props }: SidebarAppProps) {
  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader company={company} />
      <SidebarContent>
        <SidebarMain role={role} />
      </SidebarContent>
      <SidebarFooter>
        <SidebarUser user={user} role={role} />
      </SidebarFooter>
    </Sidebar>
  );
}
