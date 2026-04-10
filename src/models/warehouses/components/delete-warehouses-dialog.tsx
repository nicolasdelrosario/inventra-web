"use client";

import type { Row } from "@tanstack/react-table";
import { Trash } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Spinner } from "@/components/ui/spinner";
import { useMediaQuery } from "@/hooks/use-media-query";
import { WarehousesService } from "@/models/warehouses/mvc/service";
import { useDeleteWarehouses } from "@/models/warehouses/queries";

type Warehouses = Awaited<ReturnType<typeof WarehousesService.getAll>>;
type Warehouse = Warehouses["data"][number];

type Props = React.ComponentPropsWithoutRef<typeof AlertDialog> & {
  warehouses: Row<Warehouse>["original"][];
  showTrigger?: boolean;
  onSuccess?: () => void;
};

export function DeleteWarehousesDialog({
  warehouses,
  showTrigger = true,
  onSuccess,
  ...props
}: Props) {
  const { mutateAsync, isPending } = useDeleteWarehouses();

  const router = useRouter();

  const isDesktop = useMediaQuery("(min-width: 640px)");

  async function onDelete() {
    try {
      await mutateAsync(warehouses.map((w) => w.id));

      props.onOpenChange?.(false);

      toast.success(
        warehouses.length === 1 ? "Almacén eliminado" : "Almacenes eliminados"
      );

      router.refresh();

      onSuccess?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al eliminar");
    }
  }

  if (isDesktop) {
    return (
      <AlertDialog {...props}>
        {showTrigger && (
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Trash className="mr-2 size-4" />
              Eliminar ({warehouses.length})
            </Button>
          </AlertDialogTrigger>
        )}

        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>

            <AlertDialogDescription>
              Esta acción eliminará{" "}
              <span className="font-medium">{warehouses.length}</span>{" "}
              {warehouses.length === 1 ? "almacén" : "almacenes"}.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>

            <Button
              variant="destructive"
              onClick={onDelete}
              disabled={isPending}
            >
              {isPending ? (
                <span className="flex items-center gap-2">
                  <Spinner />
                  Eliminando...
                </span>
              ) : (
                <span>Eliminar</span>
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  }

  return (
    <Drawer {...props}>
      {showTrigger && (
        <DrawerTrigger asChild>
          <Button variant="outline" size="sm">
            <Trash className="mr-2 size-4" />
            Eliminar ({warehouses.length})
          </Button>
        </DrawerTrigger>
      )}

      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>¿Estás seguro?</DrawerTitle>

          <DrawerDescription>
            Esta acción eliminará{" "}
            <span className="font-medium">{warehouses.length}</span>{" "}
            {warehouses.length === 1 ? "almacén" : "almacenes"}.
          </DrawerDescription>
        </DrawerHeader>

        <DrawerFooter>
          <DrawerClose asChild>
            <Button variant="outline">Cancelar</Button>
          </DrawerClose>

          <Button variant="destructive" onClick={onDelete} disabled={isPending}>
            {isPending ? (
              <span className="flex items-center gap-2">
                <Spinner />
                Eliminando...
              </span>
            ) : (
              <span>Eliminar</span>
            )}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
