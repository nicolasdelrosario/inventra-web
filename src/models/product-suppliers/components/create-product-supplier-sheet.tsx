"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FieldDescription, FieldError } from "@/components/ui/field";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { ProductSupplierForm } from "@/models/product-suppliers/components/product-supplier-form";
import { useProductSupplierForm } from "@/models/product-suppliers/forms";
import { useAvailableProductSuppliers, useCreateProductSupplier } from "@/models/product-suppliers/queries";

type Props = {
  productId: string;
};

export function CreateProductSupplierSheet({ productId }: Props) {
  const [open, setOpen] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string>();
  const { mutateAsync, isPending } = useCreateProductSupplier();
  const available = useAvailableProductSuppliers({ variables: productId, enabled: open });
  const suppliers = available.isError ? [] : available.data ?? [];
  const canAdd = suppliers.length > 0 && !available.isFetching;

  const router = useRouter();

  const form = useProductSupplierForm({
    defaultValues: {
      supplierId: "",
      supplierSku: null,
      leadTimeDays: "",
      lastPrice: "",
    },
    onSubmit: async (data) => {
      if (!canAdd) return;
      if (!suppliers.some(({ id }) => id === data.supplierId)) {
        form.setFieldValue("supplierId", "");
        setSubmitError("Selecciona un proveedor disponible.");
        return;
      }

      setSubmitError(undefined);
      await mutateAsync(
        { productId, data },
        {
          onSuccess: () => {
            form.reset();
            setOpen(false);
            router.refresh();
            toast.success("Proveedor agregado");
          },
          onError: (err) => {
            setSubmitError(err.message);
            void available.refetch().then(({ data: refreshed }) => {
              if (refreshed && !refreshed.some(({ id }) => id === data.supplierId) &&
                form.getFieldValue("supplierId") === data.supplierId) {
                form.setFieldValue("supplierId", "");
              }
            });
          },
        }
      ).catch(() => undefined);
    },
  });

  let supplierStatus;
  if (available.isFetching) {
    supplierStatus = <FieldDescription role="status">Cargando proveedores disponibles…</FieldDescription>;
  } else if (available.isError) {
    supplierStatus = (
      <div className="flex flex-wrap items-center gap-2">
        <FieldError>No se pudieron cargar los proveedores disponibles.</FieldError>
        <Button type="button" size="sm" variant="outline" onClick={() => void available.refetch()}>
          Reintentar
        </Button>
      </div>
    );
  } else if (suppliers.length === 0) {
    supplierStatus = <FieldDescription role="status">No hay proveedores activos disponibles para vincular.</FieldDescription>;
  }

  return (
    <Sheet open={open} onOpenChange={(next) => {
      if (next) setSubmitError(undefined);
      setOpen(next);
    }}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus />
          Agregar proveedor
        </Button>
      </SheetTrigger>
      <SheetContent className="gap-2 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Agregar proveedor</SheetTitle>
          <SheetDescription>
            El SKU, el plazo y el precio son opcionales.
          </SheetDescription>
        </SheetHeader>
        <ProductSupplierForm
          form={form}
          supplierOptions={suppliers}
          onSupplierChange={() => setSubmitError(undefined)}
          supplierStatus={(
            <>
              {supplierStatus}
              {submitError && <FieldError>{submitError}</FieldError>}
            </>
          )}
        >
          <SheetFooter className="shrink-0 flex-row justify-end border-t">
            <SheetClose asChild>
              <Button type="button" variant="outline">
                Cancelar
              </Button>
            </SheetClose>
            <Button type="submit" disabled={isPending || !canAdd}>
              {isPending ? (
                <span className="flex items-center gap-2">
                  <Spinner />
                  Agregando…
                </span>
              ) : (
                <span>Agregar</span>
              )}
            </Button>
          </SheetFooter>
        </ProductSupplierForm>
      </SheetContent>
    </Sheet>
  );
}
