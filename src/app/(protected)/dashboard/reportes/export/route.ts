import { NextRequest, NextResponse } from "next/server";

import { getSession } from "@/lib/dal";
import { buildCSV } from "@/lib/export";
import { Permission } from "@/lib/rbac/permissions";
import { hasPermission } from "@/lib/rbac/roles";
import {
  getReportRows,
  hasAvailableReportReferences,
} from "@/models/reports/queries";
import { parseReportFilters } from "@/models/reports/schemas";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session?.companyId)
    return NextResponse.json({ message: "No autenticado" }, { status: 401 });
  if (
    !session.role ||
    !hasPermission(session.role, Permission.VIEW_REPORTS) ||
    !hasPermission(session.role, Permission.EXPORT_REPORTS)
  )
    return NextResponse.json({ message: "No autorizado" }, { status: 403 });

  const parsed = parseReportFilters(request.nextUrl.searchParams);
  if (!parsed.success)
    return NextResponse.json({ message: "Filtros inválidos" }, { status: 400 });

  if (!(await hasAvailableReportReferences(session.companyId, parsed.data)))
    return NextResponse.json(
      { message: "El producto o almacén seleccionado no está disponible" },
      { status: 400 }
    );

  const { rows, truncated, limit } = await getReportRows(
    session.companyId,
    parsed.data
  );
  const records = rows as Record<string, unknown>[];
  const headers = records.length ? Object.keys(records[0]!) : [];
  const csv = buildCSV(
    headers,
    records.map((row) => headers.map((key) => row[key]))
  );
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${parsed.data.report}${truncated ? `-truncado-a-${limit}` : ""}.csv"`,
      "X-Export-Truncated": String(truncated),
      "X-Export-Limit": String(limit),
    },
  });
}
