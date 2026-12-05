import assert from "node:assert/strict";
import test from "node:test";

import { getCategoriesTableColumns } from "@/models/categories/components/categories-table-columns";
import { getKardexTableColumns } from "@/models/kardex/components/kardex-table-columns";
import { getLotsTableColumns } from "@/models/lots/components/lots-table-columns";
import { getMembersTableColumns } from "@/models/memberships/components/members-table-columns";
import { getMovementItemsTableColumns } from "@/models/movement-items/components/movement-items-table-columns";
import { getMovementsTableColumns } from "@/models/movements/components/movements-table-columns";
import { getProductOptionsTableColumns } from "@/models/product-options/components/product-options-table-columns";
import { getProductSuppliersTableColumns } from "@/models/product-suppliers/components/product-suppliers-table-columns";
import { getProductVariantsTableColumns } from "@/models/product-variants/components/product-variants-table-columns";
import { getProductsTableColumns } from "@/models/products/components/products-table-columns";
import { getStockTableColumns } from "@/models/stocks/components/stock-table-columns";
import { getSuppliersTableColumns } from "@/models/suppliers/components/suppliers-table-columns";
import { getTagsTableColumns } from "@/models/tags/components/tags-table-columns";
import { getUnitsOfMeasureTableColumns } from "@/models/units-of-measure/components/units-of-measure-table-columns";
import { getWarehousesTableColumns } from "@/models/warehouses/components/warehouses-table-columns";

import {
  escapeCSVCell,
  type ExportResource,
  exportSearchParams,
  getExportRows,
  getExportValue,
  limitExportRows,
  projectExportRow,
} from "../src/lib/export";

test("export query retains repeated URL parameters like the listing", () => {
  const params = exportSearchParams("name=one&name=two&tagIds=a%2Cb");
  assert.deepEqual({ ...params }, { name: ["one", "two"], tagIds: "a,b" });
});

test("page and selected export scopes use only provided visible rows", () => {
  const visiblePage = [{ id: "page-1" }, { id: "page-2" }];
  const selectedVisible = [{ id: "page-2" }];

  assert.deepEqual(
    getExportRows(visiblePage, selectedVisible, false),
    visiblePage
  );
  assert.deepEqual(
    getExportRows(visiblePage, selectedVisible, true),
    selectedVisible
  );
});

test("export limit retains up to 1000 rows and marks truncation beyond it", () => {
  const complete = limitExportRows(Array.from({ length: 1000 }, (_, i) => i));
  assert.equal(complete.rows.length, 1000);
  assert.equal(complete.truncated, false);
  assert.equal(complete.limit, 1000);

  const truncated = limitExportRows(Array.from({ length: 1001 }, (_, i) => i));
  assert.equal(truncated.rows.length, 1000);
  assert.equal(truncated.truncated, true);
  assert.equal(truncated.rows[999], 999);
});

test("nested list values export as readable CSV text", () => {
  assert.equal(
    escapeCSVCell([{ value: "Rojo" }, { value: "Azul" }]),
    '"Rojo, Azul"'
  );
});

test("all-results export projects the data columns of each listing", () => {
  const setRowAction = () => {};
  const editable = { setRowAction, canUpdate: true, canDelete: true };
  const listings = {
    categories: getCategoriesTableColumns({ tags: [], setRowAction }),
    products: getProductsTableColumns({ ...editable, tags: [], categories: [], unitsOfMeasure: [] }),
    suppliers: getSuppliersTableColumns({ setRowAction }),
    warehouses: getWarehousesTableColumns({ members: [], setRowAction }),
    stocks: getStockTableColumns({
      products: [], warehouses: [], setRowAction, canAdjust: true, canReadLots: true, canTransfer: true,
    }),
    lots: getLotsTableColumns({ ...editable, canReadKardex: true, products: [], warehouses: [] }),
    movements: getMovementsTableColumns({ members: [], warehouses: [], setRowAction }),
    kardex: getKardexTableColumns({ products: [], warehouses: [], canReadMovement: true }),
    members: getMembersTableColumns({ setRowAction }),
    tags: getTagsTableColumns({ setRowAction }),
    units: getUnitsOfMeasureTableColumns({ setRowAction }),
    options: getProductOptionsTableColumns(editable),
    variants: getProductVariantsTableColumns(editable),
    productSuppliers: getProductSuppliersTableColumns(editable),
    movementItems: getMovementItemsTableColumns({ products: [], lots: [] }, true),
  } satisfies Record<ExportResource, unknown>;

  for (const resource of Object.keys(listings) as ExportResource[]) {
    const columns = listings[resource]
      .map((column) => column.id ?? ("accessorKey" in column ? column.accessorKey : undefined))
      .filter((field) => field !== "select" && field !== "actions");
    assert.deepEqual(Object.keys(projectExportRow(resource, {})), columns, resource);
  }
});

