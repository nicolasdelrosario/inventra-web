import type { Table } from "@tanstack/react-table";

import {
  MOVEMENT_REASON_LABEL,
  MOVEMENT_TYPE_LABEL,
  type MovementReason,
  type MovementType,
} from "@/core/constants";
import { centsToSoles } from "@/lib/money";

export const EXPORT_ROW_LIMIT = 1000;

const exportColumns = {
  categories: ["name", "description", "parentName", "tagIds", "isActive", "createdAt"],
  products: [
    "name", "sku", "categoryId", "unitOfMeasureId", "costPriceCents", "salePriceCents",
    "hasVariants", "hasLots", "tagIds", "isActive", "createdAt",
  ],
  suppliers: ["name", "contact", "ruc", "email", "phone", "address", "isActive", "createdAt"],
  warehouses: ["name", "department", "province", "district", "responsibleUserId", "isActive", "createdAt"],
  stocks: [
    "productId", "productSku", "variantName", "warehouseId", "quantity", "reservedQuantity",
    "available", "updatedAt",
  ],
  lots: [
    "lotNumber", "productId", "variantLabel", "warehouseId", "initialQuantity", "currentQuantity",
    "manufactureDate", "expirationDate", "createdAt",
  ],
  movements: [
    "type", "reason", "referenceNumber", "warehouseOriginId", "warehouseDestinationId",
    "responsibleUserId", "createdAt",
  ],
  kardex: [
    "createdAt", "movementReferenceNumber", "sequence", "type", "reason", "productId", "warehouseId", "lotNumber",
    "entryQuantity", "exitQuantity", "balanceQuantity", "unitCostCents", "totalCostCents",
  ],
  members: ["name", "email", "isActive", "role", "joinedAt", "createdAt"],
  tags: ["name", "color", "isActive", "createdAt"],
  units: ["name", "symbol", "isActive", "createdAt"],
  options: ["name", "values", "createdAt"],
  variants: ["name", "sku", "optionValues", "costPriceCents", "salePriceCents", "isActive", "createdAt"],
  productSuppliers: ["supplierName", "supplierSku", "leadTimeDays", "lastPriceCents", "createdAt"],
  movementItems: ["productId", "variantName", "lotId", "quantity", "unitCostCents", "createdAt"],
};

export type ExportResource = keyof typeof exportColumns;

export function exportSearchParams(
  query: string
): Record<string, string | string[]> {
  const result: Record<string, string | string[]> = Object.create(null);
  for (const [key, value] of new URLSearchParams(query)) {
    const existing = result[key];
    result[key] =
      existing === undefined
        ? value
        : Array.isArray(existing)
          ? [...existing, value]
          : [existing, value];
  }
  return result;
}

export function limitExportRows<T>(rows: T[]) {
  return {
    rows: rows.slice(0, EXPORT_ROW_LIMIT),
    truncated: rows.length > EXPORT_ROW_LIMIT,
    limit: EXPORT_ROW_LIMIT,
  };
}

export function getExportRows<T>(
  pageRows: T[],
  selectedRows: T[],
  onlySelected: boolean
) {
  return onlySelected ? selectedRows : pageRows;
}

export function getExportValue(
  resource: ExportResource,
  row: Record<string, unknown>,
  field: string
) {
  if (
    (resource === "movements" || resource === "warehouses") &&
    field === "responsibleUserId"
  ) {
    return row.responsibleUserName
      ? `${row.responsibleUserName} ${row.responsibleUserLastName ?? ""}`.trim()
      : null;
  }
  if ((resource === "movements" || resource === "kardex") && field === "type") {
    return MOVEMENT_TYPE_LABEL[row.type as MovementType] ?? row.type;
  }
  if (
    (resource === "movements" || resource === "kardex") &&
    field === "reason"
  ) {
    return MOVEMENT_REASON_LABEL[row.reason as MovementReason] ?? row.reason;
  }
  const related: Record<string, Record<string, string>> = {
    products: {
      categoryId: "categoryName",
      unitOfMeasureId: "unitOfMeasureName",
      tagIds: "tags",
    },
    categories: { tagIds: "tags" },
    stocks: { productId: "productName", warehouseId: "warehouseName" },
    lots: { productId: "productName", warehouseId: "warehouseName" },
    kardex: { productId: "productName", warehouseId: "warehouseName" },
    movements: {
      warehouseOriginId: "warehouseOriginName",
      warehouseDestinationId: "warehouseDestinationName",
    },
    movementItems: { productId: "productName", lotId: "lotNumber" },
  };
  const sourceField = related[resource]?.[field];
  if (sourceField) return row[sourceField];
  if (
    (resource === "products" || resource === "variants") &&
    (field === "costPriceCents" || field === "salePriceCents")
  )
    return centsToSoles(Number(row[field]));
  if (resource === "members" && field === "name")
    return `${row.name} ${row.paternalLastName} ${row.maternalLastName}`;
  return Object.hasOwn(row, field) ? row[field] : undefined;
}

function formatCSVList(values: unknown[]) {
  return values
    .map((item) =>
      item && typeof item === "object" && ("value" in item || "name" in item)
        ? String("value" in item ? item.value : item.name)
        : String(item)
    )
    .join(", ");
}

export function projectExportRow(
  resource: ExportResource,
  row: Record<string, unknown>
) {
  return Object.fromEntries(
    exportColumns[resource].map((field) => {
      const value = getExportValue(resource, row, field);
      return [field, Array.isArray(value) ? formatCSVList(value) : value];
    })
  );
}

export function escapeCSVCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let text =
    value instanceof Date
      ? value.toISOString()
      : Array.isArray(value)
        ? formatCSVList(value)
        : typeof value === "object"
          ? JSON.stringify(value)
          : String(value);
  if (
    (typeof value === "string" || Array.isArray(value)) &&
    /^[\s]*[=+\-@\t\r\n]/.test(text)
  ) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

export function buildCSV(headers: string[], rows: unknown[][]): string {
  return [headers, ...rows]
    .map((row) => row.map(escapeCSVCell).join(","))
    .join("\n");
}

export function exportTableToCSV<TData>(
  table: Table<TData>,
  opts: {
    filename?: string;
    excludeColumns?: (keyof TData | "select" | "actions")[];
    onlySelected?: boolean;
  } = {}
): void {
  const {
    filename = "table",
    excludeColumns = [],
    onlySelected = false,
  } = opts;

  const excludeSet = new Set<string>(excludeColumns as string[]);

  const headers = table
    .getAllLeafColumns()
    .map((column) => column.id)
    .filter((id) => !excludeSet.has(id));

  const rows = getExportRows(
    table.getRowModel().rows,
    table.getFilteredSelectedRowModel().rows,
    onlySelected
  ).map((row) => headers.map((header) => row.getValue(header)));
  const scope = onlySelected
    ? "seleccion"
    : `pagina-${table.getState().pagination.pageIndex + 1}`;
  downloadCSV(`${filename}-${scope}`, headers, rows);
}

export function downloadCSV(filename: string, headers: string[], rows: unknown[][]) {
  const csvContent = buildCSV(headers, rows);
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `${filename}.csv`);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
