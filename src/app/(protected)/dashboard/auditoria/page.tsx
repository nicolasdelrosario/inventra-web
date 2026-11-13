import { Shell } from "@/components/shell";
import { UserRole } from "@/core/constants";
import { verifySession } from "@/lib/dal";
import {
  AUDIT_PAGE_SIZE,
  getAuditEvents,
  parseAuditCursor,
} from "@/models/audit/queries";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AuditPage({ searchParams }: Props) {
  const session = await verifySession();
  const canReadAudit = [UserRole.ADMIN, UserRole.SUPER_ADMIN].includes(session.role);
  const params = await searchParams;
  const cursorParam = params.cursor;
  const invalidCursor = cursorParam !== undefined && (Array.isArray(cursorParam) || !parseAuditCursor(cursorParam));
  const cursor = Array.isArray(cursorParam) ? undefined : cursorParam;
  const direction = params.direction === "previous" ? "previous" : "next";
  const rows = invalidCursor || !canReadAudit
    ? null
    : await getAuditEvents(session.role, session.companyId, cursor, direction);

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <div className="mx-auto grid w-full max-w-6xl min-w-0 gap-6">
        <header className="border-b pb-7">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Auditoría de cambios</h1>
          <p className="text-muted-foreground">Hasta {AUDIT_PAGE_SIZE} eventos por página.</p>
        </header>
        {invalidCursor ? (
          <p role="alert">El cursor de paginación de auditoría no es válido. Vuelve a iniciar la navegación.</p>
        ) : !canReadAudit ? (
          <p role="alert">Solo administradores pueden consultar la auditoría.</p>
        ) : rows!.rows.length === 0 ? (
          <p>No hay eventos de auditoría.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead><tr>{["Fecha", "Actor", "Acción", "Entidad", "ID", "Antes", "Después"].map((label) => <th className="border-b p-2" key={label}>{label}</th>)}</tr></thead>
              <tbody>{rows!.rows.map((event) => <tr key={event.id}>
                <td className="border-b p-2">{event.createdAt.toLocaleString()}</td>
                <td className="border-b p-2">{event.actorType === "system" ? "Sistema" : event.actorId}</td>
                <td className="border-b p-2">{event.action}</td>
                <td className="border-b p-2">{event.entityType}</td>
                <td className="border-b p-2">{event.entityId}</td>
                <td className="border-b p-2"><pre>{event.beforeData ? JSON.stringify(event.beforeData) : "—"}</pre></td>
                <td className="border-b p-2"><pre>{event.afterData ? JSON.stringify(event.afterData) : "—"}</pre></td>
              </tr>)}</tbody>
            </table>
          </div>
        )}
        <nav aria-label="Paginación de auditoría" className="flex flex-wrap gap-3">
          {rows?.hasPrevious && rows.firstCursor && <a className="rounded border px-3 py-2" href={`?cursor=${encodeURIComponent(rows.firstCursor)}&direction=previous`}>Anterior</a>}
          {rows?.hasNext && rows.lastCursor && <a className="rounded border px-3 py-2" href={`?cursor=${encodeURIComponent(rows.lastCursor)}`}>Siguiente</a>}
        </nav>
      </div>
    </Shell>
  );
}
