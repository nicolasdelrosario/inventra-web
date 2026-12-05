import type { ReportFilters } from "@/models/reports/schemas";

export const reportLabels = {
  stock: "Stock actual",
  movements: "Movimientos",
  warehouse: "Por almacén",
  category: "Por categoría",
  "low-stock": "Stock bajo",
} satisfies Record<ReportFilters["report"], string>;

export const reportColumnLabels = {
  warehouse: "Almacén",
  product: "Producto",
  sku: "SKU",
  variant: "Variante",
  quantity: "Cantidad",
  reservedQuantity: "Reservado",
  available: "Transferible",
  category: "Categoría",
  productId: "Identificador del producto",
  minStock: "Stock mínimo",
  date: "Fecha y hora (UTC)",
  type: "Tipo de movimiento",
  reason: "Motivo",
  reference: "Referencia",
  direction: "Entrada o salida",
  origin: "Almacén de origen",
  destination: "Almacén de destino",
};

const warehouseColumns = ["warehouse", "product", "sku", "variant", "quantity"] as const;

export const reportColumns = {
  stock: [...warehouseColumns, "reservedQuantity", "available"],
  warehouse: warehouseColumns,
  category: ["category", "product", "sku", "variant", "quantity"],
  "low-stock": ["productId", "product", "sku", "minStock", "quantity"],
  movements: [
    "date", "type", "reason", "reference", "product", "sku", "variant", "warehouse",
    "direction", "quantity", "origin", "destination",
  ],
} as const satisfies Record<ReportFilters["report"], readonly (keyof typeof reportColumnLabels)[]>;
