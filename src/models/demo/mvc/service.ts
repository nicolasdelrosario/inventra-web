import { createHmac, randomBytes, randomUUID } from "node:crypto";

import bcrypt from "bcryptjs";
import { and, asc, eq, gt, lte, sql } from "drizzle-orm";

import {
  MovementReason,
  MovementType,
  TagEntityType,
  UserRole,
} from "@/core/constants";
import { RateLimitError, ServiceError } from "@/core/errors";
import { env } from "@/env.mjs";
import { lockInventoryAlertReconciliation } from "@/models/inventory-alerts/mvc/service";
import { MovementsService } from "@/models/movements/mvc/service";
import { PurchaseOrdersService } from "@/models/purchase-orders/mvc/service";
import { db } from "@/server/db";
import {
  attachmentObjectCleanupQueue,
  attachments,
  auditEvents,
  categories,
  companies,
  demoCreationRateEvents,
  demoSpaces,
  inventoryAlertReads,
  inventoryAlerts,
  kardex,
  lots,
  membershipInvitations,
  memberships,
  movementItems,
  movements,
  productCustomFieldDefinitions,
  productCustomFieldValues,
  productOptions,
  productOptionValues,
  products,
  productSuppliers,
  productVariants,
  purchaseOrderItems,
  purchaseOrderReceiptItems,
  purchaseOrderReceipts,
  purchaseOrders,
  stock,
  suppliers,
  taggings,
  tags,
  unitsOfMeasure,
  users,
  variantValues,
  warehouses,
} from "@/server/db/schema";

const DEMO_TTL_MS = 2 * 60 * 60 * 1000;
const DEMO_RATE_WINDOW_MS = 60 * 60 * 1000;
const DEMO_CREATION_LIMIT = 3;

function hashIp(ip: string) {
  return createHmac("sha256", env.JWT_SECRET).update(ip).digest("hex");
}

export abstract class DemoService {
  static async cleanupExpired() {
    return db.transaction(async (tx) => {
      const now = new Date();
      const expired = await tx
        .select({ companyId: demoSpaces.companyId })
        .from(demoSpaces)
        .where(lte(demoSpaces.expiresAt, now))
        .orderBy(asc(demoSpaces.expiresAt))
        .limit(50)
        .for("update", { skipLocked: true });

      for (const { companyId } of expired) {
        await lockInventoryAlertReconciliation(tx, companyId);
        const demoUserIds = await tx
          .select({ userId: memberships.userId })
          .from(memberships)
          .where(eq(memberships.companyId, companyId));
        const objectRows = await tx
          .select({
            bucketName: attachments.bucketName,
            objectKey: attachments.objectKey,
          })
          .from(attachments)
          .where(eq(attachments.companyId, companyId));
        if (objectRows.length)
          await tx
            .insert(attachmentObjectCleanupQueue)
            .values(objectRows)
            .onConflictDoNothing();

        await tx
          .delete(attachments)
          .where(eq(attachments.companyId, companyId));
        await tx
          .delete(auditEvents)
          .where(eq(auditEvents.companyId, companyId));
        await tx
          .delete(inventoryAlertReads)
          .where(eq(inventoryAlertReads.companyId, companyId));
        await tx
          .delete(inventoryAlerts)
          .where(eq(inventoryAlerts.companyId, companyId));
        await tx
          .delete(purchaseOrderReceiptItems)
          .where(eq(purchaseOrderReceiptItems.companyId, companyId));
        await tx
          .delete(purchaseOrderReceipts)
          .where(eq(purchaseOrderReceipts.companyId, companyId));
        await tx.delete(kardex).where(eq(kardex.companyId, companyId));
        await tx
          .delete(movementItems)
          .where(eq(movementItems.companyId, companyId));
        await tx
          .delete(purchaseOrderItems)
          .where(eq(purchaseOrderItems.companyId, companyId));
        await tx
          .delete(purchaseOrders)
          .where(eq(purchaseOrders.companyId, companyId));
        await tx.delete(movements).where(eq(movements.companyId, companyId));
        await tx.delete(stock).where(eq(stock.companyId, companyId));
        await tx.delete(lots).where(eq(lots.companyId, companyId));
        await tx
          .delete(productSuppliers)
          .where(eq(productSuppliers.companyId, companyId));
        await tx
          .delete(variantValues)
          .where(eq(variantValues.companyId, companyId));
        await tx
          .delete(productOptionValues)
          .where(eq(productOptionValues.companyId, companyId));
        await tx
          .delete(productOptions)
          .where(eq(productOptions.companyId, companyId));
        await tx
          .delete(productCustomFieldValues)
          .where(eq(productCustomFieldValues.companyId, companyId));
        await tx
          .delete(productCustomFieldDefinitions)
          .where(eq(productCustomFieldDefinitions.companyId, companyId));
        await tx.delete(taggings).where(eq(taggings.companyId, companyId));
        await tx
          .delete(productVariants)
          .where(eq(productVariants.companyId, companyId));
        await tx.delete(products).where(eq(products.companyId, companyId));
        await tx
          .delete(membershipInvitations)
          .where(eq(membershipInvitations.companyId, companyId));
        await tx
          .delete(memberships)
          .where(eq(memberships.companyId, companyId));
        await tx.delete(categories).where(eq(categories.companyId, companyId));
        await tx
          .delete(unitsOfMeasure)
          .where(eq(unitsOfMeasure.companyId, companyId));
        await tx.delete(tags).where(eq(tags.companyId, companyId));
        await tx.delete(suppliers).where(eq(suppliers.companyId, companyId));
        await tx.delete(warehouses).where(eq(warehouses.companyId, companyId));
        await tx.delete(companies).where(eq(companies.id, companyId));
        for (const { userId } of demoUserIds) {
          const [remainingMembership] = await tx
            .select({ userId: memberships.userId })
            .from(memberships)
            .where(eq(memberships.userId, userId))
            .limit(1);
          if (!remainingMembership)
            await tx.delete(users).where(eq(users.id, userId));
        }
      }

      await tx
        .delete(demoCreationRateEvents)
        .where(
          lte(
            demoCreationRateEvents.createdAt,
            new Date(now.getTime() - DEMO_RATE_WINDOW_MS)
          )
        );

      return { deleted: expired.length };
    });
  }

