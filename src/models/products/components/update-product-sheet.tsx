"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Routes } from "@/core/routes";
import { centsToSoles } from "@/lib/money";
import { ProductForm } from "@/models/products/components/product-form";
import { useProductForm } from "@/models/products/forms";
import type { ProductsService } from "@/models/products/mvc/service";
import { useUpdateProduct } from "@/models/products/queries";
import { ProductRevisionConflictError } from "@/models/products/revision-conflict";

type Products = Awaited<ReturnType<typeof ProductsService.getAll>>;
type Product = Products["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  product: Product | null;
};

export function UpdateProductSheet({ product, ...props }: Props) {
  const [formReset, setFormReset] = React.useState(0);
  const { mutateAsync, isPending, error, reset: resetMutation } = useUpdateProduct();
  const router = useRouter();
  const submitButton = React.useRef<HTMLButtonElement>(null);
  const revisionConflict = error instanceof ProductRevisionConflictError;
  const initialCustomFields = Object.fromEntries((product?.customFieldValues ?? []).map(({ id, value }) => [id, value]));

  const form = useProductForm({
    defaultValues: {
      name: product?.name ?? "",
      description: product?.description ?? null,
      sku: product?.sku ?? "",
      barcode: product?.barcode ?? null,
      categoryId: product?.categoryId ?? null,
      unitOfMeasureId: product?.unitOfMeasureId ?? null,
      hasVariants: product?.hasVariants ?? false,
      hasLots: product?.hasLots ?? false,
      minStock: product?.minStock ?? 0,
      maxStock: product?.maxStock ?? 0,
      costPrice: product?.costPriceCents ? centsToSoles(product.costPriceCents).toFixed(2) : "",
      salePrice: product?.salePriceCents ? centsToSoles(product.salePriceCents).toFixed(2) : "",
      isActive: product?.isActive ?? true,
      tagIds: product?.tags.map((tag) => tag.id) ?? [],
      customFieldValues: initialCustomFields,
    },
    onSubmit: async (data) => {
      if (!product || isPending || revisionConflict) return;
      const updated = await mutateAsync({
        id: product.id,
        data: {
          ...data,
          expectedUpdatedAt: product.updatedAt.toISOString(),
          expectedCustomFieldValues: data.customFieldValues
            ? Object.fromEntries(Object.keys(data.customFieldValues).map((id) => [id, initialCustomFields[id] ?? null]))
            : undefined,
          tagIds: form.getFieldMeta("tagIds")?.isDirty ? data.tagIds : undefined,
          unitOfMeasureId: data.unitOfMeasureId === product.unitOfMeasureId ? undefined : data.unitOfMeasureId,
        },
      }).catch(() => null);
      if (!updated) return;
      form.reset();
      props.onOpenChange?.(false);
      router.refresh();
      toast.success("Producto actualizado");
    },
  });

  return (
    <Sheet {...props} onOpenChange={(next) => {
      if (next && !props.open) setFormReset((value) => value + 1);
      if (!next) {
        form.reset();
        resetMutation();
        if (revisionConflict) router.refresh();
      }
      props.onOpenChange?.(next);
    }}>
      <SheetContent className="gap-6 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Editar producto</SheetTitle>
          <SheetDescription>
            Actualiza el producto y guarda los cambios
          </SheetDescription>
        </SheetHeader>
        <ProductForm
          form={form}
          assignedTags={product?.tags}
          currentUnitName={product?.unitOfMeasureName}
          resetKey={`${product?.id ?? "none"}-${formReset}`}
          submitError={revisionConflict ? null : error}
        >
          {revisionConflict && product && (
            <div role="alert" className="grid min-w-0 gap-2 border-t pt-4 text-sm">
              <p className="text-destructive">{error.message} Tus cambios siguen en el formulario.</p>
              <Link
                href={`${Routes.products.path}/${product.id}`}
                target="_blank"
                rel="noopener"
                prefetch={false}
                className="w-fit max-w-full wrap-anywhere text-action-text underline underline-offset-4"
                ref={(link) => {
                  if (link && link.ownerDocument.activeElement === submitButton.current) link.focus();
                }}
              >
                Abrir versión guardada en otra pestaña
              </Link>
            </div>
          )}
          <SheetFooter className="gap-2 pt-2 sm:space-x-0">
            <SheetClose asChild>
              <Button type="button" variant="outline" disabled={isPending}>
                Cancelar
              </Button>
            </SheetClose>
            <Button
              ref={submitButton}
              type="submit"
              aria-disabled={isPending || revisionConflict || undefined}
              className="aria-disabled:opacity-50"
            >
              {isPending ? (
                <span className="flex items-center gap-2">
                  <Spinner />
                  Guardando...
                </span>
              ) : (
                <span>Guardar</span>
              )}
            </Button>
          </SheetFooter>
        </ProductForm>
      </SheetContent>
    </Sheet>
  );
}
