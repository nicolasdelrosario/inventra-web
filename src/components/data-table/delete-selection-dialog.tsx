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
    mutate: (ids: string[], options: { onSuccess: () => void; onSettled: () => void }) => void;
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
  const errorNotice = useRef<HTMLParagraphElement>(null);
  const deleting = useRef(false);

  useEffect(() => {
    if (reviewSelection) reviewButton.current?.focus();
    else if (error) errorNotice.current?.focus();
  }, [error, reviewSelection]);

  function changeOpen(nextOpen: boolean) {
    if (deleting.current || isPending) return;
    reset();
    setOpen(nextOpen);
    props.onOpenChange?.(nextOpen);
  }

  function keepOpenWhileDeleting(event: KeyboardEvent) {
    if (deleting.current || isPending) event.preventDefault();
  }

  function onDelete() {
    if (deleting.current || isPending || ids.length === 0) return;
    deleting.current = true;
    mutate(ids, {
      onSuccess() {
        setOpen(false);
        props.onOpenChange?.(false);
        toast.success(successMessage);
        router.refresh();
        onSuccess?.();
      },
      onSettled() {
        deleting.current = false;
      },
    });
  }

  const title = `Eliminar ${label}`;
  const confirmation = ids.length === 1
    ? `Se eliminará 1 ${label} de la selección.`
    : `Se eliminarán ${ids.length} ${label} de la selección.`;
  const description = error ? `Tenías ${ids.length} ${label} en la selección.` : (
    <>
      {confirmation}
      {impact && <span className="mt-1 block">{impact}</span>}
    </>
  );
  const errorMessage = error && (
    <p
      ref={errorNotice}
      role="alert"
      tabIndex={-1}
      className="rounded-sm text-sm wrap-anywhere text-destructive focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
    >
      {error.message}
    </p>
  );
  const trigger = <Button variant="outline" size="sm"><Trash /> Eliminar ({ids.length})</Button>;
  const action = reviewSelection ? (
    <Button ref={reviewButton} onClick={() => {
      changeOpen(false);
      router.refresh();
    }}>
      Actualizar lista
    </Button>
  ) : (
    <Button
      variant="destructive"
      onClick={onDelete}
      disabled={ids.length === 0}
      aria-disabled={isPending || undefined}
      className="aria-disabled:opacity-50"
    >
      {isPending ? <><Spinner aria-hidden="true" /> Eliminando…</> : "Eliminar"}
    </Button>
  );

  if (isDesktop) {
    return (
      <AlertDialog {...props} open={props.open ?? open} onOpenChange={changeOpen}>
        {showTrigger && <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>}
        <AlertDialogContent onEscapeKeyDown={keepOpenWhileDeleting}>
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
    <Drawer {...props} open={props.open ?? open} onOpenChange={changeOpen} dismissible={!isPending}>
      {showTrigger && <DrawerTrigger asChild>{trigger}</DrawerTrigger>}
      <DrawerContent onEscapeKeyDown={keepOpenWhileDeleting}>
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
