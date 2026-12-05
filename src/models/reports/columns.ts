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
  sku: "SKU de producto",
  variant: "Variante",
  variantSku: "SKU de variante",
  lotNumber: "Lote",
  quantity: "Cantidad",
  reservedQuantity: "Reservado",
  available: "Transferible",
  category: "Categoría",
  productId: "Identificador del producto",
  minStock: "Mínimo global",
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
  stock: [...warehouseColumns, "reservedQuantity", "available", "variantSku"],
  warehouse: [...warehouseColumns, "variantSku"],
  category: ["category", "product", "sku", "variant", "quantity", "variantSku"],
  "low-stock": ["productId", "product", "sku", "minStock", "quantity"],
  movements: [
    "date", "type", "reason", "reference", "product", "sku", "variant", "warehouse",
    "direction", "quantity", "origin", "destination", "variantSku", "lotNumber",
  ],
} as const satisfies Record<ReportFilters["report"], readonly (keyof typeof reportColumnLabels)[]>;
