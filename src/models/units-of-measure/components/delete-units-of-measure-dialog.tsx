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
import { UnitsOfMeasureService } from "@/models/units-of-measure/mvc/service";
import { useDeleteUnitsOfMeasure } from "@/models/units-of-measure/queries";

type UnitsOfMeasure = Awaited<ReturnType<typeof UnitsOfMeasureService.getAll>>;

type UnitOfMeasure = UnitsOfMeasure["data"][number];

type Props = React.ComponentPropsWithoutRef<typeof AlertDialog> & {
  unitsOfMeasure: Row<UnitOfMeasure>["original"][];
  showTrigger?: boolean;
  onSuccess?: () => void;
};

export function DeleteUnitsOfMeasureDialog({
  unitsOfMeasure,
  showTrigger = true,
  onSuccess,
  ...props
}: Props) {
  const { mutateAsync, isPending } = useDeleteUnitsOfMeasure();

  const router = useRouter();

  const isDesktop = useMediaQuery("(min-width: 640px)");

  async function onDelete() {
    try {
      await mutateAsync(unitsOfMeasure.map((u) => u.id));

      props.onOpenChange?.(false);

      toast.success(
        unitsOfMeasure.length === 1
          ? "Unidad de medida eliminada"
          : "Unidades de medida eliminadas"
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
              Eliminar ({unitsOfMeasure.length})
            </Button>
          </AlertDialogTrigger>
        )}

        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>

            <AlertDialogDescription>
              Esta acción eliminará{" "}
              <span className="font-medium">{unitsOfMeasure.length}</span>{" "}
              {unitsOfMeasure.length === 1
                ? "unidad de medida"
                : "unidades de medida"}
              .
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
            Eliminar ({unitsOfMeasure.length})
          </Button>
        </DrawerTrigger>
      )}

      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>¿Estás seguro?</DrawerTitle>

          <DrawerDescription>
            Esta acción eliminará{" "}
            <span className="font-medium">{unitsOfMeasure.length}</span>{" "}
            {unitsOfMeasure.length === 1
              ? "unidad de medida"
              : "unidades de medida"}
            .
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
