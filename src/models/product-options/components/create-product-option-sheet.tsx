"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { ProductOptionForm } from "@/models/product-options/components/product-option-form";
import { useProductOptionForm } from "@/models/product-options/forms";
import { useCreateProductOption } from "@/models/product-options/queries";

type Props = {
  productId: string;
};

export function CreateProductOptionSheet({ productId }: Props) {
  const [open, setOpen] = React.useState(false);
  const { mutateAsync, isPending, error, reset: resetMutation } = useCreateProductOption();

  const router = useRouter();

  const form = useProductOptionForm({
    defaultValues: {
      name: "",
      values: [],
    },
    onSubmit: async (values) => {
      if (isPending) return;
      const created = await mutateAsync({ id: productId, data: values }).catch(() => null);
      if (!created) return;
      changeOpen(false);
      router.refresh();
      toast.success("Opción creada");
    },
  });

  const changeOpen = (next: boolean) => {
    if (!next) {
      form.reset();
      resetMutation();
    }
    setOpen(next);
  };

  return (
    <Sheet open={open} onOpenChange={changeOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus />
          Agregar opción
        </Button>
      </SheetTrigger>
      <SheetContent className="gap-6 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Nueva opción</SheetTitle>
          <SheetDescription>
            Agrega una nueva opción al producto para generar variantes.
          </SheetDescription>
        </SheetHeader>

        <ProductOptionForm form={form} submitError={error?.message}>
          <SheetFooter className="mt-auto">
            <Button
              type="button"
              variant="outline"
              onClick={() => changeOpen(false)}
            >
              Cancelar
            </Button>
            <form.Subscribe
              selector={(state) => state.isSubmitting}
            >
              {(isSubmitting) => (
                <Button type="submit" disabled={isSubmitting}>
                  {isPending ? (
                    <span className="flex items-center gap-2">
                      <Spinner />
                      Creando...
                    </span>
                  ) : (
                    <span>Crear</span>
                  )}
                </Button>
              )}
            </form.Subscribe>
          </SheetFooter>
        </ProductOptionForm>
      </SheetContent>
    </Sheet>
  );
}
