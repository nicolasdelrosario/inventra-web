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
import { useCreateProductOptionForm } from "@/models/product-options/forms";
import { useCreateProductOption } from "@/models/product-options/queries";

type Props = {
  productId: string;
};

export function CreateProductOptionSheet({ productId }: Props) {
  const [open, setOpen] = React.useState(false);
  const { mutateAsync, isPending } = useCreateProductOption();

  const router = useRouter();

  const form = useCreateProductOptionForm({
    defaultValues: {
      name: "",
      values: [],
    },
    onSubmit: async (values) => {
      await mutateAsync(
        { id: productId, data: values },
        {
          onSuccess: () => {
            form.reset();
            setOpen(false);
            router.refresh();
            toast.success("Opción creada");
          },
          onError: (err) => toast.error(err.message),
        }
      );
    },
  });

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus />
          Agregar opción
        </Button>
      </SheetTrigger>
      <SheetContent className="flex flex-col gap-6 sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Nueva opción</SheetTitle>
          <SheetDescription>
            Agrega una nueva opción al producto para generar variantes.
          </SheetDescription>
        </SheetHeader>

        <ProductOptionForm form={form}>
          <SheetFooter className="mt-auto">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancelar
            </Button>
            <form.Subscribe
              selector={(state) => [state.canSubmit, state.isSubmitting]}
            >
              {([canSubmit, isSubmitting]) => (
                <Button type="submit" disabled={!canSubmit || isSubmitting}>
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