test("all-results export sends relation text and omits internal row properties", () => {
  const product = projectExportRow("products", {
    companyId: "internal-company",
    categoryId: "internal-category",
    categoryName: "Panadería",
    costPriceCents: 125,
    tags: [
      { id: "tag-1", name: "Fresco", color: "green" },
      { id: "tag-2", name: "Local", color: "blue" },
    ],
    customFieldValues: [{ value: "Extra" }],
  });
  assert.equal(product.categoryId, "Panadería");
  assert.equal(product.costPriceCents, 1.25);
  assert.equal(product.tagIds, "Fresco, Local");
  assert.equal(Object.hasOwn(product, "companyId"), false);
  assert.equal(Object.hasOwn(product, "customFieldValues"), false);

  const option = projectExportRow("options", {
    values: [{ id: "value-1", value: "Rojo" }, { id: "value-2", value: "Azul" }],
  });
  assert.equal(option.values, "Rojo, Azul");
  const variant = projectExportRow("variants", {
    optionValues: [{ optionId: "option-1", value: "Rojo" }],
  });
  assert.equal(variant.optionValues, "Rojo");
});

test("lot exports distinguish variant SKUs without exposing variant IDs", () => {
  const lot = projectExportRow("lots", {
    lotNumber: "L-01",
    variantId: "internal-variant-id",
    variantLabel: "Azul (BOT-750-A)",
  });
  assert.equal(lot.variantLabel, "Azul (BOT-750-A)");
  assert.equal("variantId" in lot, false);
});

test("Kardex export identifies the variant and preserves exact amounts", () => {
  const entry = projectExportRow("kardex", {
    variantId: "internal-variant",
    variantSku: "BOT-750-A",
    productName: "Botella reutilizable",
    warehouseName: "Central",
    totalCostCents: "9007199254740997",
    sequence: 3,
  });
  assert.equal(entry.variantSku, "BOT-750-A");
  assert.equal(entry.productId, "Botella reutilizable");
  assert.equal(entry.warehouseId, "Central");
  assert.equal(entry.totalCostCents, "9007199254740997");
  assert.equal(entry.sequence, 3);
  assert.equal("variantId" in entry, false);
});

test("all-results export matches computed table column values", () => {
  assert.equal(
    getExportValue("products", { costPriceCents: 125 }, "costPriceCents"),
    1.25
  );
  assert.equal(
    getExportValue("stocks", { quantity: 8, reservedQuantity: 3, available: 2 }, "available"),
    2
  );
  assert.equal(
    getExportValue(
      "members",
      { name: "Ada", paternalLastName: "Lovelace", maternalLastName: "Byron" },
      "name"
    ),
    "Ada Lovelace Byron"
  );
  assert.equal(
    getExportValue(
      "products",
      { categoryId: "uuid", categoryName: "Comida" },
      "categoryId"
    ),
    "Comida"
  );
  assert.equal(
    getExportValue(
      "stocks",
      { productId: "uuid", productName: "Pan" },
      "productId"
    ),
    "Pan"
  );
  assert.deepEqual(
    getExportValue("products", { tags: [{ name: "Fresco" }] }, "tagIds"),
    [{ name: "Fresco" }]
  );
  assert.equal(escapeCSVCell([{ name: "Fresco" }]), '"Fresco"');
  assert.equal(
    getExportValue(
      "lots",
      { warehouseId: "uuid", warehouseName: "Central" },
      "warehouseId"
    ),
    "Central"
  );
  assert.equal(
    getExportValue(
      "movements",
      { warehouseOriginId: "uuid", warehouseOriginName: "Norte" },
      "warehouseOriginId"
    ),
    "Norte"
  );
  assert.equal(
    getExportValue(
      "movementItems",
      { lotId: "uuid", lotNumber: "L-01" },
      "lotId"
    ),
    "L-01"
  );
  assert.equal(
    getExportValue(
      "movements",
      { responsibleUserName: "Ana", responsibleUserLastName: "Ríos" },
      "responsibleUserId"
    ),
    "Ana Ríos"
  );
  assert.equal(getExportValue("kardex", { type: "entry" }, "type"), "Entrada");
  assert.equal(
    getExportValue("movements", { reason: "purchase" }, "reason"),
    "Compra"
  );
});
