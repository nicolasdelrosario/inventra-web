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
import { ProductVariantsService } from "@/models/product-variants/mvc/service";
import { useDeleteProductVariant } from "@/models/product-variants/queries";

type ProductVariants = Awaited<
  ReturnType<typeof ProductVariantsService.getByProduct>
>;
type ProductVariant = ProductVariants["data"][number];

type Props = React.ComponentPropsWithoutRef<typeof AlertDialog> & {
  productVariants: Row<ProductVariant>["original"][];
  showTrigger?: boolean;
  onSuccess?: () => void;
};

export function DeleteProductVariantsDialog({
  productVariants,
  showTrigger = true,
  onSuccess,
  ...props
}: Props) {
  const { mutateAsync, isPending } = useDeleteProductVariant();
  const router = useRouter();
  const isDesktop = useMediaQuery("(min-width: 640px)");

  async function onDelete() {
    try {
      await Promise.all(
        productVariants.map((pv) => mutateAsync({ id: pv.id }))
      );
      props.onOpenChange?.(false);
      toast.success(
        productVariants.length === 1
          ? "Variante eliminada"
          : "Variantes eliminadas"
      );
      router.refresh();
      onSuccess?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al eliminar");
    }
  }

  const description = (
    <>
      Esta acción eliminará{" "}
      <span className="font-medium">{productVariants.length}</span>{" "}
      {productVariants.length === 1 ? "variante" : "variantes"} de este
      producto.
    </>
  );

  if (isDesktop) {
    return (
      <AlertDialog {...props}>
        {showTrigger && (
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Trash className="mr-2 size-4" />
              Eliminar ({productVariants.length})
            </Button>
          </AlertDialogTrigger>
        )}
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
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
            Eliminar ({productVariants.length})
          </Button>
        </DrawerTrigger>
      )}
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>¿Estás seguro?</DrawerTitle>
          <DrawerDescription>{description}</DrawerDescription>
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
