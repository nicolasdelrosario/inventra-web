import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { USER_ROLE_LABEL } from "@/core/constants";
import { Routes } from "@/core/routes";
import { formatDateTime } from "@/lib/format";
import { InvitationsService } from "@/models/invitations/mvc/service";

const statusDetails = {
  pending: { label: "Pendiente", date: "Vence", variant: "default" },
  expired: { label: "Vencida", date: "Venció", variant: "outline" },
  accepted: { label: "Aceptada", date: "", variant: "secondary" },
  revoked: { label: "Anulada", date: "", variant: "outline" },
} as const;

function pageHref(page: number) {
  return { pathname: Routes.users.path, query: { view: "invitations", ...(page > 1 && { page }) } };
}

export async function InvitationsList({ companyId, page }: { companyId: string; page: number }) {
  const { invitations, hasNext } = await InvitationsService.getPage(companyId, page);

  return (
    <section aria-label="Invitaciones" className="grid min-w-0 gap-3">
      {invitations.length ? (
        <ul className="divide-y rounded-lg border">
          {invitations.map(({ id, email, role, status, statusDate }) => {
            const details = statusDetails[status];
            return (
              <li key={id} className="grid min-w-0 gap-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <p className="text-sm font-medium wrap-anywhere">{email}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{USER_ROLE_LABEL[role]}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <Badge variant={details.variant}>{details.label}</Badge>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {details.date && `${details.date} `}<time dateTime={statusDate.toISOString()}>{formatDateTime(statusDate)}</time>
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="grid justify-items-center gap-3 rounded-lg border p-6">
          <p role="status" className="text-sm text-muted-foreground">
            {page > 1 ? "No hay invitaciones en esta página." : "Todavía no hay invitaciones."}
          </p>
          {page > 1 && (
            <Button asChild size="sm" variant="outline">
              <Link href={pageHref(1)} prefetch={false}>Volver a la primera página</Link>
            </Button>
          )}
        </div>
      )}
      {invitations.length > 0 && (page > 1 || hasNext) && (
        <nav aria-label="Paginación de invitaciones" className="flex flex-wrap items-center gap-2">
          {page > 1 && (
            <Button asChild size="sm" variant="outline">
              <Link href={pageHref(page - 1)} prefetch={false}>Anterior</Link>
            </Button>
          )}
          <span aria-current="page" className="text-sm text-muted-foreground tabular-nums">Página {page}</span>
          {hasNext && (
            <Button asChild size="sm" variant="outline">
              <Link href={pageHref(page + 1)} prefetch={false}>Siguiente</Link>
            </Button>
          )}
        </nav>
      )}
    </section>
  );
}