  static async create(ip: string | null) {
    if (!ip)
      throw new ServiceError("La demo no está disponible en este momento");

    await this.cleanupExpired();
    const ipHash = hashIp(ip);
    return db.transaction(async (tx) => {
      await tx.execute(
        sql`SELECT pg_advisory_xact_lock(hashtext(${`demo-create:${ipHash}`}))`
      );
      const now = new Date();
      const cutoff = new Date(now.getTime() - DEMO_RATE_WINDOW_MS);
      const events = await tx
        .select({ createdAt: demoCreationRateEvents.createdAt })
        .from(demoCreationRateEvents)
        .where(
          and(
            eq(demoCreationRateEvents.ipHash, ipHash),
            gt(demoCreationRateEvents.createdAt, cutoff)
          )
        )
        .orderBy(asc(demoCreationRateEvents.createdAt))
        .limit(DEMO_CREATION_LIMIT);
      const oldestEvent = events[0];
      if (oldestEvent && events.length === DEMO_CREATION_LIMIT) {
        const waitMs = oldestEvent.createdAt.getTime() - cutoff.getTime();
        throw new RateLimitError(Math.ceil(waitMs / 1000));
      }

      const expiresAt = new Date(now.getTime() + DEMO_TTL_MS);
      const [company] = await tx
        .insert(companies)
        .values({
          name: "Inventra Demo",
          country: "PE",
          industry: "Demostración",
          description: "Espacio temporal con información ficticia.",
        })
        .returning({ id: companies.id });
      if (!company) throw new ServiceError("No se pudo crear la demo");

      const [user] = await tx
        .insert(users)
        .values({
          name: "Visitante",
          paternalLastName: "Demo",
          maternalLastName: "Inventra",
          email: `demo-${randomUUID()}@demo.inventra.invalid`,
          password: await bcrypt.hash(
            randomBytes(32).toString("base64url"),
            12
          ),
        })
        .returning({ id: users.id, email: users.email, name: users.name });
      if (!user) throw new ServiceError("No se pudo crear la sesión demo");

      await tx.insert(memberships).values({
        userId: user.id,
        companyId: company.id,
        role: UserRole.ADMIN,
        isActive: true,
      });
      await tx.insert(demoSpaces).values({ companyId: company.id, expiresAt });

      const ids = await seedDemoData(tx, company.id, user.id);
      await tx
        .insert(demoCreationRateEvents)
        .values({ ipHash, createdAt: now });
      return {
        ...user,
        companyId: company.id,
        role: UserRole.ADMIN,
        expiresAt,
        ids,
      };
    });
  }
}

