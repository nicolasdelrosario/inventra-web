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
import { ProductVariantForm } from "@/models/product-variants/components/product-variant-form";
import { useUpdateProductVariantForm } from "@/models/product-variants/forms";
import { ProductVariantsService } from "@/models/product-variants/mvc/service";
import { useUpdateProductVariant } from "@/models/product-variants/queries";
import { UpdateProductVariantSchema } from "@/models/product-variants/schemas";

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
  const { mutateAsync, isPending } = useUpdateProductVariant();
  const router = useRouter();

  const form = useUpdateProductVariantForm({
    defaultValues: {
      name: productVariant?.name ?? "",
      sku: productVariant?.sku ?? "",
      costPriceCents: productVariant?.costPriceCents
        ? centsToSoles(productVariant.costPriceCents)
        : 0,
      salePriceCents: productVariant?.salePriceCents
        ? centsToSoles(productVariant.salePriceCents)
        : 0,
      isActive: productVariant?.isActive ?? true,
      optionValueIds:
        productVariant?.optionValues.map((v) => v.optionValueId) ?? [],
    },
    onSubmit: async (values) => {
      if (!productVariant) return;

      const payload: UpdateProductVariantSchema = {
        ...values,
        costPriceCents: solesToCents(values.costPriceCents),
        salePriceCents: solesToCents(values.salePriceCents),
      };

      await mutateAsync(
        { id: productVariant.id, data: payload },
        {
          onSuccess: () => {
            form.reset();
            props.onOpenChange?.(false);
            router.refresh();
            toast.success("Variante actualizada");
          },
          onError: (err) => toast.error(err.message),
        }
      );
    },
  });

  return (
    <Sheet {...props}>
      <SheetContent className="flex flex-col gap-6 sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Editar variante</SheetTitle>
          <SheetDescription>
            Actualiza los datos de esta variante.
          </SheetDescription>
        </SheetHeader>
        <ProductVariantForm form={form} productId={productId}>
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
