import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { UserRole } from "@/core/constants";
import { Permission } from "@/lib/rbac/permissions";
import { hasAnyPermission, hasPermission } from "@/lib/rbac/roles";
import { getProductOptionsTableColumns } from "@/models/product-options/components/product-options-table-columns";
import { getProductSuppliersTableColumns } from "@/models/product-suppliers/components/product-suppliers-table-columns";
import { getProductVariantsTableColumns } from "@/models/product-variants/components/product-variants-table-columns";

const listings = {
  products: [
    Permission.CREATE_PRODUCT,
    Permission.UPDATE_PRODUCT,
    Permission.DELETE_PRODUCT,
  ],
  categories: [
    Permission.CREATE_CATEGORY,
    Permission.UPDATE_CATEGORY,
    Permission.DELETE_CATEGORY,
  ],
  units: [
    Permission.CREATE_UNIT,
    Permission.UPDATE_UNIT,
    Permission.DELETE_UNIT,
  ],
  warehouses: [
    Permission.CREATE_WAREHOUSE,
    Permission.UPDATE_WAREHOUSE,
    Permission.DELETE_WAREHOUSE,
  ],
  suppliers: [
    Permission.CREATE_SUPPLIER,
    Permission.UPDATE_SUPPLIER,
    Permission.DELETE_SUPPLIER,
  ],
} as const;

test("listing actions follow admin, viewer and partial warehouse permissions", () => {
  for (const permissions of Object.values(listings)) {
    for (const permission of permissions) {
      assert.equal(hasPermission(UserRole.ADMIN, permission), true);
      assert.equal(hasPermission(UserRole.VIEWER, permission), false);
    }
  }

  assert.equal(
    hasPermission(UserRole.MANAGER, Permission.CREATE_WAREHOUSE),
    false
  );
  assert.equal(
    hasPermission(UserRole.MANAGER, Permission.UPDATE_WAREHOUSE),
    true
  );
  assert.equal(
    hasPermission(UserRole.MANAGER, Permission.DELETE_WAREHOUSE),
    false
  );
  assert.equal(
    hasAnyPermission(UserRole.MANAGER, [
      Permission.UPDATE_WAREHOUSE,
      Permission.DELETE_WAREHOUSE,
    ]),
    true
  );
});

test("product detail tables keep selection available when row writes are disallowed", () => {
  for (const role of [UserRole.VIEWER, UserRole.CLERK, UserRole.MANAGER]) {
    const setRowAction = () => {};
    const canUpdateProduct = hasPermission(role, Permission.UPDATE_PRODUCT);
    const variantPermissions = {
      setRowAction,
      canUpdate: hasPermission(role, Permission.UPDATE_VARIANT),
      canDelete: hasPermission(role, Permission.DELETE_VARIANT),
    };
    const tables = [
      getProductSuppliersTableColumns({
        setRowAction,
        canUpdate: canUpdateProduct,
        canDelete: canUpdateProduct,
      }),
      getProductOptionsTableColumns(variantPermissions),
      getProductVariantsTableColumns(variantPermissions),
    ];

    for (const columns of tables) {
      assert.ok(columns.some(({ id }) => id === "select"));
      assert.equal(columns.some(({ id }) => id === "actions"), role === UserRole.MANAGER);
    }
  }
});

test("linked suppliers open the associated record for a read-only product viewer", () => {
  const columns = getProductSuppliersTableColumns({
    setRowAction: () => {},
    canUpdate: false,
    canDelete: false,
  });
  const cell = columns.find(({ id }) => id === "supplierName")?.cell;
  assert.ok(typeof cell === "function");

  const supplierId = "20b80daa-f7ac-4af9-82c1-b6577ac19603";
  const render = (supplierName: string | null) => renderToStaticMarkup(
    cell({ row: { original: { supplierId, supplierName } } } as never)
  );
  assert.match(render("Proveedor compartido"), new RegExp(`href="/dashboard/proveedores/${supplierId}"`));
  assert.equal(render(null), "—");
});

test("a single write permission is sufficient to show a row menu", () => {
  const setRowAction = () => {};
  const editable = getProductVariantsTableColumns({ canUpdate: true, canDelete: false, setRowAction });
  const removable = getProductOptionsTableColumns({ canUpdate: false, canDelete: true, setRowAction });
  assert.ok(editable.some(({ id }) => id === "actions"));
  assert.ok(removable.some(({ id }) => id === "actions"));
});

