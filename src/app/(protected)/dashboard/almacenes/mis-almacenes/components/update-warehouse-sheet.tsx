"use client";

import { Loader } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { WarehouseForm } from "@/app/(protected)/dashboard/almacenes/mis-almacenes/components/warehouse-form";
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
import { useUpdateWarehouseForm } from "@/models/warehouses/forms";
import type { WarehousesService } from "@/models/warehouses/mvc/service";
import { useUpdateWarehouse } from "@/models/warehouses/queries";
import type { UpdateWarehouseSchema } from "@/models/warehouses/schemas";

type Warehouses = Awaited<ReturnType<typeof WarehousesService.getAll>>;
type Warehouse = Warehouses["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  warehouse: Warehouse | null;
};

export function UpdateWarehouseSheet({ warehouse, ...props }: Props) {
  const { mutateAsync, isPending } = useUpdateWarehouse();
  const router = useRouter();

  const form = useUpdateWarehouseForm({
    defaultValues: {
      name: warehouse?.name ?? "",
      address: warehouse?.address ?? null,
      district: warehouse?.district ?? null,
      province: warehouse?.province ?? null,
      department: warehouse?.department ?? null,
      country: warehouse?.country ?? "PE",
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
      );
    },
  });

  return (
    <Sheet {...props}>
      <SheetContent className="flex flex-col gap-6 sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Editar almacén</SheetTitle>
          <SheetDescription>
            Actualiza el almacén y guarda los cambios
          </SheetDescription>
        </SheetHeader>
        <WarehouseForm form={form}>
          <SheetFooter className="gap-2 pt-2 sm:space-x-0">
            <SheetClose asChild>
              <Button type="button" variant="outline" disabled={isPending}>
                Cancelar
              </Button>
            </SheetClose>
            <Button type="submit" disabled={isPending}>
              {isPending && (
                <Loader
                  className="mr-2 size-4 animate-spin"
                  aria-hidden="true"
                />
              )}
              Guardar
            </Button>
          </SheetFooter>
        </WarehouseForm>
      </SheetContent>
    </Sheet>
  );
}
