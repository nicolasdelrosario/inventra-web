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
};

export function UpdateSupplierSheet({ supplier, ...props }: Props) {
  const { mutateAsync, isPending, error, reset } = useUpdateSupplier();
  const [isRefreshing, startRefresh] = React.useTransition();
  const isSaving = isPending || isRefreshing;

  const router = useRouter();

  const form = useUpdateSupplierForm({
    defaultValues: {
      name: supplier?.name ?? "",
      contact: supplier?.contact || null,
      ruc: supplier?.ruc || null,
      phone: supplier?.phone || null,
      email: supplier?.email || null,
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
            startRefresh(() => {
              router.refresh();
              props.onOpenChange?.(false);
            });
            toast.success("Proveedor actualizado");
          },
        }
      ).catch(() => undefined);
    },
  });

  return (
    <Sheet {...props} onOpenChange={(open) => {
      if (isSaving) return;
      if (!open) reset();
      props.onOpenChange?.(open);
    }}>
      <SheetContent
        className="gap-2 data-[side=right]:w-full data-[side=right]:sm:max-w-md"
        onCloseAutoFocus={(event) => {
          const trigger = document.getElementById(`supplier-actions-${supplier?.id}`);
          if (!trigger) return;
          event.preventDefault();
          trigger.focus();
        }}
      >
        <SheetHeader className="text-left">
          <SheetTitle>Editar proveedor</SheetTitle>
          <SheetDescription>
            {supplier?.name.trim() || "Proveedor sin nombre"}
          </SheetDescription>
        </SheetHeader>

        <SupplierForm
          form={form}
          saveError={error}
          attachments={supplier && <EntityAttachments entityType="supplier" entityId={supplier.id} />}
        >
          <SheetFooter className="shrink-0 flex-row justify-end border-t">
            <SheetClose asChild>
              <Button type="button" variant="outline" disabled={isSaving}>Cancelar</Button>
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
        </SupplierForm>
      </SheetContent>
    </Sheet>
  );
}
