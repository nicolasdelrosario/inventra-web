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
import { ProductOptionForm } from "@/models/product-options/components/product-option-form";
import { useUpdateProductOptionForm } from "@/models/product-options/forms";
import { ProductOptionsService } from "@/models/product-options/mvc/service";
import { useUpdateProductOption } from "@/models/product-options/queries";

type ProductOptions = Awaited<
  ReturnType<typeof ProductOptionsService.getByProduct>
>;
type ProductOption = ProductOptions["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  productOption: ProductOption | null;
};

export function UpdateProductOptionSheet({ productOption, ...props }: Props) {
  const { mutateAsync, isPending } = useUpdateProductOption();

  const router = useRouter();

  const form = useUpdateProductOptionForm({
    defaultValues: {
      name: productOption?.name ?? "",
      values: productOption?.values.map((v) => v.value) ?? [],
    },
    onSubmit: async (values) => {
      if (!productOption) return;
      await mutateAsync(
        { id: productOption.id, data: values },
        {
          onSuccess: () => {
            form.reset();
            props.onOpenChange?.(false);
            router.refresh();
            toast.success("Opción actualizada");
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
          <SheetTitle>Editar opción</SheetTitle>
          <SheetDescription>
            Actualiza los datos de la opción para este producto
          </SheetDescription>
        </SheetHeader>
        <ProductOptionForm form={form}>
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
        </ProductOptionForm>
      </SheetContent>
    </Sheet>
  );
}
