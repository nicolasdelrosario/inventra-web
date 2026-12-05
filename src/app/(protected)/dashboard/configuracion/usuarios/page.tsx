import Link from "next/link";
import { Suspense } from "react";

import { FeatureFlagsProvider } from "@/app/(protected)/dashboard/components/providers/feature-flags-provider";
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton";
import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { Routes } from "@/core/routes";
import { verifySession } from "@/lib/dal";
import { getValidFilters } from "@/lib/data-table";
import { parseAsTablePage } from "@/lib/parsers";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import { InvitationsList } from "@/models/invitations/components/invitations-list";
import { InviteMemberSheet } from "@/models/invitations/components/invite-member-sheet";
import { MembersTable } from "@/models/memberships/components/members-table";
import { MembershipsService } from "@/models/memberships/mvc/service";
import { membersSearchParamsCache } from "@/models/memberships/schemas";
import type { SearchParams } from "@/types";

type Props = {
  searchParams: Promise<SearchParams>;
};

export default async function Page({ searchParams }: Props) {
  const [session, search] = await Promise.all([verifySession(Permission.READ_USER), searchParams]);
  const canInvite = !session.isDemo && hasPermission(session.role, Permission.INVITE_USER);
  const showInvitations = canInvite && search.view === "invitations";

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b pb-7">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Usuarios
        </h1>
        {canInvite && <InviteMemberSheet />}
      </header>
      {canInvite && (
        <nav aria-label="Secciones de usuarios" className="flex flex-wrap gap-1">
          <Button asChild size="sm" variant={showInvitations ? "ghost" : "default"}>
            <Link href={Routes.users.path} aria-current={showInvitations ? undefined : "page"} prefetch={false}>
              Miembros
            </Link>
          </Button>
          <Button asChild size="sm" variant={showInvitations ? "default" : "ghost"}>
            <Link
              href={{ pathname: Routes.users.path, query: { view: "invitations" } }}
              aria-current={showInvitations ? "page" : undefined}
              prefetch={false}
            >
              Invitaciones
            </Link>
          </Button>
        </nav>
      )}
      {showInvitations ? (
        <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Cargando invitaciones…</p>}>
          <InvitationsList companyId={session.companyId} page={parseAsTablePage.parseServerSide(search.page)} />
        </Suspense>
      ) : (
        <Suspense fallback={
          <DataTableSkeleton
            columnCount={6}
            filterCount={2}
            cellWidths={["10rem", "15rem", "15rem", "10rem", "6rem", "6rem"]}
            shrinkZero
          />
        }>
          <FeatureFlagsProvider>
            <UsersTableWrapper search={search} companyId={session.companyId} />
          </FeatureFlagsProvider>
        </Suspense>
      )}
    </Shell>
  );
}

async function UsersTableWrapper({
  search: rawSearch,
  companyId,
}: { search: SearchParams; companyId: string }) {
  const search = membersSearchParamsCache.parse(rawSearch);
  const validFilters = getValidFilters(search.filters);

  const promises = Promise.all([
    MembershipsService.getAll(companyId, {
      ...search,
      filters: validFilters,
    }),
  ]);

  return <MembersTable promises={promises} />;
}
