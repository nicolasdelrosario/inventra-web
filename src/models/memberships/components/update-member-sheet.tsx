"use client";

import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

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
import { Spinner } from "@/components/ui/spinner";
import { UserRole } from "@/core/constants";
import { useUpdateMemberForm } from "@/models/memberships/forms";
import { useUpdateMember } from "@/models/memberships/queries";

import { MembershipsService } from "../mvc/service";
import { MemberForm } from "./member-form";

type Members = Awaited<ReturnType<typeof MembershipsService.getAll>>;
type Member = Members["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  member: Member | null;
};

export function UpdateMemberSheet({ member, ...props }: Props) {
  const { mutateAsync, isPending } = useUpdateMember();

  const router = useRouter();

  const form = useUpdateMemberForm({
    defaultValues: {
      name: member?.name ?? "",
      paternalLastName: member?.paternalLastName ?? "",
      maternalLastName: member?.maternalLastName ?? "",
      avatar: member?.avatar ?? null,
      email: member?.email ?? "",
      password: "",
      isActive: member?.isActive ?? true,
      role: member?.role ?? UserRole.VIEWER,
    },
    onSubmit: async (values) => {
      if (!member) return;

      await mutateAsync(
        { id: member.id, data: values },
        {
          onSuccess: () => {
            props.onOpenChange?.(false);
            router.refresh();
            toast.success("Miembro actualizado");
          },
          onError: (err) => toast.error(err.message),
        }
      );
    },
  });

  return (
    <Sheet {...props}>
      <SheetContent className="flex flex-col gap-6 sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Editar miembro</SheetTitle>
          <SheetDescription>
            Actualiza los datos del usuario y su rol en la empresa
          </SheetDescription>
        </SheetHeader>

        <MemberForm form={form} showPassword={false}>
          <SheetFooter>
            <SheetClose asChild>
              <Button variant="outline">Cancelar</Button>
            </SheetClose>

            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <span className="flex items-center gap-2">
                  <Spinner />
                  Guardando...
                </span>
              ) : (
                <span>Guardar</span>
              )}
            </Button>
          </SheetFooter>
        </MemberForm>
      </SheetContent>
    </Sheet>
  );
}
