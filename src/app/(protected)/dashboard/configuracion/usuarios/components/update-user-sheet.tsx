"use client";

import * as React from "react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { CompanyService } from "@/models/companies/mvc/service";

type Member = Awaited<
  ReturnType<typeof CompanyService.getMembers>
>["data"][number];

type UpdateUserSheetProps = React.ComponentPropsWithRef<typeof Sheet> & {
  user: Member | null;
};

export function UpdateUserSheet({ user, ...props }: UpdateUserSheetProps) {
  console.log(user);

  return (
    <Sheet {...props}>
      <SheetContent className="flex flex-col gap-6 sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Editar miembro</SheetTitle>
          <SheetDescription>
            Actualiza los datos del usuario y su rol en la empresa
          </SheetDescription>
        </SheetHeader>
      </SheetContent>
    </Sheet>
  );
}
