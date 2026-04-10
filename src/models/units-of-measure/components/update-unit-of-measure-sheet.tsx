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
import { UnitOfMeasureForm } from "@/models/units-of-measure/components/unit-of-measure-form";
import { useUpdateUnitOfMeasureForm } from "@/models/units-of-measure/forms";
import type { UnitsOfMeasureService } from "@/models/units-of-measure/mvc/service";
import { useUpdateUnitOfMeasure } from "@/models/units-of-measure/queries";
import type { UpdateUnitOfMeasureSchema } from "@/models/units-of-measure/schemas";

type UnitsOfMeasure = Awaited<ReturnType<typeof UnitsOfMeasureService.getAll>>;

type UnitOfMeasure = UnitsOfMeasure["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  unitOfMeasure: UnitOfMeasure | null;
};

export function UpdateUnitOfMeasureSheet({ unitOfMeasure, ...props }: Props) {
  const { mutateAsync, isPending } = useUpdateUnitOfMeasure();

  const router = useRouter();

  const form = useUpdateUnitOfMeasureForm({
    defaultValues: {
      name: unitOfMeasure?.name ?? "",
      symbol: unitOfMeasure?.symbol ?? "",
      isActive: unitOfMeasure?.isActive ?? true,
    },

    onSubmit: async (data: UpdateUnitOfMeasureSchema) => {
      if (!unitOfMeasure) return;

      await mutateAsync(
        {
          id: unitOfMeasure.id,
          data,
        },
        {
          onSuccess: () => {
            props.onOpenChange?.(false);
            router.refresh();
            toast.success("Unidad de medida actualizada");
          },

          onError: (err) => {
            toast.error(err.message);
          },
        }
      );
    },
  });

  return (
    <Sheet {...props}>
      <SheetContent className="flex flex-col gap-6 sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Editar unidad de medida</SheetTitle>
          <SheetDescription>
            Edita la unidad de medida y guarda los cambios
          </SheetDescription>
        </SheetHeader>

        <UnitOfMeasureForm form={form}>
          <SheetFooter className="gap-2 pt-2 sm:space-x-0">
            <SheetClose asChild>
              <Button type="button" variant="outline" disabled={isPending}>
                Cancel
              </Button>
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
        </UnitOfMeasureForm>
      </SheetContent>
    </Sheet>
  );
}
