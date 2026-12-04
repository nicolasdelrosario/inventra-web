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
import { ProductsService } from "@/models/products/mvc/service";
import { useDeleteProducts } from "@/models/products/queries";

type Products = Awaited<ReturnType<typeof ProductsService.getAll>>;
type Product = Products["data"][number];

type Props = React.ComponentPropsWithoutRef<typeof AlertDialog> & {
  products: Row<Product>["original"][];
  showTrigger?: boolean;
  onSuccess?: () => void;
};

export function DeleteProductsDialog({
  products,
  showTrigger = true,
  onSuccess,
  ...props
}: Props) {
  const { mutate, isPending, error, reset } = useDeleteProducts();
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
    mutate(products.map(({ id }) => id), {
      onSuccess() {
        setOpen(false);
        props.onOpenChange?.(false);
        toast.success(products.length === 1 ? "Producto eliminado" : "Productos eliminados");
        router.refresh();
        onSuccess?.();
      },
    });
  }

  const title = products.length === 1 ? "Eliminar producto" : "Eliminar productos";
  const description = (
    <>Se eliminarán {products.length} {products.length === 1 ? "producto" : "productos"} de la selección.</>
  );
  const errorMessage = error && <p role="alert" className="text-sm text-destructive">{error.message}</p>;

  if (isDesktop) {
    return (
      <AlertDialog {...props} open={props.open ?? open} onOpenChange={changeOpen}>
        {showTrigger && (
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Trash className="mr-2 size-4" />
              Eliminar ({products.length})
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
            Eliminar ({products.length})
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
