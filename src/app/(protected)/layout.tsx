import { AppHeader } from "@/app/(protected)/dashboard/components/layout/app-header";
import { SidebarApp } from "@/app/(protected)/dashboard/components/layout/sidebar/sidebar-app";
import { RBACProvider } from "@/components/providers/rbac-provider";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { verifySession } from "@/lib/dal";
import { AuthService } from "@/models/auth/mvc/service";
import { CompanyService } from "@/models/companies/mvc/service";

type Props = {
  children: React.ReactNode;
};

export default async function DashboardLayout({ children }: Props) {
  const session = await verifySession();
  const { companyId, userId, role } = session;

  if (!companyId || !userId || !role) {
    return null;
  }

  const company = await CompanyService.getCompanyById(companyId, userId);
  const user = await AuthService.getUserById(userId);

  return (
    <RBACProvider session={session}>
      <SidebarProvider>
        <SidebarApp company={company} user={user} role={role} />
        <SidebarInset>
          <div className="relative flex min-h-screen flex-col">
            <AppHeader />
            <main className="flex-1">{children}</main>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </RBACProvider>
  );
}
