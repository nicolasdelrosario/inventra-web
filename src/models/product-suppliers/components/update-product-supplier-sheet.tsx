"use client";

import { Loader } from "lucide-react";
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
import { centsToSoles, solesToCents } from "@/lib/money";
import { ProductSupplierForm } from "@/models/product-suppliers/components/product-supplier-form";
import { useUpdateProductSupplierForm } from "@/models/product-suppliers/forms";
import type { ProductSuppliersService } from "@/models/product-suppliers/mvc/service";
import { useUpdateProductSupplier } from "@/models/product-suppliers/queries";
import { UpdateProductSupplierSchema } from "@/models/product-suppliers/schemas";

type ProductSuppliers = Awaited<
  ReturnType<typeof ProductSuppliersService.getByProduct>
>;
type ProductSupplier = ProductSuppliers["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  productSupplier: ProductSupplier | null;
};

export function UpdateProductSupplierSheet({
  productSupplier,
  ...props
}: Props) {
  const { mutateAsync, isPending } = useUpdateProductSupplier();

  const router = useRouter();

  const form = useUpdateProductSupplierForm({
    defaultValues: {
      supplierId: productSupplier?.supplierId ?? "",
      supplierSku: productSupplier?.supplierSku ?? null,
      leadTimeDays: productSupplier?.leadTimeDays ?? null,
      lastPrice: productSupplier?.lastPrice
        ? centsToSoles(productSupplier.lastPrice)
        : 0,
    },
    onSubmit: async (data) => {
      if (!productSupplier) return;

      const payload: UpdateProductSupplierSchema = {
        ...data,
        lastPrice: data.lastPrice != null ? solesToCents(data.lastPrice) : null,
      };

      await mutateAsync(
        { productSupplierId: productSupplier.id, data: payload },
        {
          onSuccess: () => {
            props.onOpenChange?.(false);
            router.refresh();
            toast.success("Proveedor actualizado");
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
          <SheetTitle>Editar proveedor</SheetTitle>
          <SheetDescription>
            Actualiza los datos del proveedor para este producto
          </SheetDescription>
        </SheetHeader>
        <ProductSupplierForm form={form} showSupplierSelect={false}>
          <SheetFooter className="gap-2 pt-2 sm:space-x-0">
            <SheetClose asChild>
              <Button type="button" variant="outline" disabled={isPending}>
                Cancelar
              </Button>
            </SheetClose>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader className="mr-2 size-4 animate-spin" />}
              Guardar
            </Button>
          </SheetFooter>
        </ProductSupplierForm>
      </SheetContent>
    </Sheet>
  );
}
