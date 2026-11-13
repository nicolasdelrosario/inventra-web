import { AppHeader } from "@/app/(protected)/dashboard/components/layout/app-header";
import { SidebarApp } from "@/app/(protected)/dashboard/components/layout/sidebar/sidebar-app";
import { RBACProvider } from "@/components/providers/rbac-provider";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { verifySession } from "@/lib/dal";
import { MembershipsService } from "@/models/memberships/mvc/service";

type Props = {
  children: React.ReactNode;
};

export default async function DashboardLayout({ children }: Props) {
  const session = await verifySession();

  const member = await MembershipsService.getById(
    session.companyId,
    session.userId
  );

  return (
    <RBACProvider session={session}>
      <SidebarProvider>
        <SidebarApp member={member} />
        <SidebarInset>
          <div className="relative flex min-h-0 flex-1 flex-col">
            <AppHeader />
            <div className="flex-1">{children}</div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </RBACProvider>
  );
}
