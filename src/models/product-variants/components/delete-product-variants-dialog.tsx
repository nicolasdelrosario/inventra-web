"use client";

import type { Row } from "@tanstack/react-table";
import { Trash } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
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
import { useDeleteProductVariants } from "@/models/product-variants/queries";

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
  const { mutate, isPending, error, reset } = useDeleteProductVariants();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const isDesktop = useMediaQuery("(min-width: 640px)");

  function changeOpen(nextOpen: boolean) {
    if (isPending) return;
    reset();
    setOpen(nextOpen);
    props.onOpenChange?.(nextOpen);
  }

  function onDelete() {
    mutate(productVariants.map(({ id }) => id), {
      onSuccess() {
        setOpen(false);
        props.onOpenChange?.(false);
        toast.success(productVariants.length === 1 ? "Variante eliminada" : "Variantes eliminadas");
        router.refresh();
        onSuccess?.();
      },
    });
  }

  const title = productVariants.length === 1 ? "Eliminar variante" : "Eliminar variantes";
  const description = (
    <>Se eliminarán {productVariants.length} {productVariants.length === 1 ? "variante" : "variantes"} de la selección.</>
  );
  const errorMessage = error && <p role="alert" className="text-sm text-destructive">{error.message}</p>;

  if (isDesktop) {
    return (
      <AlertDialog {...props} open={props.open ?? open} onOpenChange={changeOpen}>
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
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
            {errorMessage}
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
    <Drawer {...props} open={props.open ?? open} onOpenChange={changeOpen}>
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
          <DrawerTitle>{title}</DrawerTitle>
          <DrawerDescription>{description}</DrawerDescription>
          {errorMessage}
        </DrawerHeader>
        <DrawerFooter>
          <DrawerClose asChild>
            <Button variant="outline" disabled={isPending}>Cancelar</Button>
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