async function seedDemoData(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  companyId: string,
  userId: string
) {
  const [category] = await tx
    .insert(categories)
    .values({ companyId, name: "Bebidas", description: "Bebidas y cafetería" })
    .returning({ id: categories.id });
  const [unit] = await tx
    .insert(unitsOfMeasure)
    .values({ companyId, name: "Unidad", symbol: "und" })
    .returning({ id: unitsOfMeasure.id });
  const [tag] = await tx
    .insert(tags)
    .values({ companyId, name: "Popular", color: "#2563eb" })
    .returning({ id: tags.id });
  const [supplier] = await tx
    .insert(suppliers)
    .values({
      companyId,
      name: "Proveedor Andino",
      email: "ventas@example.invalid",
    })
    .returning({ id: suppliers.id });
  const [field] = await tx
    .insert(productCustomFieldDefinitions)
    .values({ companyId, name: "Origen", fieldType: "text" })
    .returning({ id: productCustomFieldDefinitions.id });
  const [warehouse, secondWarehouse] = await tx
    .insert(warehouses)
    .values([
      {
        companyId,
        name: "Almacén Central",
        country: "PE",
        responsibleUserId: userId,
      },
      {
        companyId,
        name: "Tienda Miraflores",
        country: "PE",
        responsibleUserId: userId,
      },
    ])
    .returning({ id: warehouses.id });
  if (
    !category ||
    !unit ||
    !tag ||
    !supplier ||
    !field ||
    !warehouse ||
    !secondWarehouse
  )
    throw new ServiceError("No se pudieron cargar los catálogos demo");

  const [coffee, bottle] = await tx
    .insert(products)
    .values([
      {
        companyId,
        name: "Café Andino 500 g",
        sku: "DEMO-CAF-500",
        description: "Café de altura, origen ficticio.",
        categoryId: category.id,
        unitOfMeasureId: unit.id,
        hasVariants: false,
        hasLots: true,
        minStock: 10,
        maxStock: 100,
        costPriceCents: 1250,
        salePriceCents: 1900,
      },
      {
        companyId,
        name: "Botella reutilizable",
        sku: "DEMO-BOT-750",
        description: "Producto demo para ajustes y stock bajo.",
        categoryId: category.id,
        unitOfMeasureId: unit.id,
        hasVariants: true,
        hasLots: false,
        minStock: 8,
        maxStock: 60,
        costPriceCents: 800,
        salePriceCents: 1500,
      },
    ])
    .returning({ id: products.id });
  if (!coffee || !bottle)
    throw new ServiceError("No se pudieron crear productos demo");

  await tx.insert(taggings).values([
    {
      companyId,
      entityId: coffee.id,
      entityType: TagEntityType.PRODUCT,
      tagId: tag.id,
    },
    {
      companyId,
      entityId: bottle.id,
      entityType: TagEntityType.PRODUCT,
      tagId: tag.id,
    },
  ]);
  await tx.insert(productCustomFieldValues).values({
    companyId,
    productId: coffee.id,
    definitionId: field.id,
    fieldType: "text",
    textValue: "Valle ficticio de ejemplo",
  });

  const [colorOption] = await tx
    .insert(productOptions)
    .values({ companyId, productId: bottle.id, name: "Color" })
    .returning({ id: productOptions.id });
  if (!colorOption) throw new ServiceError("No se pudo crear la opción demo");
  const optionValues = await tx
    .insert(productOptionValues)
    .values([
      { companyId, optionId: colorOption.id, value: "Azul" },
      { companyId, optionId: colorOption.id, value: "Verde" },
    ])
    .returning({
      id: productOptionValues.id,
      value: productOptionValues.value,
    });

  const [coffeeVariant, bottleVariant, greenBottleVariant] = await tx
    .insert(productVariants)
    .values([
      {
        companyId,
        productId: coffee.id,
        sku: "DEMO-CAF-500-A",
        name: "Bolsa 500 g",
        costPriceCents: 1250,
        salePriceCents: 1900,
      },
      {
        companyId,
        productId: bottle.id,
        sku: "DEMO-BOT-750-A",
        name: "Azul",
        costPriceCents: 800,
        salePriceCents: 1500,
      },
      {
        companyId,
        productId: bottle.id,
        sku: "DEMO-BOT-750-V",
        name: "Verde",
        costPriceCents: 800,
        salePriceCents: 1500,
      },
    ])
    .returning({
      id: productVariants.id,
      productId: productVariants.productId,
    });
  if (
    !coffeeVariant ||
    !bottleVariant ||
    !greenBottleVariant ||
    optionValues.length !== 2
  )
    throw new ServiceError("No se pudieron crear variantes demo");
  await tx.insert(variantValues).values([
    {
      companyId,
      variantId: bottleVariant.id,
      optionValueId: optionValues.find(({ value }) => value === "Azul")!.id,
    },
    {
      companyId,
      variantId: greenBottleVariant.id,
      optionValueId: optionValues.find(({ value }) => value === "Verde")!.id,
    },
  ]);

  const dateSoon = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000);
  const [lot] = await tx
    .insert(lots)
    .values({
      companyId,
      productId: coffee.id,
      variantId: coffeeVariant.id,
      warehouseId: warehouse.id,
      lotNumber: "DEMO-CAF-LOTE-01",
      expirationDate: dateSoon,
      initialQuantity: 0,
      currentQuantity: 0,
    })
    .returning({ id: lots.id });
  if (!lot) throw new ServiceError("No se pudo crear el lote demo");

  await MovementsService.createInTransaction(
    tx,
    {
      type: MovementType.ENTRY,
      reason: MovementReason.PURCHASE,
      referenceNumber: "DEMO-ENT-001",
      warehouseDestinationId: warehouse.id,
      items: [
        {
          productId: coffee.id,
          variantId: coffeeVariant.id,
          lotId: lot.id,
          quantity: 24,
          unitCostCents: 12.5,
        },
      ],
    },
    companyId,
    userId
  );
  await MovementsService.createInTransaction(
    tx,
    {
      type: MovementType.EXIT,
      reason: MovementReason.SALE,
      referenceNumber: "DEMO-SAL-001",
      warehouseOriginId: warehouse.id,
      items: [
        {
          productId: coffee.id,
          variantId: coffeeVariant.id,
          lotId: lot.id,
          quantity: 4,
        },
      ],
    },
    companyId,
    userId
  );
  await MovementsService.createInTransaction(
    tx,
    {
      type: MovementType.TRANSFER,
      reason: MovementReason.MANUAL,
      referenceNumber: "DEMO-TRA-001",
      warehouseOriginId: warehouse.id,
      warehouseDestinationId: secondWarehouse.id,
      items: [
        {
          productId: coffee.id,
          variantId: coffeeVariant.id,
          lotId: lot.id,
          quantity: 3,
        },
      ],
    },
    companyId,
    userId
  );
  await MovementsService.createInTransaction(
    tx,
    {
      type: MovementType.ENTRY,
      reason: MovementReason.ADJUSTMENT,
      referenceNumber: "DEMO-AJU-001",
      warehouseDestinationId: warehouse.id,
      items: [
        {
          productId: bottle.id,
          variantId: bottleVariant.id,
          quantity: 2,
          unitCostCents: 8,
        },
      ],
    },
    companyId,
    userId
  );

  const partialOrder = await PurchaseOrdersService.createInTransaction(
    tx,
    {
      supplierId: supplier.id,
      warehouseId: warehouse.id,
      expectedDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      notes: "Recepción de ejemplo pendiente de completar.",
      items: [
        {
          productId: coffee.id,
          variantId: coffeeVariant.id,
          orderedQuantity: 6,
          unitCostCents: 1250,
        },
      ],
    },
    companyId,
    userId
  );
  await PurchaseOrdersService.sendInTransaction(
    tx, partialOrder.id, companyId, partialOrder.updatedAt.toISOString()
  );
  const [partialLine] = await tx
    .select({ id: purchaseOrderItems.id })
    .from(purchaseOrderItems)
    .where(eq(purchaseOrderItems.purchaseOrderId, partialOrder.id));
  if (!partialLine) throw new ServiceError("No se pudo crear la orden demo");
  await PurchaseOrdersService.receiveInTransaction(
    tx,
    partialOrder.id,
    {
      idempotencyKey: randomUUID(),
      items: [
        { purchaseOrderItemId: partialLine.id, quantity: 2, lotId: lot.id },
      ],
    },
    companyId,
    userId
  );

  const completeOrder = await PurchaseOrdersService.createInTransaction(
    tx,
    {
      supplierId: supplier.id,
      warehouseId: warehouse.id,
      expectedDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      notes: "Orden recibida por completo.",
      items: [
        {
          productId: coffee.id,
          variantId: coffeeVariant.id,
          orderedQuantity: 3,
          unitCostCents: 1250,
        },
      ],
    },
    companyId,
    userId
  );
  await PurchaseOrdersService.sendInTransaction(
    tx,
    completeOrder.id,
    companyId,
    completeOrder.updatedAt.toISOString()
  );
  const [completeLine] = await tx
    .select({ id: purchaseOrderItems.id })
    .from(purchaseOrderItems)
    .where(eq(purchaseOrderItems.purchaseOrderId, completeOrder.id));
  if (!completeLine) throw new ServiceError("No se pudo crear la orden demo");
  await PurchaseOrdersService.receiveInTransaction(
    tx,
    completeOrder.id,
    {
      idempotencyKey: randomUUID(),
      items: [
        { purchaseOrderItemId: completeLine.id, quantity: 3, lotId: lot.id },
      ],
    },
    companyId,
    userId
  );

  await PurchaseOrdersService.createInTransaction(
    tx,
    {
      supplierId: supplier.id,
      warehouseId: secondWarehouse.id,
      expectedDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      notes: "Orden en borrador para explorar estados.",
      items: [
        {
          productId: bottle.id,
          variantId: bottleVariant.id,
          orderedQuantity: 8,
          unitCostCents: 800,
        },
      ],
    },
    companyId,
    userId
  );

  return { companyId, supplierId: supplier.id, customFieldId: field.id };
}
