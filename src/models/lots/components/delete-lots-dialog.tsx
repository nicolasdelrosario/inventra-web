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
import { LotsService } from "@/models/lots/mvc/service";
import { useDeleteLots } from "@/models/lots/queries";

type Lots = Awaited<ReturnType<typeof LotsService.getAll>>;
type Lot = Lots["data"][number];

type Props = React.ComponentPropsWithoutRef<typeof AlertDialog> & {
  lots: Row<Lot>["original"][];
  showTrigger?: boolean;
  onSuccess?: () => void;
};

export function DeleteLotsDialog({
  lots,
  showTrigger = true,
  onSuccess,
  ...props
}: Props) {
  const { mutateAsync, isPending } = useDeleteLots();
  const router = useRouter();
  const isDesktop = useMediaQuery("(min-width: 640px)");

  async function onDelete() {
    try {
      await mutateAsync(lots.map((l) => l.id));
      props.onOpenChange?.(false);
      toast.success(lots.length === 1 ? "Lote eliminado" : "Lotes eliminados");
      router.refresh();
      onSuccess?.();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al eliminar lotes"
      );
    }
  }

  if (isDesktop) {
    return (
      <AlertDialog {...props}>
        {showTrigger && (
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Trash className="mr-2 size-4" />
              Eliminar ({lots.length})
            </Button>
          </AlertDialogTrigger>
        )}
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará{" "}
              <span className="font-medium">{lots.length}</span>{" "}
              {lots.length === 1 ? "lote" : "lotes"}.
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
            Eliminar ({lots.length})
          </Button>
        </DrawerTrigger>
      )}
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>¿Estás seguro?</DrawerTitle>
          <DrawerDescription>
            Esta acción eliminará{" "}
            <span className="font-medium">{lots.length}</span>{" "}
            {lots.length === 1 ? "lote" : "lotes"}.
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
