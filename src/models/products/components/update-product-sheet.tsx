"use client";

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
import { centsToSoles } from "@/lib/money";
import { ProductForm } from "@/models/products/components/product-form";
import { useProductForm } from "@/models/products/forms";
import type { ProductsService } from "@/models/products/mvc/service";
import { useUpdateProduct } from "@/models/products/queries";

type Products = Awaited<ReturnType<typeof ProductsService.getAll>>;
type Product = Products["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  product: Product | null;
};

export function UpdateProductSheet({ product, ...props }: Props) {
  const [formReset, setFormReset] = React.useState(0);
  const { mutateAsync, isPending, error, reset: resetMutation } = useUpdateProduct();
  const router = useRouter();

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
      customFieldValues: Object.fromEntries((product?.customFieldValues ?? []).map((field) => [field.id, field.value])),
    },
    onSubmit: async (data) => {
      if (!product) return;
      const updated = await mutateAsync({
        id: product.id,
        data: {
          ...data,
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
          submitError={error?.message}
        >
          <SheetFooter className="gap-2 pt-2 sm:space-x-0">
            <SheetClose asChild>
              <Button type="button" variant="outline" disabled={isPending}>
                Cancelar
              </Button>
            </SheetClose>
            <Button type="submit" disabled={isPending}>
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
