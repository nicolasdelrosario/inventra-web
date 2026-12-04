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
import { ProductVariantForm } from "@/models/product-variants/components/product-variant-form";
import { useProductVariantForm } from "@/models/product-variants/forms";
import { ProductVariantsService } from "@/models/product-variants/mvc/service";
import { useUpdateProductVariant } from "@/models/product-variants/queries";

type ProductVariants = Awaited<
  ReturnType<typeof ProductVariantsService.getByProduct>
>;
type ProductVariant = ProductVariants["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  productVariant: ProductVariant | null;
  productId: string;
};

export function UpdateProductVariantSheet({
  productVariant,
  productId,
  ...props
}: Props) {
  const { mutateAsync, isPending, error, reset: resetMutation } = useUpdateProductVariant();
  const router = useRouter();

  const form = useProductVariantForm({
    defaultValues: {
      name: productVariant?.name ?? "",
      sku: productVariant?.sku ?? "",
      costPrice: productVariant?.costPriceCents
        ? centsToSoles(productVariant.costPriceCents).toFixed(2)
        : "",
      salePrice: productVariant?.salePriceCents
        ? centsToSoles(productVariant.salePriceCents).toFixed(2)
        : "",
      isActive: productVariant?.isActive ?? true,
      optionValueIds:
        productVariant?.optionValues.map((v) => v.optionValueId) ?? [],
    },
    onSubmit: async (data) => {
      if (!productVariant) return;
      const updated = await mutateAsync({ id: productVariant.id, data }).catch(() => null);
      if (!updated) return;
      form.reset();
      props.onOpenChange?.(false);
      router.refresh();
      toast.success("Variante actualizada");
    },
  });

  return (
    <Sheet {...props} onOpenChange={(next) => {
      if (!next) resetMutation();
      props.onOpenChange?.(next);
    }}>
      <SheetContent className="flex flex-col gap-6 sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Editar variante</SheetTitle>
          <SheetDescription>
            Actualiza los datos de esta variante.
          </SheetDescription>
        </SheetHeader>
        <ProductVariantForm form={form} productId={productId} submitError={error?.message}>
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
        </ProductVariantForm>
      </SheetContent>
    </Sheet>
  );
}
