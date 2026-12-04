import { node } from "@elysiajs/node";
import { Elysia } from "elysia";

import { accountController } from "@/models/account/mvc/controller";
import { attachmentsController } from "@/models/attachments/mvc/controller";
import { authController } from "@/models/auth/mvc/controller";
import { categoriesController } from "@/models/categories/mvc/controller";
import { companiesController } from "@/models/companies/mvc/controller";
import { customFieldsController } from "@/models/custom-fields/mvc/controller";
import { demoController } from "@/models/demo/mvc/controller";
import { inventoryAlertsController } from "@/models/inventory-alerts/mvc/controller";
import { invitationsController } from "@/models/invitations/mvc/controller";
import { kardexDiagnosticsController } from "@/models/kardex/mvc/controller";
import { lotsController } from "@/models/lots/mvc/controller";
import { membershipsController } from "@/models/memberships/mvc/controller";
import { movementsController } from "@/models/movements/mvc/controller";
import { productOptionsController } from "@/models/product-options/mvc/controller";
import { productSuppliersController } from "@/models/product-suppliers/mvc/controller";
import { productVariantsController } from "@/models/product-variants/mvc/controller";
import { productsController } from "@/models/products/mvc/controller";
import { purchaseOrdersController } from "@/models/purchase-orders/mvc/controller";
import { stocksController } from "@/models/stocks/mvc/controller";
import { suppliersController } from "@/models/suppliers/mvc/controller";
import { tagsController } from "@/models/tags/mvc/controller";
import { unitsOfMeasureController } from "@/models/units-of-measure/mvc/controller";
import { warehousesController } from "@/models/warehouses/mvc/controller";
import { authPlugin } from "@/server/plugins/auth";
import { openapiPlugin } from "@/server/plugins/openapi";

const app = new Elysia({
  adapter: node(),
  normalize: true,
  prefix: "/api/v1",
})
  .use(openapiPlugin)
  .use(authPlugin)
  .use(authController)
  .use(demoController)
  .use(accountController)
  .use(attachmentsController)
  .use(companiesController)
  .use(customFieldsController)
  .use(membershipsController)
  .use(invitationsController)
  .use(categoriesController)
  .use(unitsOfMeasureController)
  .use(suppliersController)
  .use(tagsController)
  .use(productsController)
  .use(warehousesController)
  .use(productSuppliersController)
  .use(productOptionsController)
  .use(productVariantsController)
  .use(stocksController)
  .use(lotsController)
  .use(movementsController)
  .use(kardexDiagnosticsController)
  .use(purchaseOrdersController)
  .use(inventoryAlertsController);

export type App = typeof app;

export const GET = app.fetch;
export const POST = app.fetch;
export const PATCH = app.fetch;
export const DELETE = app.fetch;
