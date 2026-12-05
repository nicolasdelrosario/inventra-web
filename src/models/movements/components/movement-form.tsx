"use client";

import { useStore } from "@tanstack/react-form-nextjs";
import { Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  MOVEMENT_REASON_LABEL,
  MOVEMENT_TYPE_DEFAULT_REASON,
  MOVEMENT_TYPE_LABEL,
  MOVEMENT_TYPE_REASONS,
  MovementReason,
  MovementType,
} from "@/core/constants";
import { Routes } from "@/core/routes";
import { centsToSoles, formatSolesFromCents } from "@/lib/money";
import {
  inactiveMovementCatalogCode,
  matchesMovementCatalogSelection,
  type MovementCatalogConflictError,
  requiresActiveMovementCatalog,
} from "@/models/movements/catalog-conflict";
import { MovementLotField } from "@/models/movements/components/movement-lot-field";
import type { MovementForm } from "@/models/movements/forms";
import { getMovementItemAvailability } from "@/models/movements/item-availability";
import { type MovementReferenceConflictError, useMovementLotOptions } from "@/models/movements/queries";
import { useProductVariantsOptions } from "@/models/product-variants/queries";
import { CatalogPicker } from "@/models/products/components/catalog-picker";
import { useProductOptions } from "@/models/products/queries";
import { useStockBalance } from "@/models/stocks/queries";
import { WarehouseOptionsFeedback } from "@/models/warehouses/components/warehouse-options-feedback";
import { getWarehouseSelectionIssue, type WarehouseSelectionRejection } from "@/models/warehouses/movement-conflict";
import { useWarehouses } from "@/models/warehouses/queries";

type Props = {
  form: MovementForm;
  referenceError?: MovementReferenceConflictError;
  warehouseRejection?: WarehouseSelectionRejection;
  catalogError?: MovementCatalogConflictError;
  children: (blocked: boolean) => React.ReactNode;
};

type MovementItemProps = {
  form: MovementForm;
  index: number;
  type: MovementType;
  warehouseId: string;
  warehouseName?: string;
  catalogError?: MovementCatalogConflictError;
  showRemove: boolean;
  onRemove: () => void;
};

