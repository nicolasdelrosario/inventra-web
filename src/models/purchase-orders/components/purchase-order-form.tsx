"use client";

import { useRouter } from "next/navigation";
import { type ComponentProps, type FormEvent, useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Routes } from "@/core/routes";
import { centsToSoles } from "@/lib/money";
import { purchaseOrderCostInSolesSchema } from "@/models/purchase-order-items/schemas";
import { PurchaseOrderActions } from "@/models/purchase-orders/components/purchase-order-actions";
import { PurchaseOrderDraftConflict } from "@/models/purchase-orders/components/purchase-order-draft-conflict";
import { PurchaseOrderVariantPicker } from "@/models/purchase-orders/components/purchase-order-variant-picker";
import { PurchaseOrderCreationUnconfirmedError, PurchaseOrderDraftConflictError } from "@/models/purchase-orders/errors";
import type {
  PurchaseOrderFormOptions,
  PurchaseOrderFormValues,
} from "@/models/purchase-orders/forms";
import { purchaseOrdersHref } from "@/models/purchase-orders/links";
import {
  useCreatePurchaseOrder,
  useUpdatePurchaseOrder,
} from "@/models/purchase-orders/queries";
import type { PurchaseOrdersSearchParams, RetryablePurchaseOrder } from "@/models/purchase-orders/schemas";
import { InactiveWarehouseDestinationError, inactiveWarehouseDestinationMessage } from "@/models/warehouses/destination-conflict";

type Props = {
  options: PurchaseOrderFormOptions;
  listSearch: PurchaseOrdersSearchParams;
  draftActions?: ComponentProps<typeof PurchaseOrderActions>;
  order?: Omit<PurchaseOrderFormValues, "items"> & {
    id: string;
    updatedAt: string;
    supplierName?: string;
    warehouseName?: string;
    items: (PurchaseOrderFormValues["items"][number] & {
      productName: string;
      variantName: string | null;
      variantSku: string | null;
      catalogActive: boolean;
    })[];
  };
};

type LineDraft = {
  id: number;
  productId: string;
  variantId: string;
  variantLabel?: string;
  quantity: string;
  cost: string;
};

const emptyLine: Omit<LineDraft, "id"> = {
  productId: "",
  variantId: "",
  quantity: "1",
  cost: "",
};

function loadDraftLines(order: Props["order"]): LineDraft[] {
  return order?.items.map((item, id) => ({
    id,
    productId: item.productId,
    variantId: item.variantId,
    variantLabel: item.variantId
      ? [item.productName, item.variantName, item.variantSku].filter(Boolean).join(" · ")
      : undefined,
    quantity: String(item.orderedQuantity),
    cost: centsToSoles(item.unitCostCents).toFixed(2),
  })) ?? [{ ...emptyLine, id: 0 }];
}

function lineValuesChanged(lines: LineDraft[], saved: PurchaseOrderFormValues["items"]) {
  if (lines.length !== saved.length) return true;
  const savedValues = saved.map(({ productId, variantId, orderedQuantity, unitCostCents }) =>
    `${productId}:${variantId}:${orderedQuantity}:${unitCostCents}`
  ).sort();
  const draftValues = lines.map(({ productId, variantId, quantity, cost }) => {
    const cents = purchaseOrderCostInSolesSchema.safeParse(cost).data;
    return `${productId}:${variantId}:${Number(quantity)}:${cents}`;
  }).sort();
  return draftValues.some((value, index) => value !== savedValues[index]);
}

