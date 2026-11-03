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
import { EntityAttachments } from "@/models/attachments/components/entity-attachments";
import { SupplierForm } from "@/models/suppliers/components/supplier-form";
import { useUpdateSupplierForm } from "@/models/suppliers/forms";
import type { SuppliersService } from "@/models/suppliers/mvc/service";
import { useUpdateSupplier } from "@/models/suppliers/queries";

type Suppliers = Awaited<ReturnType<typeof SuppliersService.getAll>>;

type Supplier = Suppliers["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  supplier: Supplier | null;
  canWriteAttachments?: boolean;
};

export function UpdateSupplierSheet({ supplier, canWriteAttachments = false, ...props }: Props) {
  const { mutateAsync, isPending } = useUpdateSupplier();

  const router = useRouter();

  const form = useUpdateSupplierForm({
    defaultValues: {
      name: supplier?.name ?? "",
      contact: supplier?.contact ?? null,
      ruc: supplier?.ruc ?? "",
      phone: supplier?.phone ?? null,
      email: supplier?.email ?? null,
      address: supplier?.address ?? null,
      notes: supplier?.notes ?? null,
      isActive: supplier?.isActive ?? true,
    },

    onSubmit: async (data) => {
      if (!supplier) return;

      await mutateAsync(
        {
          id: supplier.id,
          data,
        },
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
        <SheetHeader>
          <SheetTitle>Editar proveedor</SheetTitle>
          <SheetDescription>
            Edita el proveedor y guarda cambios
          </SheetDescription>
        </SheetHeader>

        <SupplierForm form={form}>
          <SheetFooter>
            <SheetClose asChild>
              <Button variant="outline">Cancelar</Button>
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
        </SupplierForm>
        {supplier && (
          <EntityAttachments
            entityType="supplier"
            entityId={supplier.id}
            canUpload={canWriteAttachments}
            canDelete={canWriteAttachments}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