function MovementItem({
  form,
  index,
  type,
  warehouseId,
  warehouseName,
  catalogError,
  showRemove,
  onRemove,
}: MovementItemProps) {
  const entry = type === MovementType.ENTRY;
  const originId = entry ? undefined : warehouseId || undefined;
  const needsOrigin = !entry && !originId;
  const reason = useStore(form.store, (s) => s.values.reason);
  const includeInactive = entry && reason === MovementReason.ADJUSTMENT ? "true" : undefined;
  const productId = useStore(form.store, (s) => s.values.items[index]?.productId) ?? "";
  const variantId = useStore(form.store, (s) => s.values.items[index]?.variantId) ?? "";
  const lotId = useStore(form.store, (s) => s.values.items[index]?.lotId);
  const hasLocation = Boolean(productId && variantId && warehouseId);
  const stockBalance = useStockBalance({
    productId,
    variantId,
    warehouseId: entry ? "" : warehouseId,
  });
  const balanceStatus = React.useRef<HTMLParagraphElement>(null);
  const selectedProduct = useProductOptions({
    variables: { id: productId },
    enabled: Boolean(productId),
    staleTime: 0,
  });
  const product = selectedProduct.data?.[0];
  const unavailableProduct = selectedProduct.isSuccess &&
    (!product || (entry && !includeInactive && product.isActive === false));
  const productUnavailableMessage = entry ? "Elige un producto activo." : "Elige un producto disponible.";
  const productError = catalogError?.selection.field === "productId"
    ? catalogError.message
    : unavailableProduct ? productUnavailableMessage : undefined;
  const productHasLots = stockBalance.data?.hasLots ?? product?.hasLots;
  const hasLots = productHasLots === true;

  React.useEffect(() => {
    if (productHasLots === false && lotId) {
      form.setFieldValue(`items[${index}].lotId`, null);
    }
  }, [form, index, lotId, productHasLots]);

  const lotOptions = useMovementLotOptions({
    variables: { type, productId, variantId, warehouseId },
    enabled: hasLots && hasLocation,
    staleTime: 0,
  });
  const showAvailability = !entry && hasLocation;
  const available = useStore(form.store, (s) => {
    if (
      !showAvailability || !stockBalance.data || stockBalance.isFetching ||
      stockBalance.isError || (hasLots && (lotOptions.isFetching || lotOptions.isError))
    ) {
      return;
    }
    return getMovementItemAvailability(
      s.values.items, index, stockBalance.data, lotOptions.data ?? undefined
    );
  });

  const variantQuery = useProductVariantsOptions({
    variables: { id: productId, warehouseId: originId, selectedId: variantId || undefined, includeInactive },
    enabled: !!productId,
    ...(originId ? { staleTime: 0 } : {}),
  });
  const { data: variants, isPending: isLoadingVariants, isFetching: isFetchingVariants, isError: hasVariantLoadError } = variantQuery;
  const variant = variants?.find((variant) => variant.id === variantId);
  const rejectedVariantId = catalogError?.selection.field === "variantId" ? catalogError.selection.variantId : undefined;
  const variantOptions = variants?.filter(({ id, selectable }) => selectable !== false && id !== rejectedVariantId);
  const unavailableVariant = Boolean(rejectedVariantId) || variant?.selectable === false;
  const variantUnavailableMessage = originId
    ? "La variante elegida no tiene saldo en el almacén origen."
    : entry ? "Elige una variante activa." : "Selecciona el almacén origen para verificar esta variante.";
  const rejectedVariantMessage = variantOptions?.length === 0
    ? "Este producto no tiene otra variante disponible. Elige otro producto."
    : catalogError?.message;
  const catalogCostCents = productError || unavailableVariant ? 0 : (variant?.costPriceCents ?? 0);
  const lotPosition = entry && product && !productError && variant && !unavailableVariant && warehouseId && warehouseName
    ? {
      productId,
      variantId,
      warehouseId,
      productName: product.name,
      variantName: variant.name,
      warehouseName,
    }
    : undefined;

  return (
    <div className="flex flex-col gap-2 rounded-md border p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">Ítem {index + 1}</span>

        {showRemove && (
          <Button type="button" size="icon" variant="ghost" aria-label={`Quitar ítem ${index + 1}`} onClick={onRemove}>
            <Trash2 className="size-4" />
          </Button>
        )}
      </div>

      <form.Field name={`items[${index}].productId`}>
        {(field) => (
          <Field data-invalid={!field.state.meta.isValid || Boolean(productError)}>
            <FieldLabel htmlFor={field.name}>Producto</FieldLabel>

            <CatalogPicker
              id={field.name}
              label="Producto"
              selected={product}
              warehouseId={originId}
              includeInactive={includeInactive}
              matchVariantSku
              selectedVariantId={variantId}
              disabled={needsOrigin}
              placeholder={needsOrigin ? "Elige el almacén origen" : productError ? "Producto no disponible" : undefined}
              errorId={!field.state.meta.isValid || productError ? `${field.name}-error` : undefined}
              onSelect={(value, option) => {
                const matched = option.matchedVariant?.id;
                if (value === field.state.value && (!matched || matched === variantId)) return;
                if (value !== field.state.value) field.handleChange(value);
                form.setFieldValue(`items[${index}].variantId`, matched ?? "");
                form.setFieldValue(`items[${index}].lotId`, null);
                form.setFieldValue(`items[${index}].unitCostCents`, null);
              }}
            />
            {productId && selectedProduct.isFetching && (
              <p role="status" className="text-sm text-muted-foreground">Verificando producto…</p>
            )}
            {selectedProduct.isError && !selectedProduct.isFetching && (
              <p role="alert" className="text-sm text-destructive">
                No se pudo verificar el producto elegido.{" "}
                <button
                  type="button"
                  onClick={() => {
                    document.getElementById(field.name)?.focus();
                    void selectedProduct.refetch({ cancelRefetch: false });
                  }}
                  className="underline underline-offset-4"
                >
                  Reintentar
                </button>
              </p>
            )}

            <FieldError id={`${field.name}-error`} errors={field.state.meta.errors}>
              {productError}
            </FieldError>
          </Field>
        )}
      </form.Field>

      <form.Field name={`items[${index}].variantId`}>
        {(field) => (
          <Field data-invalid={!field.state.meta.isValid || unavailableVariant}>
            <FieldLabel htmlFor={field.name}>Variante</FieldLabel>

            <CatalogPicker
              id={field.name}
              label="Variante"
              selected={variant}
              variants={variantOptions}
              variantQuery={variantQuery}
              placeholder={rejectedVariantId ? "Variante no disponible" : undefined}
              disabled={needsOrigin || !productId || Boolean(productError) ||
                (!isLoadingVariants && !hasVariantLoadError && variantOptions?.length === 0)}
              errorId={field.state.meta.isValid && !unavailableVariant ? undefined : `${field.name}-error`}
              onSelect={(value) => {
                field.handleChange(value);
                form.setFieldValue(`items[${index}].lotId`, null);
                form.setFieldValue(`items[${index}].unitCostCents`, null);
              }}
            />

            {productId && (isLoadingVariants || (hasVariantLoadError && isFetchingVariants)) && (
              <p role="status" className="text-sm text-muted-foreground">
                Cargando variantes…
              </p>
            )}
            {productId && hasVariantLoadError && !isFetchingVariants && (
              <p role="alert" className="text-sm text-destructive">
                No se pudieron cargar las variantes. Abre el selector para reintentar.
              </p>
            )}
            {productId && !productError &&
              !isLoadingVariants &&
              !hasVariantLoadError &&
              variantOptions?.length === 0 && !unavailableVariant && (
                <div className="grid gap-1 text-sm text-muted-foreground">
                  <p role="status">{originId
                    ? "Este producto no tiene variantes con saldo en el almacén origen."
                    : includeInactive ? "Este producto no tiene variantes."
                      : "Este producto no tiene variantes activas."}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    {!originId && <Link
                      href={`${Routes.products.path}/${productId}#variantes`}
                      target="_blank"
                      rel="noopener"
                      prefetch={false}
                      aria-label="Abrir ficha del producto en otra pestaña"
                      className="underline underline-offset-4"
                    >
                      Abrir ficha del producto
                    </Link>}
                    <button
                      type="button"
                      className="underline underline-offset-4 disabled:no-underline"
                      disabled={isFetchingVariants}
                      onClick={() => void variantQuery.refetch({ cancelRefetch: false })}
                    >
                      {isFetchingVariants ? "Actualizando…" : "Actualizar variantes"}
                    </button>
                  </div>
                </div>
              )}

            <FieldError id={`${field.name}-error`} errors={field.state.meta.errors}>
              {rejectedVariantId ? rejectedVariantMessage : unavailableVariant ? variantUnavailableMessage : undefined}
            </FieldError>
          </Field>
        )}
      </form.Field>

      <MovementLotField
        entry={entry}
        form={form}
        hasLocation={hasLocation}
        hasLots={hasLots}
        index={index}
        lotPosition={lotPosition}
        options={lotOptions}
      />

      <form.Field name={`items[${index}].quantity`}>
        {(field) => {
          const exceeds = available !== undefined && field.state.value > available;
          const invalid = !field.state.meta.isValid;
          const balanceId = `${field.name}-balance`;
          const errorId = `${field.name}-error`;
          const descriptions = [showAvailability ? balanceId : null, invalid ? errorId : null]
            .filter(Boolean)
            .join(" ");
          return (
            <Field data-invalid={invalid || exceeds}>
              <FieldLabel htmlFor={field.name}>Cantidad</FieldLabel>

              <Input
                id={field.name}
                type="number"
                aria-invalid={invalid || exceeds}
                aria-describedby={descriptions || undefined}
                value={field.state.value}
                onChange={(e) =>
                  field.handleChange(
                    e.target.value === "" ? 0 : Number(e.target.value)
                  )
                }
                onBlur={field.handleBlur}
              />

              {showAvailability && (
                <FieldDescription
                  ref={balanceStatus}
                  id={balanceId}
                  role="status"
                  tabIndex={-1}
                  className={exceeds ? "text-destructive" : undefined}
                >
                  {stockBalance.isError && !stockBalance.isFetching ? (
                    <>
                      No se pudo consultar el saldo del origen.{" "}
                      <button
                        type="button"
                        className="underline underline-offset-4"
                        onClick={() => {
                          balanceStatus.current?.focus();
                          void stockBalance.refetch();
                        }}
                      >
                        Reintentar consulta
                      </button>
                    </>
                  ) : !stockBalance.isFetching && hasLots && lotOptions.isError ? (
                    "El saldo por lote no está disponible."
                  ) : available === undefined ? (
                    "Consultando el saldo del origen…"
                  ) : (
                    <>
                      {available === 1
                        ? "Queda 1 unidad para este ítem."
                        : `Quedan ${available} unidades para este ítem.`}
                      {exceeds && " La cantidad supera el saldo consultado."}
                    </>
                  )}
                </FieldDescription>
              )}
              <FieldError id={errorId} errors={field.state.meta.errors} />
            </Field>
          );
        }}
      </form.Field>

      {type === MovementType.ENTRY && (
        <form.Field name={`items[${index}].unitCostCents`}>
          {(field) => (
            <Field data-invalid={!field.state.meta.isValid}>
              <FieldLabel htmlFor={field.name}>Costo unitario (S/)</FieldLabel>

              <Input
                id={field.name}
                type="number"
                step="0.01"
                aria-invalid={!field.state.meta.isValid}
                aria-describedby={field.state.meta.isValid
                  ? `${field.name}-help`
                  : `${field.name}-help ${field.name}-error`}
                value={field.state.value ?? ""}
                onChange={(e) =>
                  field.handleChange(
                    e.target.value === "" ? null : Number(e.target.value)
                  )
                }
                onBlur={field.handleBlur}
              />

              <FieldDescription id={`${field.name}-help`}>
                Si dejas el campo vacío, se registra un costo de cero.
              </FieldDescription>
              {catalogCostCents > 0 && (
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="w-fit px-0"
                  onClick={() => field.handleChange(centsToSoles(catalogCostCents))}
                >
                  Usar {formatSolesFromCents(catalogCostCents)} del catálogo
                </Button>
              )}
              <FieldError id={`${field.name}-error`} errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>
      )}
    </div>
  );
}

function focusMovementField(document: Document, name: string) {
  const field = document.getElementById(name);
  const control = name.endsWith(".variantId") && field?.matches(":disabled")
    ? document.getElementById(name.replace(".variantId", ".productId"))
    : field;
  control?.focus({ preventScroll: true });
  control?.scrollIntoView({ block: "center" });
}

export function MovementForm({ form, referenceError, warehouseRejection, catalogError, children }: Props) {
  const formElement = React.useRef<HTMLFormElement>(null);
  const referenceInput = React.useRef<HTMLInputElement>(null);
  const originInput = React.useRef<HTMLButtonElement>(null);
  const destinationInput = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (referenceError && referenceError.referenceNumber === form.getFieldValue("referenceNumber")) {
      referenceInput.current?.focus();
    }
  }, [form, referenceError]);

  const warehouseQuery = useWarehouses();
  const { data: warehouses } = warehouseQuery;

  const type = useStore(form.store, (s) => s.values.type);
  const catalogIndex = useStore(form.store, ({ values }) => {
    const selection = catalogError?.selection;
    if (!selection || (selection.code === inactiveMovementCatalogCode &&
      !requiresActiveMovementCatalog(values.type, values.reason))) return -1;
    return values.items.findIndex((item) => matchesMovementCatalogSelection(item, selection));
  });
  const blockedCatalog = catalogError && catalogIndex >= 0
    ? `items[${catalogIndex}].${catalogError.selection.field}`
    : undefined;
  React.useEffect(() => {
    if (blockedCatalog && formElement.current) {
      focusMovementField(formElement.current.ownerDocument, blockedCatalog);
    }
  }, [blockedCatalog, catalogError]);
  const originId = useStore(form.store, (s) => s.values.warehouseOriginId);
  const destinationId = useStore(
    form.store,
    (s) => s.values.warehouseDestinationId
  );
  const inactiveDestination = warehouses?.some(
    (warehouse) => warehouse.id === destinationId && !warehouse.isActive
  );
  const originIssue = getWarehouseSelectionIssue("origin", originId, warehouses, warehouseRejection);
  const destinationIssue = getWarehouseSelectionIssue("destination", destinationId, warehouses, warehouseRejection);
  const rejectedSelection = warehouseRejection?.role === "origin" ? originId : destinationId;
  const retiredId = warehouseRejection?.kind === "unavailable" ? warehouseRejection.warehouseId : undefined;
  React.useEffect(() => {
    if (!warehouseRejection || rejectedSelection !== warehouseRejection.warehouseId) return;
    const input = warehouseRejection.role === "origin" ? originInput.current : destinationInput.current;
    input?.focus({ preventScroll: true });
    input?.scrollIntoView({ block: "center" });
  }, [rejectedSelection, warehouseRejection]);
  const blockedDestination = inactiveDestination || destinationIssue?.kind === "unavailable";
  const blockedWarehouse = originIssue ? "warehouseOriginId" : blockedDestination ? "warehouseDestinationId" : undefined;
  const warehouseId = (type === MovementType.ENTRY
    ? (blockedDestination ? null : destinationId)
    : (originIssue ? null : originId)) ?? "";
  const warehouseName = warehouses?.find((warehouse) => warehouse.id === warehouseId)?.name;

  function clearLots() {
    form.setFieldValue("items", (items) => items.map((item) => item.lotId ? { ...item, lotId: null } : item));
  }

  return (
    <form
      ref={formElement}
      onSubmit={async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const { ownerDocument } = e.currentTarget;
        if (!blockedWarehouse && !blockedCatalog) await form.handleSubmit();

        const warehouseFields = [
          "warehouseOriginId",
          "warehouseDestinationId",
        ] as const;
        const invalidField = blockedWarehouse ?? blockedCatalog ?? warehouseFields.find(
          (name) => form.getFieldMeta(name)?.isValid === false
        );
        if (invalidField) focusMovementField(ownerDocument, invalidField);
      }}
      className="flex flex-col gap-4 overflow-y-auto px-4"
    >
      <FieldGroup>
        <form.Field name="type">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;

            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={field.name}>Tipo</FieldLabel>

                <Select
                  value={field.state.value}
                  onValueChange={(value) => {
                    const movementType = value as MovementType;

                    if (
                      (type === MovementType.ENTRY) !==
                      (movementType === MovementType.ENTRY)
                    ) {
                      form.setFieldValue("items", (items) =>
                        items.map((item) => ({
                          ...item,
                          lotId: null,
                          unitCostCents: null,
                        }))
                      );
                    }
                    if (movementType === MovementType.ENTRY) form.setFieldValue("warehouseOriginId", null);
                    if (movementType === MovementType.EXIT) form.setFieldValue("warehouseDestinationId", null);
                    field.handleChange(movementType);

                    form.setFieldValue(
                      "reason",
                      MOVEMENT_TYPE_DEFAULT_REASON[movementType]
                    );
                  }}
                >
                  <SelectTrigger id={field.name} onBlur={field.handleBlur}>
                    <SelectValue placeholder="Seleccionar tipo" />
                  </SelectTrigger>

                  <SelectContent>
                    {Object.values(MovementType).map((value) => (
                      <SelectItem key={value} value={value}>
                        {MOVEMENT_TYPE_LABEL[value]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="reason">
          {(field) => {
            const hasError = field.state.meta.errors.length > 0;

            return (
              <Field data-invalid={hasError}>
                <FieldLabel htmlFor={field.name}>Motivo</FieldLabel>

                <Select
                  value={field.state.value}
                  onValueChange={(value) => {
                    const reason = MOVEMENT_TYPE_REASONS[type].find(
                      (allowed) => allowed === value
                    );
                    if (reason) field.handleChange(reason);
                  }}
                >
                  <SelectTrigger id={field.name} onBlur={field.handleBlur}>
                    <SelectValue placeholder="Seleccionar motivo" />
                  </SelectTrigger>

                  <SelectContent>
                    {MOVEMENT_TYPE_REASONS[type]?.map((reason) => (
                      <SelectItem key={reason} value={reason}>
                        {MOVEMENT_REASON_LABEL[reason]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {hasError && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>

        <WarehouseOptionsFeedback query={warehouseQuery} />

        {(type === MovementType.EXIT || type === MovementType.TRANSFER) && (
          <form.Field name="warehouseOriginId">
            {(field) => (
              <Field data-invalid={Boolean(originIssue) || !field.state.meta.isValid}>
                <FieldLabel htmlFor={field.name}>Almacén origen</FieldLabel>

                <Select
                  disabled={!warehouses?.length}
                  value={field.state.value ?? ""}
                  onValueChange={(value) => {
                    field.handleChange(value || null);
                    clearLots();
                  }}
                >
                  <SelectTrigger
                    id={field.name}
                    ref={originInput}
                    aria-invalid={Boolean(originIssue) || !field.state.meta.isValid}
                    aria-describedby={
                      field.state.meta.isValid && !originIssue ? undefined : `${field.name}-error`
                    }
                  >
                    <SelectValue placeholder="Seleccionar almacén">
                      {originIssue?.kind === "unavailable" ? "Almacén no disponible" : undefined}
                    </SelectValue>
                  </SelectTrigger>

                  <SelectContent>
                    {warehouses?.map((warehouse) => (
                      <SelectItem
                        key={warehouse.id}
                        value={warehouse.id}
                        disabled={
                          warehouse.id === retiredId || (type === MovementType.TRANSFER && warehouse.id === destinationId)
                        }
                      >
                        {warehouse.name}
                        {!warehouse.isActive && " · Inactivo"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <FieldError
                  id={`${field.name}-error`}
                  errors={field.state.meta.errors}
                >
                  {originIssue?.message}
                </FieldError>
                {!originId && (
                  <FieldDescription>Elige el almacén origen para buscar artículos con saldo.</FieldDescription>
                )}
              </Field>
            )}
          </form.Field>
        )}

        {(type === MovementType.ENTRY || type === MovementType.TRANSFER) && (
          <form.Field name="warehouseDestinationId">
            {(field) => (
              <Field data-invalid={Boolean(destinationIssue) || !field.state.meta.isValid}>
                <FieldLabel htmlFor={field.name}>Almacén destino</FieldLabel>

                <Select
                  disabled={!warehouses?.length}
                  value={field.state.value ?? ""}
                  onValueChange={(value) => {
                    field.handleChange(value || null);
                    if (type === MovementType.ENTRY) clearLots();
                  }}
                >
                  <SelectTrigger
                    id={field.name}
                    ref={destinationInput}
                    aria-invalid={Boolean(destinationIssue) || !field.state.meta.isValid}
                    aria-describedby={
                      field.state.meta.isValid && !destinationIssue ? undefined : `${field.name}-error`
                    }
                  >
                    <SelectValue placeholder="Seleccionar almacén">
                      {destinationIssue?.kind === "unavailable" ? "Almacén no disponible" : undefined}
                    </SelectValue>
                  </SelectTrigger>

                  <SelectContent>
                    {warehouses?.map((warehouse) => (
                      <SelectItem
                        key={warehouse.id}
                        value={warehouse.id}
                        disabled={
                          !warehouse.isActive ||
                          warehouse.id === retiredId ||
                          (type === MovementType.TRANSFER && warehouse.id === originId)
                        }
                      >
                        {warehouse.name}
                        {!warehouse.isActive && " · Inactivo"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <FieldError
                  id={`${field.name}-error`}
                  errors={field.state.meta.errors}
                >
                  {destinationIssue?.message}
                </FieldError>
                {warehouses && warehouses.length > 0 && warehouses.every((warehouse) => !warehouse.isActive) && (
                  <FieldDescription>No hay almacenes activos para usar como destino.</FieldDescription>
                )}
              </Field>
            )}
          </form.Field>
        )}

        <form.Field name="referenceNumber">
          {(field) => {
            const errors = referenceError && referenceError.referenceNumber === field.state.value
              ? [{ message: referenceError.message }]
              : field.state.meta.errors;
            const invalid = errors.length > 0;
            const errorId = `${field.name}-error`;

            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={field.name}>Número de referencia</FieldLabel>

                <Input
                  id={field.name}
                  ref={referenceInput}
                  value={field.state.value ?? ""}
                  onChange={(e) => field.handleChange(e.target.value || null)}
                  onBlur={field.handleBlur}
                  aria-invalid={invalid || undefined}
                  aria-describedby={invalid ? errorId : undefined}
                />

                <FieldError id={errorId} errors={errors} />
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="notes">
          {(field) => (
            <Field>
              <FieldLabel htmlFor={field.name}>Notas</FieldLabel>

              <Input
                id={field.name}
                value={field.state.value ?? ""}
                onChange={(e) => field.handleChange(e.target.value || null)}
                onBlur={field.handleBlur}
              />

              <FieldError errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>
      </FieldGroup>

      <Separator />

        <form.Field name="items" mode="array">
        {(itemsField) => (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Ítems</span>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  itemsField.pushValue({
                    productId: "",
                    variantId: "",
                    lotId: null,
                    quantity: 1,
                    unitCostCents: null,
                  })
                }
              >
                <Plus className="size-4" />
                Agregar ítem
              </Button>
            </div>

            {itemsField.state.value.map((_, index) => (
              <MovementItem
                key={index}
                form={form}
                index={index}
                type={type}
                warehouseId={warehouseId}
                warehouseName={warehouseName}
                catalogError={index === catalogIndex ? catalogError : undefined}
                showRemove={itemsField.state.value.length > 1}
                onRemove={() => itemsField.removeValue(index)}
              />
            ))}
          </div>
        )}
      </form.Field>

      {children(Boolean(blockedWarehouse || blockedCatalog))}
    </form>
  );
}
