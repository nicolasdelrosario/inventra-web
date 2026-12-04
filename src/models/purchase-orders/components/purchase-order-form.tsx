"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Routes } from "@/core/routes";
import type {
  PurchaseOrderFormOptions,
  PurchaseOrderFormValues,
} from "@/models/purchase-orders/forms";
import {
  useCreatePurchaseOrder,
  useUpdatePurchaseOrder,
} from "@/models/purchase-orders/queries";

type Props = {
  options: PurchaseOrderFormOptions;
  order?: PurchaseOrderFormValues & { id: string };
};

export function PurchaseOrderForm({ options, order }: Props) {
  const firstVariant = options.variants[0];
  const [supplierId, setSupplierId] = useState(
    order?.supplierId ?? options.suppliers[0]?.id ?? ""
  );
  const [warehouseId, setWarehouseId] = useState(
    order?.warehouseId ?? options.warehouses[0]?.id ?? ""
  );
  const [expectedDate, setExpectedDate] = useState(
    order?.expectedDate?.toISOString().slice(0, 10) ?? ""
  );
  const [notes, setNotes] = useState(order?.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState(
    order?.items ??
      (firstVariant
        ? [
            {
              productId: firstVariant.productId,
              variantId: firstVariant.id,
              orderedQuantity: 1,
              unitCostCents: firstVariant.costPriceCents,
            },
          ]
        : [])
  );
  const createOrder = useCreatePurchaseOrder();
  const updateOrder = useUpdatePurchaseOrder();
  const router = useRouter();
  const isPending = createOrder.isPending || updateOrder.isPending;
  const activeSupplierId = options.suppliers.some((supplier) => supplier.id === supplierId)
    ? supplierId
    : "";
  const supplierHelp = !options.suppliers.length
    ? "Activa un proveedor para poder guardar la orden."
    : order && !activeSupplierId
      ? "El proveedor asignado está inactivo. Selecciona un proveedor activo."
      : null;

  function addItem() {
    if (!firstVariant) return;
    setItems((current) => [
      ...current,
      {
        productId: firstVariant.productId,
        variantId: firstVariant.id,
        orderedQuantity: 1,
        unitCostCents: firstVariant.costPriceCents,
      },
    ]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const data: PurchaseOrderFormValues = {
      supplierId: activeSupplierId,
      warehouseId,
      expectedDate: expectedDate ? new Date(expectedDate) : null,
      notes: notes || null,
      items,
    };
    try {
      if (order) {
        await updateOrder.mutateAsync({ id: order.id, data });
        router.refresh();
      } else {
        const created = await createOrder.mutateAsync(data);
        router.push(`${Routes.purchaseOrders.path}/${created.id}`);
      }
      toast.success(order ? "Orden actualizada" : "Orden creada");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "No se pudo guardar la orden"
      );
      router.refresh();
    }
  }

  return (
    <form
      method="post"
      onSubmit={submit}
      className="grid min-w-0 grid-cols-1 gap-4 rounded-lg border p-4"
    >
      {order && <h2 className="font-semibold">Editar borrador</h2>}
      <div className="grid gap-1 text-sm">
        <label htmlFor="purchase-order-supplier">Proveedor</label>
        <select
          id="purchase-order-supplier"
          required
          value={activeSupplierId}
          aria-describedby={supplierHelp ? "purchase-order-supplier-help" : undefined}
          onChange={(event) => setSupplierId(event.target.value)}
          className="h-9 min-w-0 rounded-md border bg-background px-2"
        >
          <option value="" disabled>Selecciona un proveedor activo</option>
          {options.suppliers.map((supplier) => (
            <option key={supplier.id} value={supplier.id}>
              {supplier.name}
            </option>
          ))}
        </select>
        {supplierHelp && (
          <span id="purchase-order-supplier-help" className="text-sm text-muted-foreground">{supplierHelp}</span>
        )}
      </div>
      <label className="grid gap-1 text-sm">
        Almacén
        <select
          required
          value={warehouseId}
          onChange={(event) => setWarehouseId(event.target.value)}
          className="h-9 min-w-0 rounded-md border bg-background px-2"
        >
          {options.warehouses.map((warehouse) => (
            <option key={warehouse.id} value={warehouse.id}>
              {warehouse.name}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        Fecha esperada
        <input
          type="date"
          value={expectedDate}
          onChange={(event) => setExpectedDate(event.target.value)}
          className="h-9 rounded-md border bg-background px-2"
        />
      </label>
      <div className="grid gap-3">
        <h3 className="text-sm font-medium">Partidas</h3>
        {items.map((item, index) => (
          <div
            key={index}
            className="grid gap-2 rounded-md border p-3 sm:grid-cols-[minmax(0,1fr)_7rem_9rem_auto]"
          >
            <select
              aria-label="Variante"
              required
              value={item.variantId}
              onChange={(event) => {
                const variant = options.variants.find(
                  (option) => option.id === event.target.value
                );
                if (!variant) return;
                setItems((current) =>
                  current.map((line, lineIndex) =>
                    lineIndex === index
                      ? {
                          ...line,
                          productId: variant.productId,
                          variantId: variant.id,
                          unitCostCents: variant.costPriceCents,
                        }
                      : line
                  )
                );
              }}
              className="h-9 min-w-0 rounded-md border bg-background px-2"
            >
              {options.variants.map((variant) => (
                <option key={variant.id} value={variant.id}>
                  {variant.productName} · {variant.name} ({variant.sku})
                </option>
              ))}
            </select>
            <input
              aria-label="Cantidad"
              type="number"
              min="1"
              step="1"
              required
              value={item.orderedQuantity}
              onChange={(event) =>
                setItems((current) =>
                  current.map((line, lineIndex) =>
                    lineIndex === index
                      ? { ...line, orderedQuantity: Number(event.target.value) }
                      : line
                  )
                )
              }
              className="h-9 rounded-md border bg-background px-2"
            />
            <input
              aria-label="Costo unitario en céntimos"
              type="number"
              min="0"
              step="1"
              required
              value={item.unitCostCents}
              onChange={(event) =>
                setItems((current) =>
                  current.map((line, lineIndex) =>
                    lineIndex === index
                      ? { ...line, unitCostCents: Number(event.target.value) }
                      : line
                  )
                )
              }
              className="h-9 rounded-md border bg-background px-2"
            />
            {items.length > 1 && (
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setItems((current) =>
                    current.filter((_, lineIndex) => lineIndex !== index)
                  )
                }
              >
                Quitar
              </Button>
            )}
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          onClick={addItem}
          disabled={!options.variants.length}
        >
          Añadir partida
        </Button>
      </div>
      <label className="grid gap-1 text-sm">
        Notas
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          className="min-h-20 rounded-md border bg-background p-2"
        />
      </label>
      <FieldError className="text-sm">{error}</FieldError>
      <Button
        type="submit"
        disabled={
          isPending ||
          !activeSupplierId ||
          !options.warehouses.length ||
          !items.length
        }
      >
        {isPending
          ? "Guardando…"
          : order
            ? "Guardar borrador"
            : "Crear borrador"}
      </Button>
    </form>
  );
}
