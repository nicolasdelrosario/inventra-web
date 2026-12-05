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
import { ProductSupplierForm } from "@/models/product-suppliers/components/product-supplier-form";
import { useProductSupplierForm } from "@/models/product-suppliers/forms";
import type { ProductSuppliersService } from "@/models/product-suppliers/mvc/service";
import { useUpdateProductSupplier } from "@/models/product-suppliers/queries";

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
  const [isRefreshing, startRefresh] = React.useTransition();
  const isSaving = isPending || isRefreshing;

  const router = useRouter();

  const lastPriceCents = productSupplier?.lastPriceCents;
  const form = useProductSupplierForm({
    defaultValues: {
      supplierId: productSupplier?.supplierId ?? "",
      supplierSku: productSupplier?.supplierSku ?? null,
      leadTimeDays: String(productSupplier?.leadTimeDays ?? ""),
      lastPrice: lastPriceCents == null ? "" : centsToSoles(lastPriceCents).toFixed(2),
    },
    onSubmit: async (data) => {
      if (!productSupplier) return;

      await mutateAsync(
        {
          productSupplierId: productSupplier.id,
          data: {
            supplierSku: data.supplierSku,
            leadTimeDays: data.leadTimeDays,
            lastPriceCents: data.lastPriceCents,
          },
        },
        {
          onSuccess: () => {
            startRefresh(() => {
              router.refresh();
              props.onOpenChange?.(false);
            });
            toast.success("Proveedor actualizado");
          },
          onError: (err) => toast.error(err.message),
        }
      ).catch(() => undefined);
    },
  });

  return (
    <Sheet {...props} onOpenChange={(open) => {
      if (!isSaving) props.onOpenChange?.(open);
    }}>
      <SheetContent className="gap-2 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Editar proveedor</SheetTitle>
          <SheetDescription>
            {productSupplier?.supplierName || "Datos del proveedor asociados al producto."}
            {productSupplier?.supplierActive === false && " · Inactivo"}
          </SheetDescription>
        </SheetHeader>
        <ProductSupplierForm form={form}>
          <SheetFooter className="shrink-0 flex-row justify-end border-t">
            <SheetClose asChild>
              <Button type="button" variant="outline" disabled={isSaving}>
                Cancelar
              </Button>
            </SheetClose>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <span className="flex items-center gap-2">
                  <Spinner />
                  Guardando...
                </span>
              ) : (
                <span>Guardar</span>
              )}
            </Button>
          </SheetFooter>
        </ProductSupplierForm>
      </SheetContent>
    </Sheet>
  );
}
