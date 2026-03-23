"use client";

import type { Row } from "@tanstack/react-table";
import { Loader, Trash } from "lucide-react";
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
import { CompanyService } from "@/models/companies/mvc/service";
import { useDeactivateMembers } from "@/models/companies/queries";

type Member = Awaited<
  ReturnType<typeof CompanyService.getMembers>
>["data"][number];

type DeactivateUsersDialogProps = React.ComponentPropsWithoutRef<
  typeof AlertDialog
> & {
  users: Row<Member>["original"][];
  showTrigger?: boolean;
  onSuccess?: () => void;
};

export function DeactivateUsersDialog({
  users,
  showTrigger = true,
  onSuccess,
  ...props
}: DeactivateUsersDialogProps) {
  const { mutateAsync, isPending } = useDeactivateMembers();
  const router = useRouter();

  function onDeactivate() {
    mutateAsync(
      users.map((u) => u.id),
      {
        onSuccess: () => {
          props.onOpenChange?.(false);
          toast.success(
            users.length === 1 ? "Usuario desactivado" : "Usuarios desactivados"
          );
          router.refresh();
          onSuccess?.();
        },
        onError: (err) => {
          toast.error(err.message);
        },
      }
    );
  }

  return (
    <AlertDialog {...props}>
      {showTrigger && (
        <AlertDialogTrigger asChild>
          <Button variant="outline" size="sm">
            <Trash className="mr-2 size-4" aria-hidden="true" />
            Desactivar ({users.length})
          </Button>
        </AlertDialogTrigger>
      )}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
          <AlertDialogDescription>
            Se {users.length === 1 ? "desactivará" : "desactivarán"}{" "}
            <span className="font-medium">{users.length}</span>{" "}
            {users.length === 1 ? "usuario" : "usuarios"} y{" "}
            {users.length === 1 ? "perderá" : "perderán"} el acceso al sistema.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:space-x-0">
          <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
          <Button
            variant="destructive"
            onClick={onDeactivate}
            disabled={isPending}
          >
            {isPending && (
              <Loader className="mr-2 size-4 animate-spin" aria-hidden="true" />
            )}
            Desactivar
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
