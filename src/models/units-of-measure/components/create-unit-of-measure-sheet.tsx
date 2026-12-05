"use client";

import { Plus } from "lucide-react";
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
  SheetTrigger,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { UnitOfMeasureForm } from "@/models/units-of-measure/components/unit-of-measure-form";
import { useCreateUnitOfMeasureForm } from "@/models/units-of-measure/forms";
import { useCreateUnitOfMeasure } from "@/models/units-of-measure/queries";
import type { CreateUnitOfMeasureSchema } from "@/models/units-of-measure/schemas";

export function CreateUnitOfMeasureSheet() {
  const [open, setOpen] = React.useState(false);

  const { mutateAsync, isPending } = useCreateUnitOfMeasure();

  const router = useRouter();

  const form = useCreateUnitOfMeasureForm({
    defaultValues: {
      name: "",
      symbol: "",
      isActive: true,
    },

    onSubmit: async (values: CreateUnitOfMeasureSchema) => {
      await mutateAsync(values, {
        onSuccess: () => {
          form.reset();
          setOpen(false);
          router.refresh();
          toast.success("Unidad de medida creada");
        },

        onError: (err) => {
          toast.error(err.message);
        },
      }).catch(() => undefined);
    },
  });

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus />
          Nueva unidad
        </Button>
      </SheetTrigger>

      <SheetContent className="gap-2 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Crear unidad de medida</SheetTitle>
          <SheetDescription className="sr-only">Datos de la nueva unidad de medida</SheetDescription>
        </SheetHeader>

        <UnitOfMeasureForm form={form}>
          <SheetFooter className="shrink-0 flex-row justify-end border-t">
            <SheetClose asChild>
              <Button type="button" variant="outline" disabled={isPending}>
                Cancelar
              </Button>
            </SheetClose>

            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <span className="flex items-center gap-2">
                  <Spinner />
                  Creando...
                </span>
              ) : (
                <span>Crear</span>
              )}
            </Button>
          </SheetFooter>
        </UnitOfMeasureForm>
      </SheetContent>
    </Sheet>
  );
}
