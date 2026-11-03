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
import { centsToSoles, solesToCents } from "@/lib/money";
import { ProductForm } from "@/models/products/components/product-form";
import { useUpdateProductForm } from "@/models/products/forms";
import type { ProductsService } from "@/models/products/mvc/service";
import { useUpdateProduct } from "@/models/products/queries";
import type { UpdateProductSchema } from "@/models/products/schemas";

type Products = Awaited<ReturnType<typeof ProductsService.getAll>>;
type Product = Products["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  product: Product | null;
};

export function UpdateProductSheet({ product, ...props }: Props) {
  const [formReset, setFormReset] = React.useState(0);
  const { mutateAsync, isPending } = useUpdateProduct();
  const router = useRouter();

  const form = useUpdateProductForm({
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
      costPriceCents: product?.costPriceCents
        ? centsToSoles(product.costPriceCents)
        : 0,
      salePriceCents: product?.salePriceCents
        ? centsToSoles(product.salePriceCents)
        : 0,
      isActive: product?.isActive ?? true,
      tagIds: product?.tags.map((tag) => tag.id) ?? [],
      customFieldValues: Object.fromEntries((product?.customFieldValues ?? []).map((field) => [field.id, field.value])),
    },
    onSubmit: async (data: UpdateProductSchema) => {
      if (!product) return;

      const payload: UpdateProductSchema = {
        ...data,
        costPriceCents: solesToCents(data.costPriceCents),
        salePriceCents: solesToCents(data.salePriceCents),
      };

      await mutateAsync(
        { id: product.id, data: payload },
        {
          onSuccess: () => {
            form.reset();
            props.onOpenChange?.(false);
            router.refresh();
            toast.success("Producto actualizado");
          },
          onError: (err) => {
            toast.error(err.message);
          },
        }
      );
    },
  });

  return (
    <Sheet {...props} onOpenChange={(next) => { if (next && !props.open) setFormReset((value) => value + 1); props.onOpenChange?.(next); }}>
      <SheetContent className="flex flex-col gap-6 sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Editar producto</SheetTitle>
          <SheetDescription>
            Actualiza el producto y guarda los cambios
          </SheetDescription>
        </SheetHeader>
        <ProductForm form={form} resetKey={`${product?.id ?? "none"}-${formReset}`}>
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
