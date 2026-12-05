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
import { Routes } from "@/core/routes";
import { centsToSoles } from "@/lib/money";
import { ProductVariantForm } from "@/models/product-variants/components/product-variant-form";
import { useProductVariantForm } from "@/models/product-variants/forms";
import { ProductVariantsService } from "@/models/product-variants/mvc/service";
import { useUpdateProductVariant } from "@/models/product-variants/queries";
import { ProductVariantRevisionConflictError } from "@/models/product-variants/revision-conflict";
import { CatalogRevisionNotice } from "@/models/products/components/catalog-revision-notice";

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
  const submitButton = React.useRef<HTMLButtonElement>(null);
  const revisionConflict = error instanceof ProductVariantRevisionConflictError;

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
      if (!productVariant || isPending || revisionConflict) return;
      const updated = await mutateAsync({
        id: productVariant.id,
        data: { ...data, expectedUpdatedAt: productVariant.updatedAt.toISOString() },
      }).catch(() => null);
      if (!updated) return;
      form.reset();
      props.onOpenChange?.(false);
      router.refresh();
      toast.success("Variante actualizada");
    },
  });

  return (
    <Sheet {...props} onOpenChange={(next) => {
      if (!next) {
        form.reset();
        resetMutation();
        if (revisionConflict) router.refresh();
      }
      props.onOpenChange?.(next);
    }}>
      <SheetContent className="gap-6 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Editar variante</SheetTitle>
          <SheetDescription>
            Actualiza los datos de esta variante.
          </SheetDescription>
        </SheetHeader>
        <ProductVariantForm form={form} productId={productId} submitError={revisionConflict ? undefined : error?.message}>
          {(optionsUnavailable) => (
            <>
              {revisionConflict && (
                <CatalogRevisionNotice
                  message={error.message}
                  href={`${Routes.products.path}/${productId}#variantes`}
                  linkLabel="Abrir variantes guardadas en otra pestaña"
                  submitButton={submitButton}
                />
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
                  aria-disabled={isPending || revisionConflict || optionsUnavailable || undefined}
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
            </>
          )}
        </ProductVariantForm>
      </SheetContent>
    </Sheet>
  );
}