export function PurchaseOrderForm({ options, order, listSearch, draftActions }: Props) {
  const formId = useId();
  const editorTitle = useRef<HTMLHeadingElement>(null);
  const warehouseInput = useRef<HTMLSelectElement>(null);
  const submitting = useRef(false);
  const nextLineId = useRef(order?.items.length ?? 1);
  const [supplierId, setSupplierId] = useState(order?.supplierId ?? "");
  const [warehouseId, setWarehouseId] = useState(order?.warehouseId ?? "");
  const savedDate = order?.expectedDate?.toISOString().slice(0, 10) ?? "";
  const [expectedDate, setExpectedDate] = useState(savedDate);
  const [notes, setNotes] = useState(order?.notes ?? "");
  const [expectedUpdatedAt, setExpectedUpdatedAt] = useState(order?.updatedAt ?? "");
  const [draftConflict, setDraftConflict] = useState(false);
  const [pendingCreation, setPendingCreation] = useState<RetryablePurchaseOrder>();
  const [error, setError] = useState<string | null>(null);
  const [rejectedWarehouseId, setRejectedWarehouseId] = useState<string>();
  const [issue, setIssue] = useState<{ id: string; message: string }>();
  const [items, setItems] = useState(() => loadDraftLines(order));
  const [draftTransitionPending, setDraftTransitionPending] = useState(false);
  const [isRefreshingDraft, startDraftRefresh] = useTransition();
  const createOrder = useCreatePurchaseOrder();
  const updateOrder = useUpdatePurchaseOrder();
  const router = useRouter();
  const isPending = createOrder.isPending || createOrder.isSuccess || updateOrder.isPending || isRefreshingDraft;
  const fieldsLocked = isPending || draftTransitionPending || Boolean(pendingCreation);
  const revisionChanged = Boolean(order && order.updatedAt !== expectedUpdatedAt);
  const hasConflict = draftConflict || (revisionChanged && !isPending);
  const hasEdits = Boolean(order && (
    supplierId !== order.supplierId || warehouseId !== order.warehouseId ||
    expectedDate !== savedDate || notes !== (order.notes ?? "") || lineValuesChanged(items, order.items)
  ));
  const inactiveVariantIds = new Set(order?.items
    .filter(({ catalogActive }) => !catalogActive)
    .map(({ variantId }) => variantId));
  const activeSupplierId = options.suppliers.some(({ id }) => id === supplierId) ? supplierId : "";
  const invalidSupplier = Boolean(supplierId && !activeSupplierId);
  const supplierHelp = !options.suppliers.length
    ? "Activa un proveedor para poder guardar la orden."
    : invalidSupplier
      ? "Selecciona un proveedor activo para guardar la orden."
      : null;
  const supplierFieldId = `${formId}-supplier`;
  const unlistedWarehouse =
    order?.warehouseId &&
    !options.warehouses.some(({ id }) => id === order.warehouseId);
  const activeWarehouseId = options.warehouses.some(({ id }) => id === warehouseId) ? warehouseId : "";
  const rejectedWarehouse = warehouseId === rejectedWarehouseId;
  const invalidWarehouse = rejectedWarehouse || Boolean(warehouseId && !activeWarehouseId);
  const warehouseHelp = invalidWarehouse
    ? rejectedWarehouse || (warehouseId === order?.warehouseId && order.warehouseName)
      ? inactiveWarehouseDestinationMessage
      : "El almacén destino ya no está disponible. Elige un almacén activo."
    : !options.warehouses.length ? "Activa un almacén para poder guardar la orden." : null;
  const warehouseFieldId = `${formId}-warehouse`;

  function addItem() {
    const id = nextLineId.current++;
    setItems((current) => [...current, { ...emptyLine, id }]);
  }

  function updateItem(id: number, changes: Partial<LineDraft>) {
    setItems((current) =>
      current.map((line) => (line.id === id ? { ...line, ...changes } : line))
    );
    setIssue(undefined);
  }

  function inputId(id: number, field: "variant" | "quantity" | "cost") {
    return `${formId}-${id}-${field}`;
  }

  function discardEdits() {
    if (!order || fieldsLocked || hasConflict) return;
    const savedLines = loadDraftLines(order);
    setItems(savedLines);
    nextLineId.current = savedLines.length;
    setSupplierId(order.supplierId);
    setWarehouseId(order.warehouseId);
    setExpectedDate(savedDate);
    setNotes(order.notes ?? "");
    setError(null);
    setIssue(undefined);
    setRejectedWarehouseId(undefined);
    editorTitle.current?.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending || draftTransitionPending || hasConflict) return;
    if (pendingCreation) {
      await save(pendingCreation);
      return;
    }
    if (!activeSupplierId || !activeWarehouseId || !items.length) return;
    setError(null);
    setRejectedWarehouseId(undefined);
    setIssue(undefined);
    const reportIssue = (id: string, message: string) => {
      setIssue({ id, message });
      event.currentTarget.ownerDocument.getElementById(id)?.focus();
    };
    const lines: PurchaseOrderFormValues["items"] = [];
    for (const item of items) {
      if (!item.variantId) {
        reportIssue(
          inputId(item.id, "variant"),
          "Selecciona una variante para la partida."
        );
        return;
      }
      const result = purchaseOrderCostInSolesSchema.safeParse(item.cost);
      if (!result.success) {
        reportIssue(inputId(item.id, "cost"), result.error.issues[0]!.message);
        return;
      }
      lines.push({
        productId: item.productId,
        variantId: item.variantId,
        orderedQuantity: Number(item.quantity),
        unitCostCents: result.data,
      });
    }
    const data: PurchaseOrderFormValues = {
      supplierId: activeSupplierId,
      warehouseId: activeWarehouseId,
      expectedDate: expectedDate ? new Date(expectedDate) : null,
      notes: notes || null,
      items: lines,
    };
    await save(data);
  }

  async function save(data: PurchaseOrderFormValues) {
    if (submitting.current) return;
    submitting.current = true;
    setError(null);
    try {
      if (order) {
        const saved = await updateOrder.mutateAsync({
          id: order.id,
          data: { ...data, expectedUpdatedAt },
        });
        setExpectedUpdatedAt(new Date(saved.updatedAt).toISOString());
        startDraftRefresh(() => router.refresh());
      } else {
        const request = pendingCreation ?? { ...data, idempotencyKey: crypto.randomUUID() };
        setPendingCreation(request);
        const created = await createOrder.mutateAsync(request);
        router.push(purchaseOrdersHref(listSearch, `${Routes.purchaseOrders.path}/${created.id}`));
      }
      toast.success(order ? "Orden actualizada" : "Orden creada");
    } catch (error) {
      if (error instanceof PurchaseOrderCreationUnconfirmedError) {
        setError(error.message);
        return;
      }
      setPendingCreation(undefined);
      if (error instanceof PurchaseOrderDraftConflictError) {
        setDraftConflict(true);
        return;
      }
      if (error instanceof InactiveWarehouseDestinationError) {
        setRejectedWarehouseId(data.warehouseId);
        warehouseInput.current?.focus();
        router.refresh();
        return;
      }
      setError(
        error instanceof Error ? error.message : "No se pudo guardar la orden"
      );
      router.refresh();
    } finally {
      submitting.current = false;
    }
  }

  const editor = (
    <form
      method="post"
      onSubmit={submit}
      className="grid min-w-0 grid-cols-1 gap-4 rounded-lg border p-4"
    >
      {order && <h2 ref={editorTitle} tabIndex={-1} className="scroll-mt-24 font-semibold">Editar borrador</h2>}
      <div className="grid gap-1 text-sm">
        <label htmlFor={supplierFieldId}>Proveedor</label>
        <select
          id={supplierFieldId}
          required
          value={supplierId === order?.supplierId ? supplierId : activeSupplierId}
          disabled={fieldsLocked}
          aria-invalid={invalidSupplier || undefined}
          aria-describedby={supplierHelp ? `${supplierFieldId}-help` : undefined}
          onChange={(event) => setSupplierId(event.target.value)}
          className="h-9 min-w-0 rounded-md border bg-background px-2"
        >
          <option value="" disabled>
            Selecciona un proveedor activo
          </option>
          {order && supplierId === order.supplierId && invalidSupplier && (
            <option value={order.supplierId} disabled>
              {order.supplierName ? `${order.supplierName} · Inactivo` : "Proveedor no disponible"}
            </option>
          )}
          {options.suppliers.map((supplier) => (
            <option key={supplier.id} value={supplier.id}>
              {supplier.name}
            </option>
          ))}
        </select>
        {supplierHelp && (
          <span
            id={`${supplierFieldId}-help`}
            className={invalidSupplier ? "text-destructive" : "text-muted-foreground"}
          >
            {supplierHelp}
          </span>
        )}
      </div>
      <div className="grid gap-1 text-sm">
        <label htmlFor={warehouseFieldId}>Almacén</label>
        <select
          id={warehouseFieldId}
          ref={warehouseInput}
          required
          value={warehouseId === order?.warehouseId ? warehouseId : activeWarehouseId}
          disabled={fieldsLocked}
          aria-invalid={invalidWarehouse || undefined}
          aria-describedby={warehouseHelp ? `${warehouseFieldId}-help` : undefined}
          onChange={(event) => {
            setWarehouseId(event.target.value);
            setRejectedWarehouseId(undefined);
          }}
          className="h-9 min-w-0 rounded-md border bg-background px-2"
        >
          <option value="" disabled>
            Selecciona un almacén activo
          </option>
          {unlistedWarehouse && (
            <option value={order.warehouseId} disabled>
              {order.warehouseName ? `${order.warehouseName} · Inactivo` : "Almacén no disponible"}
            </option>
          )}
          {options.warehouses.map((warehouse) => (
            <option key={warehouse.id} value={warehouse.id}>
              {warehouse.name}
            </option>
          ))}
        </select>
        {warehouseHelp && (
          <p id={`${warehouseFieldId}-help`} role={rejectedWarehouse ? "alert" : undefined} className={invalidWarehouse ? "text-destructive" : "text-muted-foreground"}>
            {warehouseHelp}
          </p>
        )}
      </div>
      <label className="grid gap-1 text-sm">
        Fecha esperada
        <input
          type="date"
          value={expectedDate}
          disabled={fieldsLocked}
          onChange={(event) => setExpectedDate(event.target.value)}
          className="h-9 rounded-md border bg-background px-2"
        />
      </label>
      <div className="grid gap-3">
        <h3 className="text-sm font-medium">Partidas</h3>
        {items.map((item, index) => {
          const variantId = inputId(item.id, "variant");
          const quantityId = inputId(item.id, "quantity");
          const costId = inputId(item.id, "cost");
          const variantError = issue?.id === variantId
            ? issue.message
            : item.variantId && inactiveVariantIds.has(item.variantId)
              ? "La referencia está inactiva. Elige una variante activa."
              : undefined;
          const costInvalid = issue?.id === costId;
          return (
            <div
              key={item.id}
              role="group"
              aria-label={`Partida ${index + 1}`}
              className="grid min-w-0 grid-cols-1 gap-3 rounded-md border p-3 sm:grid-cols-[minmax(0,1fr)_6rem_10rem_auto]"
            >
              <Field className="min-w-0" data-invalid={Boolean(variantError)}>
                <FieldLabel htmlFor={variantId}>Variante</FieldLabel>
                <PurchaseOrderVariantPicker
                  id={variantId}
                  value={item.variantId}
                  selectedLabel={item.variantLabel}
                  disabled={fieldsLocked}
                  errorId={variantError ? `${variantId}-error` : undefined}
                  onSelect={(variant) =>
                    updateItem(item.id, {
                      productId: variant.productId,
                      variantId: variant.id,
                      variantLabel: `${variant.productName} · ${variant.name} · ${variant.sku}`,
                      cost: centsToSoles(variant.costPriceCents).toFixed(2),
                    })
                  }
                />
                {variantError && (
                  <FieldError id={`${variantId}-error`}>
                    {variantError}
                  </FieldError>
                )}
              </Field>
              <Field>
                <FieldLabel htmlFor={quantityId}>Cantidad</FieldLabel>
                <Input
                  id={quantityId}
                  type="number"
                  min="1"
                  max="2147483647"
                  step="1"
                  required
                  disabled={fieldsLocked}
                  value={item.quantity}
                  onChange={(event) =>
                    updateItem(item.id, { quantity: event.target.value })
                  }
                  className="h-9"
                />
              </Field>
              <Field data-invalid={costInvalid}>
                <FieldLabel htmlFor={costId}>Costo unitario (S/)</FieldLabel>
                <Input
                  id={costId}
                  inputMode="decimal"
                  aria-required="true"
                  aria-invalid={costInvalid || undefined}
                  aria-describedby={costInvalid ? `${costId}-error` : undefined}
                  disabled={fieldsLocked}
                  value={item.cost}
                  onChange={(event) =>
                    updateItem(item.id, { cost: event.target.value })
                  }
                  className="h-9"
                />
                {costInvalid && (
                  <FieldError id={`${costId}-error`}>
                    {issue.message}
                  </FieldError>
                )}
              </Field>
              {items.length > 1 && (
                <Button
                  type="button"
                  variant="outline"
                  aria-label={`Quitar partida ${index + 1}`}
                  disabled={fieldsLocked}
                  className="justify-self-start sm:mt-6"
                  onClick={() => {
                    setItems((current) =>
                      current.filter((line) => line.id !== item.id)
                    );
                    setIssue(undefined);
                  }}
                >
                  Quitar
                </Button>
              )}
            </div>
          );
        })}
        <Button
          type="button"
          variant="outline"
          onClick={addItem}
          disabled={fieldsLocked}
        >
          Añadir partida
        </Button>
      </div>
      <label className="grid gap-1 text-sm">
        Notas
        <textarea
          value={notes}
          disabled={fieldsLocked}
          onChange={(event) => setNotes(event.target.value)}
          className="min-h-20 rounded-md border bg-background p-2"
        />
      </label>
      <FieldError id={`${formId}-save-error`} className="text-sm">{error}</FieldError>
      {hasConflict && order && (
        <PurchaseOrderDraftConflict
          href={purchaseOrdersHref(listSearch, `${Routes.purchaseOrders.path}/${order.id}`)}
          hasLocalEdits={hasEdits}
        />
      )}
      {hasEdits && !hasConflict && !isPending && (
        <p role="status" className="text-sm text-muted-foreground">
          {draftActions?.canSend || draftActions?.canCancel
            ? "Guarda o descarta los cambios antes de cambiar el estado del borrador."
            : "Tienes cambios sin guardar."}
        </p>
      )}
      <Button
        type="submit"
        disabled={
          hasConflict || draftTransitionPending ||
          (!pendingCreation && (!activeSupplierId || !activeWarehouseId || !items.length))
        }
        aria-disabled={isPending || undefined}
        aria-describedby={error ? `${formId}-save-error` : undefined}
        className="aria-disabled:opacity-50"
      >
        {isPending
          ? "Guardando…"
          : pendingCreation
            ? "Reintentar guardado"
            : order
            ? "Guardar borrador"
            : "Crear borrador"}
      </Button>
      {hasEdits && !hasConflict && (
        <Button type="button" variant="outline" disabled={fieldsLocked} onClick={discardEdits}>
          Descartar cambios
        </Button>
      )}
    </form>
  );

  return (
    <>
      {editor}
      {draftActions && (
        <PurchaseOrderActions
          {...draftActions}
          draftActionsBlocked={hasEdits || isPending || hasConflict}
          onDraftTransitionPending={setDraftTransitionPending}
        />
      )}
    </>
  );
}