test("each listing gates toolbar, row and selection writes while retaining export", () => {
  const productPage = readFileSync(
    "src/app/(protected)/dashboard/inventario/productos/page.tsx",
    "utf8"
  );
  assert.match(
    productPage,
    /canCreate=\{hasPermission\(session\.role, Permission\.CREATE_PRODUCT\)\}/
  );
  assert.match(
    productPage,
    /const canUpdate = hasPermission\(session\.role, Permission\.UPDATE_PRODUCT\)/
  );
  assert.match(productPage, /includeCustomFieldValues: canUpdate/);
  assert.match(productPage, /canUpdate=\{canUpdate\}/);
  assert.match(
    productPage,
    /canDelete=\{hasPermission\(session\.role, Permission\.DELETE_PRODUCT\)\}/
  );

  const productColumns = readFileSync(
    "src/models/products/components/products-table-columns.tsx",
    "utf8"
  );
  assert.match(
    productColumns,
    /\{canUpdate && <DropdownMenuItem[\s\S]*?Editar/
  );
  assert.match(
    productColumns,
    /\{canDelete && <DropdownMenuItem[\s\S]*?Eliminar/
  );
  assert.match(productColumns, /canUpdate: boolean/);
  assert.match(productColumns, /canDelete: boolean/);
  assert.match(productColumns, /Ver detalles/);
  assert.match(productColumns, /<DropdownMenuTrigger/);

  const productToolbar = readFileSync(
    "src/models/products/components/products-table-toolbar-actions.tsx",
    "utf8"
  );
  assert.match(productToolbar, /\{canCreate && <CreateProductSheet \/>\}/);
  assert.doesNotMatch(productToolbar, /DeleteProductsDialog/);
  assert.match(productToolbar, /TableExportActions/);

  const productActionBar = readFileSync(
    "src/models/products/components/products-table-action-bar.tsx",
    "utf8"
  );
  assert.match(productActionBar, /<DataTableSelectionActions/);
  assert.match(productActionBar, /canDelete && \(\s*<DeleteProductsDialog/);

  const expected = {
    categories: [
      Permission.CREATE_CATEGORY,
      Permission.UPDATE_CATEGORY,
      Permission.DELETE_CATEGORY,
    ],
    "units-of-measure": [
      Permission.CREATE_UNIT,
      Permission.UPDATE_UNIT,
      Permission.DELETE_UNIT,
    ],
    warehouses: [
      Permission.CREATE_WAREHOUSE,
      Permission.UPDATE_WAREHOUSE,
      Permission.DELETE_WAREHOUSE,
    ],
    suppliers: [
      Permission.CREATE_SUPPLIER,
      Permission.UPDATE_SUPPLIER,
      Permission.DELETE_SUPPLIER,
    ],
  } as const;

  for (const [module, permissions] of Object.entries(expected)) {
    const base = `src/models/${module}/components/${module}-table`;
    const contents = [
      `${base}-toolbar-actions.tsx`,
      `${base}-action-bar.tsx`,
      `${base}-columns.tsx`,
      `${base}.tsx`,
    ]
      .map((file) => readFileSync(file, "utf8"))
      .join("\n");

    assert.match(contents, /TableExportActions/);
    for (const permission of permissions) {
      assert.ok(contents.includes(`Permission.${permission.toUpperCase()}`));
    }

    const [, updatePermission, deletePermission] = permissions;
    const toolbar = readFileSync(`${base}-toolbar-actions.tsx`, "utf8");
    assert.doesNotMatch(toolbar, /Delete\w+Dialog/);
    const actionBar = readFileSync(`${base}-action-bar.tsx`, "utf8");
    assert.match(
      actionBar,
      new RegExp(`<IfAllowed permission=\\{Permission\\.${deletePermission.toUpperCase()}\\}>\\s*<Delete\\w+Dialog`)
    );
    const columns = readFileSync(`${base}-columns.tsx`, "utf8");
    assert.match(
      columns,
      new RegExp(
        `<IfAllowed\\s+anyOf=\\{\\[Permission\\.${updatePermission.toUpperCase()},\\s*Permission\\.${deletePermission.toUpperCase()}\\]\\}\\s*>\\s*<DropdownMenu(?=[\\s>])`
      )
    );
  }
});
