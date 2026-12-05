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
import { ProductOptionForm } from "@/models/product-options/components/product-option-form";
import { useProductOptionForm } from "@/models/product-options/forms";
import type { ProductOptionsService } from "@/models/product-options/mvc/service";
import { useUpdateProductOption } from "@/models/product-options/queries";
import { ProductOptionRevisionConflictError } from "@/models/product-options/revision-conflict";
import { CatalogRevisionNotice } from "@/models/products/components/catalog-revision-notice";

type ProductOptions = Awaited<
  ReturnType<typeof ProductOptionsService.getByProduct>
>;
type ProductOption = ProductOptions["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  productOption: ProductOption | null;
};

export function UpdateProductOptionSheet({ productOption, ...props }: Props) {
  const { mutateAsync, isPending, error, reset: resetMutation } = useUpdateProductOption();
  const router = useRouter();
  const submitButton = React.useRef<HTMLButtonElement>(null);
  const revisionConflict = error instanceof ProductOptionRevisionConflictError;

  const form = useProductOptionForm({
    allowExistingEmptyValue: productOption?.values.some(({ value }) => value === ""),
    defaultValues: {
      name: productOption?.name ?? "",
      values: productOption?.values.map((v) => v.value) ?? [],
    },
    onSubmit: async (values) => {
      if (!productOption || isPending || revisionConflict) return;
      const updated = await mutateAsync({
        id: productOption.id,
        data: { ...values, expectedUpdatedAt: productOption.updatedAt.toISOString() },
      }).catch(() => null);
      if (!updated) return;
      changeOpen(false);
      router.refresh();
      toast.success("Opción actualizada");
    },
  });

  const changeOpen = (next: boolean) => {
    if (!next) {
      form.reset();
      resetMutation();
      if (revisionConflict) router.refresh();
    }
    props.onOpenChange?.(next);
  };

  return (
    <Sheet {...props} onOpenChange={changeOpen}>
      <SheetContent className="gap-6 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Editar opción</SheetTitle>
          <SheetDescription>
            Actualiza los datos de la opción para este producto
          </SheetDescription>
        </SheetHeader>
        <ProductOptionForm form={form} submitError={revisionConflict ? undefined : error?.message}>
          {revisionConflict && productOption && (
            <CatalogRevisionNotice
              message={error.message}
              href={`${Routes.products.path}/${productOption.productId}#opciones`}
              linkLabel="Abrir opciones guardadas en otra pestaña"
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
        </ProductOptionForm>
      </SheetContent>
    </Sheet>
  );
}
