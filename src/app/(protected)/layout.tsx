import { cookies } from "next/headers";

import { AppHeader } from "@/app/(protected)/dashboard/components/layout/app-header";
import { DashboardContent } from "@/app/(protected)/dashboard/components/layout/dashboard-content";
import { SidebarApp } from "@/app/(protected)/dashboard/components/layout/sidebar/sidebar-app";
import { RBACProvider } from "@/components/providers/rbac-provider";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { SIDEBAR_COOKIE_NAME } from "@/core/constants";
import { verifySession } from "@/lib/dal";
import { formatDateTime } from "@/lib/format";
import { workspaceSessionKey } from "@/lib/workspace-session";
import { WorkspaceSessionNotice } from "@/models/auth/components/workspace-session-notice";
import { AuthService } from "@/models/auth/mvc/service";
import { MembershipsService } from "@/models/memberships/mvc/service";

type Props = {
  children: React.ReactNode;
};

export default async function DashboardLayout({ children }: Props) {
  const session = await verifySession();
  const workspace = workspaceSessionKey(session);
  const demoExpiresAt = session.isDemo && session.demoExpiresAt !== undefined
    ? new Date(session.demoExpiresAt)
    : undefined;

  const [member, companies, cookieStore] = await Promise.all([
    MembershipsService.getById(session.companyId, session.userId),
    session.isDemo ? [] : AuthService.getMyCompanies(session.userId),
    cookies(),
  ]);

  return (
    <RBACProvider key={workspace} session={session}>
      <SidebarProvider defaultOpen={cookieStore.get(SIDEBAR_COOKIE_NAME)?.value !== "false"}>
        <SidebarApp member={member} canSwitchCompany={companies.length > 1} />
        <SidebarInset>
          <div
            className="relative flex min-h-0 flex-1 flex-col"
            data-workspace-session={workspace}
          >
            <AppHeader />
            {workspace && <WorkspaceSessionNotice expected={workspace} />}
            {demoExpiresAt && (
              <div
                role="status"
                className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-100"
              >
                Estás en una demo temporal. Vence el{" "}
                <time dateTime={demoExpiresAt.toISOString()}>
                  {formatDateTime(demoExpiresAt)}
                </time>{" "}
                (hora de Lima). Los datos ficticios se eliminarán al vencer.
              </div>
            )}
            <div className="flex-1"><DashboardContent>{children}</DashboardContent></div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </RBACProvider>
  );
}
