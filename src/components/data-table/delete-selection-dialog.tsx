"use client";

import { Trash } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ComponentPropsWithoutRef, useEffect, useRef, useState } from "react";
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

export type DeleteSelectionDialogControls = ComponentPropsWithoutRef<typeof AlertDialog> & {
  showTrigger?: boolean;
  onSuccess?: () => void;
};

type Props = DeleteSelectionDialogControls & {
  ids: string[];
  label: string;
  impact?: string;
  reviewSelection?: boolean;
  successMessage: string;
  mutation: {
    mutate: (ids: string[], options: { onSuccess: () => void }) => void;
    isPending: boolean;
    error: Error | null;
    reset: () => void;
  };
};

export function DeleteSelectionDialog({
  ids, label, impact, reviewSelection, successMessage, mutation, showTrigger = true, onSuccess, ...props
}: Props) {
  const { mutate, isPending, error, reset } = mutation;
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const isDesktop = useMediaQuery("(min-width: 640px)");
  const reviewButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (reviewSelection) reviewButton.current?.focus();
  }, [reviewSelection]);

  function changeOpen(nextOpen: boolean) {
    if (isPending) return;
    reset();
    setOpen(nextOpen);
    props.onOpenChange?.(nextOpen);
  }

  function onDelete() {
    mutate(ids, {
      onSuccess() {
        setOpen(false);
        props.onOpenChange?.(false);
        toast.success(successMessage);
        router.refresh();
        onSuccess?.();
      },
    });
  }

  const title = `Eliminar ${label}`;
  const confirmation = ids.length === 1
    ? `Se eliminará 1 ${label} de la selección.`
    : `Se eliminarán ${ids.length} ${label} de la selección.`;
  const description = reviewSelection ? `Tenías ${ids.length} ${label} en la selección.` : (
    <>
      {confirmation}
      {impact && <span className="mt-1 block">{impact}</span>}
    </>
  );
  const errorMessage = error && <p role="alert" className="text-sm text-destructive">{error.message}</p>;
  const trigger = <Button variant="outline" size="sm"><Trash /> Eliminar ({ids.length})</Button>;
  const action = reviewSelection ? (
    <Button ref={reviewButton} onClick={() => {
      changeOpen(false);
      router.refresh();
    }}>
      Actualizar lista
    </Button>
  ) : (
    <Button variant="destructive" onClick={onDelete} disabled={isPending || ids.length === 0}>
      {isPending ? <><Spinner /> Eliminando…</> : "Eliminar"}
    </Button>
  );

  if (isDesktop) {
    return (
      <AlertDialog {...props} open={props.open ?? open} onOpenChange={changeOpen}>
        {showTrigger && <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>}
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
            {errorMessage}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
            {action}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  }

  return (
    <Drawer {...props} open={props.open ?? open} onOpenChange={changeOpen}>
      {showTrigger && <DrawerTrigger asChild>{trigger}</DrawerTrigger>}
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
          {action}
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
