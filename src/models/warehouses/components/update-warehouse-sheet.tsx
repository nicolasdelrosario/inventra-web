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
import { WarehouseForm, type WarehouseMembers } from "@/models/warehouses/components/warehouse-form";
import { useUpdateWarehouseForm } from "@/models/warehouses/forms";
import type { WarehousesService } from "@/models/warehouses/mvc/service";
import { useUpdateWarehouse } from "@/models/warehouses/queries";
import type { UpdateWarehouseSchema } from "@/models/warehouses/schemas";

type Warehouses = Awaited<ReturnType<typeof WarehousesService.getAll>>;
type Warehouse = Warehouses["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  warehouse: Warehouse | null;
  members: WarehouseMembers;
};

export function UpdateWarehouseSheet({ warehouse, members, ...props }: Props) {
  const { mutateAsync, isPending } = useUpdateWarehouse();
  const router = useRouter();

  const form = useUpdateWarehouseForm({
    defaultValues: {
      name: warehouse?.name ?? "",
      address: warehouse?.address ?? null,
      district: warehouse?.district ?? null,
      province: warehouse?.province ?? null,
      department: warehouse?.department ?? null,
      country: warehouse?.country ?? null,
      responsibleUserId: warehouse?.responsibleUserId ?? null,
      isActive: warehouse?.isActive ?? true,
    },
    onSubmit: async (data: UpdateWarehouseSchema) => {
      if (!warehouse) return;
      await mutateAsync(
        { id: warehouse.id, data },
        {
          onSuccess: () => {
            props.onOpenChange?.(false);
            router.refresh();
            toast.success("Almacén actualizado");
          },
          onError: (err) => {
            toast.error(err.message);
          },
        }
      ).catch(() => undefined);
    },
  });

  return (
    <Sheet {...props}>
      <SheetContent
        className="gap-2 data-[side=right]:w-full data-[side=right]:sm:max-w-md"
        onCloseAutoFocus={(event) => {
          const trigger = document.getElementById(`warehouse-actions-${warehouse?.id}`);
          if (!trigger) return;
          event.preventDefault();
          trigger.focus();
        }}
      >
        <SheetHeader className="text-left">
          <SheetTitle>Editar almacén</SheetTitle>
          <SheetDescription>
            {warehouse?.name.trim() || "Almacén sin nombre"}
          </SheetDescription>
        </SheetHeader>
        <WarehouseForm form={form} members={members}>
          <SheetFooter className="shrink-0 flex-row justify-end border-t">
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
        </WarehouseForm>
      </SheetContent>
    </Sheet>
  );
}
